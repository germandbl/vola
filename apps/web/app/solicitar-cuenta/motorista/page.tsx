import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { DriverRequestForm } from "@/components/account-requests/DriverRequestForm";
import { PublicPageShell } from "@/components/public/PublicPageShell";
import { Card, CardContent } from "@/components/ui/card";
import { getCountries } from "@/lib/organizations-data";

export const metadata: Metadata = { title: "Pedí tu cuenta de motorista · Volá!" };

async function DriverRequestFormWithCountries() {
  const countries = await getCountries();
  return <DriverRequestForm countries={countries} />;
}

export default function DriverRequestPage() {
  return (
    <PublicPageShell
      title="Pedí tu cuenta de motorista"
      description="Llená tus datos y subí tus documentos. Cuando la aprobemos, entrás a la app con tu email y tu contraseña."
    >
      <Card>
        <CardContent>
          <Suspense fallback={<TableSkeleton />}>
            <DriverRequestFormWithCountries />
          </Suspense>
        </CardContent>
      </Card>
    </PublicPageShell>
  );
}
