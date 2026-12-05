import { Bike, Store, type LucideIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PublicPageShell } from "@/components/public/PublicPageShell";

export const metadata: Metadata = {
  title: "Pedí tu cuenta · Volá!",
  description: "Pedí una cuenta de motorista o de comercio en Volá!.",
};

interface AccountOption {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
}

const ACCOUNT_OPTIONS: AccountOption[] = [
  {
    href: "/solicitar-cuenta/motorista",
    title: "Quiero ser motorista",
    description: "Entregá pedidos con Volá!. Te pedimos tu documento de identidad y tu licencia.",
    icon: Bike,
  },
  {
    href: "/solicitar-cuenta/comercio",
    title: "Tengo un comercio",
    description: "Manejá tus órdenes, tus motoristas y tus cobros desde el panel.",
    icon: Store,
  },
];

export default function RequestAccountPage() {
  return (
    <PublicPageShell title="Pedí tu cuenta" description="Revisamos cada solicitud y te respondemos en la página de estado.">
      <ul className="flex flex-col gap-4">
        {ACCOUNT_OPTIONS.map((option) => (
          <li key={option.href}>
            <Link
              href={option.href}
              className="flex items-start gap-4 rounded-2xl border bg-card p-4 transition-colors hover:bg-bruma focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-nube">
                <option.icon className="size-6" />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-lg font-semibold">{option.title}</span>
                <span className="text-sm text-muted-foreground">{option.description}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-sm">
        ¿Ya la enviaste?{" "}
        <Link href="/estado-solicitud" className="font-semibold text-accion underline-offset-4 hover:underline">
          Revisá su estado
        </Link>
      </p>
      <p className="text-sm">
        Antes de enviarla, leé nuestra{" "}
        <Link href="/privacidad" className="font-semibold text-accion underline-offset-4 hover:underline">
          Política de privacidad
        </Link>
      </p>
    </PublicPageShell>
  );
}
