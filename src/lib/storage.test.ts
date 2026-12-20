import { afterEach, expect, it, vi } from 'vitest';
import { recalculateRows } from './calculations';
import { clearFinancialData, loadDataset, saveDataset } from './storage';

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

it('restores inputs and preferences without persisting derived values', async () => {
  vi.stubGlobal('indexedDB', undefined);
  const input = { date: '2026-07-12', deposit: 125, withdraw: 0, rate: .02 };
  const dataset = { config: { currency: '£' }, rows: recalculateRows([input]) };
  await saveDataset(dataset);
  expect(JSON.parse(localStorage.getItem('income-counter:table')!).rows).toEqual([input]);
  expect(await loadDataset()).toEqual(dataset);
  await clearFinancialData();
  expect(await loadDataset()).toBeUndefined();
});
