import { describe, expect, it } from "vitest";
import { findReportPeriodIssue } from "./reports.js";

describe("findReportPeriodIssue", () => {
  it("accepts a single day and a whole year", () => {
    expect(findReportPeriodIssue("2026-12-06", "2026-12-06")).toBeNull();
    expect(findReportPeriodIssue("2026-01-01", "2026-12-31")).toBeNull();
  });

  it("rejects a period that ends before it starts or lasts more than a year", () => {
    expect(findReportPeriodIssue("2026-12-06", "2026-12-05")).toBe(
      "La fecha de inicio tiene que ser antes de la fecha final.",
    );
    expect(findReportPeriodIssue("2025-01-01", "2026-12-31")).toBe(
      "Elegí un período de hasta un año.",
    );
  });
});
