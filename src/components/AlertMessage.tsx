/**
 * components/AlertMessage.tsx
 * Feedback visual de erro para o formulário. Usa `role="alert"` e
 * `aria-live` para que leitores de tela anunciem a mensagem.
 */
import React from 'react';
import styled from 'styled-components';

const Box = styled.div`
  border: 1px solid ${({ theme }) => theme.colors.red};
  background: ${({ theme }) => theme.colors.redLight};
  color: #7a241d;
  font-size: 12.5px;
  font-weight: 600;
  padding: 10px 14px;
  border-radius: 10px;
  margin-bottom: 16px;
`;

export function AlertMessage({ children }: { children: React.ReactNode }) {
  return (
    <Box role="alert" aria-live="assertive">
      {children}
    </Box>
  );
}
