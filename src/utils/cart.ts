/**
 * utils/cart.ts
 * Regras puras do carrinho (sem React/Firebase): montagem das linhas a partir
 * do cardápio, total e limites de estoque e de crédito. A UI e o checkout
 * (services/orderService.ts) usam estas mesmas regras.
 */
import { Product, User } from '../types';
import { roundMoney, toCents } from './business';

/** O que o carrinho guarda: só ids e quantidades. Preço e estoque vêm do cardápio. */
export interface CartLine {
  productId: string;
  quantity: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
  subtotal: number;
}

/**
 * Junta as linhas com os produtos atuais do cardápio. Produto removido ou
 * esgotado some; quantidade acima do estoque é reduzida ao estoque.
 */
export function buildCartItems(lines: CartLine[], products: Product[]): CartItem[] {
  const byId = new Map(products.map((p) => [p.id, p]));

  return lines.flatMap((line) => {
    const product = byId.get(line.productId);
    if (!product) return [];
    const quantity = Math.min(line.quantity, product.stock);
    if (quantity <= 0) return [];
    return [{ product, quantity, subtotal: roundMoney(product.price * quantity) }];
  });
}

export function cartTotal(items: CartItem[]): number {
  return roundMoney(items.reduce((sum, item) => sum + item.subtotal, 0));
}

export function cartUnits(items: CartItem[]): number {
  return items.reduce((sum, item) => sum + item.quantity, 0);
}

/** Quanto ainda cabe no fiado do cliente. */
export function remainingCredit(user: Pick<User, 'currentDebt' | 'creditLimit'>): number {
  return Math.max(0, roundMoney(user.creditLimit - user.currentDebt));
}

export type AddBlockReason = 'blocked' | 'out' | 'stock' | 'credit';

/** Pode entrar mais 1 unidade deste produto no carrinho? */
export function checkAddOne(
  product: Product,
  items: CartItem[],
  user: Pick<User, 'currentDebt' | 'creditLimit' | 'isBlocked'>
): { ok: true } | { ok: false; reason: AddBlockReason } {
  if (user.isBlocked || toCents(user.currentDebt) >= toCents(user.creditLimit)) return { ok: false, reason: 'blocked' };
  if (product.stock <= 0) return { ok: false, reason: 'out' };

  const inCart = items.find((i) => i.product.id === product.id)?.quantity ?? 0;
  if (inCart + 1 > product.stock) return { ok: false, reason: 'stock' };

  if (toCents(cartTotal(items)) + toCents(product.price) > toCents(remainingCredit(user))) {
    return { ok: false, reason: 'credit' };
  }
  return { ok: true };
}

export type CartIssue = 'empty' | 'blocked' | 'credit';

/** Pode finalizar? `currentDebt + total <= creditLimit` e conta não bloqueada. */
export function validateCart(
  items: CartItem[],
  user: Pick<User, 'currentDebt' | 'creditLimit' | 'isBlocked'>
): CartIssue | null {
  if (items.length === 0) return 'empty';
  if (user.isBlocked || toCents(user.currentDebt) >= toCents(user.creditLimit)) return 'blocked';
  if (toCents(user.currentDebt) + toCents(cartTotal(items)) > toCents(user.creditLimit)) return 'credit';
  return null;
}
