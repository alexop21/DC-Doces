/**
 * components/client/CartDrawer.tsx
 * Drawer do carrinho: itens com stepper (respeita estoque e limite de crédito),
 * medidor do limite (saldo atual + carrinho) e confirmação da reserva em lote
 * (services/orderService.checkoutCart). Também exporta o botão flutuante.
 */
import { useCallback, useState } from 'react';
import styled from 'styled-components';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { useProducts } from '../../hooks/useProducts';
import { CheckoutError, checkoutCart } from '../../services/orderService';
import { dataCache } from '../../services/cache';
import { toCents } from '../../utils/business';
import { buildCartItems, cartTotal, cartUnits, checkAddOne, remainingCredit, validateCart } from '../../utils/cart';
import { formatCurrency } from '../../utils/format';
import { Modal } from '../Modal';
import { AlertMessage } from '../AlertMessage';
import { pickBackground } from './ProductCard';

export function mapCheckoutError(error: unknown): string {
  if (error instanceof CheckoutError) {
    switch (error.code) {
      case 'client-blocked':
        return 'Sua conta está bloqueada por ter atingido o limite. Procure a confeitaria para acertar o saldo.';
      case 'credit-exceeded':
        return 'Este carrinho passa do seu limite de crédito. Reduza itens ou quantidades.';
      case 'out-of-stock':
        return `Não há estoque suficiente de “${error.detail}”. O cardápio foi atualizado — ajuste a quantidade.`;
      case 'product-not-found':
        return 'Um dos itens saiu do cardápio. O cardápio foi atualizado — revise o carrinho.';
      case 'invalid-quantity':
        return 'Quantidade inválida no carrinho.';
      case 'empty-cart':
        return 'Seu carrinho está vazio.';
      default:
        return 'Não encontramos o seu perfil. Saia e entre novamente.';
    }
  }
  const code = (error as { code?: string })?.code;
  if (code === 'permission-denied') return 'Não foi possível concluir a reserva. Sua conta pode estar bloqueada.';
  if (code === 'unavailable') return 'Falha de conexão. Verifique sua internet e tente de novo.';
  return 'Não foi possível concluir a reserva. Tente novamente.';
}

// ---- botão flutuante ----------------------------------------------------
const Fab = styled.button`
  position: fixed;
  right: 20px;
  bottom: 24px;
  z-index: 30;
  display: flex;
  align-items: center;
  gap: 8px;
  border: none;
  border-radius: 99px;
  padding: 12px 18px;
  font-family: inherit;
  font-weight: 800;
  font-size: 13px;
  cursor: pointer;
  color: #fff;
  background: ${({ theme }) => theme.colors.pink};
  box-shadow: 0 14px 30px -12px rgba(0, 0, 0, 0.5);

  &:hover {
    background: ${({ theme }) => theme.colors.pinkDeep};
  }

  .badge {
    background: #fff;
    color: ${({ theme }) => theme.colors.pinkDeep};
    border-radius: 99px;
    min-width: 22px;
    padding: 1px 7px;
    font-size: 12px;
    text-align: center;
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    bottom: 88px; /* acima da barra de navegação */
    right: 14px;
  }
`;

export function CartButton() {
  const { user } = useAuth();
  const { lines, setDrawerOpen } = useCart();
  const { products } = useProducts();

  const items = buildCartItems(lines, products);
  if (!user) return null;

  return (
    <Fab type="button" onClick={() => setDrawerOpen(true)} aria-label={`Abrir carrinho, ${cartUnits(items)} itens`}>
      <span aria-hidden="true">🛒</span>
      <span>{items.length > 0 ? formatCurrency(cartTotal(items)) : 'Carrinho'}</span>
      {items.length > 0 && <span className="badge">{cartUnits(items)}</span>}
    </Fab>
  );
}

// ---- drawer -------------------------------------------------------------
const Head = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.line};

  h2 {
    margin: 0;
    font-family: ${({ theme }) => theme.fonts.display};
    font-size: 19px;
  }

  button {
    border: none;
    background: transparent;
    font-size: 22px;
    line-height: 1;
    cursor: pointer;
    color: ${({ theme }) => theme.colors.muted};
  }
`;

const Scroll = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 14px 20px;
`;

