import type { Metadata, Viewport } from "next";
import "@fontsource-variable/syne";
import "@fontsource-variable/montserrat";
import "@fontsource/caveat/600.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "GRØNN",
  description: "Van kale grond naar levende tuin.",
  robots: { index: false, follow: false }, // concept: niet vindbaar maken
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#EFEEEA" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  );
}
