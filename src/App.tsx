import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Check,
  Download,
  Expand,
  FileUp,
  Plus,
  Redo2,
  Trash2,
  Undo2,
  X,
} from "lucide-react";
import {
  calculateCounter,
  formatDate,
  formatMoney,
  formatRate,
  recalculateRows,
  toDateInput,
} from "./lib/calculations";
import { createBackup, parseBackup } from "./lib/backup";
import { parseSpreadsheet } from "./lib/parser";
import { downloadExample, exampleFile } from "./lib/example";
import {
  clearFinancialData,
  inputRows,
  loadDataset,
  saveDataset,
} from "./lib/storage";
import {
  parseNumber,
  validDate,
  validateInput,
  validateWeeks,
} from "./lib/validation";
import type {
  CounterSnapshot,
  FinancialDataset,
  FinancialInputRow,
  FinancialRow,
} from "./types";

const EMPTY: CounterSnapshot = {
  income: 0,
  earningsThisWeek: 0,
  earningsPerSecond: 0,
  progress: 0,
  rowIndex: null,
  periodStart: null,
  periodEnd: null,
  isBeforeFirst: false,
  isAfterLast: false,
};
const symbols = ["$", "€", "£", "¥"];
const columns = [
  ["week", "Week"],
  ["date", "Date"],
  ["withdraw", "Withdraw"],
  ["deposit", "Deposit"],
  ["rate", "Basic %"],
  ["accrual", "Accrual"],
  ["balance", "Balance"],
  ["income", "Income"],
  ["totalWithdraw", "Total withdraw"],
  ["totalDeposit", "Total deposit"],
  ["saldo", "Saldo"],
  ["roi", "ROI, %"],
  ["yield", "Yield"],
] as const;
type EditableKey = "withdraw" | "deposit" | "rate";
const editable = new Set<EditableKey>(["withdraw", "deposit", "rate"]);
const money = (value: number, symbol: string) => formatMoney(value, symbol);
function Metric({
  label,
  value,
  accent = false,
}: {
  label: string;
  value: string;
  accent?: boolean;
}) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
      <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-500">
        {label}
      </div>
      <div
        className={`tabular text-lg font-medium ${accent ? "text-emerald-300" : "text-slate-200"}`}
      >
        {value}
      </div>
    </div>
  );
}
function displayCell(
  row: FinancialRow,
  key: (typeof columns)[number][0],
  currency: string,
): string {
  if (key === "date" || key === "week")
    return key === "date" ? row.date : String(row.week);
  if (key === "rate") return `${(row.rate * 100).toFixed(2)}%`;
  if (key === "roi" || key === "yield")
    return `${(row[key] * 100).toFixed(2)}%`;
  return formatMoney(row[key] as number, currency, 3);
}

