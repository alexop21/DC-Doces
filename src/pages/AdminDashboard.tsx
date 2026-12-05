/**
 * pages/AdminDashboard.tsx
 * Admin 1/6 — Dashboard: métricas do mês, ranking de clientes (com avatar) e
 * painel de inadimplência com ABATIMENTO PARCIAL (0 < valor <= saldo devedor).
 * Dados lidos uma vez (cache); "Atualizar dados" relê pedidos do mês e clientes.
 */
import { useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useStoreSettings } from '../contexts/StoreContext';
import { useClients, useMonthOrders } from '../hooks/useAdminData';
import { abateClientDebt, AbatementFailure } from '../services/orderService';
import { dataCache } from '../services/cache';
import { User } from '../types';
import { getDebtStatus, roundMoney, toCents } from '../utils/business';
import { formatCurrency, formatMonthYear } from '../utils/format';
import { computeMonthStats, rankClients } from '../utils/metrics';
import { PageBody, PageHeader } from '../components/PageHeader';
import { AlertMessage } from '../components/AlertMessage';
import { Avatar } from '../components/Avatar';
import { RefreshButton } from '../components/RefreshButton';
import { DebtorRow } from '../components/admin/DebtorRow';
import { Card, Empty, ListCard, Medal, RankRow, SectionTitle, Stat, Stats, SuccessBox } from '../components/admin/ui';

const MEDALS = ['#C79A4B', '#9AA0A6', '#B08D57'];

function describeAbatementError(error: unknown): string {
  if (error instanceof AbatementFailure) {
    if (error.code === 'exceeds-debt') return 'O valor ultrapassa o saldo devedor atual do cliente. Atualize os dados e tente de novo.';
    if (error.code === 'invalid-amount') return 'Informe um valor maior que zero.';
    return 'Cliente não encontrado.';
  }
  return 'Não foi possível registrar o abatimento. Tente novamente.';
}

export function AdminDashboard() {
  const { user } = useAuth();
  const { defaultCreditLimit } = useStoreSettings();
  const now = useMemo(() => new Date(), []);
  const orders = useMonthOrders(now);
  const clients = useClients();

  const [savingId, setSavingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const stats = useMemo(() => computeMonthStats(orders.data), [orders.data]);
  const ranking = useMemo(() => rankClients(orders.data, 5), [orders.data]);
  const clientsById = useMemo(() => new Map(clients.data.map((c) => [c.uid, c])), [clients.data]);
  const blockedCount = clients.data.filter((c) => getDebtStatus(c) === 'blocked').length;
  const debtors = useMemo(
    // Todo cliente com saldo em aberto (ou bloqueado), do maior para o menor saldo.
    () => clients.data.filter((c) => c.currentDebt > 0 || c.isBlocked).sort((a, b) => b.currentDebt - a.currentDebt),
    [clients.data]
  );

  const handleAbate = async (client: User, amount: number): Promise<boolean> => {
    const newDebt = roundMoney(client.currentDebt - amount);
    const unblocks = client.isBlocked && toCents(newDebt) < toCents(client.creditLimit);

    const confirmed = window.confirm(
      `Registrar o pagamento de ${formatCurrency(amount)} de ${client.name}?\n\n` +
        `Saldo: ${formatCurrency(client.currentDebt)} → ${formatCurrency(newDebt)}` +
        (unblocks ? '\nO cliente será desbloqueado.' : '')
    );
    if (!confirmed) return false;

    setActionError(null);
    setNotice(null);
    setSavingId(client.uid);
    try {
      const result = await abateClientDebt(client.uid, amount);
      setNotice(
        `${client.name}: abatimento de ${formatCurrency(amount)} registrado. Novo saldo: ${formatCurrency(result.newDebt)}.` +
          (result.unblocked ? ' Cliente desbloqueado.' : '') +
          (result.settledOrders > 0 ? ` ${result.settledOrders} pedido(s) quitado(s).` : '')
      );
      // Mutação do próprio admin: invalida só o que mudou (telas abertas relêem agora).
      dataCache.invalidate('clients');
      dataCache.invalidate('orders:');
      return true;
    } catch (error) {
      setActionError(describeAbatementError(error));
      if (error instanceof AbatementFailure && error.code === 'exceeds-debt') dataCache.invalidate('clients');
      return false;
    } finally {
      setSavingId(null);
    }
  };

  const loadError = orders.error ?? clients.error;

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={`Visão geral de ${formatMonthYear(now)}`}
        action={
          <RefreshButton
            updatedAt={orders.updatedAt}
            busy={orders.refreshing || clients.refreshing}
            onRefresh={() => Promise.all([orders.refresh(), clients.refresh()])}
          />
        }
      />

      <PageBody>
        {loadError && <AlertMessage>{loadError}</AlertMessage>}
        {actionError && <AlertMessage>{actionError}</AlertMessage>}
        {notice && <SuccessBox role="status">{notice}</SuccessBox>}

        <Stats>
          <Stat hero label="Lucro do mês" value={formatCurrency(stats.revenue)} hint="receita de pedidos pagos" />
          <Stat label="Pedidos concluídos" value={stats.completedOrders} />
          <Stat label="Produtos vendidos" value={stats.unitsSold} />
          <Stat label="Clientes bloqueados" value={blockedCount} danger={blockedCount > 0} />
        </Stats>

        <SectionTitle>
          <h3>🏆 Ranking de clientes</h3>
          <span>pedidos concluídos e pagos no mês</span>
        </SectionTitle>
        <ListCard>
          {orders.loading ? (
            <Empty role="status">Carregando…</Empty>
          ) : ranking.length === 0 ? (
            <Empty>Nenhum pedido concluído neste mês ainda.</Empty>
          ) : (
            ranking.map((client, index) => (
              <RankRow key={client.clientId}>
                <Medal $bg={MEDALS[index] ?? '#F3D2DA'} $fg={index >= MEDALS.length ? '#B84463' : undefined}>
                  {index + 1}
                </Medal>
                <Avatar name={client.name} photoURL={clientsById.get(client.clientId)?.photoURL} size={34} />
                <div className="ri">
                  <h5>{client.name}</h5>
                  <p>
                    {client.orders} {client.orders === 1 ? 'pedido' : 'pedidos'}
                  </p>
                </div>
                <div className="rv">{formatCurrency(client.spent)}</div>
              </RankRow>
            ))
          )}
        </ListCard>

        <SectionTitle>
          <h3>🔒 Painel de inadimplência</h3>
          <span>
            {debtors.length} {debtors.length === 1 ? 'cliente devendo' : 'clientes devendo'} · limite padrão {formatCurrency(defaultCreditLimit)}
          </span>
        </SectionTitle>
        {clients.loading ? (
          <Empty role="status">Carregando…</Empty>
        ) : debtors.length === 0 ? (
          <Card>
            <Empty>
              <div className="icon" aria-hidden="true">
                ✅
              </div>
              Nenhum cliente com saldo em aberto.
            </Empty>
          </Card>
        ) : (
          debtors.map((client) => (
            <DebtorRow
              key={client.uid}
              client={client}
              disabled={savingId !== null}
              saving={savingId === client.uid}
              onAbate={handleAbate}
            />
          ))
        )}

        <p style={{ fontSize: 11.5, opacity: 0.6, marginTop: 24 }}>Logado como {user?.email}</p>
      </PageBody>
    </>
  );
}
