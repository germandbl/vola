import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

// La CSP solo cierra lo que no usamos; scripts y estilos quedan abiertos porque Next y Google Maps cargan código en línea.
const SECURITY_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Strict-Transport-Security", value: `max-age=${ONE_YEAR_SECONDS}; includeSubDomains` },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Content-Security-Policy",
    value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'",
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }];
  },
  experimental: {
    agentFeedback: true,
    // Dos documentos de 2 MB más el resto del formulario de la solicitud de motorista.
    serverActions: { bodySizeLimit: "4.5mb" },
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Con SENTRY_AUTH_TOKEN (solo en Vercel) sube los source maps: los errores del navegador muestran el código real.
// Sin el token, compila igual y no sube nada.
export default withSentryConfig(nextConfig, {
  org: "german-yl",
  project: "vola-frontend",
  authToken: process.env.SENTRY_AUTH_TOKEN,
  widenClientFileUpload: true,
  silent: !process.env.CI,
});