function Setup({
  onCreate,
  onImport,
  onExample,
  currency,
  setCurrency,
}: {
  onCreate: (rows: FinancialInputRow[], currency: string) => void;
  onImport: (file?: File) => void;
  onExample: () => void;
  currency: string;
  setCurrency: (value: string) => void;
}) {
  const [date, setDate] = useState(toDateInput(Date.now()));
  const [deposit, setDeposit] = useState("1000");
  const [rate, setRate] = useState("0.5");
  const [weeks, setWeeks] = useState("52");
  const [error, setError] = useState("");
  const importRef = useRef<HTMLInputElement>(null);
  const submit = () => {
    const messages = [
      !validDate(date) ? "Starting date is invalid." : undefined,
      validateInput(deposit, "Initial deposit", { nonNegative: true }),
      validateInput(rate, "Interest rate", {
        nonNegative: true,
        percent: true,
      }),
      validateWeeks(weeks),
    ].filter(Boolean);
    if (messages.length) {
      setError(messages.join(" "));
      return;
    }
    const first = new Date(`${date}T00:00:00`).getTime();
    onCreate(
      Array.from({ length: Number(weeks) }, (_, index) => ({
        date: toDateInput(first + index * 7 * 86400000),
        withdraw: 0,
        deposit: index === 0 ? parseNumber(deposit) : 0,
        rate: parseNumber(rate) / 100,
      })),
      currency,
    );
  };
  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-white/[0.07] bg-white/[0.025] p-7 sm:p-10">
      <h1 className="text-2xl font-medium text-white">
        Create your financial table
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-500">
        Your data stays in this browser. Weekly earnings are calculated locally.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <label>
          Starting date
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label>
          Initial deposit
          <input
            inputMode="decimal"
            value={deposit}
            onChange={(e) => setDeposit(e.target.value)}
          />
        </label>
        <label>
          Default weekly interest rate (%)
          <input
            inputMode="decimal"
            value={rate}
            onChange={(e) => setRate(e.target.value)}
          />
        </label>
        <label>
          Weeks to generate
          <input
            inputMode="numeric"
            value={weeks}
            onChange={(e) => setWeeks(e.target.value)}
          />
        </label>
        <label>
          Display currency
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            {symbols.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && <p className="mt-4 text-sm text-red-300">{error}</p>}
      <div className="mt-7 grid gap-2 sm:grid-cols-2">
        <button
          onClick={submit}
          className="rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-[#07100d]"
        >
          Create table
        </button>
        <button
          onClick={() => importRef.current?.click()}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 px-5 py-3 text-sm font-semibold text-slate-300 hover:border-emerald-400/40 hover:text-emerald-300"
        >
          <FileUp size={16} /> Import
        </button>
        <input
          ref={importRef}
          type="file"
          accept="application/json,.json,.xlsx"
          hidden
          onChange={(event) => onImport(event.target.files?.[0])}
        />
      </div>
      <p className="mt-3 text-center text-xs text-slate-600">
        Import an XLSX spreadsheet or a previously exported JSON backup.
      </p>
      <button onClick={onExample} className="mt-4 w-full rounded-xl border border-emerald-400/30 py-3 text-sm font-semibold text-emerald-300 hover:bg-emerald-400/10">
        Use example
      </button>
      <button onClick={downloadExample} className="mx-auto mt-3 flex items-center gap-2 text-xs text-emerald-300 hover:underline">
        <Download size={14} /> Download example (.xlsx)
      </button>
    </section>
  );
}

