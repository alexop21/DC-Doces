/**
 * services/orderService.ts
 * Pedidos: checkout do carrinho (cliente) e consultas/ações do Admin.
 *
 * Documento em "orders/{ticket}", ex.: "orders/DC-1043":
 * {
 *   id, clientId, clientName,
 *   items: [{ productId, name, quantity, unitPrice }],
 *   itemsSummary: "2× Brigadeiro Gourmet, 1× Torta de Limão",
 *   value, status, createdAt
 * }
 *
 * Leituras são pontuais (getDocs) e ficam no cache (services/cache.ts);
 * quem chama invalida o cache depois de uma mutação.
 */
import {
  collection,
  doc,
  DocumentData,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  QueryDocumentSnapshot,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db } from './firebase';
import { USERS_COLLECTION } from './authService';
import { PRODUCTS_COLLECTION } from './productService';
import { Order, OrderItem, OrderStatus, Product, User } from '../types';
import {
  allocateAbatement,
  buildItemsSummary,
  debtDeltaForStatusChange,
  roundMoney,
  toCents,
  validateAbatement,
} from '../utils/business';
import { CartLine } from '../utils/cart';

export const ORDERS_COLLECTION = 'orders';

/**
 * Documento que guarda o último número de ticket emitido (counters/orders).
 * Se ainda não existir, o primeiro ticket será DC-1001.
 */
const COUNTERS_COLLECTION = 'counters';
const ORDER_COUNTER_DOC = 'orders';
const ORDER_COUNTER_START = 1000;

export const MAX_CART_LINES = 30;
export const MAX_UNITS_PER_LINE = 99;

// ============================================================================
// Leituras
// ============================================================================

/** Converte um documento de `orders` no modelo do app (aceita pedidos antigos com `items` em texto). */
function mapOrder(d: QueryDocumentSnapshot<DocumentData>): Order {
  const data = d.data({ serverTimestamps: 'estimate' });
  const items: OrderItem[] = Array.isArray(data.items) ? data.items : [];
  const itemsSummary: string =
    typeof data.itemsSummary === 'string'
      ? data.itemsSummary
      : typeof data.items === 'string'
        ? data.items
        : buildItemsSummary(items);

  return {
    id: d.id,
    clientId: data.clientId,
    clientName: data.clientName,
    items,
    itemsSummary,
    value: data.value,
    status: data.status,
    createdAt: (data.createdAt as Timestamp | undefined)?.toDate() ?? new Date(0),
  };
}

/** Pedidos do cliente, do mais recente ao mais antigo (ordena no cliente: sem índice composto). */
export async function fetchClientOrders(clientId: string): Promise<Order[]> {
  const snapshot = await getDocs(query(collection(db, ORDERS_COLLECTION), where('clientId', '==', clientId)));
  return snapshot.docs.map(mapOrder).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
}

/** Histórico geral (mais recentes primeiro). Só o Admin consegue ler todos. */
export async function fetchAllOrders(max: number): Promise<Order[]> {
  const snapshot = await getDocs(query(collection(db, ORDERS_COLLECTION), orderBy('createdAt', 'desc'), limit(max)));
  return snapshot.docs.map(mapOrder);
}

/** Pedidos de [start, end) — Dashboard e Relatório. Intervalo em um campo só: sem índice composto. */
export async function fetchOrdersBetween(start: Date, end: Date): Promise<Order[]> {
  const snapshot = await getDocs(
    query(
      collection(db, ORDERS_COLLECTION),
      where('createdAt', '>=', Timestamp.fromDate(start)),
      where('createdAt', '<', Timestamp.fromDate(end))
    )
  );
  return snapshot.docs.map(mapOrder);
}

// ============================================================================
// Checkout do carrinho (cliente)
// ============================================================================

export type CheckoutErrorCode =
  | 'profile-not-found'
  | 'empty-cart'
  | 'invalid-quantity'
  | 'client-blocked'
  | 'product-not-found'
  | 'out-of-stock'
  | 'credit-exceeded';

export class CheckoutError extends Error {
  code: CheckoutErrorCode;
  /** Nome do produto envolvido (product-not-found / out-of-stock). */
  detail?: string;

