import type { MetadataRoute } from "next";

// El panel vive detrás del inicio de sesión; los enlaces de seguimiento son de cada cliente y no deben aparecer en buscadores.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/login", "/solicitar-cuenta", "/estado-solicitud", "/privacidad"],
      disallow: ["/seguimiento/"],
    },
  };
}
