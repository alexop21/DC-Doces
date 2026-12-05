/**
 * hooks/useClientOrders.ts
 * Pedidos do cliente logado: lidos uma vez e guardados no cache.
 * O status só muda na tela com "Atualizar dados" ou ao reabrir após o TTL.
 */
import { useCachedQuery } from './useCachedQuery';
import { fetchClientOrders } from '../services/orderService';
import { Order } from '../types';

const EMPTY: Order[] = [];

export function useClientOrders(clientId: string | undefined) {
  const { data, ...rest } = useCachedQuery(
    clientId ? `orders:client:${clientId}` : null,
    () => fetchClientOrders(clientId as string),
    EMPTY,
    'Não foi possível carregar seus pedidos. Tente novamente em instantes.'
  );
  return { orders: data, ...rest };
}
