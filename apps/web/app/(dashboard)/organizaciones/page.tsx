import { RoleName, organizationListQuerySchema } from "@vola/shared";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/PageHeader";
import { TableSkeleton } from "@/components/TableSkeleton";
import { ListFilters } from "@/components/filters/ListFilters";
import { OrganizationsTable } from "@/components/organizations/OrganizationsTable";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/current-user";
import { readListQuery, toQueryString } from "@/lib/list-query";
import { getCountries } from "@/lib/organizations-data";

export const metadata: Metadata = { title: "Organizaciones · Volá!" };

async function OrganizationsList({
  searchParams,
}: Pick<PageProps<"/organizaciones">, "searchParams">) {
  const [query, countries] = await Promise.all([
    readListQuery(organizationListQuerySchema, searchParams),
    getCountries(),
  ]);
  const filters = { search: query.search, countryId: query.countryId?.toString() };

  return (
    <div className="flex flex-col gap-4">
      <ListFilters
        key={toQueryString(filters)}
        basePath="/organizaciones"
        filters={filters}
        search={{ label: "Buscar", placeholder: "Nombre de la organización" }}
        selects={[
          {
            name: "countryId",
            label: "País",
            allLabel: "Todos los países",
            options: countries.map((country) => ({ value: country.id.toString(), label: country.name })),
          },
        ]}
      />
      <OrganizationsTable query={query} />
    </div>
  );
}

async function CreateOrganizationButton() {
  const currentUser = await getCurrentUser();
  if (currentUser.role !== RoleName.Superadmin) return null;

  return (
    <Button asChild>
      <Link href="/organizaciones/nueva">
        <Plus data-icon="inline-start" />
        Crear organización
      </Link>
    </Button>
  );
}

export default function OrganizationsPage({ searchParams }: PageProps<"/organizaciones">) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Organizaciones"
        description="Clientes que usan Volá! y sus comercios."
        action={
          <Suspense fallback={null}>
            <CreateOrganizationButton />
          </Suspense>
        }
      />
      <Suspense fallback={<TableSkeleton />}>
        <OrganizationsList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
