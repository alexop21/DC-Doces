/**
 * pages/ClientOrdersPage.tsx
 * Página 2 da Área do Cliente — "Meus pedidos".
 * Lista as reservas do cliente (coleção `orders`, filtro por clientId), lidas uma
 * vez e guardadas no cache: ticket, itens, data, valor e chip de status.
 * Para ver uma mudança de status feita pela confeitaria, use "Atualizar dados".
 */
import styled from 'styled-components';
import { useAuth } from '../contexts/AuthContext';
import { useClientOrders } from '../hooks/useClientOrders';
import { formatCurrency, formatOrderDate } from '../utils/format';
import { PageBody, PageHeader } from '../components/PageHeader';
import { StatusChip } from '../components/StatusChip';
import { AlertMessage } from '../components/AlertMessage';
import { RefreshButton } from '../components/RefreshButton';

const Row = styled.article`
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px;
  border: 1px solid ${({ theme }) => theme.colors.line};
  border-radius: 14px;
  margin-bottom: 10px;
  background: ${({ theme }) => theme.colors.paper};
  flex-wrap: wrap;
`;

const Ticket = styled.span`
  font-family: ${({ theme }) => theme.fonts.mono};
  font-weight: 700;
  font-size: 12px;
  color: ${({ theme }) => theme.colors.plum};
  background: ${({ theme }) => theme.colors.goldLight};
  border: 1px dashed ${({ theme }) => theme.colors.gold};
  padding: 3px 9px;
  border-radius: 6px;
  letter-spacing: 0.5px;
`;

const Info = styled.div`
  flex: 1;
  min-width: 150px;

  h5 {
    margin: 0 0 3px;
    font-size: 13.5px;
    font-family: ${({ theme }) => theme.fonts.display};
  }

  p {
    margin: 0;
    font-size: 11.5px;
    color: ${({ theme }) => theme.colors.muted};
  }
`;

const Empty = styled.div`
  text-align: center;
  padding: 40px 20px;
  color: ${({ theme }) => theme.colors.muted};

  .icon {
    font-size: 34px;
    margin-bottom: 8px;
  }
`;

export function ClientOrdersPage() {
  const { user } = useAuth();
  const { orders, loading, refreshing, error, updatedAt, refresh } = useClientOrders(user?.uid);

  return (
    <>
      <PageHeader
        title="Meus pedidos"
        subtitle="Acompanhe o status de cada reserva"
        action={<RefreshButton updatedAt={updatedAt} busy={refreshing} onRefresh={refresh} />}
      />

      <PageBody>
        {error && <AlertMessage>{error}</AlertMessage>}

        {loading ? (
          <Empty role="status">Carregando pedidos…</Empty>
        ) : orders.length === 0 && !error ? (
          <Empty>
            <div className="icon" aria-hidden="true">
              🎟️
            </div>
            Você ainda não fez nenhuma reserva.
          </Empty>
        ) : (
          orders.map((order) => (
            <Row key={order.id}>
              <Ticket>{order.id}</Ticket>
              <Info>
                <h5>{order.itemsSummary}</h5>
                <p>
                  {formatOrderDate(order.createdAt)} · {formatCurrency(order.value)}
                </p>
              </Info>
              <StatusChip status={order.status} />
            </Row>
          ))
        )}
      </PageBody>
    </>
  );
}
