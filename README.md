# Income Counter v0.2.0

Local-only React + TypeScript + Vite dashboard for editing weekly financial periods and interpolating earnings in real time. Financial inputs can be created in the built-in table or imported from an XLSX workbook/JSON backup; derived values are recalculated locally, and data is persisted only in the browser's localStorage.

## Run locally

```bash
npm ci
npm run dev
```

Open the printed local URL. Production checks are available with `npm run typecheck`, `npm test`, and `npm run build`.

## Workflow

On first launch, create a table by choosing a starting date, initial deposit, weekly interest rate, number of weeks, and currency, or use **Import** to load an XLSX workbook with `Date`, `Withdraw`, `Deposit`, and `Basic %` columns. JSON backups are also supported. Use **Financial Table** to edit Withdraw, Deposit, and Basic % cells. Click a row to select it, then use the toolbar to add/remove weeks or apply a rate to that week and all following weeks. Editable cells are green-tinted; calculated cells are read-only. Changes are saved automatically to localStorage.

The dashboard interpolates the current period from local-midnight dates and recalculates from `Date.now()` every animation frame, so the counter remains correct after inactivity or browser sleep. Deposits and withdrawals do not become earnings.

## Financial formulas

The calculation engine follows the original spreadsheet semantics: first-week accrual is rounded to two decimals, later accrual/balance/income/cumulative values to four decimals, first-week withdrawals are disabled, and ROI/Yield return zero when cumulative deposits are zero.

## Cloudflare Pages via GitHub

1. Review the files staged for GitHub. Keep financial exports, spreadsheets, credentials and environment files outside Git and outside `public/` (Vite copies that directory verbatim). Never put secrets in VITE_* variables.
2. When ready to publish, push the reviewed source and lockfile to GitHub. In Cloudflare Workers & Pages, create a **Pages** project, connect GitHub, authorize the repository and select the intended production branch. Use `interactive-counter` only if publishing this branch directly.
3. Choose Vite or no preset. Root: repository root. Build command: `npm run build`. Output directory: `dist`. Node.js 22.23.4 is pinned in `.node-version`. No environment variables, secrets, Functions, bindings or backend are required. Leave analytics disabled.
4. Save and deploy only when ready. Check the deployed dashboard with synthetic data, reload, and confirm the table remains. Git pushes can trigger subsequent deployments; review preview branch settings.

For a local static check, run `npm run build` then `npx vite preview`. Pages applies the security headers from `public/_headers`; Vite preview does not. No API calls are needed. Cloudflare serves static assets, not financial records.

Storage is unencrypted and specific to the browser profile and origin (scheme, host and port). An existing IndexedDB table on the same origin is migrated on first load. Reset clears both stores. Clearing site data or leaving private browsing can lose records. To move from localhost or a preview URL to production, export JSON and import it locally on the new origin. Never commit the backup.

[Cloudflare GitHub integration](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/) · [Build image and Node selection](https://developers.cloudflare.com/pages/configuration/build-image/)
