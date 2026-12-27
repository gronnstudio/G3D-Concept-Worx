import type { Metadata } from "next";
import Pagina, { Kop, Oproep } from "@/components/Pagina";
import Bubbel from "@/components/Bubbel";
import { PROJECTEN } from "@/lib/projecten";
import { meta } from "@/lib/site";

export const metadata: Metadata = meta("/werk", "Projecten", "Een vijverrenovatie in Elsloo, een terras in Geulle en een parkeerplaats in Beek.");
export default function Werk() {
  return (
    <Pagina soort="werk">
      <header className="top"><Kop als="h1">Van eerste idee naar buiten.</Kop><p>Drie projecten in Limburg. Allemaal zelf uitgevoerd, met toestemming van de klant op de foto gezet.</p></header>
      <ol className="projecten">
        {PROJECTEN.map((p, i) => (
          <li key={p.slug}>
            <a href={`/werk/${p.slug}`} aria-labelledby={`p-${p.slug}`}>
              <Bubbel src={p.hoofd.src} alt={p.hoofd.alt} focus={p.brandpunt} naam={`foto-${p.slug}`} gauw={i === 0} />
              <div className="bij"><span id={`p-${p.slug}`}><Kop>{`${p.naam}.`}</Kop></span><p>{p.kaart}</p><dl><div><dt>Wat</dt><dd>{p.soort}</dd></div><div><dt>Wanneer</dt><dd>{p.wanneer}</dd></div><div><dt>Stand</dt><dd>{p.status}</dd></div></dl><em className="lijnknop">Bekijk het project</em></div>
            </a>
          </li>
        ))}
      </ol>
      <Oproep kop="Jouw tuin als vierde project" alineas={["Vertel wat er ligt en wat je wilt. Ik kom kijken en zeg eerlijk wat ik zou doen."]} knop="App mij" bericht="Hoi Nick, ik zag je projecten en ik heb een vraag over mijn tuin." />
    </Pagina>
  );
}
