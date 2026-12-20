export interface FinancialInputRow { date: string; withdraw: number; deposit: number; rate: number; }
export interface FinancialRow extends FinancialInputRow { week: number; dateMs: number; accrual: number; balance: number; income: number; totalWithdraw: number; totalDeposit: number; saldo: number; roi: number; yield: number; }
export interface FinancialConfig { currency: string; }
export interface FinancialDataset { rows: FinancialRow[]; config: FinancialConfig; }
export interface CounterSnapshot { income: number; earningsThisWeek: number; earningsPerSecond: number; progress: number; rowIndex: number | null; periodStart: number | null; periodEnd: number | null; isBeforeFirst: boolean; isAfterLast: boolean; }
