import type { Foto } from "./live/vijverrenovatie";
import DATA from "./live/journaal.json";

/** De stukken van het Journaal, letterlijk overgenomen van gronn.studio (lib/live/journaal.json), nieuwste eerst. */
export type Blok = { soort: "alinea"; tekst: string } | { soort: "kop"; tekst: string } | { soort: "lijst"; regels: string[] } | { soort: "foto"; foto: Foto };
export type Stuk = { slug: string; titel: string; beschrijving: string; datum: string; datumTekst: string; rubriek: string; leestijd: number; beeld?: Foto; kaart: Foto; blokken: Blok[]; bronnen?: string[] };
export const THEMAS: string[] = DATA.themas, STUKKEN = DATA.stukken as unknown as Stuk[];
