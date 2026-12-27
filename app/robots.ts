import type { MetadataRoute } from "next";
import { OPENBAAR, SITE } from "@/lib/site";

export default function robots(): MetadataRoute.Robots { return OPENBAAR ? { rules: { userAgent: "*", allow: "/", disallow: ["/links", "/visitekaartje"] }, sitemap: `${SITE}/sitemap.xml`, host: SITE } : { rules: { userAgent: "*", disallow: "/" } }; }
