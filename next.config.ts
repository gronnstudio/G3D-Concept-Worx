import type { NextConfig } from "next";

const jaar = [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }];

const config: NextConfig = {
  async headers() {
    return ["/film/:pad*", "/lagen/:pad*", "/leven/:pad*"].map((source) => ({ source, headers: jaar }));
  },
};

export default config;
