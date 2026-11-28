import type { Metadata } from "next";
import { Suspense } from "react";
import { TableSkeleton } from "@/components/TableSkeleton";
import { MerchantRequestForm } from "@/components/account-requests/MerchantRequestForm";
import { PublicPageShell } from "@/components/public/PublicPageShell";
import { Card, CardContent } from "@/components/ui/card";
import { getCountries } from "@/lib/organizations-data";

export const metadata: Metadata = { title: "Pedí tu cuenta de comercio · Volá!" };

async function MerchantRequestFormWithCountries() {
  const countries = await getCountries();
  return <MerchantRequestForm countries={countries} />;
}

export default function MerchantRequestPage() {
  return (
    <PublicPageShell
      title="Pedí tu cuenta de comercio"
      description="Cuando la aprobemos, entrás al panel como administrador de tu comercio."
    >
      <Card>
        <CardContent>
          <Suspense fallback={<TableSkeleton />}>
            <MerchantRequestFormWithCountries />
          </Suspense>
        </CardContent>
      </Card>
    </PublicPageShell>
  );
}
