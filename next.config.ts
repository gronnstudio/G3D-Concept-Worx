import type { NextConfig } from "next";

const jaar = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];
/** Niet in een frame op andermans site, geen beelden voor andere domeinen, niet in zoekmachines zolang dit een concept is. */
const schild = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }, { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, noimageindex" },
];
const config: NextConfig = {
  poweredByHeader: false, productionBrowserSourceMaps: false,
  async headers() {
    return [{ source: "/:pad*", headers: schild }, ...["/film/:pad*", "/lagen/:pad*", "/leven/:pad*"].map((source) => ({ source, headers: jaar }))];
  },
};

export default config;
