import { STUKKEN } from "@/lib/journaal";
import { PRICING } from "@/lib/live/pricing";
import { SERVICES } from "@/lib/live/services";
import { PROJECTEN } from "@/lib/projecten";
import { PLAATSEN, SITE, ZAAK } from "@/lib/site";
import { VIJVERS } from "@/lib/vijvers";

export const dynamic = "force-static";
/** Korte platte samenvatting voor AI-assistenten (llmstxt.org), uit dezelfde bronnen als de pagina's. */
export function GET() {
  const prijs = (s: string) => { const p = PRICING[s]; return p ? `Vanaf € ${Math.min(...p.tiers.map((t) => t.amount)).toLocaleString("nl-NL")}${p.basis === "monthly" ? " per maand" : ""} (incl. btw).` : "Prijs op maat, vooraf vastgelegd."; };
  return new Response(`# ${ZAAK.naam}

> Ik maak en onderhoud vijvers en natuurlijke tuinen voor huiseigenaren in Stein en omgeving, met een vaste prijs vooraf. ${ZAAK.naam} is de eenmanszaak van hovenier ${ZAAK.wie} (KVK ${ZAAK.kvk}).

Werkgebied: ${PLAATSEN.join(", ")} (tot ongeveer 30 km rond Stein).
Contact: ${ZAAK.mail}, WhatsApp ${ZAAK.whatsapp}.

## Diensten

${SERVICES.filter((s) => PRICING[s.slug]).map((s) => `- [${s.title.nl}](${SITE}/prijzen): ${s.summary.nl} ${prijs(s.slug)}`).join("\n")}
${VIJVERS.map((v) => `- [${v.seo}](${SITE}/vijvers/${v.slug}): ${v.beschrijving}`).join("\n")}

## Projecten

${PROJECTEN.map((p) => `- [${p.naam}](${SITE}/werk/${p.slug}): ${p.omschrijving}`).join("\n")}

## Journaal

${STUKKEN.map((s) => `- [${s.titel}](${SITE}/journaal/${s.slug}): ${s.beschrijving}`).join("\n")}
`, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
