import {
  ACCOUNT_REQUEST_TYPE_LABEL,
  AccountRequestType,
  accountRequestListQuerySchema,
  type AccountRequestStatus,
} from "@vola/shared";
import { ListFilters } from "@/components/filters/ListFilters";
import { readListQuery, toQueryString } from "@/lib/list-query";
import { AccountRequestsTable } from "./AccountRequestsTable";

const TYPE_OPTIONS = Object.values(AccountRequestType).map((type) => ({
  value: type,
  label: ACCOUNT_REQUEST_TYPE_LABEL[type],
}));

interface AccountRequestsGroupContentProps {
  status: AccountRequestStatus;
  basePath: string;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function AccountRequestsGroupContent({ status, basePath, searchParams }: AccountRequestsGroupContentProps) {
  // El estado lo da la pestaña, no la URL.
  const query = {
    ...(await readListQuery(accountRequestListQuerySchema.omit({ status: true }), searchParams)),
    status,
  };
  const filters = { search: query.search, type: query.type };

  return (
    <div className="flex flex-col gap-4">
      <ListFilters
        key={toQueryString(filters)}
        basePath={basePath}
        filters={filters}
        search={{ label: "Buscar", placeholder: "Nombre, email, negocio o código" }}
        selects={[{ name: "type", label: "Tipo", allLabel: "Motoristas y comercios", options: TYPE_OPTIONS }]}
      />
      <AccountRequestsTable query={query} basePath={basePath} />
    </div>
  );
}
