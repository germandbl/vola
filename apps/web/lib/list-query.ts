import type { ZodType } from "zod";

export type ListFilterValues = Record<string, string | number | undefined>;

type SearchParams = Record<string, string | string[] | undefined>;

const FIRST_PAGE = 1;

// Los parámetros de página: "page", o "softwarePage" cuando una vista tiene dos listas.
const PAGE_PARAM_PATTERN = /^(page|[a-z]+Page)$/;

// La primera página no va en la URL: así una lista recién filtrada siempre arranca desde el principio.
export function toQueryString(values: ListFilterValues): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(values)) {
    if (value === undefined || value === "") continue;
    if (PAGE_PARAM_PATTERN.test(name) && value === FIRST_PAGE) continue;
    params.set(name, String(value));
  }
  return params.toString();
}

export function buildListHref(basePath: string, values: ListFilterValues): string {
  const queryString = toQueryString(values);
  if (!queryString) return basePath;
  return `${basePath}?${queryString}`;
}

// Los esquemas de las listas ignoran los filtros inválidos, así que leerlos nunca falla.
export async function readListQuery<T>(
  schema: ZodType<T>,
  searchParams: Promise<SearchParams>,
): Promise<T> {
  const values: Record<string, string | undefined> = {};
  for (const [name, value] of Object.entries(await searchParams)) {
    values[name] = Array.isArray(value) ? value[0] : value;
  }
  return schema.parse(values);
}

// Lo que eligió la persona para filtrar, sin la página: se mantiene al paginar y decide el mensaje de lista vacía.
export function findFilters(query: ListFilterValues): ListFilterValues {
  return Object.fromEntries(Object.entries(query).filter(([name]) => name !== "page"));
}

export function hasActiveFilters(filters: ListFilterValues): boolean {
  return Object.values(filters).some((value) => value !== undefined && value !== "");
}
