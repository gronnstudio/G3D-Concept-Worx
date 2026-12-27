import type { Metadata } from "next";
import Image from "next/image";
import Pagina, { Kop, Oproep } from "@/components/Pagina";
import Stukken from "@/components/Stukken";
import { STUKKEN, THEMAS } from "@/lib/journaal";
import { meta } from "@/lib/site";

export const metadata: Metadata = meta("/journaal", "Journaal", "Praktische stukken over vijvers en natuurlijke tuinen bij het seizoen, uit Stein en omgeving.");
export default function Journaal() {
  const [nieuw, ...rest] = STUKKEN;
  return (
    <Pagina soort="journaal">
      <header className="top"><Kop als="h1">Wat ik zie, en wat jij kunt doen.</Kop><p>Praktische stukken over vijvers, tuinen en het seizoen. Geschreven met aarde onder de nagels.</p></header>
      <a className="nieuwst" href={`/journaal/${nieuw.slug}`}>
        <div className="nieuwfoto" data-komt="beeld"><Image src={nieuw.kaart.src} alt={nieuw.kaart.alt} fill sizes="(min-width:900px) 62vw, 100vw" preload style={{ objectFit: "cover" }} /></div>
        <div><time dateTime={nieuw.datum}>Nieuw, {nieuw.datumTekst}</time><Kop>{nieuw.titel}</Kop><p>{nieuw.beschrijving}</p><em className="lijnknop">Lees het stuk</em></div>
      </a>
      <Stukken themas={THEMAS} lijst={rest.map((s) => ({ slug: s.slug, titel: s.titel, rubriek: s.rubriek, datum: s.datum, datumTekst: s.datumTekst, src: s.kaart.src }))} />
      <Oproep kop="Staat jouw vraag er niet tussen?" alineas={["Stuur een foto van je vijver of tuin. Dan kijk ik mee."]} knop="Stuur een foto" bericht="Hoi Nick, ik las je journaal en heb een vraag. Ik stuur er een foto bij." />
    </Pagina>
  );
}
