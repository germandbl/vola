"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";
import "./globals.css";

interface GlobalErrorProps {
  error: Error & { digest?: string };
}

// Solo aparece si falla el layout raíz; reemplaza toda la página, por eso lleva su propio html.
export default function GlobalError({ error }: GlobalErrorProps) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="es">
      <body className="min-h-screen">
        <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-2 px-4">
          <h1 className="text-2xl font-bold">No pudimos cargar Volá!</h1>
          <p className="text-muted-foreground">Algo falló de nuestro lado. Recargá la página en un momento.</p>
        </main>
      </body>
    </html>
  );
}
