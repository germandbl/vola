import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RequestCodeForm } from "@/components/account-requests/RequestCodeForm";
import { PublicPageShell } from "@/components/public/PublicPageShell";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Estado de tu solicitud · Volá!",
  description: "Escribí el código de tu solicitud para ver si ya la revisamos.",
};

async function RequestCodeFormWithSearch({ searchParams }: Pick<PageProps<"/estado-solicitud">, "searchParams">) {
  const { noEncontrada } = await searchParams;
  const notFoundCode = typeof noEncontrada === "string" ? noEncontrada : undefined;
  return <RequestCodeForm notFoundCode={notFoundCode} />;
}

export default function RequestStatusLookupPage({ searchParams }: PageProps<"/estado-solicitud">) {
  return (
    <PublicPageShell
      title="Revisá el estado de tu solicitud"
      description="Escribí el código que te dimos al enviarla."
    >
      <Card>
        <CardContent>
          <Suspense>
            <RequestCodeFormWithSearch searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
      <p className="text-sm">
        ¿Todavía no tenés cuenta?{" "}
        <Link href="/solicitar-cuenta" className="font-semibold text-accion underline-offset-4 hover:underline">
          Pedí tu cuenta
        </Link>
      </p>
    </PublicPageShell>
  );
}
