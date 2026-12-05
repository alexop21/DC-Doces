/**
 * components/AuthButton.tsx
 * Botão de ação primária com feedback visual de carregamento,
 * seguindo o padrão `.btn-primary` do protótipo.
 */
import React from 'react';
import styled, { keyframes } from 'styled-components';

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const StyledButton = styled.button`
  width: 100%;
  font-family: inherit;
  font-weight: 700;
  font-size: 14px;
  border: none;
  border-radius: 10px;
  padding: 13px 14px;
  cursor: pointer;
  transition: background-color 0.15s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: ${({ theme }) => theme.colors.pink};
  color: #fff;

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.pinkDeep};
  }

  &:disabled {
    background: #dcd2d4;
    color: #9a8f92;
    cursor: not-allowed;
  }
`;

const Spinner = styled.span`
  width: 15px;
  height: 15px;
  border: 2px solid rgba(255, 255, 255, 0.5);
  border-top-color: #fff;
  border-radius: 50%;
  animation: ${spin} 0.7s linear infinite;
`;

interface AuthButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
}

export function AuthButton({ isLoading = false, children, disabled, ...rest }: AuthButtonProps) {
  return (
    <StyledButton disabled={isLoading || disabled} aria-busy={isLoading} {...rest}>
      {isLoading && <Spinner aria-hidden="true" />}
      {isLoading ? 'Carregando...' : children}
    </StyledButton>
  );
}
