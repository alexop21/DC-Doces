/**
 * components/AppShell.tsx
 * Estrutura compartilhada das áreas logadas, replicando o protótipo:
 *  - desktop: menu lateral (plum) à esquerda;
 *  - mobile:  barra de navegação fixa na parte inferior (rolável se houver muitos itens).
 * As páginas renderizam em <Outlet />. Cliente e Admin só mudam os itens do menu.
 */
import styled from 'styled-components';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Avatar } from './Avatar';

const Shell = styled.div`
  display: flex;
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.paper};

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    flex-direction: column;
  }
`;

const Nav = styled.nav`
  width: 220px;
  flex-shrink: 0;
  background: ${({ theme }) => theme.colors.plum};
  color: #fff;
  padding: 22px 14px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  position: sticky;
  top: 0;
  height: 100vh;

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    position: fixed;
    top: auto;
    bottom: 0;
    left: 0;
    right: 0;
    z-index: 20;
    width: 100%;
    height: auto;
    flex-direction: row;
    justify-content: space-around;
    overflow-x: auto;
    gap: 0;
    padding: 8px 6px;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
  }
`;

const NavHead = styled.div`
  padding: 0 10px 18px;

  > div:first-child > div {
    box-shadow: 0 0 0 2px rgba(255, 255, 255, 0.35);
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    display: none;
  }
`;

const RoleTag = styled.div`
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 1.5px;
  color: ${({ theme }) => theme.colors.goldLight};
  opacity: 0.85;
`;

const Who = styled.div`
  font-family: ${({ theme }) => theme.fonts.display};
  font-size: 17px;
  margin-top: 4px;
  overflow-wrap: anywhere;
`;

const itemStyles = `
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 12px;
  color: #f2e6ec;
  background: transparent;
  border: none;
  font-family: inherit;
  font-size: 13.5px;
  font-weight: 600;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
`;

const NavItem = styled(NavLink)`
  ${itemStyles}

  &:hover {
    background: rgba(255, 255, 255, 0.07);
  }

  &.active {
    background: rgba(255, 255, 255, 0.14);
    color: #fff;
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    flex-direction: column;
    gap: 4px;
    font-size: 10px;
    padding: 8px 6px;
    border-radius: 10px;
    min-width: 58px;
    text-align: center;
  }
`;

const LogoutButton = styled.button`
  ${itemStyles}
  margin-top: auto;

  &:hover {
    background: rgba(255, 255, 255, 0.07);
  }

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    margin-top: 0;
    flex-direction: column;
    gap: 4px;
    font-size: 10px;
    padding: 8px 6px;
    border-radius: 10px;
    min-width: 58px;
    text-align: center;
  }
`;

const Main = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  background: ${({ theme }) => theme.colors.paper};

  @media (max-width: ${({ theme }) => theme.breakpoints.nav}) {
    padding-bottom: 76px; /* espaço para a barra inferior */
  }
`;

export interface NavEntry {
  to: string;
  icon: string;
  label: string;
  /** Casa só a rota exata (use na rota raiz da área). */
  end?: boolean;
}

interface AppShellProps {
  roleTag: string;
  /** Texto de destaque no topo do menu (nome do cliente / da loja). */
  who: string;
  ariaLabel: string;
  items: NavEntry[];
}

export function AppShell({ roleTag, who, ariaLabel, items }: AppShellProps) {
  const { user, logout } = useAuth();

  return (
    <Shell>
      <Nav aria-label={ariaLabel}>
        <NavHead>
          <div style={{ marginBottom: 10 }}>
            <Avatar
              name={user?.name ?? ''}
              photoURL={user?.photoURL}
              size={44}
              tone={user?.role === 'admin' ? 'admin' : 'client'}
              fallbackText={user?.role === 'admin' ? 'DC' : undefined}
            />
          </div>
          <RoleTag>{roleTag}</RoleTag>
          <Who>{who}</Who>
        </NavHead>

        {items.map((item) => (
          <NavItem key={item.to} to={item.to} end={item.end}>
            <span aria-hidden="true">{item.icon}</span>
            <span>{item.label}</span>
          </NavItem>
        ))}

        <LogoutButton type="button" onClick={logout}>
          <span aria-hidden="true">🚪</span>
          <span>Sair</span>
        </LogoutButton>
      </Nav>

      <Main>
        <Outlet />
      </Main>
    </Shell>
  );
}
