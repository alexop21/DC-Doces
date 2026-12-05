/**
 * components/client/OrderReceiptModal.tsx
 * Comprovante exibido após o checkout: código do pedido (DC-xxxx), itens, total
 * e novo saldo em aberto. É o "carimbo" do protótipo, em tamanho de ticket.
 */
import { useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import styled, { keyframes } from 'styled-components';
import { useAuth } from '../../contexts/AuthContext';
import { useCart } from '../../contexts/CartContext';
import { ROUTES } from '../../routes/routePaths';
import { formatCurrency } from '../../utils/format';
import { Modal } from '../Modal';

const pop = keyframes`
  from { transform: scale(0.9) rotate(-8deg); opacity: 0; }
  to   { transform: scale(1) rotate(-4deg); opacity: 1; }
`;

const Body = styled.div`
  padding: 24px 22px 22px;
  text-align: center;

  h2 {
    margin: 8px 0 4px;
    font-family: ${({ theme }) => theme.fonts.display};
    font-size: 20px;
  }

  p {
    margin: 0;
    font-size: 12.5px;
    color: ${({ theme }) => theme.colors.muted};
    line-height: 1.5;
  }
`;

const Code = styled.div`
  display: inline-block;
  margin: 14px 0 6px;
  padding: 10px 20px;
  border: 2px dashed ${({ theme }) => theme.colors.pink};
  border-radius: 14px;
  font-family: ${({ theme }) => theme.fonts.mono};
  font-weight: 700;
  font-size: 26px;
  letter-spacing: 1px;
  color: ${({ theme }) => theme.colors.pinkDeep};
  animation: ${pop} 0.3s ease forwards;
  user-select: all;
`;

const List = styled.ul`
  list-style: none;
  padding: 12px 0;
  margin: 16px 0 0;
  border-top: 1px dashed ${({ theme }) => theme.colors.line};
  border-bottom: 1px dashed ${({ theme }) => theme.colors.line};
  text-align: left;

  li {
    display: flex;
    justify-content: space-between;
    gap: 10px;
    font-size: 13px;
    padding: 3px 0;
  }

  li span:last-child {
    font-family: ${({ theme }) => theme.fonts.mono};
  }
`;

const Totals = styled.div`
  margin: 10px 0 16px;
  text-align: left;

  div {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    padding: 2px 0;
  }

  .total {
    font-weight: 800;
    font-size: 15px;
  }

  span:last-child {
    font-family: ${({ theme }) => theme.fonts.mono};
  }
`;

const Actions = styled.div`
  display: flex;
  gap: 10px;

  button {
    flex: 1;
    font-family: inherit;
    font-weight: 700;
    font-size: 13px;
    border-radius: 10px;
    padding: 11px;
    cursor: pointer;
  }

  .primary {
    border: none;
    background: ${({ theme }) => theme.colors.plum};
    color: #fff;
  }

  .ghost {
    border: 1px solid ${({ theme }) => theme.colors.line};
    background: transparent;
    color: ${({ theme }) => theme.colors.ink};
  }
`;

export function OrderReceiptModal() {
  const { user } = useAuth();
  const { receipt, setReceipt } = useCart();
  const navigate = useNavigate();

  const close = useCallback(() => setReceipt(null), [setReceipt]);

  if (!receipt) return null;

  return (
    <Modal label="Reserva confirmada" onClose={close}>
      <Body>
        <div style={{ fontSize: 34 }} aria-hidden="true">
          🎉
        </div>
        <h2>Reserva confirmada!</h2>
        <p>Apresente este código na retirada:</p>
        <Code>{receipt.orderId}</Code>

        <List aria-label="Itens do pedido">
          {receipt.items.map((item) => (
            <li key={item.productId}>
              <span>
                {item.quantity}× {item.name}
              </span>
              <span>{formatCurrency(item.quantity * item.unitPrice)}</span>
            </li>
          ))}
        </List>

        <Totals>
          <div className="total">
            <span>Total</span>
            <span>{formatCurrency(receipt.total)}</span>
          </div>
          <div>
            <span>Saldo em aberto</span>
            <span>
              {formatCurrency(receipt.newDebt)}
              {user ? ` / ${formatCurrency(user.creditLimit)}` : ''}
            </span>
          </div>
        </Totals>

        <Actions>
          <button
            type="button"
            className="ghost"
            onClick={() => {
              close();
              navigate(ROUTES.clientOrders);
            }}
          >
            Ver meus pedidos
          </button>
          <button type="button" className="primary" onClick={close}>
            Fechar
          </button>
        </Actions>
      </Body>
    </Modal>
  );
}
