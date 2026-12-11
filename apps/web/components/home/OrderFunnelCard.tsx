import { calculateDeliveryRatePercent, type OrderFunnel } from "@vola/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

interface FunnelStep {
  label: string;
  count: number;
}

function listFunnelSteps(funnel: OrderFunnel): FunnelStep[] {
  return [
    { label: "Creadas", count: funnel.createdCount },
    { label: "Con motorista", count: funnel.assignedCount },
    { label: "Recogidas en sucursal", count: funnel.pickedUpCount },
    { label: "Entregadas", count: funnel.deliveredCount },
  ];
}

function calculateSharePercent(count: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((count / total) * 100);
}

function formatDeliveryRate(funnel: OrderFunnel): string {
  const deliveryRatePercent = calculateDeliveryRatePercent(funnel);
  if (deliveryRatePercent === null) return "Sin órdenes";
  return `${deliveryRatePercent}%`;
}

interface OrderFunnelCardProps {
  funnel: OrderFunnel;
}

export function OrderFunnelCard({ funnel }: OrderFunnelCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>Tasa de entrega del mes</CardDescription>
        <CardTitle className="text-4xl font-bold">{formatDeliveryRate(funnel)}</CardTitle>
        <p className="text-sm text-muted-foreground">
          De las órdenes creadas este mes, cuántas llegaron al cliente.
        </p>
      </CardHeader>
      <CardContent>
        <ol className="flex flex-col gap-4">
          {listFunnelSteps(funnel).map((step) => {
            const sharePercent = calculateSharePercent(step.count, funnel.createdCount);
            return (
              <li key={step.label} className="flex flex-col gap-1">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-semibold">{step.label}</span>
                  <span>
                    {step.count} <span className="text-muted-foreground">· {sharePercent}%</span>
                  </span>
                </div>
                <Progress value={sharePercent} aria-label={`${step.label}: ${sharePercent}%`} className="h-3" />
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
