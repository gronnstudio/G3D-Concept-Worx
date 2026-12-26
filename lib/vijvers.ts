import DATA from "./live/vijvers.json";
import { FOTOS, type Foto } from "./live/vijverrenovatie";

/** De drie vijverpagina's: teksten letterlijk van gronn.studio (lib/live/vijvers.json), beeld uit de renovatie in Elsloo. */
export type Vijver = { slug: string; seo: string; beschrijving: string; naam: string; titel: string; zin: string; tekst: string[]; lijst: string[]; feiten: [string, string][]; vragen: [string, string][]; links: [string, string][] };
export const VIJVERS = DATA as unknown as Vijver[];
const f = (id: keyof typeof FOTOS, i = 0) => { const x = FOTOS[id]!; return Array.isArray(x) ? x[i] : x; };
export const BEELD: Record<string, { bol: Pick<Foto, "src" | "alt">; focus?: string; sfeer?: boolean; lagen: string; reeks: Foto[] }> = {
  aanleggen: { bol: { src: "/sfeer/waterval-vijver.jpg", alt: "Een waterval tussen rotsen en planten die in een vijver stroomt." }, sfeer: true, lagen: "Wat erbij hoort, laag voor laag.", reeks: [f("F04"), f("F08"), f("F09"), f("F10")] },
  "renoveren-en-onderhoud": { bol: f("F01"), focus: "50% 50%", lagen: "Van meten tot winterklaar.", reeks: [f("F02"), f("F07", 1), f("F05"), f("F01")] },
  "waterval-en-beekloop": { bol: f("F10"), focus: "50% 50%", lagen: "Zo blijft het stromen.", reeks: [f("F08"), f("F11"), f("F09", 1), f("F10")] },
};
