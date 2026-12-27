import type { Metadata } from "next";
import Bubbel from "@/components/Bubbel";
import Pagina, { Kop, Oproep } from "@/components/Pagina";
import DATA from "@/lib/live/materialen.json";
import { meta } from "@/lib/site";

export const metadata: Metadata = meta("/tuinen/materialen", "Materialen", "Welke bestrating, tegels, stenen en randen er mogelijk zijn in je tuin, elk in één zin uitgelegd. Samen kijken in een showtuin bij Sittard.");
const AANTAL = DATA.reduce((t, g) => t + g.soorten.length, 0);
/** Vijf bakken steen. De ronde foto blijft staan terwijl de soorten erlangs lopen. */
export default function Materialen() {
  return (
    <Pagina soort="materialen">
      <header className="top"><Kop als="h1">Kies je steen.</Kop><p>{AANTAL} soorten steen en buitenmateriaal, elk in één zin. Zo zie je wat er in jouw tuin kan.</p></header>
      <nav className="steenkeuze" aria-label="Soorten">{DATA.map((g) => <a key={g.id} href={`#${g.id}`}><Bubbel src={`/materialen/${g.id}.jpg`} alt="" /><span>{g.kop}</span></a>)}</nav>
      {DATA.map((g, i) => (
        <section key={g.id} id={g.id} className={i % 2 ? "steen" : "steen vel"} aria-labelledby={`s-${g.id}`}>
          <figure className="bolfiguur"><Bubbel src={`/materialen/${g.id}.jpg`} alt={g.alt} /><figcaption>Sfeerbeeld</figcaption></figure>
          <div><Kop id={`s-${g.id}`}>{`${g.kop}.`}</Kop><dl>{g.soorten.map(([n, z]) => <div key={n}><dt>{n}</dt><dd>{z}</dd></div>)}</dl></div>
        </section>
      ))}
      <Oproep kop="Liever zien en voelen" alineas={["Bij Sittard ligt een showtuin met bijna alles van deze pagina. We gaan er samen kijken, dan kies je met de steen in je hand."]} knop="Ga mee kijken" bericht="Hoi Nick, ik wil graag samen naar de showtuin bij Sittard." />
    </Pagina>
  );
}
