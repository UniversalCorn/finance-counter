import { describe, expect, it } from 'vitest';
import { calculateCounter, formatMoney, recalculateRows } from './calculations';

it('rolls into the next dated period at midnight without resetting income', () => {
  const rows = recalculateRows([
    { date: '2026-12-28', withdraw: 0, deposit: 1000, rate: .01 },
    { date: '2027-01-05', withdraw: 0, deposit: 0, rate: .01 },
  ]);
  const nextStart = rows[1].dateMs;

  expect(calculateCounter(rows, nextStart - 1)).toMatchObject({
    rowIndex: 0, periodEnd: nextStart, isAfterLast: false,
  });
  expect(calculateCounter(rows, nextStart)).toMatchObject({
    rowIndex: 1, progress: 0, income: rows[0].income, isAfterLast: false,
  });
  const finalEnd = new Date(2027, 0, 12).getTime();
  expect(calculateCounter(rows, finalEnd - 1).isAfterLast).toBe(false);
  expect(calculateCounter(rows, finalEnd)).toMatchObject({
    income: rows[1].income, isAfterLast: true,
  });
});

it('rounds table amounts to three decimals and keeps six by default', () => {
  expect(formatMoney(1234.5678, '$', 3)).toBe('$1,234.568');
  expect(formatMoney(-2, '$', 3)).toBe('-$2.000');
  expect(formatMoney(1234.5678)).toBe('$1,234.567800');
});
describe('financial calculation engine', () => { it('generates weekly dates and applies first-week semantics', () => { const rows = recalculateRows([{ date: '2026-01-05', withdraw: 40, deposit: 1000, rate: .005 }, { date: '2026-01-12', withdraw: 10, deposit: 100, rate: .005 }]); expect(rows[0].week).toBe(1); expect(rows[0].withdraw).toBe(0); expect(rows[0].accrual).toBe(5); expect(rows[0].balance).toBe(1005); expect(rows[1].date).toBe('2026-01-12'); expect(rows[1].accrual).toBe(5.025); expect(rows[1].balance).toBe(1100.025); }); it('recalculates historical edits through cumulative columns', () => { const base = [{ date: '2026-01-05', withdraw: 0, deposit: 1000, rate: .01 }, { date: '2026-01-12', withdraw: 0, deposit: 0, rate: .01 }, { date: '2026-01-19', withdraw: 0, deposit: 0, rate: .01 }]; const first = recalculateRows(base); const changed = recalculateRows([{ ...base[0], deposit: 2000 }, ...base.slice(1)]); expect(changed[1].balance).toBeGreaterThan(first[1].balance); expect(changed[2].income).toBeGreaterThan(first[2].income); }); it('returns zero for division by zero and interpolates current week', () => { const rows = recalculateRows([{ date: '2026-01-05', withdraw: 0, deposit: 0, rate: .01 }, { date: '2026-01-12', withdraw: 0, deposit: 100, rate: .01 }]); expect(rows[0].roi).toBe(0); expect(rows[0].yield).toBe(0); expect(calculateCounter(rows, rows[1].dateMs + 3.5 * 86400000).progress).toBe(.5); }); });
