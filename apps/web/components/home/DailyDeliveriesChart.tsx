import type { DailyDeliveries } from "@vola/shared";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { formatShortDay } from "@/lib/labels";

// Con 14 días, una etiqueta cada dos días se lee sin amontonarse en el celular.
const LABEL_EVERY_DAYS = 2;

function formatDeliveryCount(count: number): string {
  if (count === 1) return "1 entrega";
  return `${count} entregas`;
}

function findBarHeightPercent(deliveredCount: number, maxCount: number): number {
  if (maxCount === 0) return 0;
  return (deliveredCount / maxCount) * 100;
}

interface DailyDeliveriesChartProps {
  days: DailyDeliveries[];
}

export function DailyDeliveriesChart({ days }: DailyDeliveriesChartProps) {
  const maxCount = Math.max(...days.map((day) => day.deliveredCount));
  const totalCount = days.reduce((sum, day) => sum + day.deliveredCount, 0);
  const lastDayIndex = days.length - 1;

  return (
    <Card className="lg:col-span-2">
      <CardHeader>
        <CardTitle className="text-lg">Entregas de los últimos {days.length} días</CardTitle>
        <CardDescription>{formatDeliveryCount(totalCount)} en total.</CardDescription>
      </CardHeader>
      <CardContent>
        <div aria-hidden className="flex h-44 items-end gap-1 border-b border-linea">
          {days.map((day) => (
            <Tooltip key={day.date}>
              <TooltipTrigger asChild>
                <div className="group flex h-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-sm bg-marino group-hover:bg-tinta"
                    style={{ height: `${findBarHeightPercent(day.deliveredCount, maxCount)}%` }}
                  />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                {formatShortDay(day.date)}: {formatDeliveryCount(day.deliveredCount)}
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
        <div aria-hidden className="mt-2 flex gap-1 text-xs text-muted-foreground">
          {days.map((day, index) => (
            <span key={day.date} className="flex-1 text-center whitespace-nowrap">
              {(lastDayIndex - index) % LABEL_EVERY_DAYS === 0 ? formatShortDay(day.date) : ""}
            </span>
          ))}
        </div>
        <ul className="sr-only">
          {days.map((day) => (
            <li key={day.date}>
              {formatShortDay(day.date)}: {formatDeliveryCount(day.deliveredCount)}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
