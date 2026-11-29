import { PAGE_SIZE, type Paginated } from '@vola/shared';

export function getPageOffset(page: number): number {
  return (page - 1) * PAGE_SIZE;
}

// Para listas que se arman agrupando o calculando: se pagina el resultado completo antes de responder.
export function paginateItems<T>(items: T[], page: number): Paginated<T> {
  const offset = getPageOffset(page);
  return toPaginated(items.slice(offset, offset + PAGE_SIZE), page, items.length);
}

export function toPaginated<T>(
  items: T[],
  page: number,
  totalItems: number,
): Paginated<T> {
  return {
    items,
    page,
    pageSize: PAGE_SIZE,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / PAGE_SIZE)),
  };
}
