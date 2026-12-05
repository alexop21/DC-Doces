/**
 * pages/AdminOrdersPage.tsx
 * Admin 3/6 — Histórico de pedidos: tabela (leitura única + cache) com dropdown para
 * mudar o status. Marcar "Pago" abate a dívida do cliente (e pode desbloqueá-lo);
 * ver `updateOrderStatus` em services/orderService.ts.
 */
import { useState } from 'react';
import styled from 'styled-components';
import { useAllOrders } from '../hooks/useAdminData';
import { updateOrderStatus } from '../services/orderService';
import { Order, OrderStatus, User } from '../types';
import { dataCache } from '../services/cache';
import { RefreshButton } from '../components/RefreshButton';
import { ORDER_STATUSES, STATUS_LABELS } from '../utils/business';
import { formatCurrency, formatOrderDate } from '../utils/format';
import { PageBody, PageHeader } from '../components/PageHeader';
import { AlertMessage } from '../components/AlertMessage';
import { StatusChip } from '../components/StatusChip';
import { Card, Empty, Mono, SuccessBox, Ticket } from '../components/admin/ui';

const TableWrap = styled(Card)`
  overflow-x: auto;
  padding: 8px 6px;
`;

const Table = styled.table`
  width: 100%;
  border-collapse: collapse;
  min-width: 700px;

  th {
    text-align: left;
    font-size: 10.5px;
    text-transform: uppercase;
    letter-spacing: 0.6px;
    color: ${({ theme }) => theme.colors.muted};
    padding: 10px;
    border-bottom: 1px solid ${({ theme }) => theme.colors.line};
  }

  td {
    padding: 12px 10px;
    border-bottom: 1px solid ${({ theme }) => theme.colors.line};
    font-size: 13px;
    vertical-align: middle;
  }

  tr:last-child td {
    border-bottom: none;
  }

  select {
    border: 1px solid ${({ theme }) => theme.colors.line};
    border-radius: 8px;
    padding: 6px 8px;
    font-family: inherit;
    font-size: 12px;
    background: ${({ theme }) => theme.colors.paper};
    color: ${({ theme }) => theme.colors.ink};
  }
`;

const StatusCell = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

export function AdminOrdersPage() {
  const { data: orders, loading, refreshing, error, updatedAt, refresh } = useAllOrders();
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleChange(order: Order, status: OrderStatus) {
    if (status === order.status) return;
    setActionError(null);
    setNotice(null);
    setUpdatingId(order.id);
    try {
      const result = await updateOrderStatus(order.id, status);
      // Ajuste local: a linha muda sem reler os 200 pedidos...
      dataCache.patch<Order[]>('orders:all', (list) => list.map((o) => (o.id === order.id ? { ...o, status } : o)));
      // ...e o que depende do pedido/dívida (dashboard, relatório, clientes) relê quando for aberto.
      dataCache.invalidate('orders:month');

      if (result.debtAfter !== undefined && result.debtChange !== 0) {
        // O limite do cliente é atualizado na hora: o painel de inadimplência já mostra o saldo novo.
        dataCache.patch<User[]>('clients', (list) =>
          list.map((c) =>
            c.uid === result.clientId ? { ...c, currentDebt: result.debtAfter as number, isBlocked: Boolean(result.isBlocked) } : c
          )
        );
        const available = Math.max(0, (result.creditLimit ?? 0) - result.debtAfter);
        const paid = result.debtChange > 0;
        setNotice(
          `${order.clientName}: ${paid ? 'abatido' : 'estornado'} ${formatCurrency(Math.abs(result.debtChange))} do saldo ` +
            `(${formatCurrency(result.debtBefore ?? 0)} → ${formatCurrency(result.debtAfter)}). ` +
            `Limite disponível: ${formatCurrency(available)}.` +
            (result.unblocked ? ' Cliente desbloqueado.' : '') +
            (paid && Math.abs(result.debtChange) < order.value - 0.005
              ? ` (O restante, ${formatCurrency(order.value - result.debtChange)}, já tinha sido abatido antes.)`
              : '')
        );
      } else {
        dataCache.invalidate('clients');
      }
    } catch {
      setActionError(`Não foi possível atualizar o pedido ${order.id}. Tente novamente.`);
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Histórico de pedidos"
        subtitle="Atualize o status de cada reserva"
        action={<RefreshButton updatedAt={updatedAt} busy={refreshing} onRefresh={refresh} />}
      />

      <PageBody>
        {error && <AlertMessage>{error}</AlertMessage>}
        {actionError && <AlertMessage>{actionError}</AlertMessage>}
        {notice && <SuccessBox role="status">{notice}</SuccessBox>}

        {loading ? (
          <Empty role="status">Carregando pedidos…</Empty>
        ) : orders.length === 0 ? (
          <Card>
            <Empty>
              <div className="icon" aria-hidden="true">
                🎟️
              </div>
              Nenhuma reserva foi feita ainda.
            </Empty>
          </Card>
        ) : (
          <TableWrap>
            <Table>
              <thead>
                <tr>
                  <th>Pedido</th>
                  <th>Cliente</th>
                  <th>Itens</th>
                  <th>Valor</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <Ticket>{order.id}</Ticket>
                      <div style={{ fontSize: 10.5, opacity: 0.6, marginTop: 4 }}>{formatOrderDate(order.createdAt)}</div>
                    </td>
                    <td>{order.clientName}</td>
                    <td>{order.itemsSummary}</td>
                    <td>
                      <Mono>{formatCurrency(order.value)}</Mono>
                    </td>
                    <td>
                      <StatusCell>
                        <select
                          aria-label={`Status do pedido ${order.id}`}
                          value={order.status}
                          disabled={updatingId === order.id}
                          onChange={(e) => handleChange(order, e.target.value as OrderStatus)}
                        >
                          {ORDER_STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {STATUS_LABELS[status]}
                            </option>
                          ))}
                        </select>
                        <StatusChip status={order.status} />
                      </StatusCell>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </TableWrap>
        )}

        {orders.length >= 200 && <p style={{ fontSize: 11.5, opacity: 0.6 }}>Exibindo os 200 pedidos mais recentes.</p>}
      </PageBody>
    </>
  );
}
