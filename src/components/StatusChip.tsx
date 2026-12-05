/**
 * components/StatusChip.tsx
 * Chip colorido com o status do pedido (padrão `.chip` do protótipo).
 * Compartilhado pela Área do Cliente e, futuramente, pelo painel Admin.
 */
import styled from 'styled-components';
import { OrderStatus } from '../types';
import { STATUS_LABELS } from '../utils/business';

const Chip = styled.span<{ $status: OrderStatus }>`
  font-size: 11px;
  font-weight: 700;
  padding: 4px 10px;
  border-radius: 99px;
  display: inline-flex;
  align-items: center;
  gap: 5px;
  white-space: nowrap;

  &::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }

  ${({ theme, $status }) => {
    switch ($status) {
      case 'andamento':
        return 'background: #DDEAF7; color: #2E6BA6;';
      case 'preparando':
        return `background: ${theme.colors.amberLight}; color: ${theme.colors.amber};`;
      case 'naopago':
        return `background: ${theme.colors.redLight}; color: ${theme.colors.red};`;
      default: // entregue | pago
        return `background: ${theme.colors.greenLight}; color: ${theme.colors.green};`;
    }
  }}
`;

export function StatusChip({ status }: { status: OrderStatus }) {
  return <Chip $status={status}>{STATUS_LABELS[status] ?? status}</Chip>;
}
