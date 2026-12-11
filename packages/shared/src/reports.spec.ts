import { describe, expect, it } from "vitest";
import { calculateDeliveryRatePercent, findReportPeriodIssue } from "./reports.js";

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

describe("calculateDeliveryRatePercent", () => {
  it("rounds the share of created orders that were delivered", () => {
    const funnel = { createdCount: 3, assignedCount: 3, pickedUpCount: 2, deliveredCount: 2 };
    expect(calculateDeliveryRatePercent(funnel)).toBe(67);
  });

  it("has no rate when no orders were created", () => {
    const funnel = { createdCount: 0, assignedCount: 0, pickedUpCount: 0, deliveredCount: 0 };
    expect(calculateDeliveryRatePercent(funnel)).toBeNull();
  });
});
