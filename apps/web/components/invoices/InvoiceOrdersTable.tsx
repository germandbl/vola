import { ListPagination } from "@/components/ListPagination";
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatDateTime, formatMoney } from "@/lib/labels";
import { getInvoiceOrdersPage } from "@/lib/organizations-data";

interface InvoiceOrdersTableProps {
  invoiceId: number;
  page: number;
  amount: number;
  currency: string | null;
}

export async function InvoiceOrdersTable({ invoiceId, page, amount, currency }: InvoiceOrdersTableProps) {
  const orders = await getInvoiceOrdersPage(invoiceId, page);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Orden</TableHead>
              <TableHead>Comercio</TableHead>
              <TableHead>Cliente</TableHead>
              <TableHead>Entregada</TableHead>
              <TableHead className="text-right">Envío</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.items.map((order) => (
              <TableRow key={order.id}>
                <TableCell className="font-semibold">#{order.id}</TableCell>
                <TableCell>{order.merchantName}</TableCell>
                <TableCell>{order.customerName}</TableCell>
                <TableCell>{formatDateTime(order.deliveredAt)}</TableCell>
                <TableCell className="text-right">{formatMoney(order.deliveryFee, order.currency)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={4} className="font-semibold">
                Total de la factura
              </TableCell>
              <TableCell className="text-right font-semibold">{formatMoney(amount, currency)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </div>
      <ListPagination basePath={`/facturas/${invoiceId}`} page={orders.page} totalPages={orders.totalPages} />
    </div>
  );
}
