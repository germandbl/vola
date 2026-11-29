import { MapPin } from "lucide-react";
import { ViewDetailButton } from "@/components/ViewDetailButton";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { ListPagination } from "@/components/ListPagination";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getBranchesPage } from "@/lib/organizations-data";

interface BranchesTableProps {
  merchantPath: string;
  merchantId: number;
  page: number;
}

export async function BranchesTable({ merchantPath, merchantId, page }: BranchesTableProps) {
  const branches = await getBranchesPage(merchantId, page);

  if (branches.totalItems === 0) {
    return (
      <Empty className="border border-solid bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MapPin />
          </EmptyMedia>
          <EmptyTitle>Este comercio no tiene sucursales</EmptyTitle>
          <EmptyDescription>Registrá la primera con su ubicación y horario.</EmptyDescription>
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
              <TableHead>Sucursal</TableHead>
              <TableHead>Dirección</TableHead>
              <TableHead>
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {branches.items.map((branch) => (
              <TableRow key={branch.id}>
                <TableCell className="font-semibold">{branch.name}</TableCell>
                <TableCell className="whitespace-normal">{branch.address}</TableCell>
                <TableCell className="text-right">
                  <ViewDetailButton href={`${merchantPath}/sucursales/${branch.id}`} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <ListPagination
        basePath={`${merchantPath}/sucursales`}
        page={branches.page}
        totalPages={branches.totalPages}
      />
    </div>
  );
}
