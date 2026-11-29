import {
  DRIVER_AVAILABILITY_LABEL,
  DriverAvailability,
  canAccessDrivers,
  canManageAllDrivers,
  driverListQuerySchema,
} from "@vola/shared";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/PageHeader";
import { TableSkeleton } from "@/components/TableSkeleton";
import { ListFilters } from "@/components/filters/ListFilters";
import type { SelectFilterConfig } from "@/components/filters/SelectFilter";
import { DriversTable } from "@/components/drivers/DriversTable";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/current-user";
import { readListQuery, toQueryString } from "@/lib/list-query";
import { getDriverOwnerOptions } from "@/lib/organizations-data";

export const metadata: Metadata = { title: "Motoristas · Volá!" };

const AVAILABILITY_FILTER: SelectFilterConfig = {
  name: "availability",
  label: "Disponibilidad",
  allLabel: "Todos",
  options: Object.values(DriverAvailability).map((availability) => ({
    value: availability,
    label: DRIVER_AVAILABILITY_LABEL[availability],
  })),
};

async function findOwnerFilter(): Promise<SelectFilterConfig> {
  const owners = await getDriverOwnerOptions();
  return {
    name: "ownerId",
    label: "Pertenece a",
    allLabel: "Todos",
    options: owners.map((owner) => ({ value: owner.id.toString(), label: owner.name })),
  };
}

type DriversPageProps = PageProps<"/motoristas">;

async function DriversContent({ searchParams }: Pick<DriversPageProps, "searchParams">) {
  const currentUser = await getCurrentUser();
  if (!canAccessDrivers(currentUser)) notFound();
  const isPlatformUser = canManageAllDrivers(currentUser);
  const query = await readListQuery(driverListQuerySchema, searchParams);
  // Un cliente solo ve sus propios motoristas: filtrar por dueño no le sirve.
  const selects = isPlatformUser ? [await findOwnerFilter(), AVAILABILITY_FILTER] : [AVAILABILITY_FILTER];
  const filters = {
    search: query.search,
    ownerId: query.ownerId?.toString(),
    availability: query.availability,
  };

  return (
    <>
      <PageHeader
        title="Motoristas"
        description={
          isPlatformUser
            ? "Motoristas de la plataforma y de cada cliente."
            : "Tu propio equipo de entrega. Solo tu organización los ve."
        }
        action={
          <Button asChild>
            <Link href="/motoristas/nuevo">
              <Plus data-icon="inline-start" />
              Crear motorista
            </Link>
          </Button>
        }
      />
      <ListFilters
        key={toQueryString(filters)}
        basePath="/motoristas"
        filters={filters}
        search={{ label: "Buscar", placeholder: "Nombre, email o teléfono" }}
        selects={selects}
      />
      <DriversTable query={query} showOwner={isPlatformUser} />
    </>
  );
}

export default function DriversPage({ searchParams }: DriversPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<TableSkeleton />}>
        <DriversContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
