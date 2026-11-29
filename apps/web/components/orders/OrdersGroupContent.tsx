import { OrderGroup, canViewAllOrders, canViewOrders, orderListQuerySchema } from "@vola/shared";
import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/current-user";
import { readListQuery, toQueryString } from "@/lib/list-query";
import { ORDER_GROUP_PATH } from "@/lib/order-groups";
import { LiveRefreshProvider } from "@/components/LiveRefreshProvider";
import { LiveRefreshToolbar } from "@/components/LiveRefreshToolbar";
import { ListFilters } from "@/components/filters/ListFilters";
import { OrderDetailSheet } from "./OrderDetailSheet";
import { OrdersTable } from "./OrdersTable";

interface OrdersGroupContentProps {
  group: OrderGroup;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

// Lo comparten las pestañas Activas, Completadas y Canceladas: solo cambia el grupo de órdenes.
export async function OrdersGroupContent({ group, searchParams }: OrdersGroupContentProps) {
  // El grupo lo da la pestaña, no la URL.
  const query = { ...(await readListQuery(orderListQuerySchema.omit({ group: true }), searchParams)), group };
  const currentUser = await getCurrentUser();
  if (!canViewOrders(currentUser)) notFound();
  // Las activas son pocas y de hoy: filtrar por fecha solo sirve en el historial.
  const hasDateRange = group !== OrderGroup.Active;
  const filters = hasDateRange
    ? { search: query.search, from: query.from, to: query.to }
    : { search: query.search };

  const content = (
    <>
      <ListFilters
        key={toQueryString(filters)}
        basePath={ORDER_GROUP_PATH[group]}
        filters={filters}
        search={{ label: "Buscar", placeholder: "Número, cliente, teléfono o comercio" }}
        hasDateRange={hasDateRange}
      />
      <OrdersTable
        query={{ ...query, ...filters }}
        filters={filters}
        showOrganization={canViewAllOrders(currentUser)}
        currentUser={currentUser}
      />
      <OrderDetailSheet currentUser={currentUser} />
    </>
  );
  // Solo las activas se actualizan solas: son las que todavía cambian de estado, preparación o motorista.
  if (group !== OrderGroup.Active) return <div className="flex flex-col gap-4">{content}</div>;
  return (
    <LiveRefreshProvider>
      <div className="flex gap-3 justify-between">
        <LiveRefreshToolbar description="Las órdenes activas se actualizan solas cada 10 segundos." />
        {content}
      </div>
    </LiveRefreshProvider>
  );
}
