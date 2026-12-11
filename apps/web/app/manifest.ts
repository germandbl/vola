import type { MetadataRoute } from "next";
import { colors } from "@vola/shared";

// manifest y meta no leen variables de CSS, por eso los colores salen de los tokens compartidos.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Volá! · Panel de comercios",
    short_name: "Volá!",
    description: "Creá pedidos, asigná motoristas y seguí cada entrega desde el teléfono.",
    lang: "es",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: colors.aire,
    theme_color: colors.tinta,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
