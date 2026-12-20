# Income Counter architecture

- `src/lib/calculations.ts` owns pure financial row recalculation, timestamp interpolation, and formatting. It is the single source for both the table and dashboard.
- `src/lib/storage.ts` owns the versioned localStorage service and legacy IndexedDB migration. Only editable financial inputs and configuration are stored; derived values are recalculated on load.
- `src/lib/backup.ts` owns validated, user-initiated JSON backup and restore.
- `src/lib/parser.ts` owns user-initiated XLSX worksheet detection, header mapping, date conversion, and input validation; imported inputs are recalculated by `src/lib/calculations.ts`.
- `src/lib/validation.ts` owns numeric/date setup and edit validation.
- `src/App.tsx` owns setup, dashboard, table navigation, table editing, undo/redo, persistence status, backup controls, rAF updates, fullscreen counter, and error state.

Financial data is stored locally in localStorage and never transmitted. XLSX/JSON import is explicit and user initiated; no automatic file dialog or drag/drop workflow exists. Financial periods use local-midnight dates. Period ends use the next supplied date, or seven calendar days after the final row. Every animation frame recalculates from `Date.now()`, which makes browser sleep/inactivity safe. Keep all financial calculation helpers pure and add Vitest coverage for boundary conditions.
