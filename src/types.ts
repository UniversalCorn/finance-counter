export interface FinancialRow { week: number; date: string; dateMs: number; withdraw: number; deposit: number; rate: number; accrual: number; income: number; }
export interface FinancialDataset { rows: FinancialRow[]; worksheetName: string; sourceName?: string; importedAt: string; }
export interface CounterSnapshot { income: number; earningsThisWeek: number; earningsPerSecond: number; progress: number; rowIndex: number | null; periodStart: number | null; periodEnd: number | null; isBeforeFirst: boolean; isAfterLast: boolean; }