  constructor(code: CheckoutErrorCode, detail?: string) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

export interface CheckoutResult {
  orderId: string;
  items: OrderItem[];
  itemsSummary: string;
  total: number;
  newDebt: number;
}

/**
 * Finaliza o carrinho em UMA transação atômica:
 *   1. valida cliente (não bloqueado) e cada produto (existe, estoque >= quantidade);
 *   2. recalcula o total com os PREÇOS DO BANCO (o preço que o navegador mandou não vale);
 *   3. valida `currentDebt + total <= creditLimit`;
 *   4. baixa o estoque de todos os itens, gera o ticket DC-xxxx e cria o pedido "andamento";
 *   5. soma o total à dívida e bloqueia o cliente se ela chegar ao limite.
 * Se qualquer passo falhar, nada é gravado. Se alguém levar o último item antes,
 * o Firestore repete a transação e ela falha com "out-of-stock".
 */
export async function checkoutCart(clientId: string, lines: CartLine[]): Promise<CheckoutResult> {
  // Junta linhas repetidas do mesmo produto.
  const wanted = new Map<string, number>();
  for (const line of lines) {
    if (!Number.isInteger(line.quantity) || line.quantity < 1 || line.quantity > MAX_UNITS_PER_LINE) {
      throw new CheckoutError('invalid-quantity');
    }
    wanted.set(line.productId, (wanted.get(line.productId) ?? 0) + line.quantity);
  }
  if (wanted.size === 0) throw new CheckoutError('empty-cart');
  if (wanted.size > MAX_CART_LINES) throw new CheckoutError('invalid-quantity');

  const userRef = doc(db, USERS_COLLECTION, clientId);
  const counterRef = doc(db, COUNTERS_COLLECTION, ORDER_COUNTER_DOC);

  return runTransaction(db, async (transaction) => {
    // Em transações do Firestore, TODAS as leituras vêm antes das escritas.
    const userSnap = await transaction.get(userRef);
    const counterSnap = await transaction.get(counterRef);
    if (!userSnap.exists()) throw new CheckoutError('profile-not-found');
    const user = userSnap.data() as User;

    const productDocs: { ref: ReturnType<typeof doc>; product: Product; quantity: number }[] = [];
    for (const [productId, quantity] of wanted) {
      const productRef = doc(db, PRODUCTS_COLLECTION, productId);
      // eslint-disable-next-line no-await-in-loop
      const productSnap = await transaction.get(productRef);
      if (!productSnap.exists()) throw new CheckoutError('product-not-found');
      const product = { ...(productSnap.data() as Product), id: productId };
      if (product.stock < quantity) throw new CheckoutError('out-of-stock', product.name);
      productDocs.push({ ref: productRef, product, quantity });
    }

    if (user.isBlocked || toCents(user.currentDebt) >= toCents(user.creditLimit)) {
      throw new CheckoutError('client-blocked');
    }

    const items: OrderItem[] = productDocs.map(({ product, quantity }) => ({
      productId: product.id,
      name: product.name,
      quantity,
      unitPrice: product.price,
    }));
    const total = roundMoney(items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0));
    const newDebt = roundMoney(user.currentDebt + total);

    if (toCents(newDebt) > toCents(user.creditLimit)) throw new CheckoutError('credit-exceeded');

    const lastTicket = counterSnap.exists() ? (counterSnap.data().last as number) : ORDER_COUNTER_START;
    const orderId = `DC-${lastTicket + 1}`;
    const itemsSummary = buildItemsSummary(items);

    transaction.set(counterRef, { last: lastTicket + 1 });
    for (const { ref, product, quantity } of productDocs) {
      transaction.update(ref, { stock: product.stock - quantity });
    }
    transaction.set(doc(db, ORDERS_COLLECTION, orderId), {
      id: orderId,
      clientId,
      clientName: user.name,
      items,
      itemsSummary,
      value: total,
      status: 'andamento',
      createdAt: serverTimestamp(),
    });
    transaction.update(userRef, {
      currentDebt: newDebt,
      isBlocked: toCents(newDebt) >= toCents(user.creditLimit),
    });

    return { orderId, items, itemsSummary, total, newDebt };
  });
}

// ============================================================================
// Área do Administrador
// ============================================================================

/** Soma dos pedidos NÃO pagos de um cliente. */
async function fetchUnpaidTotal(clientId: string): Promise<number> {
  const snapshot = await getDocs(query(collection(db, ORDERS_COLLECTION), where('clientId', '==', clientId)));
  return roundMoney(
    snapshot.docs.filter((d) => d.data().status !== 'pago').reduce((sum, d) => sum + (d.data().value as number), 0)
  );
}

/**
 * Muda o status de um pedido E ajusta a dívida do cliente, em uma transação:
 *   - virou "pago"   -> abate o valor do saldo (menos o crédito de abatimentos parciais anteriores);
 *   - saiu de "pago" -> o valor volta ao saldo (estorno);
 *   - recalcula `isBlocked` (dívida >= limite).
 * Outras mudanças (andamento -> preparando -> entregue -> naopago) só trocam o status.
 */
export interface StatusChangeResult {
  clientId: string;
  /** Saldo do cliente antes/depois. Só vêm preenchidos se o saldo mudou. */
  debtBefore?: number;
  debtAfter?: number;
  /** Quanto a dívida (limite usado) caiu (>0) ou subiu (<0) com esta mudança. */
  debtChange: number;
  /** O cliente estava bloqueado e voltou a poder reservar. */
  unblocked: boolean;
  /** Dívida do cliente depois da mudança, já bloqueado/desbloqueado. */
  isBlocked?: boolean;
  creditLimit?: number;
}