const Line = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px solid ${({ theme }) => theme.colors.line};

  .thumb {
    width: 44px;
    height: 44px;
    border-radius: 10px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    flex-shrink: 0;
  }

  .info {
    flex: 1;
    min-width: 0;
  }

  h4 {
    margin: 0;
    font-size: 13px;
    font-family: ${({ theme }) => theme.fonts.display};
  }

  p {
    margin: 2px 0 0;
    font-size: 11px;
    color: ${({ theme }) => theme.colors.muted};
  }

  .sub {
    font-weight: 800;
    font-size: 12.5px;
    color: ${({ theme }) => theme.colors.plum};
    min-width: 62px;
    text-align: right;
  }
`;

const Stepper = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;

  button {
    width: 26px;
    height: 26px;
    border-radius: 7px;
    border: 1px solid ${({ theme }) => theme.colors.line};
    background: ${({ theme }) => theme.colors.paper};
    color: ${({ theme }) => theme.colors.ink};
    cursor: pointer;
    font-weight: 700;
  }

  button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  span {
    font-family: ${({ theme }) => theme.fonts.mono};
    font-weight: 700;
    font-size: 13px;
    min-width: 22px;
    text-align: center;
  }

  .remove {
    width: auto;
    border: none;
    background: transparent;
    font-size: 11px;
    text-decoration: underline;
    color: ${({ theme }) => theme.colors.muted};
    margin-left: 6px;
  }
`;

const Empty = styled.div`
  text-align: center;
  padding: 50px 10px;
  color: ${({ theme }) => theme.colors.muted};

  .icon {
    font-size: 36px;
    margin-bottom: 8px;
  }
`;

const Foot = styled.footer`
  padding: 16px 20px 20px;
  border-top: 1px solid ${({ theme }) => theme.colors.line};
  background: ${({ theme }) => theme.colors.cream};
`;

const Meter = styled.div`
  height: 10px;
  border-radius: 99px;
  background: ${({ theme }) => theme.colors.line};
  overflow: hidden;
  display: flex;
  margin: 8px 0 10px;
`;

const Seg = styled.div<{ $kind: 'debt' | 'cart' | 'over' }>`
  height: 100%;
  background: ${({ theme, $kind }) =>
    $kind === 'debt' ? theme.colors.plum : $kind === 'cart' ? theme.colors.pink : theme.colors.red};
  transition: width 0.25s;
`;

const Row = styled.div<{ $danger?: boolean; $strong?: boolean }>`
  display: flex;
  justify-content: space-between;
  font-size: ${({ $strong }) => ($strong ? '14px' : '12.5px')};
  font-weight: ${({ $strong }) => ($strong ? 800 : 500)};
  padding: 2px 0;
  color: ${({ theme, $danger }) => ($danger ? theme.colors.red : 'inherit')};

  span:last-child {
    font-family: ${({ theme }) => theme.fonts.mono};
  }
`;

const Confirm = styled.button`
  width: 100%;
  margin-top: 14px;
  border: none;
  border-radius: 12px;
  padding: 13px;
  font-family: inherit;
  font-weight: 800;
  font-size: 14px;
  cursor: pointer;
  color: #fff;
  background: ${({ theme }) => theme.colors.plum};

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.plumSoft};
  }

  &:disabled {
    background: #cbbfc3;
    cursor: not-allowed;
  }
`;

