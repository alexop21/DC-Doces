/**
 * contexts/CartContext.tsx
 * Estado do carrinho de compras (Área do Cliente). Guarda só { productId, quantity };
 * preço, estoque e limites vêm do cardápio em cache (ver utils/cart.ts) e o checkout
 * revalida tudo no Firestore. Fica em memória: vale enquanto o app estiver aberto.
 */
import { createContext, useCallback, useContext, useMemo, useState, ReactNode } from 'react';
import { CheckoutResult } from '../services/orderService';
import { CartLine } from '../utils/cart';

interface CartContextValue {
  lines: CartLine[];
  add: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;

  drawerOpen: boolean;
  setDrawerOpen: (open: boolean) => void;

  /** Comprovante do último checkout (abre o modal com o código do pedido). */
  receipt: CheckoutResult | null;
  setReceipt: (receipt: CheckoutResult | null) => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [receipt, setReceipt] = useState<CheckoutResult | null>(null);

  const add = useCallback((productId: string) => {
    setLines((current) =>
      current.some((l) => l.productId === productId)
        ? current.map((l) => (l.productId === productId ? { ...l, quantity: l.quantity + 1 } : l))
        : [...current, { productId, quantity: 1 }]
    );
  }, []);

  const setQuantity = useCallback((productId: string, quantity: number) => {
    setLines((current) =>
      quantity <= 0
        ? current.filter((l) => l.productId !== productId)
        : current.map((l) => (l.productId === productId ? { ...l, quantity } : l))
    );
  }, []);

  const remove = useCallback((productId: string) => {
    setLines((current) => current.filter((l) => l.productId !== productId));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo(
    () => ({ lines, add, setQuantity, remove, clear, drawerOpen, setDrawerOpen, receipt, setReceipt }),
    [lines, add, setQuantity, remove, clear, drawerOpen, receipt]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) throw new Error('useCart deve ser usado dentro de <CartProvider>.');
  return context;
}
