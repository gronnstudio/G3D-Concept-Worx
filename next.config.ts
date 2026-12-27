import type { NextConfig } from "next";
import { OPENBAAR } from "./lib/site";

const jaar = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
/** Niet in een frame op andermans site, geen beelden voor andere domeinen, niet in zoekmachines zolang dit een concept is. */
const schild = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }, ...(OPENBAAR ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, noimageindex" }]),
];
const config: NextConfig = {
  poweredByHeader: false, productionBrowserSourceMaps: false,
  /** Oude adressen van gronn.studio. Tijdelijk (307) zolang dit een concept is; bij de overstap worden ze blijvend. */
  async redirects() {
    return [["/faq", "/vragen"], ["/merk", "/over"], ["/techniek", "/over"], ["/downloads", "/journaal"], ["/start-een-project", "/kennismaken"], ["/tuinen/borderpakketten", "/shop"], ["/tuinen/borderpakketten/bestellen", "/shop"], ["/tuinen/cadeaubon", "/shop/cadeaubon"], ["/vijvers", "/vijvers/aanleggen"], ["/tuinen", "/tuinen/materialen"]].map(([source, destination]) => ({ source, destination, permanent: false }));
  },
  async headers() {
    return [{ source: "/:pad*", headers: schild }, ...["/film/:pad*", "/lagen/:pad*", "/leven/:pad*"].map((source) => ({ source, headers: jaar }))];
  },
};

export default config;
