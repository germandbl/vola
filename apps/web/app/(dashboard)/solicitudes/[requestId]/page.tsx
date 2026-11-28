import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { AccountRequestDetailContent } from "@/components/account-requests/AccountRequestDetailContent";
import { Button } from "@/components/ui/button";
import { readIdParam } from "@/lib/route-params";

export const metadata: Metadata = { title: "Solicitud de cuenta · Volá!" };

type AccountRequestPageProps = PageProps<"/solicitudes/[requestId]">;

async function AccountRequestContent({ params }: Pick<AccountRequestPageProps, "params">) {
  const requestId = readIdParam((await params).requestId);
  return <AccountRequestDetailContent requestId={requestId} />;
}

export default function AccountRequestPage({ params }: AccountRequestPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" className="self-start">
        <Link href="/solicitudes">
          <ArrowLeft data-icon="inline-start" />
          Volver a solicitudes
        </Link>
      </Button>
      <Suspense fallback={<TableSkeleton />}>
        <AccountRequestContent params={params} />
      </Suspense>
    </div>
  );
}
