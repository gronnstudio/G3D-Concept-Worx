import Weetje from "@/components/Weetje";
import { bedrijf } from "@/lib/site";
import { PROJECTEN } from "@/lib/projecten";
import Beginscherm from "@/components/Beginscherm";
import Geluid from "@/components/Geluid";
import Diepte from "@/components/Diepte";
import Cursor from "@/components/Cursor";
import Dock from "@/components/Dock";
import Schuif from "@/components/Schuif";
import Stappen from "@/components/Stappen";
import { PullToRefresh } from "@/components/Vernieuw";

/** Welke woorden van de ondertitel oranje oplichten; de zin zelf komt uit de projectdata. */
const LICHT: Record<string, string> = { vijverrenovatie: "watertechniek, beplanting", "terras-geulle": "het water de goede kant op", "parkeerplaats-beek": "klinker voor klinker" };
const RIJEN = PROJECTEN.map((p) => { const w = LICHT[p.slug] ?? "", i = Math.max(0, p.onder.indexOf(w)); return { slug: p.slug, naam: p.naam, soort: p.soort, stand: p.status, zin: [p.onder.slice(0, i), p.onder.slice(i, i + w.length), p.onder.slice(i + w.length)] as [string, string, string], src: p.hoofd.src, alt: p.hoofd.alt, focus: p.brandpunt }; });

export default function Page() {
  return (
    <main>
      <Weetje data={bedrijf()} />
      <Diepte rijen={RIJEN} />
      <Stappen />
      <Dock />
      <Schuif />
      <Cursor />
      <Geluid />
      <Beginscherm />
      <PullToRefresh />
    </main>
  );
}
