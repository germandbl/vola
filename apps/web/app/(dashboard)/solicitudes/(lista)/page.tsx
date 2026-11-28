import { AccountRequestStatus } from "@vola/shared";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { AccountRequestsGroupContent } from "@/components/account-requests/AccountRequestsGroupContent";

export const metadata: Metadata = { title: "Solicitudes pendientes · Volá!" };

export default function PendingAccountRequestsPage({ searchParams }: PageProps<"/solicitudes">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <AccountRequestsGroupContent
        status={AccountRequestStatus.Pending}
        basePath="/solicitudes"
        searchParams={searchParams}
      />
    </Suspense>
  );
}
