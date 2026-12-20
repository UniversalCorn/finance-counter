import type { CounterSnapshot, FinancialInputRow, FinancialRow } from '../types';
const DAY = 86_400_000;
const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const addCalendarDays = (timestamp: number, days: number) => { const date = new Date(timestamp); date.setDate(date.getDate() + days); return date.getTime(); };
export function roundDecimal(value: number, places = 4): number { if (!Number.isFinite(value)) return 0; const factor = 10 ** places; return Number((Math.round((value + Number.EPSILON * Math.sign(value || 1)) * factor) / factor).toFixed(places)); }
export function localDateMs(date: string): number { const [year, month, day] = date.split('-').map(Number); return new Date(year, month - 1, day).getTime(); }
export function toDateInput(ms: number): string { const date = new Date(ms); const pad = (value: number) => String(value).padStart(2, '0'); return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`; }
export function recalculateRows(inputs: FinancialInputRow[]): FinancialRow[] {
  let previous: FinancialRow | undefined;
  return inputs.map((input, index) => {
    const withdraw = index === 0 ? 0 : input.withdraw;
    const accrual = previous ? roundDecimal(previous.balance * input.rate, 4) : roundDecimal(input.deposit * input.rate, 2);
    const balance = previous ? roundDecimal(previous.balance + accrual + input.deposit - withdraw, 4) : roundDecimal(input.deposit + accrual, 2);
    const income = previous ? roundDecimal(previous.income + accrual, 4) : roundDecimal(accrual, 2);
    const totalWithdraw = previous ? roundDecimal(previous.totalWithdraw + withdraw, 4) : 0;
    const totalDeposit = previous ? roundDecimal(previous.totalDeposit + input.deposit, 4) : input.deposit;
    const row: FinancialRow = { ...input, withdraw, week: index + 1, dateMs: localDateMs(input.date), accrual, balance, income, totalWithdraw, totalDeposit, saldo: roundDecimal(totalWithdraw - totalDeposit, 4), roi: totalDeposit === 0 ? 0 : roundDecimal(totalWithdraw / totalDeposit, 4), yield: totalDeposit === 0 ? 0 : roundDecimal(income / totalDeposit, 4) };
    previous = row; return row;
  });
}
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
export function formatMoney(value: number, symbol = '$', decimals: 3 | 6 = 6): string {
  const safe = Number.isFinite(value) ? value : 0;
  const [whole, fraction] = Math.abs(safe).toFixed(decimals).split('.');
  return (safe < 0 ? '-' : '') + symbol + Number(whole).toLocaleString('en-US') + '.' + fraction;
}
export function formatRate(rate: number): string { return `${(rate * 100).toFixed(2)}%`; }
export function formatDate(ms: number | null): string { return ms === null ? '—' : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(ms); }
