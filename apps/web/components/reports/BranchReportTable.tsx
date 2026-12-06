import type { BranchReportRow } from "@vola/shared";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatMoney } from "@/lib/labels";

interface BranchReportTableProps {
  rows: BranchReportRow[];
}

export function BranchReportTable({ rows }: BranchReportTableProps) {
  if (rows.length === 0) {
    return <p className="text-sm text-muted-foreground">No hay órdenes en este período.</p>;
  }
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Sucursal</TableHead>
          <TableHead className="text-right">Órdenes</TableHead>
          <TableHead className="text-right">Entregadas</TableHead>
          <TableHead className="text-right">Canceladas</TableHead>
          <TableHead className="text-right">Ventas</TableHead>
          <TableHead className="text-right">En efectivo</TableHead>
          <TableHead className="text-right">Cargo de Volá!</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.branchId}>
            <TableCell>
              <div className="font-semibold">{row.merchantName}</div>
              <div className="text-sm text-muted-foreground">{row.branchName}</div>
            </TableCell>
            <TableCell className="text-right">{row.orderCount}</TableCell>
            <TableCell className="text-right">{row.deliveredCount}</TableCell>
            <TableCell className="text-right">{row.cancelledCount}</TableCell>
            <TableCell className="text-right font-semibold">{formatMoney(row.sales, row.currency)}</TableCell>
            <TableCell className="text-right">{formatMoney(row.cashSales, row.currency)}</TableCell>
            <TableCell className="text-right">{formatMoney(row.volaDeliveryFees, row.currency)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
