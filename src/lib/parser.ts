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
  const parsed: FinancialInputRow[] = [];
  let foundDateHeader = false;
  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    const range = sheet["!ref"];
    if (!range) continue;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: null, raw: true });
    const headerIndex = rows.findIndex((row) => row.some((cell) => normalize(cell) === "date"));
    if (headerIndex < 0) continue;

    foundDateHeader = true;
    const headers = rows[headerIndex].map(normalize);
    const requiredColumn = (key: string, label: string) => {
      const index = headers.findIndex((header) => aliases[key].includes(header));
      if (index < 0) throw new Error(`Missing required column in worksheet "${name}": ${label}.`);
      return index;
    };
    const dateColumn = requiredColumn("date", "Date");
    const withdrawColumn = requiredColumn("withdraw", "Withdraw");
    const depositColumn = requiredColumn("deposit", "Deposit or Deposited");
    const rateColumn = requiredColumn("rate", "Basic %");
    const firstSheetRow = XLSX.utils.decode_range(range).s.r + 1;

    for (let index = headerIndex + 1; index < rows.length; index += 1) {
      const row = rows[index];
      if (row.every((cell) => cell === null || cell === undefined || cell === "")) continue;

      const location = `worksheet "${name}", row ${firstSheetRow + index}`;
      const date = dateValue(row[dateColumn]);
      if (!date) throw new Error(`Invalid date in ${location}.`);
      const previous = parsed.at(-1);
      if (previous && date <= previous.date) {
        throw new Error(`Dates must increase across worksheets in workbook order. Check ${location}.`);
      }

      const withdraw = numberValue(row[withdrawColumn]);
      const deposit = numberValue(row[depositColumn]);
      const rate = numberValue(row[rateColumn]);
      if (![withdraw, deposit, rate].every(Number.isFinite) || withdraw < 0 || deposit < 0 || rate < 0 || rate > 1) {
        throw new Error(`Invalid financial input in ${location}.`);
      }
      parsed.push({ date, withdraw, deposit, rate });
    }
  }
  if (!foundDateHeader) throw new Error("No worksheet with a Date header was found.");
  if (!parsed.length) throw new Error("The workbook has no financial rows.");
  return { config: { currency: "$" }, rows: recalculateRows(parsed) };
}
