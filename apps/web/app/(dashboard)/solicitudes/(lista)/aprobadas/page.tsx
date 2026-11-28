import { AccountRequestStatus } from "@vola/shared";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { AccountRequestsGroupContent } from "@/components/account-requests/AccountRequestsGroupContent";

export const metadata: Metadata = { title: "Solicitudes aprobadas · Volá!" };

export default function ApprovedAccountRequestsPage({ searchParams }: PageProps<"/solicitudes/aprobadas">) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <AccountRequestsGroupContent
        status={AccountRequestStatus.Approved}
        basePath="/solicitudes/aprobadas"
        searchParams={searchParams}
      />
    </Suspense>
  );
}
