/**
 * utils/metrics.ts
 * Métricas do Dashboard e do Relatório mensal, calculadas a partir dos
 * pedidos do período (sem Firebase — funções puras).
 *
 * Definições:
 *  - Pedido concluído / produto vendido: status entregue, naopago ou pago.
 *  - Lucro do mês / total arrecadado: soma dos pedidos efetivamente PAGOS.
 *    (o sistema não registra custo, então "lucro" = receita recebida).
 *  - Ranking: pedidos concluídos/pagos do mês, por valor gasto (e nº de pedidos).
 */
import { Order } from '../types';
import { COMPLETED_STATUSES, roundMoney } from './business';

/** Unidades de um pedido: usa as linhas; pedidos antigos (só texto) usam o resumo. */
export function orderUnits(order: Pick<Order, 'items' | 'itemsSummary'>): number {
  return order.items.length > 0
    ? order.items.reduce((sum, item) => sum + item.quantity, 0)
    : countUnits(order.itemsSummary);
}

/** "2× Brigadeiro, 1× Torta de Limão" -> 3. Sem prefixo "N×" conta 1 por item. */
export function countUnits(items: string): number {
  return items
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean)
    .reduce((sum, part) => {
      const match = part.match(/^(\d+)\s*[×x]/i);
      return sum + (match ? Number(match[1]) : 1);
    }, 0);
}

export interface MonthStats {
  revenue: number;
  completedOrders: number;
  unitsSold: number;
  totalOrders: number;
}

export function computeMonthStats(orders: Order[]): MonthStats {
  const completed = orders.filter((o) => COMPLETED_STATUSES.includes(o.status));

  return {
    revenue: roundMoney(orders.filter((o) => o.status === 'pago').reduce((s, o) => s + o.value, 0)),
    completedOrders: completed.length,
    unitsSold: completed.reduce((s, o) => s + orderUnits(o), 0),
    totalOrders: orders.length,
  };
}

export interface RankedClient {
  clientId: string;
  name: string;
  orders: number;
  spent: number;
}

export function rankClients(orders: Order[], limit = 5): RankedClient[] {
  const byClient = new Map<string, RankedClient>();

  for (const order of orders.filter((o) => COMPLETED_STATUSES.includes(o.status))) {
    const entry = byClient.get(order.clientId) ?? {
      clientId: order.clientId,
      name: order.clientName,
      orders: 0,
      spent: 0,
    };
    entry.orders += 1;
    entry.spent = roundMoney(entry.spent + order.value);
    byClient.set(order.clientId, entry);
  }

  return [...byClient.values()].sort((a, b) => b.spent - a.spent || b.orders - a.orders).slice(0, limit);
}

/** [início do mês, início do mês seguinte) para o mês de `reference`. */
export function monthRange(reference: Date): { start: Date; end: Date } {
  return {
    start: new Date(reference.getFullYear(), reference.getMonth(), 1),
    end: new Date(reference.getFullYear(), reference.getMonth() + 1, 1),
  };
}
