import type { Metadata } from "next";
import { PublicPageShell } from "@/components/public/PublicPageShell";
import { RetryButton } from "@/components/public/RetryButton";

export const metadata: Metadata = {
  title: "Sin conexión · Volá!",
  robots: { index: false },
};

// El service worker guarda esta página al instalarse y la muestra cuando no hay internet.
export default function OfflinePage() {
  return (
    <PublicPageShell
      title="No hay conexión"
      description="Revisá tu internet. Los pedidos y el efectivo necesitan datos al día, así que el panel vuelve cuando haya conexión."
    >
      <RetryButton />
    </PublicPageShell>
  );
}