export function CartDrawer() {
  const { user, refreshUser } = useAuth();
  const { lines, setQuantity, remove, clear, setDrawerOpen, setReceipt } = useCart();
  const { products } = useProducts();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = useCallback(() => setDrawerOpen(false), [setDrawerOpen]);

  if (!user) return null;
  const currentUser = user;

  const items = buildCartItems(lines, products);
  const total = cartTotal(items);
  const issue = validateCart(items, currentUser);
  const remaining = remainingCredit(currentUser);
  const afterPurchase = (toCents(remaining) - toCents(total)) / 100;
  const overBy = afterPurchase < 0 ? -afterPurchase : 0;

  const limit = currentUser.creditLimit;
  const debtPct = Math.min(100, (currentUser.currentDebt / limit) * 100);
  const cartPct = Math.min(100 - debtPct, (total / limit) * 100);
  const overPct = overBy > 0 ? Math.min(100, (overBy / limit) * 100) : 0;

  async function handleConfirm() {
    if (issue) return;
    setError(null);
    setSubmitting(true);
    try {
      const result = await checkoutCart(
        currentUser.uid,
        items.map((i) => ({ productId: i.product.id, quantity: i.quantity }))
      );
      clear();
      setDrawerOpen(false);
      setReceipt(result);
      // Mutação do próprio usuário: invalida o que mudou e relê o saldo.
      dataCache.invalidate('products');
      dataCache.invalidate(`orders:client:${currentUser.uid}`);
      await refreshUser().catch(() => undefined);
    } catch (err) {
      setError(mapCheckoutError(err));
      dataCache.invalidate('products'); // estoque/preço podem ter mudado
      await refreshUser().catch(() => undefined);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal label="Carrinho de compras" placement="right" onClose={close}>
      <Head>
        <h2>🛒 Seu carrinho</h2>
        <button type="button" onClick={close} aria-label="Fechar carrinho">
          ×
        </button>
      </Head>

      <Scroll>
        {error && <AlertMessage>{error}</AlertMessage>}

        {items.length === 0 ? (
          <Empty>
            <div className="icon" aria-hidden="true">
              🧁
            </div>
            Seu carrinho está vazio.
            <br />
            Adicione doces e salgados do cardápio.
          </Empty>
        ) : (
          items.map(({ product, quantity, subtotal }) => {
            const canAdd = checkAddOne(product, items, currentUser).ok;
            return (
              <Line key={product.id}>
                <div className="thumb" style={{ background: pickBackground(product.id) }} aria-hidden="true">
                  {product.emoji}
                </div>
                <div className="info">
                  <h4>{product.name}</h4>
                  <p>{formatCurrency(product.price)} cada</p>
                  <Stepper role="group" aria-label={`Quantidade de ${product.name}`}>
                    <button type="button" onClick={() => setQuantity(product.id, quantity - 1)} aria-label="Diminuir">
                      –
                    </button>
                    <span>{quantity}</span>
                    <button
                      type="button"
                      disabled={!canAdd}
                      onClick={() => setQuantity(product.id, quantity + 1)}
                      aria-label="Aumentar"
                      title={canAdd ? undefined : 'Limite de estoque ou de crédito atingido'}
                    >
                      +
                    </button>
                    <button type="button" className="remove" onClick={() => remove(product.id)}>
                      remover
                    </button>
                  </Stepper>
                </div>
                <div className="sub">{formatCurrency(subtotal)}</div>
              </Line>
            );
          })
        )}
      </Scroll>

      <Foot>
        <Row>
          <span>Limite de crédito</span>
          <span>{formatCurrency(limit)}</span>
        </Row>
        <Meter role="img" aria-label="Uso do limite de crédito">
          <Seg $kind="debt" style={{ width: `${debtPct}%` }} />
          <Seg $kind="cart" style={{ width: `${cartPct}%` }} />
          <Seg $kind="over" style={{ width: `${overPct}%` }} />
        </Meter>
        <Row>
          <span>Saldo em aberto</span>
          <span>{formatCurrency(currentUser.currentDebt)}</span>
        </Row>
        <Row>
          <span>Total do carrinho</span>
          <span>{formatCurrency(total)}</span>
        </Row>
        <Row $strong $danger={overBy > 0}>
          <span>{overBy > 0 ? 'Excede o limite em' : 'Limite restante após a compra'}</span>
          <span>{formatCurrency(overBy > 0 ? overBy : afterPurchase)}</span>
        </Row>

        {issue === 'credit' && (
          <p style={{ fontSize: 12, color: '#C1443B', margin: '8px 0 0' }}>
            Remova itens ou diminua as quantidades para caber no seu limite.
          </p>
        )}
        {issue === 'blocked' && (
          <p style={{ fontSize: 12, color: '#C1443B', margin: '8px 0 0' }}>
            Sua conta está bloqueada. Procure a confeitaria para acertar o saldo.
          </p>
        )}

        <Confirm type="button" disabled={Boolean(issue) || submitting} onClick={handleConfirm}>
          {submitting ? 'Confirmando…' : `Confirmar reserva${items.length ? ` · ${formatCurrency(total)}` : ''}`}
        </Confirm>
      </Foot>
    </Modal>
  );
}
