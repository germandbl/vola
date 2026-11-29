import { describe, expect, it } from "vitest";
import { OrderGroup, orderListQuerySchema } from "./orders.js";
import { organizationListQuerySchema } from "./organizations.js";
import { SettlementType, settlementHistoryQuerySchema } from "./settlements.js";

describe("list filters", () => {
  it("reads every filter from the URL", () => {
    expect(
      orderListQuerySchema.parse({
        page: "2",
        group: OrderGroup.Completed,
        search: "  Doña Mary ",
        from: "2026-11-01",
        to: "2026-11-15",
      }),
    ).toEqual({
      page: 2,
      group: OrderGroup.Completed,
      search: "Doña Mary",
      from: "2026-11-01",
      to: "2026-11-15",
    });
  });

  it("ignores empty or invalid filters instead of failing the whole list", () => {
    expect(
      orderListQuerySchema.parse({ page: "abc", search: "   ", from: "15/11/2026", to: "" }),
    ).toEqual({
      page: 1,
      group: OrderGroup.Active,
      search: undefined,
      from: undefined,
      to: undefined,
    });
    expect(organizationListQuerySchema.parse({ countryId: "Honduras" }).countryId).toBeUndefined();
    expect(settlementHistoryQuerySchema.parse({ type: "otro" }).type).toBeUndefined();
  });

  it("keeps a valid option of a list filter", () => {
    expect(settlementHistoryQuerySchema.parse({ type: SettlementType.DriverToPlatform }).type).toBe(
      SettlementType.DriverToPlatform,
    );
    expect(organizationListQuerySchema.parse({ countryId: "3" }).countryId).toBe(3);
  });
});
