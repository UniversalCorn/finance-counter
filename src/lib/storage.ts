import { createBackup, parseBackup } from './backup';
import type { FinancialDataset, FinancialInputRow } from '../types';

const KEY = 'income-counter:table';

async function legacyDatabase(): Promise<IDBDatabase | undefined> {
  if (!globalThis.indexedDB) return;
  if (indexedDB.databases && !(await indexedDB.databases()).some(db => db.name === 'income-counter')) return;
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('income-counter');
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function legacyData(clear = false): Promise<FinancialDataset | undefined> {
  const db = await legacyDatabase();
  if (!db) return;
  try {
    if (!db.objectStoreNames.contains('financial-data')) return;
    return await new Promise<FinancialDataset | undefined>((resolve, reject) => {
      const tx = db.transaction('financial-data', clear ? 'readwrite' : 'readonly');
      const store = tx.objectStore('financial-data');
      const request = clear ? store.delete('current') : store.get('current');
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export async function loadDataset(): Promise<FinancialDataset | undefined> {
  const saved = localStorage.getItem(KEY);
  if (saved !== null) return parseBackup(saved);
  const legacy = await legacyData();
  const newer = localStorage.getItem(KEY);
  if (newer !== null) return parseBackup(newer);
  if (!legacy) return;
  const migrated = parseBackup(createBackup(legacy));
  await saveDataset(migrated);
  return migrated;
}

export async function saveDataset(dataset: FinancialDataset): Promise<void> {
  if (!dataset.rows.length) return clearFinancialData();
  const serialized = createBackup(dataset);
  parseBackup(serialized);
  localStorage.setItem(KEY, serialized);
}

export async function clearFinancialData(): Promise<void> {
  await legacyData(true);
  localStorage.removeItem(KEY);
}

export function inputRows(dataset: FinancialDataset): FinancialInputRow[] { return dataset.rows.map(({ date, withdraw, deposit, rate }) => ({ date, withdraw, deposit, rate })); }
