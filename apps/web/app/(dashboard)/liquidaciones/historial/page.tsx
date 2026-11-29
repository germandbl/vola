import {
  SETTLEMENT_TYPE_LABEL,
  SettlementType,
  canSettlePlatformCash,
  settlementHistoryQuerySchema,
} from "@vola/shared";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { ListFilters } from "@/components/filters/ListFilters";
import { SettlementHistoryTable } from "@/components/settlements/SettlementHistoryTable";
import { getCurrentUser } from "@/lib/current-user";
import { readListQuery, toQueryString } from "@/lib/list-query";

export const metadata: Metadata = { title: "Historial de liquidaciones · Volá!" };

// Un comercio no participa cuando un motorista le entrega el efectivo a Volá!.
const MERCHANT_SETTLEMENT_TYPES = [SettlementType.DriverToMerchant, SettlementType.PlatformToMerchant];

type SettlementHistoryPageProps = PageProps<"/liquidaciones/historial">;

async function SettlementHistoryContent({ searchParams }: Pick<SettlementHistoryPageProps, "searchParams">) {
  const [query, currentUser] = await Promise.all([
    readListQuery(settlementHistoryQuerySchema, searchParams),
    getCurrentUser(),
  ]);
  const types = canSettlePlatformCash(currentUser) ? Object.values(SettlementType) : MERCHANT_SETTLEMENT_TYPES;
  const filters = { type: query.type, search: query.search };

  return (
    <div className="flex flex-col gap-4">
      <ListFilters
        key={toQueryString(filters)}
        basePath="/liquidaciones/historial"
        filters={filters}
        search={{ label: "Buscar", placeholder: "Motorista o cliente" }}
        selects={[
          {
            name: "type",
            label: "Tipo",
            allLabel: "Todas",
            options: types.map((type) => ({ value: type, label: SETTLEMENT_TYPE_LABEL[type] })),
          },
        ]}
      />
      <SettlementHistoryTable query={query} />
    </div>
  );
}

export default function SettlementHistoryPage({ searchParams }: SettlementHistoryPageProps) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <SettlementHistoryContent searchParams={searchParams} />
    </Suspense>
  );
}
