import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { buildListHref, hasActiveFilters } from "@/lib/list-query";

export type FilterValues = Record<string, string | undefined>;

// Cambiar un filtro vuelve a la primera página: la página en la que estaba puede no existir en la lista filtrada.
export function useListFilters(basePath: string, filters: FilterValues) {
  const router = useRouter();
  const [searchText, setSearchText] = useState(filters.search ?? "");
  const [isPending, startTransition] = useTransition();

  function navigate(values: FilterValues) {
    startTransition(() => {
      router.push(buildListHref(basePath, values));
    });
  }

  function applyFilter(name: string, value: string | undefined) {
    navigate({ ...filters, search: searchText.trim(), [name]: value });
  }

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    navigate({ ...filters, search: searchText.trim() });
  }

  return {
    searchText,
    setSearchText,
    isPending,
    hasFilters: hasActiveFilters(filters),
    applyFilter,
    submitSearch,
  };
}
