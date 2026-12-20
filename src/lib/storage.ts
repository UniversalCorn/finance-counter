import { openDB } from 'idb';
const db = () => openDB('income-counter', 1, { upgrade(database) { database.createObjectStore('data'); } });

/** Remove datasets written by versions that persisted financial data. Preferences are preserved. */
export async function clearPersistedFinancialData() {
  try { await (await db()).clear('data'); } catch { /* IndexedDB may be unavailable; there is no in-memory fallback to clear. */ }
  for (const key of ['income-counter-dataset', 'income-counter-financial-data', 'income-counter-data']) localStorage.removeItem(key);
}

/** Clear the current in-memory dataset's legacy storage without touching display preferences. */
export async function clearFinancialData() { await clearPersistedFinancialData(); }
