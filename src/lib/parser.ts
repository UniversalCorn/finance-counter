import * as XLSX from "xlsx";
import { recalculateRows, toDateInput } from "./calculations";
import type { FinancialDataset, FinancialInputRow } from "../types";

const aliases: Record<string, string[]> = {
  date: ["date"],
  withdraw: ["withdraw", "withdrawal"],
  deposit: ["deposit", "deposited"],
  rate: ["basic %", "basic%", "interest rate", "rate"],
};
const normalize = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/\s+/g, " ");
const numberValue = (value: unknown) => typeof value === "number" ? value : value === null || value === undefined || value === "" ? Number.NaN : Number(String(value).replace(/[$,%\s]/g, "").replace(",", "."));
const dateValue = (value: unknown): string | undefined => {
  if (typeof value === "number") {
    const parts = XLSX.SSF.parse_date_code(value);
    return parts ? toDateInput(new Date(parts.y, parts.m - 1, parts.d).getTime()) : undefined;
  }
  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? undefined : toDateInput(new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime());
};

export async function parseSpreadsheet(file: File): Promise<FinancialDataset> {
  if (!file.name.toLowerCase().endsWith(".xlsx")) throw new Error("Please select an XLSX spreadsheet or JSON backup.");
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", cellDates: false });
  const worksheetName = workbook.SheetNames.find((name) => {
    const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[name], { header: 1, defval: null, raw: true }) as unknown[][];
    return rows.some((row) => row.some((cell) => normalize(cell) === "date"));
  });
  if (!worksheetName) throw new Error("No worksheet with a Date header was found.");
  const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[worksheetName], { header: 1, defval: null, raw: true }) as unknown[][];
  const headerIndex = rows.findIndex((row) => row.some((cell) => normalize(cell) === "date"));
  const headers = rows[headerIndex].map(normalize);
  const findColumn = (key: string) => headers.findIndex((header) => aliases[key].includes(header));
  const dateColumn = findColumn("date");
  if (dateColumn < 0) throw new Error("Missing required column: Date.");
  const requiredColumn = (key: string, label: string) => {
    const index = findColumn(key);
    if (index < 0) throw new Error(`Missing required column: ${label}.`);
    return index;
  };
  const withdrawColumn = requiredColumn("withdraw", "Withdraw");
  const depositColumn = requiredColumn("deposit", "Deposit or Deposited");
  const rateColumn = requiredColumn("rate", "Basic %");
  const parsed: FinancialInputRow[] = [];
  for (const row of rows.slice(headerIndex + 1)) {
    if (row.every((cell) => cell === null || cell === undefined || cell === "")) continue;
    const date = dateValue(row[dateColumn]);
    if (!date) throw new Error(`Invalid date near spreadsheet row ${parsed.length + headerIndex + 2}.`);
    const withdraw = numberValue(row[withdrawColumn]);
    const deposit = numberValue(row[depositColumn]);
    const rate = numberValue(row[rateColumn]);
    if (![withdraw, deposit, rate].every(Number.isFinite) || withdraw < 0 || deposit < 0 || rate < 0 || rate > 1) throw new Error(`Invalid financial input near spreadsheet row ${parsed.length + headerIndex + 2}.`);
    parsed.push({ date, withdraw, deposit, rate });
  }
  if (!parsed.length) throw new Error("The worksheet has no financial rows.");
  return { config: { currency: "$" }, rows: recalculateRows(parsed) };
}
