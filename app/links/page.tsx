import type { Metadata } from "next";
import Bubbel from "@/components/Bubbel";
import { app, Kop } from "@/components/Pagina";
import { PROJECTEN } from "@/lib/projecten";
import { meta, ZAAK } from "@/lib/site";

export const metadata: Metadata = { ...meta("/links", "Links", "Alle wegen naar GRØNN Studio op één plek."), robots: { index: false, follow: true } };
/** De linkpagina voor Instagram: zonder menu en voet, alles binnen één duim. */
export default function Links() {
  const v = PROJECTEN[0];
  return (
    <main className="blad kaartje" data-soort="links">
      <img className="kaartmerk" src="/brand/woordmerk-primair.svg" alt="GRØNN" width={156} height={33} />
      <div className="kaartkop"><Bubbel src="/nick/portret-espresso.jpg" alt="Nick met een espresso." gauw /><div><Kop als="h1">Hoi, ik ben Nick.</Kop><p>Ik maak vijvers en natuurlijke tuinen in Stein en omgeving.</p></div></div>
      <nav aria-label="Links">
        <a className="knop" href={app("Hoi Nick, ik kom van je Instagram en ik heb een vraag over mijn tuin.")}>App mij</a>
        <a className="lijnknop" href="/kennismaken">Kennismaken</a><a className="lijnknop" href="/werk">Bekijk mijn projecten</a><a className="lijnknop" href="/journaal">Lees het Journaal</a><a className="lijnknop" href="/shop">Shop en cadeaubon</a><a className="lijnknop" href="/visitekaartje">Zet me in je contacten</a>
      </nav>
      <a className="kaartproject" href={`/werk/${v.slug}`}><Bubbel src={v.hoofd.src} alt={v.hoofd.alt} focus={v.brandpunt} /><span>Laatste vijver<strong>{v.naam}</strong></span></a>
      <p className="kaartvoet"><a href="/">Naar de hele site</a><a href={ZAAK.instagram}>Instagram</a><a href={`tel:${ZAAK.tel}`}>{ZAAK.telTekst}</a></p>
    </main>
  );
}
