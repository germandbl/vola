import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PublicRequestStatus } from "@/components/account-requests/PublicRequestStatus";
import { PublicPageShell } from "@/components/public/PublicPageShell";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Spinner } from "@/components/ui/spinner";
import { loadPublicRequestStatus } from "@/lib/account-request-status";

export const metadata: Metadata = {
  title: "Estado de tu solicitud · Volá!",
  // El código es privado de cada solicitud: los buscadores no deben indexarlo.
  robots: { index: false, follow: false },
};

type RequestStatusPageProps = PageProps<"/estado-solicitud/[code]">;

async function RequestStatusContent({ params, searchParams }: RequestStatusPageProps) {
  const { code } = await params;
  const { enviada } = await searchParams;
  const request = await loadPublicRequestStatus(code);
  if (!request) redirect(`/estado-solicitud?noEncontrada=${encodeURIComponent(code)}`);

  return (
    <>
      {enviada && (
        <Alert className="border-linea">
          <CircleCheck />
          <AlertDescription className="text-tinta">
            Recibimos tu solicitud. Guardá este código o esta página para ver en qué va.
          </AlertDescription>
        </Alert>
      )}
      <PublicRequestStatus request={request} />
      <Link href="/estado-solicitud" className="self-start text-sm font-semibold text-accion underline-offset-4 hover:underline">
        Buscar otro código
      </Link>
    </>
  );
}

export default function RequestStatusPage({ params, searchParams }: RequestStatusPageProps) {
  return (
    <PublicPageShell title="Estado de tu solicitud">
      <Suspense fallback={<Spinner />}>
        <RequestStatusContent params={params} searchParams={searchParams} />
      </Suspense>
    </PublicPageShell>
  );
}
