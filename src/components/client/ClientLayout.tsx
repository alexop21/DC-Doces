/**
 * components/client/ClientLayout.tsx
 * Menu da Área do Cliente (3 páginas) sobre o AppShell compartilhado, mais o
 * carrinho (botão flutuante, drawer e comprovante), que sobrevive à troca de página.
 */
import { AppShell, NavEntry } from '../AppShell';
import { CartProvider, useCart } from '../../contexts/CartContext';
import { useAuth } from '../../contexts/AuthContext';
import { ROUTES } from '../../routes/routePaths';
import { CartButton, CartDrawer } from './CartDrawer';
import { OrderReceiptModal } from './OrderReceiptModal';

const ITEMS: NavEntry[] = [
  { to: ROUTES.client, icon: '🏠', label: 'Cardápio', end: true },
  { to: ROUTES.clientOrders, icon: '🎟️', label: 'Meus pedidos' },
  { to: ROUTES.clientSettings, icon: '⚙️', label: 'Configurações' },
];

function ClientShell() {
  const { user } = useAuth();
  const { drawerOpen } = useCart();

  return (
    <>
      <AppShell roleTag="Área do cliente" who={user?.name ?? ''} ariaLabel="Navegação da área do cliente" items={ITEMS} />
      <CartButton />
      {drawerOpen && <CartDrawer />}
      <OrderReceiptModal />
    </>
  );
}

export function ClientLayout() {
  return (
    <CartProvider>
      <ClientShell />
    </CartProvider>
  );
}
