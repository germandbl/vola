import { canReviewAccountRequests } from "@vola/shared";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/PageHeader";
import { SectionTabs } from "@/components/SectionTabs";
import { Skeleton } from "@/components/ui/skeleton";
import { getCurrentUser } from "@/lib/current-user";

const REQUEST_TABS = [
  { href: "/solicitudes", label: "Pendientes" },
  { href: "/solicitudes/aprobadas", label: "Aprobadas" },
  { href: "/solicitudes/rechazadas", label: "Rechazadas" },
];

async function AccountRequestsHeader() {
  const currentUser = await getCurrentUser();
  if (!canReviewAccountRequests(currentUser)) notFound();
  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Solicitudes de cuenta"
        description="Motoristas y comercios que quieren entrar a Volá!. Al aprobar, se crea su cuenta."
      />
      <SectionTabs label="Secciones de solicitudes" tabs={REQUEST_TABS} />
    </div>
  );
}

function AccountRequestsHeaderSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <Skeleton className="h-10 w-72" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="h-8 w-80 max-w-full" />
    </div>
  );
}

export default function AccountRequestsLayout({ children }: LayoutProps<"/solicitudes">) {
  return (
    <div className="flex flex-col gap-6">
      <Suspense fallback={<AccountRequestsHeaderSkeleton />}>
        <AccountRequestsHeader />
      </Suspense>
      {children}
    </div>
  );
}
