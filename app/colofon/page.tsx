import type { Metadata } from "next";
import Pagina, { Kop } from "@/components/Pagina";
import { meta } from "@/lib/site";

export const metadata: Metadata = meta("/colofon", "Colofon", "Alles wat een Nederlands bedrijf verplicht is te publiceren, plus de documenten die beschrijven hoe ik werk.");
const GEGEVENS = [["Handelsnaam", "GRØNN Studio"], ["Rechtsvorm", "Eenmanszaak"], ["Vestigingsplaats", "Stein, Limburg"], ["Postadres", "Op aanvraag via e-mail"], ["Land", "Nederland"], ["KvK-nummer", "42072154"], ["Btw-nummer", "NL005473265B04"]];
const STUKKEN = [["/voorwaarden", "Algemene voorwaarden", "Voor particuliere opdrachtgevers"], ["/herroeping", "Bedenktijd", "Voor particuliere opdrachtgevers"], ["/privacy", "Privacy", "Voor iedereen"]];
export default function Colofon() {
  return (
    <Pagina soort="colofon">
      <header className="top"><Kop als="h1">Wie hierachter zit.</Kop><p>Alles wat een Nederlands bedrijf verplicht is te publiceren, plus de documenten die beschrijven hoe ik werk. Op één plek, dan hoef je niet te zoeken.</p></header>
      <section className="vel cijfers colofon"><div><Kop>Gegevens.</Kop>
        <dl>{GEGEVENS.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}<div><dt>E-mail</dt><dd><a href="mailto:hello@gronn.studio">hello@gronn.studio</a></dd></div><div><dt>Telefoon</dt><dd><a href="tel:+31618118014">06 181 180 14</a></dd></div></dl>
        <p className="noot">Mijn rekeningnummer staat hier bewust niet. Met een rekeningnummer van mijn eigen site ziet een valse factuur er echt uit. Als klant vind je het op je factuur.</p></div>
        <nav aria-label="Voorwaarden en beleid"><Kop>Voorwaarden en beleid.</Kop>{STUKKEN.map(([h, n, v]) => <a key={h} href={h}><strong>{n}</strong><span>{v}</span></a>)}</nav>
      </section>
    </Pagina>
  );
}
