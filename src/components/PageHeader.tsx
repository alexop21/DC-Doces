/**
 * components/PageHeader.tsx
 * Cabeçalho padrão das páginas da Área do Cliente (título, subtítulo e
 * avatar com as iniciais), seguindo `.app-topbar` do protótipo.
 */
import { ReactNode } from 'react';
import styled from 'styled-components';
import { useAuth } from '../contexts/AuthContext';
import { Avatar } from './Avatar';

const Bar = styled.header`
  padding: 18px 26px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.line};
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  flex-wrap: wrap;

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    padding: 16px 18px;
  }
`;

const Title = styled.h2`
  font-family: ${({ theme }) => theme.fonts.display};
  font-size: 21px;
  margin: 0;
  font-weight: 600;
`;

const Sub = styled.div`
  font-size: 12.5px;
  color: ${({ theme }) => theme.colors.muted};
  margin-top: 2px;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
`;

export const PageBody = styled.main`
  padding: 24px 26px 40px;

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    padding: 16px 18px 24px;
  }
`;

interface PageHeaderProps {
  title: string;
  subtitle: string;
  /** Botão de ação à direita (ex.: "+ Novo item"). */
  action?: ReactNode;
}

export function PageHeader({ title, subtitle, action }: PageHeaderProps) {
  const { user } = useAuth();

  return (
    <Bar>
      <div>
        <Title>{title}</Title>
        <Sub>{subtitle}</Sub>
      </div>
      <Actions>
        {action}
        <Avatar
          name={user?.name ?? ''}
          photoURL={user?.photoURL}
          tone={user?.role === 'admin' ? 'admin' : 'client'}
          fallbackText={user?.role === 'admin' ? 'DC' : undefined}
        />
      </Actions>
    </Bar>
  );
}
