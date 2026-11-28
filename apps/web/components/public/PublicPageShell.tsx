import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { SpeedTrail } from "./SpeedTrail";

interface PublicPageShellProps {
  title: string;
  description?: string;
  children: ReactNode;
}

// Las páginas sin sesión (pedir cuenta y ver el estado) comparten la portada del inicio de sesión.
export function PublicPageShell({ title, description, children }: PublicPageShellProps) {
  return (
    <main className="flex min-h-screen flex-col gap-6 py-10">
      <SpeedTrail />
      <div className="mx-auto flex w-full max-w-xl flex-col gap-10 px-4">
        <Link href="/login" className="self-start rounded-sm" aria-label="Volá!, ir a iniciar sesión">
          <Logo tone="color" size="medio" />
        </Link>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl font-bold">{title}</h1>
            {description && <p className="text-muted-foreground">{description}</p>}
          </div>
          {children}
        </div>
      </div>
    </main>
  );
}
