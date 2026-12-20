# Income Counter architecture

- `src/lib/parser.ts` owns XLSX worksheet detection, header mapping, date conversion, and validation. It requires cached numeric `accrual` and `Income` values so unsupported/missing formula results fail clearly.
- `src/lib/calculations.ts` contains pure timestamp-based calculations and formatting. It uses the spreadsheet's cumulative Income/accrual values and never adds deposits or withdrawals to earnings.
- `src/lib/storage.ts` clears legacy persisted financial data during startup migration; only display preferences remain persistent in localStorage.
- `src/App.tsx` owns the dashboard, drag/drop, rAF updates, fullscreen counter, and error state.

Financial data is held in memory only. Every application start requires explicit XLSX selection; no file dialog opens automatically and drag/drop is intentionally unsupported. Financial periods use the Date column at local midnight. Period ends use the next supplied date, or seven calendar days after the final row. Every animation frame recalculates from `Date.now()`, which makes browser sleep/inactivity safe. Keep all financial calculation helpers pure and add Vitest coverage for boundary conditions.
