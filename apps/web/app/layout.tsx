import type { Metadata, Viewport } from "next";
import { Outfit } from "next/font/google";
import { colors } from "@vola/shared";
import { ServiceWorkerRegistration } from "@/components/ServiceWorkerRegistration";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["400", "600", "700", "800"],
});

const SITE_DESCRIPTION =
  "Panel de Volá! para comercios en Centroamérica: creá pedidos, asigná motoristas, seguí cada entrega en el mapa y cuadrá el efectivo.";

export const metadata: Metadata = {
  title: "Volá! · Panel",
  description: SITE_DESCRIPTION,
  applicationName: "Volá!",
  openGraph: {
    type: "website",
    siteName: "Volá!",
    title: "Volá! · Delivery para comercios en Centroamérica",
    description: SITE_DESCRIPTION,
    locale: "es_419",
  },
  twitter: { card: "summary_large_image" },
  appleWebApp: { capable: true, title: "Volá!", statusBarStyle: "default" },
  // Token de propiedad del curso: la plataforma lo busca en la app para confirmar que es nuestra.
  other: { "propiedad-token": "LEARN-CAP-8C8378DA" },
};

export const viewport: Viewport = {
  themeColor: colors.tinta,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${outfit.variable} h-full antialiased`}>
      <body className="min-h-full">
        <TooltipProvider>{children}</TooltipProvider>
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