function FinancialTable({
  dataset,
  onChange,
  onAdd,
  onRemove,
  onRate,
  onShiftDate,
  onUndo,
  onRedo,
  canUndo,
  canRedo,
}: {
  dataset: FinancialDataset;
  onChange: (rows: FinancialInputRow[]) => void;
  onAdd: (count: number) => void;
  onRemove: (indexes: number[]) => void;
  onRate: (index: number, rate: number) => void;
  onShiftDate: (date: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [editing, setEditing] = useState<string>();
  const [error, setError] = useState("");
  const [addCount, setAddCount] = useState("1");
  const [rate, setRate] = useState("");
  const edit = (index: number, key: EditableKey, raw: string) => {
    const message = validateInput(raw, key === "rate" ? "Interest rate" : key, {
      nonNegative: true,
      percent: key === "rate",
    });
    const numeric = parseNumber(raw);
    if (message) {
      setError(message);
      return;
    }
    if (
      key === "withdraw" &&
      (index === 0 ||
        numeric > dataset.rows[index].balance + dataset.rows[index].withdraw)
    ) {
      setError(
        index === 0
          ? "Withdrawals are disabled in the first week."
          : "Withdrawal exceeds the available balance.",
      );
      return;
    }
    const next = inputRows(dataset);
    next[index][key] = key === "rate" ? numeric / 100 : numeric;
    onChange(next);
    setEditing(undefined);
    setError("");
  };
  const paste = (event: React.ClipboardEvent) => {
    const target = event.target as HTMLInputElement;
    const index = Number(target.dataset.row);
    const key = target.dataset.key as EditableKey;
    if (!Number.isInteger(index) || !editable.has(key)) return;
    const values = event.clipboardData
      .getData("text")
      .trim()
      .split(/\r?\n/)
      .map((line) => line.split("\t"));
    const keys: EditableKey[] = ["withdraw", "deposit", "rate"];
    const start = keys.indexOf(key);
    const next = inputRows(dataset);
    values.forEach((line, r) =>
      line.forEach((value, c) => {
        const row = index + r;
        const targetKey = keys[start + c];
        if (next[row] && targetKey)
          next[row][targetKey] =
            parseNumber(value) / (targetKey === "rate" ? 100 : 1);
      }),
    );
    event.preventDefault();
    onChange(next);
  };
  const apply = () => {
    const value = parseNumber(rate);
    if (
      !Number.isFinite(value) ||
      value < 0 ||
      value > 100 ||
      !selected.length
    ) {
      setError("Select a week and enter a rate from 0 to 100%.");
      return;
    }
    onRate(Math.min(...selected), value / 100);
    setRate("");
  };
  const navigate = (
    event: React.KeyboardEvent<HTMLInputElement>,
    index: number,
    key: EditableKey,
  ) => {
    const keys: EditableKey[] = ["withdraw", "deposit", "rate"];
    const direction =
      event.key === "ArrowUp" ? -1 : event.key === "ArrowDown" ? 1 : 0;
    const horizontal =
      event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
    if (!direction && !horizontal) return;
    event.preventDefault();
    const nextIndex = Math.min(
      dataset.rows.length - 1,
      Math.max(0, index + direction),
    );
    const nextKey =
      keys[
        Math.min(keys.length - 1, Math.max(0, keys.indexOf(key) + horizontal))
      ];
    setEditing(`${nextIndex}-${nextKey}`);
  };
  return (
    <section className="rounded-2xl border border-white/[0.07] bg-white/[0.02]">
      <div className="flex flex-wrap items-center gap-2 border-b border-white/[0.07] p-4">
        <button
          title="Undo"
          disabled={!canUndo}
          onClick={onUndo}
          className="iconButton"
        >
          <Undo2 size={15} />
        </button>
        <button
          title="Redo"
          disabled={!canRedo}
          onClick={onRedo}
          className="iconButton"
        >
          <Redo2 size={15} />
        </button>
        <span className="mx-1 h-5 w-px bg-white/10" />
        <button
          onClick={() => onAdd(Number(addCount) || 1)}
          className="toolButton"
        >
          <Plus size={14} /> Add
        </button>
        <input
          aria-label="Weeks to add"
          className="compactInput"
          value={addCount}
          onChange={(e) => setAddCount(e.target.value)}
        />
        <button
          disabled={!selected.length}
          onClick={() => onRemove(selected)}
          className="toolButton"
        >
          <Trash2 size={14} /> Remove
        </button>
        <input
          aria-label="Apply rate"
          className="compactInput"
          placeholder="Rate %"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
        />
        <button
          disabled={!selected.length}
          onClick={apply}
          className="toolButton"
        >
          Apply rate
        </button>
        <label className="ml-auto flex items-center gap-2 text-xs text-slate-500">
          Shift start
          <input
            type="date"
            value={dataset.rows[0]?.date ?? ""}
            onChange={(e) => {
              if (confirm("Shift all financial periods to this date?"))
                onShiftDate(e.target.value);
            }}
          />
        </label>
      </div>
      {error && <div className="px-4 pt-3 text-sm text-red-300">{error}</div>}
      <div className="tableScroll">
        <table onPaste={paste}>
          <thead>
            <tr>
              {columns.map(([key, label]) => (
                <th
                  key={key}
                  className={
                    key === "week" || key === "date" ? "stickyCol" : ""
                  }
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {dataset.rows.map((row, index) => {
              const isSelected = selected.includes(index);
              const current =
                Date.now() >= row.dateMs &&
                Date.now() <
                  (dataset.rows[index + 1]?.dateMs ?? row.dateMs + 604800000);
              return (
                <tr
                  key={`${row.date}-${index}`}
                  className={`${current ? "currentWeek " : ""}${row.dateMs > Date.now() ? "futureWeek " : ""}${isSelected ? "selectedRow" : ""}`}
                  onClick={() =>
                    setSelected((value) =>
                      value.includes(index)
                        ? value.filter((item) => item !== index)
                        : [...value, index],
                    )
                  }
                >
                  {columns.map(([key]) => (
                    <td
                      key={key}
                      className={`${key === "week" || key === "date" ? "stickyCol " : ""}${editable.has(key as EditableKey) ? "editableCell" : "calculatedCell"}`}
                    >
                      {editable.has(key as EditableKey) ? (
                        editing === `${index}-${key}` ? (
                          <input
                            autoFocus
                            data-row={index}
                            data-key={key}
                            defaultValue={
                              key === "rate"
                                ? (row.rate * 100).toString()
                                : String(row[key as EditableKey])
                            }
                            onBlur={(e) =>
                              edit(index, key as EditableKey, e.target.value)
                            }
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === "Tab")
                                e.currentTarget.blur();
                              if (e.key === "Escape") setEditing(undefined);
                            }}
                          />
                        ) : (
                          <button
                            className="cellButton"
                            onClick={() => setEditing(`${index}-${key}`)}
                          >
                            {displayCell(row, key, dataset.config.currency)}
                          </button>
                        )
                      ) : (
                        displayCell(row, key, dataset.config.currency)
                      )}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="p-4 text-xs text-slate-600">
        Click a row to select it. Editable cells are tinted green. Paste
        tab-separated ranges from Sheets or Excel.
      </p>
    </section>
  );
}

export default function App() {
  const [dataset, setDataset] = useState<FinancialDataset>();
  const [history, setHistory] = useState<FinancialDataset[]>([]);
  const [future, setFuture] = useState<FinancialDataset[]>([]);
  const [snapshot, setSnapshot] = useState(EMPTY);
  const [now, setNow] = useState(Date.now());
  const [currency, setCurrency] = useState("$");
  const [view, setView] = useState<"dashboard" | "table">("dashboard");
  const [error, setError] = useState("");
  const [saveState, setSaveState] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const backupRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    void loadDataset()
      .then((saved) => {
        if (saved?.rows?.length) {
          setDataset(saved);
          setCurrency(saved.config.currency);
        }
      })
      .catch(() => setError("Saved data could not be loaded."));
  }, []);
  const refresh = useCallback(
    (time = Date.now()) => {
      setNow(time);
      if (dataset) setSnapshot(calculateCounter(dataset.rows, time));
    },
    [dataset],
  );
  useEffect(() => {
    refresh();
    let frame = 0;
    const tick = () => {
      refresh(Date.now());
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [refresh]);
  const commit = (
    rows: FinancialInputRow[],
    config = dataset?.config ?? { currency },
  ) => {
    if (!dataset) return;
    const next = { config, rows: recalculateRows(rows) };
    setHistory((value) => [...value.slice(-49), dataset]);
    setFuture([]);
    setDataset(next);
    setSaveState("Saving…");
    void saveDataset(next)
      .then(() => setSaveState("Saved"))
      .catch(() => setSaveState("Could not save"));
  };
  const create = (rows: FinancialInputRow[], nextCurrency: string) => {
    const next = {
      config: { currency: nextCurrency },
      rows: recalculateRows(rows),
    };
    setDataset(next);
    setCurrency(nextCurrency);
    void saveDataset(next)
      .then(() => setSaveState("Saved"))
      .catch(() => setSaveState("Could not save"));
  };
  const add = (count: number) => {
    if (!dataset || count < 1) return;
    const last = dataset.rows.at(-1);
    if (!last) return;
    const rows = inputRows(dataset);
    for (let i = 1; i <= count; i++)
      rows.push({
        date: toDateInput(last.dateMs + i * 604800000),
        withdraw: 0,
        deposit: 0,
        rate: last.rate,
      });
    commit(rows);
  };
  const remove = (indexes: number[]) => {
    if (
      !dataset ||
      !indexes.length ||
      !confirm(`Remove ${indexes.length} week(s)?`)
    )
      return;
    commit(inputRows(dataset).filter((_, index) => !indexes.includes(index)));
  };
  const applyRate = (index: number, rate: number) => {
    if (dataset)
      commit(
        inputRows(dataset).map((row, i) =>
          i >= index ? { ...row, rate } : row,
        ),
      );
  };
  const shiftDate = (date: string) => {
    if (dataset && validDate(date)) {
      const start = new Date(`${date}T00:00:00`).getTime();
      commit(
        inputRows(dataset).map((row, index) => ({
          ...row,
          date: toDateInput(start + index * 604800000),
        })),
      );
    }
  };
  const undo = () => {
    const previous = history.at(-1);
    if (!dataset || !previous) return;
    setFuture((value) => [...value, dataset]);
    setHistory((value) => value.slice(0, -1));
    setDataset(previous);
    setCurrency(previous.config.currency);
    void saveDataset(previous).then(() => setSaveState("Saved")).catch(() => setSaveState("Could not save"));
  };
  const redo = () => {
    const next = future.at(-1);
    if (!dataset || !next) return;
    setHistory((value) => [...value, dataset]);
    setFuture((value) => value.slice(0, -1));
    setDataset(next);
    setCurrency(next.config.currency);
    void saveDataset(next).then(() => setSaveState("Saved")).catch(() => setSaveState("Could not save"));
  };
  const exportBackup = () => {
    if (!dataset) return;
    const url = URL.createObjectURL(
      new Blob([createBackup(dataset)], { type: "application/json" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "income-counter-backup.json";
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const importBackup = async (source?: File | "example") => {
    if (!source) return;
    try {
      const file = source === "example" ? exampleFile() : source;
      const restored = file.name.toLowerCase().endsWith(".xlsx")
        ? await parseSpreadsheet(file)
        : parseBackup(await file.text());
      if (
        dataset &&
        !confirm(source === "example"
          ? "Replace your saved table with 12 fictional weeks? Export JSON first if you want to keep your data."
          : "Replace existing financial data with this file?")
      )
        return;
      if (source === "example") restored.config.currency = currency;
      await saveDataset(restored);
      setError("");
      if (source === "example") setView("table");
      setHistory([]);
      setFuture([]);
      setDataset(restored);
      setCurrency(restored.config.currency);
      setSaveState("Saved");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Import could not be completed.",
      );
    }
  };
  const row =
    snapshot.rowIndex === null || !dataset
      ? undefined
      : dataset.rows[snapshot.rowIndex];
  const rate = row?.rate ?? 0;
  const week = row?.week ?? "—";
  const periodLabel = snapshot.isBeforeFirst
    ? "Awaiting first period"
    : snapshot.isAfterLast
      ? "Final period complete"
      : `${formatDate(snapshot.periodStart)} — ${formatDate(snapshot.periodEnd)}`;
  const secondsLeft = snapshot.periodEnd
    ? Math.max(0, Math.ceil((snapshot.periodEnd - now) / 1000))
    : 0;
  const timeLeft = `${Math.floor(secondsLeft / 86400)}d ${Math.floor((secondsLeft % 86400) / 3600)}h ${Math.floor((secondsLeft % 3600) / 60)}m`;
  const metrics = useMemo(
    () => [
      {
        label: "Per second",
        value: money(snapshot.earningsPerSecond, currency),
      },
      {
        label: "Per minute",
        value: money(snapshot.earningsPerSecond * 60, currency),
      },
      {
        label: "Per hour",
        value: money(snapshot.earningsPerSecond * 3600, currency),
      },
      {
        label: "Per day",
        value: money(snapshot.earningsPerSecond * 86400, currency),
      },
      { label: "Per week", value: money(row?.accrual ?? 0, currency) },
    ],
    [currency, row?.accrual, snapshot.earningsPerSecond],
  );
  if (fullscreen)
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#07100d] p-6">
        <div className="text-center">
          <div className="mb-6 text-xs uppercase tracking-[0.2em] text-emerald-300">
            ● Live estimate
          </div>
          <div className="tabular text-[clamp(2.4rem,9vw,8rem)] font-semibold text-white">
            {formatMoney(snapshot.income, currency)}
          </div>
          <div className="mt-5 text-lg text-slate-400">
            {money(snapshot.earningsPerSecond, currency)} / second
          </div>
          <button
            onClick={() => setFullscreen(false)}
            className="mt-12 rounded-lg border border-white/10 px-4 py-2 text-sm text-slate-400"
          >
            Exit fullscreen
          </button>
        </div>
      </main>
    );
  return (
    <main className="min-h-screen px-4 py-6 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-[1500px]">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold tracking-[0.16em] text-emerald-300">
              <Activity size={15} /> INCOME COUNTER
            </div>
            <div className="mt-2 text-xs text-slate-600">
              v0.2.0 · local-only financial workspace
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <nav className="flex rounded-lg border border-white/10 p-1">
              <button
                className={view === "dashboard" ? "navActive" : "navButton"}
                onClick={() => setView("dashboard")}
              >
                Dashboard
              </button>
              <button
                className={view === "table" ? "navActive" : "navButton"}
                onClick={() => setView("table")}
              >
                Financial Table
              </button>
            </nav>
            <select
              aria-label="Currency"
              value={currency}
              onChange={(e) => {
                setCurrency(e.target.value);
                if (dataset)
                  commit(inputRows(dataset), { currency: e.target.value });
              }}
              className="control"
            >
              <option value="$">USD $</option>
              {symbols
                .filter((s) => s !== "$")
                .map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
            </select>
            <button
              title="Fullscreen counter"
              onClick={() => setFullscreen(true)}
              className="iconButton"
            >
              <Expand size={17} />
            </button>
          </div>
        </header>
        {!dataset ? (
          <Setup
            onCreate={create}
            onImport={(file) => void importBackup(file)}
            onExample={() => void importBackup("example")}
            currency={currency}
            setCurrency={setCurrency}
          />
        ) : view === "table" ? (
          <FinancialTable
            dataset={dataset}
            onChange={(rows) => commit(rows)}
            onAdd={add}
            onRemove={remove}
            onRate={applyRate}
            onShiftDate={shiftDate}
            onUndo={undo}
            onRedo={redo}
            canUndo={history.length > 0}
            canRedo={future.length > 0}
          />
        ) : (
          <>
            <section className="mb-10 text-center">
              <div className="mb-5 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-300">
                ● Live estimate
              </div>
              <div className="tabular text-[clamp(3rem,9vw,7.8rem)] font-semibold leading-none text-white">
                {formatMoney(snapshot.income, currency)}
              </div>
              <div className="mt-7 text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300/70">
                This week
              </div>
              <div className="tabular mt-2 text-[clamp(1.5rem,4.5vw,3.9rem)] font-semibold text-emerald-300">
                {money(snapshot.earningsThisWeek, currency)}
              </div>
              <p className="mx-auto mt-7 max-w-xl text-sm text-slate-500">
                Interpolated continuously from your weekly accruals. Deposits
                and withdrawals are not earnings.
              </p>
              {snapshot.isAfterLast && (
                <div className="mx-auto mt-5 inline-flex items-center gap-2 rounded-full bg-amber-400/10 px-4 py-2 text-xs text-amber-300">
                  <Check size={14} /> Final period ended
                </div>
              )}
            </section>
            <section className="mb-8 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5">
              <div className="mb-3 flex justify-between text-xs text-slate-400">
                <span>
                  Current period ·{" "}
                  <span className="text-slate-200">Week {week}</span>
                </span>
                <span className="tabular text-emerald-300">
                  {(snapshot.progress * 100).toFixed(2)}%
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-emerald-400"
                  style={{ width: `${snapshot.progress * 100}%` }}
                />
              </div>
              <div className="mt-3 flex justify-between text-xs text-slate-500">
                <span>{periodLabel}</span>
                <span>
                  {snapshot.isAfterLast
                    ? "Frozen at final income"
                    : `${timeLeft} until next period`}
                </span>
              </div>
            </section>
            <section className="mb-8 grid grid-cols-2 gap-3 md:grid-cols-5">
              {metrics.map((metric) => (
                <Metric key={metric.label} {...metric} />
              ))}
            </section>
            <section className="mb-8 grid gap-3 sm:grid-cols-3">
              <Metric label="Interest rate" value={formatRate(rate)} accent />
              <Metric label="Current week" value={`Week ${week}`} />
              <Metric label="Period dates" value={periodLabel} />
            </section>
          </>
        )}
        {dataset && (
          <section className="flex flex-wrap items-center gap-2 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 text-xs text-slate-500">
            <span>{saveState || "Saved locally in this browser"}</span>
            <span className="ml-auto flex flex-wrap gap-2">
              <button className="toolButton" onClick={() => void importBackup("example")}>
                Use example
              </button>
              <button className="toolButton" onClick={downloadExample}>
                <Download size={14} /> Download example (.xlsx)
              </button>
              <button className="toolButton" onClick={exportBackup}>
                <Download size={14} /> Export JSON
              </button>
              <button
                className="toolButton"
                onClick={() => backupRef.current?.click()}
              >
                <FileUp size={14} /> Restore JSON
              </button>
              <input
                ref={backupRef}
                type="file"
                accept="application/json,.json,.xlsx"
                hidden
                onChange={(e) => void importBackup(e.target.files?.[0])}
              />
              <button
                className="toolButton"
                onClick={async () => {
                  if (confirm("Reset all local financial data?")) {
                    try {
                      await clearFinancialData();
                    } catch {
                      setError("Could not clear local data.");
                      return;
                    }
                    setHistory([]);
                    setFuture([]);
                    setDataset(undefined);
                    setSnapshot(EMPTY);
                  }
                }}
              >
                <Trash2 size={14} /> Reset all data
              </button>
            </span>
          </section>
        )}
        {error && (
          <div
            role="alert"
            className="mx-auto mt-5 max-w-2xl rounded-xl border border-red-400/20 bg-red-400/10 p-4 text-sm text-red-200"
          >
            <X size={17} className="mr-2 inline" />
            {error}
          </div>
        )}
        <footer className="mt-10 text-center text-[11px] uppercase tracking-[0.15em] text-slate-700">
          No backend · no tracking · calculations happen in your browser
        </footer>
      </div>
    </main>
  );
}
