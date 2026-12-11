import type { CurrencyAmount } from "@vola/shared";
import { UserRoundPlus } from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { formatMoney } from "@/lib/labels";
import { getDashboard } from "@/lib/organizations-data";
import { DailyDeliveriesChart } from "./DailyDeliveriesChart";
import { OrderFunnelCard } from "./OrderFunnelCard";
import { StatTile } from "./StatTile";
import { TopBranchesCard } from "./TopBranchesCard";

// Cada país cobra en su moneda: Volá! ve una línea por moneda.
function SalesValue({ sales }: { sales: CurrencyAmount[] }) {
  if (sales.length === 0) return formatMoney(0, null);
  return (
    <span className="flex flex-col">
      {sales.map((sale) => (
        <span key={sale.currency ?? "sin-moneda"}>{formatMoney(sale.amount, sale.currency)}</span>
      ))}
    </span>
  );
}

function formatRequestCount(count: number): string {
  if (count === 1) return "Tenés 1 solicitud de cuenta por revisar";
  return `Tenés ${count} solicitudes de cuenta por revisar`;
}

export async function HomeDashboard() {
  const dashboard = await getDashboard();
  const { today } = dashboard;
  const pendingRequestCount = dashboard.pendingAccountRequestCount ?? 0;

  return (
    <div className="flex flex-col gap-6">
      {pendingRequestCount > 0 && (
        <Alert className="bg-bruma">
          <UserRoundPlus />
          <AlertTitle>{formatRequestCount(pendingRequestCount)}</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            Comercios y motoristas esperan tu respuesta.
            <Button asChild variant="outline" size="sm">
              <Link href="/solicitudes">Revisar solicitudes</Link>
            </Button>
          </AlertDescription>
        </Alert>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatTile
          title="Órdenes de hoy"
          value={today.orderCount}
          detail={`Entregadas: ${today.deliveredCount} · Canceladas: ${today.cancelledCount}`}
        />
        <StatTile
          title="Ventas de hoy"
          value={<SalesValue sales={today.sales} />}
          detail="Solo órdenes entregadas."
        />
        <StatTile
          title="Órdenes en curso"
          value={dashboard.activeCount}
          detail={`Sin motorista: ${dashboard.withoutDriverCount}`}
          href="/ordenes"
        />
        <StatTile
          title="Motoristas en ruta"
          value={dashboard.driversOnRouteCount}
          detail="Con al menos una orden en curso."
          href="/mapa"
        />
      </div>
      <OrderFunnelCard funnel={dashboard.funnelThisMonth} />
      <div className="grid gap-4 lg:grid-cols-3">
        <DailyDeliveriesChart days={dashboard.dailyDeliveries} />
        <TopBranchesCard branches={dashboard.topBranchesThisMonth} />
      </div>
    </div>
  );
}
