/**
 * components/RefreshButton.tsx
 * Botão manual "Atualizar dados" (as listagens não atualizam sozinhas) com a
 * hora da última leitura.
 */
import { useState } from 'react';
import styled from 'styled-components';

const Wrap = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const Stamp = styled.span`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.muted};

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    display: none;
  }
`;

const Btn = styled.button`
  font-family: inherit;
  font-weight: 700;
  font-size: 12px;
  border: 1px solid ${({ theme }) => theme.colors.line};
  border-radius: 10px;
  padding: 7px 12px;
  background: transparent;
  color: ${({ theme }) => theme.colors.ink};
  cursor: pointer;
  white-space: nowrap;

  &:hover:not(:disabled) {
    border-color: ${({ theme }) => theme.colors.plum};
  }

  &:disabled {
    opacity: 0.6;
    cursor: progress;
  }
`;

interface RefreshButtonProps {
  onRefresh: () => Promise<unknown>;
  /** Hora (ms) da última leitura, se houver. */
  updatedAt?: number | null;
  /** Há uma leitura em andamento disparada de fora. */
  busy?: boolean;
}

export function RefreshButton({ onRefresh, updatedAt, busy = false }: RefreshButtonProps) {
  const [running, setRunning] = useState(false);
  const loading = running || busy;

  async function handleClick() {
    setRunning(true);
    try {
      await onRefresh();
    } finally {
      setRunning(false);
    }
  }

  return (
    <Wrap>
      {updatedAt && (
        <Stamp>Atualizado às {new Date(updatedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</Stamp>
      )}
      <Btn type="button" onClick={handleClick} disabled={loading}>
        {loading ? 'Atualizando…' : '↻ Atualizar dados'}
      </Btn>
    </Wrap>
  );
}
