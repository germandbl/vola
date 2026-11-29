import { canManageOrganization, userListQuerySchema } from "@vola/shared";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { ListFilters } from "@/components/filters/ListFilters";
import { OrganizationUsersTable } from "@/components/organizations/OrganizationUsersTable";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/current-user";
import { getOrganization } from "@/lib/organizations-data";
import { readListQuery, toQueryString } from "@/lib/list-query";
import { readIdParam } from "@/lib/route-params";

export const metadata: Metadata = { title: "Usuarios y permisos · Volá!" };

type OrganizationUsersPageProps = PageProps<"/organizaciones/[organizationId]/usuarios">;

async function OrganizationUsers({ params, searchParams }: OrganizationUsersPageProps) {
  const organizationId = readIdParam((await params).organizationId);
  const query = await readListQuery(userListQuerySchema, searchParams);
  const filters = { search: query.search };
  const [currentUser, organization] = await Promise.all([
    getCurrentUser(),
    getOrganization(organizationId),
  ]);
  const canManage = canManageOrganization(currentUser, organizationId);

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Usuarios</h2>
        {canManage && (
          <Button asChild>
            <Link href={`/organizaciones/${organizationId}/usuarios/nuevo`}>
              <Plus data-icon="inline-start" />
              Crear usuario
            </Link>
          </Button>
        )}
      </div>
      <ListFilters
        key={toQueryString(filters)}
        basePath={`/organizaciones/${organizationId}/usuarios`}
        filters={filters}
        search={{ label: "Buscar", placeholder: "Nombre o email" }}
      />
      <OrganizationUsersTable
        organizationId={organizationId}
        organizationType={organization.type}
        canEditPermissions={canManage}
        query={query}
      />
    </section>
  );
}

export default function OrganizationUsersPage(props: OrganizationUsersPageProps) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <OrganizationUsers {...props} />
    </Suspense>
  );
}
