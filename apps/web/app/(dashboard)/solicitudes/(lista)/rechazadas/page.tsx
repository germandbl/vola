import { AccountRequestStatus } from "@vola/shared";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { AccountRequestsGroupContent } from "@/components/account-requests/AccountRequestsGroupContent";

export const metadata: Metadata = { title: "Solicitudes rechazadas · Volá!" };

export default function RejectedAccountRequestsPage({ searchParams }: PageProps<"/solicitudes/rechazadas">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <AccountRequestsGroupContent
        status={AccountRequestStatus.Rejected}
        basePath="/solicitudes/rechazadas"
        searchParams={searchParams}
      />
    </Suspense>
  );
}
