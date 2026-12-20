import * as XLSX from 'xlsx';
import type { FinancialDataset, FinancialRow } from '../types';
const aliases: Record<string, string[]> = { week: ['week'], date: ['date'], withdraw: ['withdraw', 'withdrawal'], deposit: ['deposit'], rate: ['basic %', 'basic%', 'interest rate', 'rate'], accrual: ['accrual'], income: ['income'] };
const normalize = (value: unknown) => String(value ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
const findColumn = (headers: string[], key: string) => headers.findIndex((header) => aliases[key].includes(normalize(header)));
const numberValue = (value: unknown) => value === null || value === undefined || value === '' ? Number.NaN : typeof value === 'number' ? value : Number(String(value).replace(/[$,%\s,]/g, ''));
function dateValue(value: unknown): Date | null { if (typeof value === 'number') { const parts = XLSX.SSF.parse_date_code(value); return parts ? new Date(parts.y, parts.m - 1, parts.d) : null; } const date = new Date(String(value)); return Number.isNaN(date.getTime()) ? null : new Date(date.getFullYear(), date.getMonth(), date.getDate()); }
export async function parseSpreadsheet(file: File): Promise<FinancialDataset> {
  if (!file.name.toLowerCase().endsWith('.xlsx')) throw new Error('Please select an XLSX spreadsheet.');
  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellFormula: true, cellNF: true, cellDates: false });
  const worksheetName = workbook.SheetNames.find((name) => { const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[name], { header: 1, defval: null, raw: true }) as unknown[][]; return rows.some((row) => row.some((cell) => normalize(cell) === 'date')) && rows.some((row) => row.some((cell) => normalize(cell) === 'accrual')); });
  if (!worksheetName) throw new Error('No worksheet with Date and accrual headers was found.');
  const rows = XLSX.utils.sheet_to_json<unknown[]>(workbook.Sheets[worksheetName], { header: 1, defval: null, raw: true }) as unknown[][]; const headerIndex = rows.findIndex((row) => row.some((cell) => normalize(cell) === 'date')); const headers = rows[headerIndex].map((cell) => String(cell ?? ''));
  const columns = Object.fromEntries(Object.keys(aliases).map((key) => [key, findColumn(headers, key)])) as Record<string, number>; for (const key of ['date', 'accrual', 'income']) if (columns[key] < 0) throw new Error(`Missing required column: ${key}.`);
  const parsed: FinancialRow[] = [];
  for (const row of rows.slice(headerIndex + 1)) { if (row.every((cell) => cell === null || cell === undefined || cell === '')) continue; const date = dateValue(row[columns.date]); const accrual = numberValue(row[columns.accrual]); const income = numberValue(row[columns.income]); if (!date || !Number.isFinite(accrual) || !Number.isFinite(income)) throw new Error(`Invalid financial data near row ${parsed.length + headerIndex + 2}. Ensure Date, accrual, and Income have calculated values.`); const rateValue = numberValue(row[columns.rate]); const optional = (value: number) => Number.isFinite(value) ? value : 0; parsed.push({ week: optional(numberValue(row[columns.week])), date: date.toISOString(), dateMs: date.getTime(), withdraw: optional(numberValue(row[columns.withdraw])), deposit: optional(numberValue(row[columns.deposit])), rate: rateValue > 1 ? rateValue / 100 : optional(rateValue), accrual, income }); }
  if (!parsed.length) throw new Error('The worksheet has no financial rows.'); parsed.sort((a, b) => a.dateMs - b.dateMs); return { rows: parsed, worksheetName, sourceName: file.name, importedAt: new Date().toISOString() };
}
