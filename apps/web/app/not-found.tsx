import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/public/PublicPageShell";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Página no encontrada · Volá!",
};

export default function NotFound() {
  return (
    <PublicPageShell
      title="No encontramos esta página"
      description="Puede que el enlace esté mal escrito o que la página ya no exista."
    >
      <Button asChild className="self-start">
        <Link href="/">Ir al inicio</Link>
      </Button>
    </PublicPageShell>
  );
}
