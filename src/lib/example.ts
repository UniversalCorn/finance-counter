import * as XLSX from "xlsx";
import { recalculateRows, toDateInput } from "./calculations";

export function exampleWorkbook(today: Date) {
  const rows = recalculateRows(Array.from({ length: 12 }, (_, i) => {
    const date = new Date(today);
    date.setDate(date.getDate() + (i - 2) * 7);
    return {
      date: toDateInput(date.getTime()),
      withdraw: i === 3 ? 25 : 0,
      deposit: i === 0 ? 500 : i === 1 ? 75 : 0,
      rate: 0.005,
    };
  }));
  const sheet = XLSX.utils.aoa_to_sheet([
    ["Week", "Date", "Withdraw", "Deposit", "Basic %", "Accrual", "Balance",
      "Income", "Total withdraw", "Total deposit", "Saldo", "ROI, %", "Yield"],
    ...rows.map(r => [r.week, new Date(r.dateMs), r.withdraw, r.deposit, r.rate,
      r.accrual, r.balance, r.income, r.totalWithdraw, r.totalDeposit, r.saldo, r.roi, r.yield]),
  ], { dateNF: "yyyy-mm-dd" });
  sheet["!cols"] = Array.from({ length: 13 }, () => ({ wch: 16 }));
  for (const row of rows) {
    for (const column of ["E", "L", "M"]) sheet[column + (row.week + 1)].z = "0.00%";
  }
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, "Example");
  return book;
}

export function exampleFile() {
  const bytes = XLSX.writeXLSX(exampleWorkbook(new Date()), { type: "array" });
  return new File([bytes], "income-counter-example.xlsx", {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
}

export function downloadExample() {
  XLSX.writeFileXLSX(exampleWorkbook(new Date()), "income-counter-example.xlsx");
}
