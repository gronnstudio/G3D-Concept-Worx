import { BEEK, BEEK_FOTOS, BEEK_HERGEBRUIK, BEEK_SLOT, BEEK_TIJDLIJN, BEEK_VIDEOS } from "./live/parkeerplaats-beek";
import { TERRAS, TERRAS_CIJFERS, TERRAS_CITAAT, TERRAS_FOTOS, TERRAS_SLOT, TERRAS_TIJDLIJN, TERRAS_UITGELICHT } from "./live/terras-geulle";
import { CIJFERS, CIJFERS_NOOT, DIEPTE, FOTOS, fotosVoor, HOOFDSTUKKEN, KLANT_CITAAT, NA_PLANTTABEL, PLANTTABEL, SLOT, UITGELICHT, VIDEOS, VIJVER, type Foto, type Video } from "./live/vijverrenovatie";

/** De echte projecten, in één vorm voor het overzicht en de projectpagina's. Alle tekst, cijfers en foto's komen uit lib/live (letterlijk van gronn.studio); hier wordt niets bijbedacht. */
export type Stap = { wanneer?: string; wat: string; uitleg?: string; foto?: Foto };
export type Project = {
  slug: string; naam: string; soort: string; plaats: string; wanneer: string; status: string; titel: string; onder: string; kaart: string; omschrijving: string; intro: readonly string[];
  groot: [string, string, string][]; feiten: [string, string][]; noot?: string; hoofd: Foto; brandpunt?: string; stapkop: string; stappen: Stap[]; reeks: Foto[]; clips: Video[];
  blokken: { kop: string; alineas: string[]; foto?: Foto }[]; citaat?: { tekst: string; bron: string }; slot: { kop: string; alineas: string[] }; knop: string; vraag: string;
};
const n = (l: { nl: string }) => l.nl, tijd = (t: { wanneer?: { nl: string }; wat: { nl: string }; uitleg?: { nl: string }; foto?: Foto }[]): Stap[] => t.map((s) => ({ wanneer: s.wanneer?.nl, wat: s.wat.nl, uitleg: s.uitleg?.nl, foto: s.foto }));
const cijfers = (l: { waarde: string; eenheid: { nl: string }; label: { nl: string } }[]) => l.map((c) => [c.waarde, c.eenheid.nl, c.label.nl] as [string, string, string]);
const feiten = (l: [{ nl: string }, { nl: string }][]) => l.map(([a, b]) => [a.nl, b.nl] as [string, string]);

export const PROJECTEN: Project[] = [
  {
    slug: "vijverrenovatie", naam: "Vijverrenovatie Elsloo", soort: VIJVER.categorie, plaats: VIJVER.plaats, wanneer: "2026", status: VIJVER.status, titel: VIJVER.titel, onder: VIJVER.ondertitel, kaart: VIJVER.kaarttekst, omschrijving: VIJVER.omschrijving, intro: VIJVER.intro,
    groot: cijfers(UITGELICHT), feiten: feiten(CIJFERS), noot: n(CIJFERS_NOOT), hoofd: FOTOS.F10 as Foto, brandpunt: "20% 40%", stapkop: "Van oude vijver naar watersysteem.",
    stappen: DIEPTE.filter((_, i) => [0, 2, 3, 6, 8, 12].includes(i)).map((d) => ({ wanneer: d.fase.nl, wat: d.zin.nl, foto: d.foto })), reeks: [fotosVoor("F11")[0], fotosVoor("F04")[1], fotosVoor("F08")[1], fotosVoor("F07")[1], fotosVoor("F09")[1], fotosVoor("F05")[0]], clips: [VIDEOS.V02],
    blokken: HOOFDSTUKKEN.map((h) => ({ kop: n(h.kop), alineas: [...h.alineas.map(n), ...(h.planttabel ? [...PLANTTABEL.rijen.map((r) => `${typeof r.zone === "string" ? r.zone : n(r.zone)}: ${r.soorten.map((s) => (typeof s === "string" ? s : n(s))).join(", ")}. ${r.manden} manden, ${r.planten} planten.`), ...NA_PLANTTABEL.map(n)] : [])] })),
    citaat: { tekst: n(KLANT_CITAAT.tekst), bron: KLANT_CITAAT.bron }, slot: { kop: n(SLOT.kop), alineas: SLOT.alineas.map(n) }, knop: VIJVER.contactknop, vraag: "een vijver",
  },
  {
    slug: "terras-geulle", naam: "Terras Geulle", soort: TERRAS.categorie, plaats: "Geulle", wanneer: TERRAS.wanneer, status: TERRAS.status, titel: TERRAS.titel, onder: TERRAS.ondertitel, kaart: TERRAS.kaarttekst, omschrijving: TERRAS.omschrijving, intro: TERRAS.intro,
    groot: cijfers(TERRAS_UITGELICHT), feiten: feiten(TERRAS_CIJFERS), hoofd: TERRAS_FOTOS.voorNa[1], brandpunt: "30% 60%", stapkop: "Van klinkers naar tegels.", stappen: tijd(TERRAS_TIJDLIJN), reeks: [TERRAS_FOTOS.voorNa[0], TERRAS_FOTOS.voorNa[1], TERRAS_FOTOS.hoofd, ...TERRAS_FOTOS.reeks, TERRAS_FOTOS.slot], clips: [],
    blokken: [], citaat: { tekst: n(TERRAS_CITAAT.tekst), bron: TERRAS_CITAAT.bron }, slot: { kop: n(TERRAS_SLOT.kop), alineas: TERRAS_SLOT.alineas.map(n) }, knop: TERRAS.contactknop, vraag: "een terras",
  },
  {
    slug: "parkeerplaats-beek", naam: "Parkeerplaats Beek", soort: BEEK.categorie, plaats: "Beek", wanneer: BEEK.wanneer, status: BEEK.status, titel: BEEK.titel, onder: BEEK.ondertitel, kaart: BEEK.kaarttekst, omschrijving: BEEK.omschrijving, intro: BEEK.intro,
    groot: [["77", "m²", "betonklinkers, circa"], ["3", "", "kleuren: rood, grijs en antraciet"]], feiten: [["Oppervlak", "Circa 77 m²"], ["Klinkers", "Betonklinkers"], ["Verband", "Halfsteensverband"], ["Kleur", "Rood en grijs, antraciet rand"], ["Plaats", BEEK.plaats]], hoofd: BEEK_FOTOS.resultaat[0], stapkop: "Van tuin naar parkeerplaats.", stappen: tijd(BEEK_TIJDLIJN),
    reeks: [BEEK_FOTOS.hoofd, BEEK_FOTOS.resultaat[2], BEEK_FOTOS.resultaat[3], BEEK_FOTOS.overzicht[1], BEEK_FOTOS.resultaat[1]], clips: BEEK_VIDEOS, blokken: [{ kop: n(BEEK_HERGEBRUIK.kop), alineas: BEEK_HERGEBRUIK.alineas.map(n), foto: BEEK_FOTOS.hergebruik }], slot: { kop: n(BEEK_SLOT.kop), alineas: BEEK_SLOT.alineas.map(n) }, knop: BEEK.contactknop, vraag: "bestrating",
  },
];
