import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { buildListHref, type ListFilterValues } from "@/lib/list-query";

interface ListPaginationProps {
  basePath: string;
  page: number;
  totalPages: number;
  // Los filtros de la lista se mantienen al cambiar de página.
  filters?: ListFilterValues;
  // Otro nombre cuando hay dos listas paginadas en la misma página.
  pageParam?: string;
}

export function ListPagination({
  basePath,
  page,
  totalPages,
  filters = {},
  pageParam = "page",
}: ListPaginationProps) {
  if (totalPages <= 1) return null;
  const hasPreviousPage = page > 1;
  const hasNextPage = page < totalPages;

  return (
    <div className="flex items-center justify-between gap-4">
      <p className="text-sm text-muted-foreground">
        Página {page} de {totalPages}
      </p>
      <Pagination className="mx-0 w-auto">
        <PaginationContent>
          {hasPreviousPage && (
            <PaginationItem>
              <PaginationPrevious
                href={buildListHref(basePath, { ...filters, [pageParam]: page - 1 })}
                text="Anterior"
                aria-label="Ir a la página anterior"
              />
            </PaginationItem>
          )}
          {hasNextPage && (
            <PaginationItem>
              <PaginationNext
                href={buildListHref(basePath, { ...filters, [pageParam]: page + 1 })}
                text="Siguiente"
                aria-label="Ir a la página siguiente"
              />
            </PaginationItem>
          )}
        </PaginationContent>
      </Pagination>
    </div>
  );
}
