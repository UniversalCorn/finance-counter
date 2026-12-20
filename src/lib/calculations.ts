import type { CounterSnapshot, FinancialRow } from '../types';
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const addCalendarDays = (timestamp: number, days: number) => { const date = new Date(timestamp); date.setDate(date.getDate() + days); return date.getTime(); };
export function calculateCounter(rows: FinancialRow[], currentTime: number): CounterSnapshot {
  if (!rows.length) return { income: 0, earningsThisWeek: 0, earningsPerSecond: 0, progress: 0, rowIndex: null, periodStart: null, periodEnd: null, isBeforeFirst: false, isAfterLast: false };
  if (currentTime < rows[0].dateMs) return { income: 0, earningsThisWeek: 0, earningsPerSecond: 0, progress: 0, rowIndex: null, periodStart: rows[0].dateMs, periodEnd: rows[0].dateMs, isBeforeFirst: true, isAfterLast: false };
  const last = rows[rows.length - 1]; const finalEnd = addCalendarDays(last.dateMs, 7);
  if (currentTime >= finalEnd) return { income: last.income, earningsThisWeek: last.accrual, earningsPerSecond: 0, progress: 1, rowIndex: rows.length - 1, periodStart: last.dateMs, periodEnd: finalEnd, isBeforeFirst: false, isAfterLast: true };
  let index = rows.findIndex((row, i) => currentTime >= row.dateMs && currentTime < (rows[i + 1]?.dateMs ?? finalEnd)); if (index < 0) index = rows.length - 1;
  const row = rows[index]; const periodEnd = rows[index + 1]?.dateMs ?? finalEnd; const progress = clamp((currentTime - row.dateMs) / (periodEnd - row.dateMs), 0, 1);
  const previousIncome = index === 0 ? 0 : rows[index - 1].income; const earningsThisWeek = row.accrual * progress;
  return { income: previousIncome + earningsThisWeek, earningsThisWeek, earningsPerSecond: row.accrual / ((periodEnd - row.dateMs) / 1000), progress, rowIndex: index, periodStart: row.dateMs, periodEnd, isBeforeFirst: false, isAfterLast: false };
}
export function formatMoney(value: number, symbol = '$'): string { const safe = Number.isFinite(value) ? value : 0; const [whole, fraction] = Math.abs(safe).toFixed(6).split('.'); return `${safe < 0 ? '-' : ''}${symbol}${Number(whole).toLocaleString('en-US')}.${fraction}`; }
export function formatRate(rate: number): string { return `${(rate * 100).toFixed(2)}%`; }
export function formatDate(ms: number | null): string { return ms === null ? '—' : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(ms); }
