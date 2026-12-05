/**
 * routes/ProtectedRoute.tsx
 * Protege rotas que exigem autenticação e, opcionalmente, um perfil
 * (`role`) específico. Redireciona automaticamente quando necessário:
 *
 * - Sem sessão ativa            -> /login
 * - Cliente tentando ver área admin -> /cliente
 * - Admin tentando ver área cliente -> /admin
 */
import { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import styled, { keyframes } from 'styled-components';
import { useAuth } from '../contexts/AuthContext';
import { UserRole } from '../types';
import { ROUTES } from './routePaths';

const spin = keyframes`
  to { transform: rotate(360deg); }
`;

const LoadingWrapper = styled.div`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ theme }) => theme.colors.cream};
`;

const Spinner = styled.span`
  width: 34px;
  height: 34px;
  border: 3px solid ${({ theme }) => theme.colors.line};
  border-top-color: ${({ theme }) => theme.colors.pinkDeep};
  border-radius: 50%;
  animation: ${spin} 0.7s linear infinite;
`;

function LoadingScreen() {
  return (
    <LoadingWrapper role="status" aria-label="Carregando">
      <Spinner aria-hidden="true" />
    </LoadingWrapper>
  );
}

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRole?: UserRole;
}

export function ProtectedRoute({ children, allowedRole }: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  // Evita "piscar" a tela de login enquanto o Firebase ainda resolve a sessão.
  if (loading) return <LoadingScreen />;

  if (!user) {
    return <Navigate to={ROUTES.login} replace />;
  }

  if (allowedRole && user.role !== allowedRole) {
    // Usuário autenticado, mas tentando acessar uma área que não é a sua.
    const fallback = user.role === 'admin' ? ROUTES.admin : ROUTES.client;
    return <Navigate to={fallback} replace />;
  }

  return <>{children}</>;
}
