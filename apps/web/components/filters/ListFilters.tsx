"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";
import { useListFilters, type FilterValues } from "@/hooks/use-list-filters";
import { SelectFilter, type SelectFilterConfig } from "./SelectFilter";

interface ListFiltersProps {
  basePath: string;
  filters: FilterValues;
  search?: { label: string; placeholder: string };
  selects?: SelectFilterConfig[];
  hasDateRange?: boolean;
  // Lo que va a la derecha de los filtros, en la misma fila; por ejemplo, actualizar la lista.
  actions?: ReactNode;
}

export function ListFilters({
  basePath,
  filters,
  search,
  selects = [],
  hasDateRange = false,
  actions,
}: ListFiltersProps) {
  const listFilters = useListFilters(basePath, filters);

  return (
    <form
      onSubmit={listFilters.submitSearch}
      role="search"
      className="flex flex-wrap items-end gap-3"
    >
      {search && (
        <Field className="w-full sm:w-80">
          <FieldLabel htmlFor="filter-search">{search.label}</FieldLabel>
          <InputGroup>
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              id="filter-search"
              type="search"
              placeholder={search.placeholder}
              value={listFilters.searchText}
              onChange={(event) => listFilters.changeSearchText(event.target.value)}
            />
            {listFilters.isPending && (
              <InputGroupAddon align="inline-end">
                <Spinner aria-label="Buscando" />
              </InputGroupAddon>
            )}
          </InputGroup>
        </Field>
      )}
      {selects.map((filter) => (
        <SelectFilter
          key={filter.name}
          filter={filter}
          value={filters[filter.name]}
          onChange={listFilters.applyFilter}
        />
      ))}
      {hasDateRange && (
        <>
          <Field className="w-full sm:w-44">
            <FieldLabel htmlFor="filter-from">Creadas desde</FieldLabel>
            <Input
              id="filter-from"
              type="date"
              value={filters.from ?? ""}
              onChange={(event) => listFilters.applyFilter("from", event.target.value)}
            />
          </Field>
          <Field className="w-full sm:w-44">
            <FieldLabel htmlFor="filter-to">Hasta</FieldLabel>
            <Input
              id="filter-to"
              type="date"
              value={filters.to ?? ""}
              onChange={(event) => listFilters.applyFilter("to", event.target.value)}
            />
          </Field>
        </>
      )}
      {/* Al menos el alto de los campos para quedar centrados con ellos; crece para dejar las acciones a la derecha. */}
      <div className="flex min-h-11 grow flex-wrap items-center gap-2">
        {/* Sin campo de búsqueda, la carga se muestra acá. */}
        {listFilters.isPending && !search && <Spinner aria-label="Filtrando" />}
        {listFilters.hasFilters && (
          <Button asChild variant="ghost">
            <Link href={basePath}>
              <X data-icon="inline-start" />
              Limpiar filtros
            </Link>
          </Button>
        )}
        {actions && <div className="ml-auto flex items-center">{actions}</div>}
      </div>
    </form>
  );
}
