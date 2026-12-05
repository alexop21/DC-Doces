/**
 * utils/business.ts
 * Regras de negócio puras (sem Firebase): limite de crédito, estados da
 * conta e níveis de estoque. Ficam aqui para a UI e os serviços usarem
 * exatamente a mesma definição.
 */
import { OrderItem, OrderStatus, ProductCategory, User } from '../types';

export const DEFAULT_CREDIT_LIMIT = 100;

/** "Perto do limite": dívida acima de 80% do limite (R$ 80,00 no padrão). */
export const NEAR_LIMIT_RATIO = 0.8;

/** Estoque baixo: 5 unidades ou menos. */
export const LOW_STOCK_THRESHOLD = 5;

export type DebtStatus = 'ok' | 'near' | 'blocked';

export function getDebtStatus(user: Pick<User, 'currentDebt' | 'creditLimit' | 'isBlocked'>): DebtStatus {
  if (user.isBlocked || user.currentDebt >= user.creditLimit) return 'blocked';
  if (user.currentDebt > user.creditLimit * NEAR_LIMIT_RATIO) return 'near';
  return 'ok';
}

export type StockLevel = 'available' | 'low' | 'out';

export function getStockLevel(stock: number): StockLevel {
  if (stock <= 0) return 'out';
  if (stock <= LOW_STOCK_THRESHOLD) return 'low';
  return 'available';
}

export const STATUS_LABELS: Record<OrderStatus, string> = {
  andamento: 'Em andamento',
  preparando: 'Preparando',
  entregue: 'Entregue',
  naopago: 'Não pago',
  pago: 'Pago',
};

/** Evita erros de ponto flutuante ao somar valores em reais. */
export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export const DEFAULT_STORE_NAME = 'DC Doces';

/** Todos os status, na ordem do ciclo de vida (usado nos dropdowns do Admin). */
export const ORDER_STATUSES: OrderStatus[] = ['andamento', 'preparando', 'entregue', 'naopago', 'pago'];

/**
 * Contabilidade do fiado: toda reserva soma o valor à dívida do cliente,
 * e só o status "pago" tira o pedido da dívida.
 * Retorna quanto a dívida do cliente deve variar quando o status muda.
 */
export function debtDeltaForStatusChange(from: OrderStatus, to: OrderStatus, value: number, credit = 0): number {
  // pagou: abate o valor, descontando o que um abatimento parcial anterior já cobriu ("crédito").
  if (from !== 'pago' && to === 'pago') return -Math.max(0, roundMoney(value - credit));
  if (from === 'pago' && to !== 'pago') return value; // estorno: volta a dever
  return 0;
}

/** Pedidos que já saíram da cozinha: contam como "concluídos"/"vendidos" nos relatórios. */
export const COMPLETED_STATUSES: OrderStatus[] = ['entregue', 'naopago', 'pago'];

export const PRODUCT_CATEGORIES: ProductCategory[] = ['Doce', 'Salgado', 'Outros'];

/** Produtos antigos (sem categoria ou com texto livre) caem em "Outros". */
export function normalizeCategory(value: unknown): ProductCategory {
  return PRODUCT_CATEGORIES.includes(value as ProductCategory) ? (value as ProductCategory) : 'Outros';
}

/** Valores em centavos inteiros: comparações de dinheiro sem erro de ponto flutuante. */
export const toCents = (value: number): number => Math.round(value * 100);

/** "2× Brigadeiro Gourmet, 1× Torta de Limão" */
export function buildItemsSummary(items: Pick<OrderItem, 'quantity' | 'name'>[]): string {
  return items.map((item) => `${item.quantity}× ${item.name}`).join(', ');
}

export type AbatementError = 'invalid' | 'exceeds';

/** Regra restritiva do abatimento: 0 < valor <= dívida atual. */
export function validateAbatement(amount: number, currentDebt: number): AbatementError | null {
  if (!Number.isFinite(amount) || toCents(amount) <= 0) return 'invalid';
  if (toCents(amount) > toCents(currentDebt)) return 'exceeds';
  return null;
}

/**
 * Abatimento parcial: reduz a dívida e dá baixa ("pago"), do mais antigo para o
 * mais novo, nos pedidos que o valor já cobre por inteiro.
 *
 * Invariante: dívida = soma dos pedidos em aberto − crédito, onde crédito é
 * dinheiro de abatimentos anteriores ainda não suficiente para quitar o próximo
 * pedido. Como o crédito é derivado (soma em aberto − dívida), não precisa de
 * campo extra no banco.
 *
 * @param unpaidOldestFirst pedidos NÃO pagos do cliente, do mais antigo ao mais novo
 */
export function allocateAbatement(
  unpaidOldestFirst: { id: string; value: number }[],
  currentDebt: number,
  amount: number
): { settledIds: string[]; newDebt: number; credit: number } {
  const unpaidTotal = unpaidOldestFirst.reduce((sum, o) => sum + o.value, 0);
  const credit = Math.max(0, roundMoney(unpaidTotal - currentDebt));

  let budget = toCents(credit) + toCents(amount);
  const settledIds: string[] = [];
  for (const order of unpaidOldestFirst) {
    if (toCents(order.value) > budget) break;
    settledIds.push(order.id);
    budget -= toCents(order.value);
  }

  return { settledIds, newDebt: Math.max(0, roundMoney(currentDebt - amount)), credit };
}
