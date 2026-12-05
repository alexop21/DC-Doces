/**
 * components/client/DebtCard.tsx
 * Widget "Saldo em aberto": valor atual vs. limite, barra de progresso e
 * mensagem conforme o estado da conta (Em dia / Perto do limite / Bloqueado).
 */
import styled from 'styled-components';
import { User } from '../../types';
import { DebtStatus, getDebtStatus } from '../../utils/business';
import { formatCurrency } from '../../utils/format';

const Card = styled.section<{ $blocked: boolean }>`
  border-radius: ${({ theme }) => theme.radius};
  padding: 16px 18px;
  color: #fff;
  margin-bottom: 20px;
  background: ${({ theme, $blocked }) =>
    $blocked ? 'linear-gradient(135deg, #7a2222, #a8382c)' : `linear-gradient(135deg, ${theme.colors.plum}, ${theme.colors.plumSoft})`};
`;

const Top = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
`;

const Label = styled.div`
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  opacity: 0.75;
`;

const Value = styled.div`
  font-family: ${({ theme }) => theme.fonts.mono};
  font-size: 26px;
  margin-top: 2px;
`;

const Limit = styled.span`
  font-size: 13px;
  opacity: 0.7;
`;

const Bar = styled.div`
  height: 8px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 99px;
  margin-top: 14px;
  overflow: hidden;
`;

const Fill = styled.div<{ $percent: number; $blocked: boolean }>`
  height: 100%;
  width: ${({ $percent }) => $percent}%;
  background: ${({ theme, $blocked }) => ($blocked ? '#ffb4a8' : theme.colors.goldLight)};
  border-radius: 99px;
  transition: width 0.3s;
`;

const Message = styled.p`
  font-size: 12px;
  margin: 10px 0 0;
  opacity: 0.9;
`;

function buildMessage(status: DebtStatus, limit: string): string {
  switch (status) {
    case 'blocked':
      return 'Limite atingido. Novas reservas bloqueadas até o acerto do saldo com a confeitaria.';
    case 'near':
      return `Atenção: você está próximo do limite de ${limit}. Ao atingi-lo, as reservas serão bloqueadas.`;
    default:
      return `Você ainda pode reservar. Ao atingir ${limit} as reservas ficam bloqueadas até o acerto.`;
  }
}

export function DebtCard({ user }: { user: User }) {
  const status = getDebtStatus(user);
  const blocked = status === 'blocked';
  const percent = Math.min(100, Math.max(0, (user.currentDebt / user.creditLimit) * 100));
  const limit = formatCurrency(user.creditLimit);

  return (
    <Card $blocked={blocked} aria-label="Saldo em aberto">
      <Top>
        <div>
          <Label>Saldo em aberto</Label>
          <Value>
            {formatCurrency(user.currentDebt)} <Limit>/ {limit}</Limit>
          </Value>
        </div>
        <div style={{ fontSize: 22 }} aria-hidden="true">
          🧾
        </div>
      </Top>

      <Bar role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}>
        <Fill $percent={percent} $blocked={blocked} />
      </Bar>

      <Message>{buildMessage(status, limit)}</Message>
    </Card>
  );
}
