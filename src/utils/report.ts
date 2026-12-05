/**
 * utils/report.ts
 * Exportação do Relatório mensal em CSV (abre direto no Excel pt-BR: separador ";").
 */
import { User } from '../types';
import { DebtStatus, getDebtStatus } from './business';
import { MonthStats } from './metrics';

export const DEBTOR_LABELS: Record<DebtStatus, string> = {
  blocked: 'bloqueado',
  near: 'próximo do limite',
  ok: 'em aberto',
};

/**
 * Escapa um campo CSV. Nomes vêm de cadastros de clientes (texto livre), então
 * valores que começam com = + - @ ganham um apóstrofo para o Excel não
 * executá-los como fórmula (CSV injection).
 */
export function csvField(value: string | number): string {
  let text = String(value);
  if (/^[=+\-@\t\r]/.test(text) && typeof value === 'string') text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}

const money = (n: number) => n.toFixed(2).replace('.', ',');

export function buildReportCsv(monthLabel: string, stats: MonthStats, debtors: User[]): string {
  const totalOpen = debtors.reduce((sum, d) => sum + d.currentDebt, 0);

  const rows: (string | number)[][] = [
    ['DC Doces - Fechamento', monthLabel],
    [],
    ['Produtos vendidos (unidades)', stats.unitsSold],
    ['Total arrecadado (R$)', money(stats.revenue)],
    ['Pedidos realizados', stats.totalOrders],
    ['Pedidos concluídos', stats.completedOrders],
    ['Clientes devedores', debtors.length],
    ['Total em aberto (R$)', money(totalOpen)],
    [],
    ['Devedores (posição atual)', 'Situação', 'Saldo (R$)'],
    ...debtors.map((d) => [d.name, DEBTOR_LABELS[getDebtStatus(d)], money(d.currentDebt)]),
  ];

  return rows.map((row) => row.map(csvField).join(';')).join('\r\n');
}

/** Dispara o download no navegador (BOM para acentos corretos no Excel). */
export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
