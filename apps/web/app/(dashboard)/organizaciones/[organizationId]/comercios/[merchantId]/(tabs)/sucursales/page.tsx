import { canManageMerchants } from "@vola/shared";
import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { BranchesTable } from "@/components/branches/BranchesTable";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/current-user";
import { readIdParam, readPageNumber } from "@/lib/route-params";

export const metadata: Metadata = { title: "Sucursales · Volá!" };

type MerchantBranchesPageProps =
  PageProps<"/organizaciones/[organizationId]/comercios/[merchantId]/sucursales">;

async function MerchantBranches({ params, searchParams }: MerchantBranchesPageProps) {
  const routeParams = await params;
  const page = readPageNumber((await searchParams).page);
  const organizationId = readIdParam(routeParams.organizationId);
  const merchantId = readIdParam(routeParams.merchantId);
  const currentUser = await getCurrentUser();
  const merchantPath = `/organizaciones/${organizationId}/comercios/${merchantId}`;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-2xl font-bold">Sucursales</h2>
        {canManageMerchants(currentUser, organizationId) && (
          <Button asChild>
            <Link href={`${merchantPath}/sucursales/nueva`}>
              <Plus data-icon="inline-start" />
              Crear sucursal
            </Link>
          </Button>
        )}
      </div>
      <BranchesTable merchantPath={merchantPath} merchantId={merchantId} page={page} />
    </section>
  );
}

export default function MerchantBranchesPage(props: MerchantBranchesPageProps) {
  return (
    <Suspense fallback={<TableSkeleton />}>
      <MerchantBranches {...props} />
    </Suspense>
  );
}
