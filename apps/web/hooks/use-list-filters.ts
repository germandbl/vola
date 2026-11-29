import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { buildListHref, hasActiveFilters } from "@/lib/list-query";

export type FilterValues = Record<string, string | undefined>;

// Espera a que la persona deje de escribir para no pedir la lista con cada tecla.
const SEARCH_DEBOUNCE_MS = 400;

// Cambiar un filtro vuelve a la primera página: la página en la que estaba puede no existir en la lista filtrada.
// Se usa replace y no push: así "atrás" del navegador sale de la lista en vez de recorrer cada letra escrita.
export function useListFilters(basePath: string, filters: FilterValues) {
  const router = useRouter();
  const appliedSearch = filters.search ?? "";
  const [searchText, setSearchText] = useState(appliedSearch);
  // La última búsqueda que pidió este campo, y la última que se vio en la URL.
  const [requestedSearch, setRequestedSearch] = useState(appliedSearch);
  const [seenSearch, setSeenSearch] = useState(appliedSearch);
  const [isPending, startTransition] = useTransition();
  const debounceTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Solo cuando la URL cambia por otro lado (atrás del navegador, limpiar filtros) el campo toma su búsqueda.
  // Si es la búsqueda que pidió este campo, se deja lo escrito: la persona pudo seguir escribiendo mientras cargaba.
  if (appliedSearch !== seenSearch) {
    setSeenSearch(appliedSearch);
    if (appliedSearch !== requestedSearch && !isPending) {
      setRequestedSearch(appliedSearch);
      setSearchText(appliedSearch);
    }
  }

  useEffect(() => cancelPendingSearch, []);

  function cancelPendingSearch() {
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
  }

  function navigate(values: FilterValues) {
    cancelPendingSearch();
    setRequestedSearch(values.search ?? "");
    startTransition(() => {
      router.replace(buildListHref(basePath, values), { scroll: false });
    });
  }

  function searchNow(text: string) {
    const search = text.trim();
    if (search === requestedSearch) return;
    navigate({ ...filters, search });
  }

  function changeSearchText(text: string) {
    setSearchText(text);
    cancelPendingSearch();
    debounceTimeout.current = setTimeout(() => searchNow(text), SEARCH_DEBOUNCE_MS);
  }

  function applyFilter(name: string, value: string | undefined) {
    navigate({ ...filters, search: searchText.trim(), [name]: value });
  }

  // Enter busca sin esperar.
  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    searchNow(searchText);
  }

  return {
    searchText,
    changeSearchText,
    isPending,
    hasFilters: hasActiveFilters(filters),
    applyFilter,
    submitSearch,
  };
}
