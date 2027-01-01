import { describe, expect, it } from "vitest";
import * as XLSX from "xlsx";
import { parseSpreadsheet } from "./parser";
import { exampleWorkbook } from "./example";

describe("XLSX import", () => {
  it("imports the downloadable example across a daylight saving transition", async () => {
    const book = exampleWorkbook(new Date(2026, 9, 28));
    const bytes = XLSX.writeXLSX(book, { type: "array" });
    const { rows } = await parseSpreadsheet({
      name: "example.xlsx", arrayBuffer: async () => bytes,
    } as File);
    expect(rows).toHaveLength(12);
    expect(rows[2]).toMatchObject({ date: "2026-10-28", totalDeposit: 575, rate: .005 });
    expect(rows[3].withdraw).toBe(25);
  });
  const workbookFile = (header: string) => {
    const book = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(book, XLSX.utils.aoa_to_sheet([
      ["Date", "Withdraw", header, "Basic %", "Total deposited"],
      [45000, 0, 200, 0.01, 999],
      [45007, 3, 25, 0.01, 999],
    ]), "Weeks");
    return { name: "example.xlsx", arrayBuffer: async () =>
      XLSX.write(book, { bookType: "xlsx", type: "array" }) } as File;
  };

  it("uses Deposited, not Total deposited, for weekly deposits", async () => {
    const { rows } = await parseSpreadsheet(workbookFile("Deposited"));
    expect(rows[1]).toMatchObject({ deposit: 25, totalDeposit: 225, balance: 226.02 });
  });

  it("rejects an absent deposit column instead of assuming zero", async () => {
    await expect(parseSpreadsheet(workbookFile("Other"))).rejects.toThrow("Deposit");
  });

  it("reads editable columns and recalculates derived values", async () => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
      ["Week", "Date", "Withdraw", "Deposit", "Basic %", "accrual", "Balance", "Income"],
      [1, 46066, 0, 1000, 0.005, 5, 1005, 5],
      [2, 46073, 0, 100, 0.005, 5.025, 1110.025, 10.025],
    ]), "2026");
    const bytes = XLSX.write(workbook, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
    const file = { name: "fixture.xlsx", arrayBuffer: async () => bytes } as unknown as File;
    const dataset = await parseSpreadsheet(file);
    expect(dataset.rows).toHaveLength(2);
    expect(dataset.rows[1].balance).toBe(1110.025);
    expect(dataset.rows[1].income).toBe(10.025);
  });

  const yearlyWorkbook = (nextDate: number) => {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
      ["Date", "Withdraw", "Deposited", "Basic %"],
      [46381, 0, 1000, 0.01],
    ]), "2026");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
      ["Notes for this workbook"],
    ]), "Notes");
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([
      ["Basic %", "Deposit", "Date", "Withdraw"],
      [0.01, 0, nextDate, 5],
    ]), "2027");
    return {
      name: "years.xlsx",
      arrayBuffer: async () => XLSX.write(workbook, { bookType: "xlsx", type: "array" }),
    } as File;
  };

  it("imports subsequent financial worksheets and carries totals across tabs", async () => {
    const { rows } = await parseSpreadsheet(yearlyWorkbook(46388));
    expect(rows).toHaveLength(2);
    expect(rows[1]).toMatchObject({
      week: 2, withdraw: 5, accrual: 10.1, balance: 1015.1, income: 20.1, totalDeposit: 1000,
    });
  });

  it("rejects a repeated period across worksheets with its location", async () => {
    await expect(parseSpreadsheet(yearlyWorkbook(46381))).rejects.toThrow(
      /Dates must increase.*worksheet "2027", row 2/,
    );
  });
});
