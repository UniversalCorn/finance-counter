# Income Counter v0.1.0

Local-only React + TypeScript + Vite dashboard for interpolating weekly earnings from an XLSX file. Spreadsheet data is parsed in the browser with SheetJS and held in memory only; it is never uploaded or persisted. Display preferences remain in localStorage.

## Run locally

```bash
npm install
npm run dev
```

Open the printed local URL. Production checks are available with `npm run typecheck`, `npm test`, and `npm run build`.

## Spreadsheet rules

The importer detects headers such as `Date`, `accrual`, `Income`, `Basic %`, `Week`, `Withdraw`, and `Deposit`. It reads cached formula results from XLSX exports. The current row's accrual is linearly interpolated from its local-time period start to the next date (or seven calendar days for the final row); cumulative Income is used as the spreadsheet source of truth at period boundaries.

Every application start begins empty and requires an explicit **Upload XLSX** click. Drag-and-drop is not supported. Replacing a file is also manual. Older versions' persisted financial data is cleared on startup, while currency/display preferences are preserved.
