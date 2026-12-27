import type { MetadataRoute } from "next";
import { STUKKEN } from "@/lib/journaal";
import SHOP from "@/lib/live/shop.json";
import { PROJECTEN } from "@/lib/projecten";
import { SITE } from "@/lib/site";
import { VIJVERS } from "@/lib/vijvers";

export default function sitemap(): MetadataRoute.Sitemap {
  const vast = ["", "/werk", "/over", "/prijzen", "/journaal", "/shop", "/shop/cadeaubon", "/vragen", "/kennismaken", "/tuinen/materialen", "/voorwaarden", "/herroeping", "/privacy", "/colofon", ...VIJVERS.map((v) => `/vijvers/${v.slug}`), ...PROJECTEN.map((p) => `/werk/${p.slug}`), ...[...SHOP.borders, ...SHOP.bodem].map((w) => `/shop/${w.slug}`)];
  return [...vast.map((p) => ({ url: `${SITE}${p}` })), ...STUKKEN.map((s) => ({ url: `${SITE}/journaal/${s.slug}`, lastModified: s.datum }))];
}
