/**
 * hooks/useAdminData.ts
 * Dados da Área do Administrador: leitura pontual + cache.
 */
import { useCachedQuery } from './useCachedQuery';
import { fetchAllOrders, fetchOrdersBetween } from '../services/orderService';
import { fetchClients } from '../services/userService';
import { fetchNotes } from '../services/noteService';
import { monthRange } from '../utils/metrics';
import { Note, Order, User } from '../types';

const EMPTY_ORDERS: Order[] = [];
const EMPTY_CLIENTS: User[] = [];
const EMPTY_NOTES: Note[] = [];

export const ALL_ORDERS_LIMIT = 200;

/** Histórico de pedidos (200 mais recentes). */
export function useAllOrders() {
  return useCachedQuery(
    'orders:all',
    () => fetchAllOrders(ALL_ORDERS_LIMIT),
    EMPTY_ORDERS,
    'Não foi possível carregar os pedidos. Tente novamente em instantes.'
  );
}

/** Pedidos do mês de `reference` (Dashboard e Relatório). */
export function useMonthOrders(reference: Date) {
  const { start, end } = monthRange(reference);
  const key = `orders:month:${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}`;

  return useCachedQuery(
    key,
    () => fetchOrdersBetween(start, end),
    EMPTY_ORDERS,
    'Não foi possível carregar os pedidos do mês. Tente novamente em instantes.'
  );
}

export function useClients() {
  return useCachedQuery('clients', fetchClients, EMPTY_CLIENTS, 'Não foi possível carregar os clientes. Tente novamente em instantes.');
}

export function useNotes() {
  return useCachedQuery('notes', fetchNotes, EMPTY_NOTES, 'Não foi possível carregar as anotações.');
}