export async function updateOrderStatus(orderId: string, newStatus: OrderStatus): Promise<StatusChangeResult> {
  const orderRef = doc(db, ORDERS_COLLECTION, orderId);

  let unpaidTotal = 0;
  if (newStatus === 'pago') {
    const preview = await getDoc(orderRef);
    if (preview.exists()) unpaidTotal = await fetchUnpaidTotal(preview.data().clientId as string);
  }

  return runTransaction(db, async (transaction) => {
    const orderSnap = await transaction.get(orderRef);
    if (!orderSnap.exists()) throw new Error('order-not-found');

    const order = orderSnap.data() as { clientId: string; status: OrderStatus; value: number };
    const result: StatusChangeResult = { clientId: order.clientId, debtChange: 0, unblocked: false };

    if (order.status !== newStatus && (order.status === 'pago' || newStatus === 'pago')) {
      const userRef = doc(db, USERS_COLLECTION, order.clientId);
      const userSnap = await transaction.get(userRef);

      if (userSnap.exists()) {
        const user = userSnap.data() as User;
        const credit = Math.max(0, roundMoney(unpaidTotal - user.currentDebt));
        const delta = debtDeltaForStatusChange(order.status, newStatus, order.value, credit);
        const newDebt = Math.max(0, roundMoney(user.currentDebt + delta));
        const isBlocked = toCents(newDebt) >= toCents(user.creditLimit);

        transaction.update(userRef, { currentDebt: newDebt, isBlocked });

        result.debtBefore = user.currentDebt;
        result.debtAfter = newDebt;
        result.debtChange = roundMoney(user.currentDebt - newDebt);
        result.unblocked = user.isBlocked && !isBlocked;
        result.isBlocked = isBlocked;
        result.creditLimit = user.creditLimit;
      }
    }

    transaction.update(orderRef, { status: newStatus });
    return result;
  });
}

export type AbatementErrorCode = 'invalid-amount' | 'exceeds-debt' | 'profile-not-found';

export class AbatementFailure extends Error {
  code: AbatementErrorCode;

  constructor(code: AbatementErrorCode) {
    super(code);
    this.code = code;
  }
}

export interface AbatementResult {
  newDebt: number;
  /** Pedidos que o valor quitou por inteiro (marcados como "pago"). */
  settledOrders: number;
  unblocked: boolean;
}

/**
 * Abatimento parcial da dívida (Painel de Inadimplência).
 * Regra restritiva: 0 < valor <= dívida atual — validada aqui, dentro da transação,
 * com a dívida lida do banco (e de novo nas regras do Firestore: dívida nunca < 0).
 * Subtrai da dívida, recalcula `isBlocked` e dá baixa nos pedidos mais antigos que o
 * valor já cobre por inteiro (ver `allocateAbatement`).
 */
export async function abateClientDebt(clientId: string, amount: number): Promise<AbatementResult> {
  const unpaidSnap = await getDocs(query(collection(db, ORDERS_COLLECTION), where('clientId', '==', clientId)));
  // Transação aceita até 500 operações: considera os 400 pedidos em aberto mais antigos.
  const candidates = unpaidSnap.docs
    .filter((d) => d.data().status !== 'pago')
    .map((d) => ({ id: d.id, time: (d.data().createdAt as Timestamp | undefined)?.toMillis() ?? 0 }))
    .sort((a, b) => a.time - b.time)
    .slice(0, 400);

  const userRef = doc(db, USERS_COLLECTION, clientId);

  return runTransaction(db, async (transaction) => {
    const userSnap = await transaction.get(userRef);
    if (!userSnap.exists()) throw new AbatementFailure('profile-not-found');
    const user = userSnap.data() as User;

    const problem = validateAbatement(amount, user.currentDebt);
    if (problem) throw new AbatementFailure(problem === 'invalid' ? 'invalid-amount' : 'exceeds-debt');

    // Relê cada pedido dentro da transação: só vale o que ainda está em aberto.
    const stillUnpaid: { id: string; value: number }[] = [];
    for (const candidate of candidates) {
      // eslint-disable-next-line no-await-in-loop
      const snap = await transaction.get(doc(db, ORDERS_COLLECTION, candidate.id));
      if (snap.exists() && snap.data().status !== 'pago') {
        stillUnpaid.push({ id: candidate.id, value: snap.data().value as number });
      }
    }

    const { settledIds, newDebt } = allocateAbatement(stillUnpaid, user.currentDebt, amount);
    const isBlocked = toCents(newDebt) >= toCents(user.creditLimit);

    settledIds.forEach((id) => transaction.update(doc(db, ORDERS_COLLECTION, id), { status: 'pago' }));
    transaction.update(userRef, { currentDebt: newDebt, isBlocked });

    return { newDebt, settledOrders: settledIds.length, unblocked: user.isBlocked && !isBlocked };
  });
}
