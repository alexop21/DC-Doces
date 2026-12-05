/**
 * pages/AdminReportPage.tsx
 * Admin 5/6 — Relatório mensal: resumo do fechamento (pedidos do mês escolhido)
 * e lista de devedores (posição atual de `users`), com exportação em CSV.
 */
import { useMemo, useState } from 'react';
import styled from 'styled-components';
import { useClients, useMonthOrders } from '../hooks/useAdminData';
import { getDebtStatus } from '../utils/business';
import { formatCurrency, formatMonthYear } from '../utils/format';
import { computeMonthStats } from '../utils/metrics';
import { buildReportCsv, DEBTOR_LABELS, downloadCsv } from '../utils/report';
import { PageBody, PageHeader } from '../components/PageHeader';
import { AlertMessage } from '../components/AlertMessage';
import { RefreshButton } from '../components/RefreshButton';
import { Button, Card, Empty, ListCard, RankRow, SectionTitle } from '../components/admin/ui';

const ReportCard = styled(Card)`
  overflow: hidden;
`;

const Head = styled.div`
  background: ${({ theme }) => theme.colors.plum};
  color: #fff;
  padding: 20px 22px;

  .p {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 1.2px;
    color: ${({ theme }) => theme.colors.goldLight};
    opacity: 0.8;
  }

  h3 {
    font-family: ${({ theme }) => theme.fonts.display};
    margin: 6px 0 0;
    font-size: 20px;
  }
`;

const Body = styled.div`
  padding: 20px 22px;
`;

const Line = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding: 9px 0;
  border-bottom: 1px dashed ${({ theme }) => theme.colors.line};
  font-size: 13px;

  &:last-child {
    border-bottom: none;
  }
`;

const MonthPicker = styled.input`
  border: 1px solid ${({ theme }) => theme.colors.line};
  border-radius: 10px;
  padding: 7px 10px;
  font-family: inherit;
  font-size: 12.5px;
  background: ${({ theme }) => theme.colors.paper};
  color: ${({ theme }) => theme.colors.ink};
`;

function currentMonthValue(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export function AdminReportPage() {
  const [monthValue, setMonthValue] = useState(currentMonthValue);

  const reference = useMemo(() => {
    const [year, month] = monthValue.split('-').map(Number);
    return new Date(year, (month || 1) - 1, 1);
  }, [monthValue]);

  const orders = useMonthOrders(reference);
  const clients = useClients();

  const stats = useMemo(() => computeMonthStats(orders.data), [orders.data]);
  const debtors = useMemo(
    () => clients.data.filter((c) => c.currentDebt > 0).sort((a, b) => b.currentDebt - a.currentDebt),
    [clients.data]
  );
  const totalOpen = debtors.reduce((sum, d) => sum + d.currentDebt, 0);
  const monthLabel = formatMonthYear(reference);

  const handleExport = () => {
    downloadCsv(`fechamento-dc-doces-${monthValue}.csv`, buildReportCsv(monthLabel, stats, debtors));
  };

  const loadError = orders.error ?? clients.error;

  return (
    <>
      <PageHeader
        title="Relatório mensal"
        subtitle="Fechamento do período"
        action={
          <>
            <RefreshButton
              updatedAt={orders.updatedAt}
              busy={orders.refreshing || clients.refreshing}
              onRefresh={() => Promise.all([orders.refresh(), clients.refresh()])}
            />
            <MonthPicker
              type="month"
              aria-label="Mês do relatório"
              value={monthValue}
              max={currentMonthValue()}
              onChange={(e) => e.target.value && setMonthValue(e.target.value)}
            />
            <Button $variant="dark" onClick={handleExport} disabled={orders.loading || clients.loading}>
              Exportar CSV
            </Button>
          </>
        }
      />

      <PageBody>
        {loadError && <AlertMessage>{loadError}</AlertMessage>}

        <ReportCard>
          <Head>
            <div className="p">Fechamento · {monthLabel}</div>
            <h3>Resumo do mês</h3>
          </Head>
          <Body>
            <Line>
              <span>Produtos vendidos</span>
              <b>{stats.unitsSold} unidades</b>
            </Line>
            <Line>
              <span>Total arrecadado</span>
              <b>{formatCurrency(stats.revenue)}</b>
            </Line>
            <Line>
              <span>Pedidos realizados</span>
              <b>{stats.totalOrders}</b>
            </Line>
            <Line>
              <span>Clientes devedores</span>
              <b>{debtors.length}</b>
            </Line>
            <Line>
              <span>Total em aberto (dívidas)</span>
              <b style={{ color: '#C1443B' }}>{formatCurrency(totalOpen)}</b>
            </Line>
          </Body>
        </ReportCard>

        <SectionTitle>
          <h3>Lista de devedores no fechamento</h3>
          <span>posição atual</span>
        </SectionTitle>
        <ListCard>
          {clients.loading ? (
            <Empty role="status">Carregando…</Empty>
          ) : debtors.length === 0 ? (
            <Empty>Nenhum cliente com saldo em aberto.</Empty>
          ) : (
            debtors.map((client) => {
              const status = getDebtStatus(client);
              return (
                <RankRow key={client.uid}>
                  <div className="ri">
                    <h5>{client.name}</h5>
                    <p>{DEBTOR_LABELS[status]}</p>
                  </div>
                  <div className="rv" style={{ color: status === 'blocked' ? '#C1443B' : status === 'near' ? '#C98A2E' : undefined }}>
                    {formatCurrency(client.currentDebt)}
                  </div>
                </RankRow>
              );
            })
          )}
        </ListCard>
      </PageBody>
    </>
  );
}
