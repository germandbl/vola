import type { DriverReportRow } from "@vola/shared";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/labels";

const distanceFormatter = new Intl.NumberFormat("es-HN", { maximumFractionDigits: 1 });

function formatMinutes(minutes: number | null): string {
  if (minutes === null) return "—";
  return `${minutes} min`;
}

interface DriverReportTableProps {
  rows: DriverReportRow[];
}

export function DriverReportTable({ rows }: DriverReportTableProps) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">Ningún motorista llevó órdenes en este período.</p>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Motorista</TableHead>
          <TableHead className="text-right">Entregadas</TableHead>
          <TableHead className="text-right">Canceladas</TableHead>
          <TableHead className="text-right">Distancia</TableHead>
          <TableHead className="text-right">Efectivo cobrado</TableHead>
          <TableHead className="text-right">Promedio por entrega</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={`${row.driverId}-${row.currency}`}>
            <TableCell>
              <div className="font-semibold">{row.driverName}</div>
              <div className="text-sm text-muted-foreground">{row.organizationName}</div>
            </TableCell>
            <TableCell className="text-right">{row.deliveredCount}</TableCell>
            <TableCell className="text-right">{row.cancelledCount}</TableCell>
            <TableCell className="text-right">{distanceFormatter.format(row.distanceKm)} km</TableCell>
            <TableCell className="text-right">{formatMoney(row.cashCollected, row.currency)}</TableCell>
            <TableCell className="text-right">{formatMinutes(row.averageDeliveryMinutes)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
