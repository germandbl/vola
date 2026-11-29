import { MonitorCog } from "lucide-react";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { ListPagination } from "@/components/ListPagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatBillingDate, formatMoney, formatOrderCount } from "@/lib/labels";
import { getPendingSoftwareInvoicesPage } from "@/lib/organizations-data";
import { CreateSoftwareInvoiceDialog } from "./CreateSoftwareInvoiceDialog";

export const SOFTWARE_PAGE_PARAM = "softwarePage";

interface PendingSoftwareInvoicesTableProps {
  softwarePage: number;
  // La página de la otra lista de la misma vista, para no perderla al paginar esta.
  page: number;
}

export async function PendingSoftwareInvoicesTable({ softwarePage, page }: PendingSoftwareInvoicesTableProps) {
  const pendingInvoices = await getPendingSoftwareInvoicesPage(softwarePage);

  if (pendingInvoices.totalItems === 0) {
    return (
      <Empty className="border border-solid bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MonitorCog />
          </EmptyMedia>
          <EmptyTitle>No hay uso del software por facturar</EmptyTitle>
          <EmptyDescription>
            Cuando un cliente con contrato tenga días sin facturar, va a aparecer acá.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Cliente</TableHead>
              <TableHead>Sin facturar desde</TableHead>
              <TableHead>Costo mensual</TableHead>
              <TableHead>Incluidas al mes</TableHead>
              <TableHead>Por orden excedente</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pendingInvoices.items.map((pendingInvoice) => (
              <TableRow key={pendingInvoice.organizationId}>
                <TableCell className="font-semibold">{pendingInvoice.organizationName}</TableCell>
                <TableCell>{formatBillingDate(pendingInvoice.nextPeriodStart)}</TableCell>
                <TableCell>{formatMoney(pendingInvoice.monthlyFee, pendingInvoice.contractCurrency)}</TableCell>
                <TableCell>{formatOrderCount(pendingInvoice.includedOrders)}</TableCell>
                <TableCell>{formatMoney(pendingInvoice.extraOrderFee, pendingInvoice.contractCurrency)}</TableCell>
                <TableCell className="text-right">
                  <CreateSoftwareInvoiceDialog pendingInvoice={pendingInvoice} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ListPagination
        basePath="/facturas/por-facturar"
        page={pendingInvoices.page}
        totalPages={pendingInvoices.totalPages}
        filters={{ page }}
        pageParam={SOFTWARE_PAGE_PARAM}
      />
    </div>
  );
}
