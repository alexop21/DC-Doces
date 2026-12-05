/**
 * components/admin/AdminLayout.tsx
 * Menu da Área do Administrador (6 páginas) sobre o AppShell compartilhado.
 */
import { AppShell, NavEntry } from '../AppShell';
import { useStoreSettings } from '../../contexts/StoreContext';
import { ROUTES } from '../../routes/routePaths';

const ITEMS: NavEntry[] = [
  { to: ROUTES.admin, icon: '📊', label: 'Dashboard', end: true },
  { to: ROUTES.adminMenu, icon: '🧁', label: 'Cardápio' },
  { to: ROUTES.adminOrders, icon: '🎟️', label: 'Pedidos' },
  { to: ROUTES.adminNotes, icon: '🗒️', label: 'Anotações' },
  { to: ROUTES.adminReport, icon: '📈', label: 'Relatório' },
  { to: ROUTES.adminSettings, icon: '⚙️', label: 'Configurações' },
];

export function AdminLayout() {
  const { storeName } = useStoreSettings();
  return <AppShell roleTag="Área administrativa" who={storeName} ariaLabel="Navegação da área administrativa" items={ITEMS} />;
}
