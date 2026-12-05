/**
 * components/admin/DebtorRow.tsx
 * Linha do Painel de Inadimplência: situação do cliente + campo de abatimento.
 * Regra restritiva validada aqui (e de novo no serviço/regras): 0 < valor <= dívida atual.
 */
import { useState, FormEvent } from 'react';
import styled from 'styled-components';
import { User } from '../../types';
import { DebtStatus, getDebtStatus, roundMoney, validateAbatement } from '../../utils/business';
import { formatCurrency } from '../../utils/format';
import { Avatar } from '../Avatar';
import { Button, Mono } from './ui';

const Wrap = styled.div`
  padding: 12px;
  border: 1px solid ${({ theme }) => theme.colors.line};
  border-radius: 12px;
  margin-bottom: 9px;
`;

const Top = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;

  .di {
    flex: 1;
    min-width: 140px;
  }

  h5 {
    margin: 0 0 5px;
    font-size: 13px;
    font-family: ${({ theme }) => theme.fonts.display};
  }
`;

// Vermelho = bloqueado; âmbar = perto do limite; verde = em dia (saldo baixo).
const MiniBar = styled.div<{ $status: DebtStatus }>`
  height: 6px;
  width: 120px;
  max-width: 100%;
  background: ${({ theme }) => theme.colors.line};
  border-radius: 99px;
  overflow: hidden;

  > div {
    height: 100%;
    background: ${({ theme, $status }) =>
      $status === 'blocked' ? theme.colors.red : $status === 'near' ? theme.colors.amber : theme.colors.green};
  }
`;

const BlockedTag = styled.span`
  background: ${({ theme }) => theme.colors.redLight};
  color: ${({ theme }) => theme.colors.red};
  font-size: 10px;
  font-weight: 800;
  padding: 3px 8px;
  border-radius: 99px;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  margin-left: 6px;
`;

const Form = styled.form`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 10px;
  flex-wrap: wrap;

  .field {
    display: flex;
    align-items: center;
    border: 1px solid ${({ theme }) => theme.colors.line};
    border-radius: 9px;
    background: ${({ theme }) => theme.colors.paper};
    padding: 0 10px;
    flex: 1;
    min-width: 130px;
    max-width: 200px;
  }

  .field:focus-within {
    border-color: ${({ theme }) => theme.colors.pink};
  }

  .field span {
    font-size: 12px;
    color: ${({ theme }) => theme.colors.muted};
  }

  input {
    border: none;
    outline: none;
    background: transparent;
    padding: 8px 6px;
    width: 100%;
    font-family: ${({ theme }) => theme.fonts.mono};
    font-size: 13px;
    color: ${({ theme }) => theme.colors.ink};
  }

  .total {
    border: none;
    background: transparent;
    font-family: inherit;
    font-size: 11.5px;
    text-decoration: underline;
    cursor: pointer;
    color: ${({ theme }) => theme.colors.muted};
  }
`;

const FieldError = styled.p`
  width: 100%;
  margin: 2px 0 0;
  font-size: 11.5px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.red};
`;

interface DebtorRowProps {
  client: User;
  /** Outra ação está em andamento: trava os botões. */
  disabled: boolean;
  /** Salvando o abatimento deste cliente. */
  saving: boolean;
  /** Retorna true se o abatimento foi registrado (limpa o campo). */
  onAbate: (client: User, amount: number) => Promise<boolean>;
}

export function DebtorRow({ client, disabled, saving, onAbate }: DebtorRowProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const status = getDebtStatus(client);
  const blocked = status === 'blocked';
  const percent = Math.min(100, (client.currentDebt / client.creditLimit) * 100);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const amount = Number(value.replace(',', '.'));
    const problem = validateAbatement(amount, client.currentDebt);

    if (problem === 'invalid') {
      setError('Informe um valor maior que zero.');
      return;
    }
    if (problem === 'exceeds') {
      setError(`O valor não pode passar do saldo devedor (${formatCurrency(client.currentDebt)}).`);
      return;
    }

    setError(null);
    if (await onAbate(client, roundMoney(amount))) setValue('');
  }

  return (
    <Wrap>
      <Top>
        <Avatar name={client.name} photoURL={client.photoURL} size={32} />
        <div className="di">
          <h5>
            {client.name}
            {blocked && <BlockedTag>Bloqueado</BlockedTag>}
          </h5>
          <MiniBar $status={status} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(percent)}>
            <div style={{ width: `${percent}%` }} />
          </MiniBar>
        </div>
        <Mono style={{ fontWeight: 700, color: blocked ? '#C1443B' : status === 'near' ? '#C98A2E' : undefined }}>{formatCurrency(client.currentDebt)}</Mono>
      </Top>

      <Form onSubmit={handleSubmit} noValidate aria-label={`Abater dívida de ${client.name}`}>
        <label className="field">
          <span>R$</span>
          <input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0.01"
            max={client.currentDebt}
            placeholder="Valor pago"
            aria-label={`Valor pago por ${client.name}`}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setError(null);
            }}
          />
        </label>
        <button type="button" className="total" onClick={() => setValue(String(client.currentDebt))}>
          quitar tudo
        </button>
        <Button type="submit" $variant="dark" $small disabled={disabled || saving}>
          {saving ? 'Salvando…' : 'Abater'}
        </Button>
        {error && <FieldError role="alert">{error}</FieldError>}
      </Form>
    </Wrap>
  );
}
