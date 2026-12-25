import type { MetadataRoute } from "next";

/** De site als app op je beginscherm. Op een preview geen vast startadres: dan opent de app het adres waarmee je hem hebt toegevoegd, met de toegang erin (zie layout.tsx). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GRØNN Studio", short_name: "GRØNN", description: "Vijvers en natuurlijke tuinen.", lang: "nl", scope: "/", display: "standalone", background_color: "#161514", theme_color: "#161514",
    ...(process.env.VERCEL_ENV === "preview" ? {} : { start_url: "/" }),
    icons: [{ src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" }, { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" }, { src: "/icons/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}
