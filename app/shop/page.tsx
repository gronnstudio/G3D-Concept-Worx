import type { Metadata } from "next";
import Bubbel from "@/components/Bubbel";
import Pagina, { Kop, Oproep } from "@/components/Pagina";
import SHOP from "@/lib/live/shop.json";

export const metadata: Metadata = { title: "Shop · GRØNN", description: "Borderpakketten, bodempakketten en cadeaubonnen van GRØNN Studio. Opgestuurd in Nederland en België, of aangeplant in Stein en omgeving." };
/** Producten en prijzen komen van gronn.studio; bestellen en betalen gebeurt daar, zodat elke bestelling in het dashboard blijft binnenkomen. */
const WINKEL = "https://gronn.studio/tuinen", vanaf = `€ ${SHOP.maten[0] * SHOP.prijs.opgestuurd}`;
export default function Shop() {
  return (
    <Pagina soort="shop">
      <header className="top"><Kop als="h1">Een tuin in een doos.</Kop><p>Planten, bodem en cadeaus, uitgezocht zoals ik het in mijn eigen tuinen doe. Opgestuurd in Nederland en België, of door mij aangeplant in Stein en omgeving.</p></header>
      <section className="waren" aria-label="Borderpakketten"><div className="warenkop"><Kop>Borders.</Kop><p>Per {SHOP.maten.slice(0, -1).join(", ")} of {SHOP.maten.at(-1)} m². Foto&apos;s zijn sfeerbeelden.</p></div>
        <ul>{SHOP.borders.map((p) => <li key={p.slug}><a href={`${WINKEL}/borderpakketten#open-${p.slug}`}><Bubbel src={`/borderpakketten/${p.slug}.jpg`} alt={p.alt} /><h3>{p.naam}</h3><p>{p.tags[0]}. {p.tags[1]}.</p><b>vanaf {vanaf}</b></a></li>)}</ul>
      </section>
      <section className="vel waren" aria-label="Bodem en maatwerk"><div className="warenkop"><Kop>Bodem en maatwerk.</Kop><p>Een plant is zo goed als de grond waar hij in staat.</p></div>
        <ul>{SHOP.bodem.map((p) => <li key={p.slug}><a href={`${WINKEL}/borderpakketten#bodem`}><Bubbel src={`/borderpakketten/${p.slug}.jpg`} alt={p.alt} /><h3>{p.naam}</h3><p>Bodempakket: compost met schors.</p><b>Prijs op aanvraag</b></a></li>)}
          <li><a href={`${WINKEL}/borderpakketten#op-maat`}><Bubbel src="/projecten/vijverrenovatie/F09-1.jpg" alt="Een hand zet een jong plantje in een mand met grind." /><h3>Border op maat</h3><p>Ik kom kijken en stel hem samen.</p><b>vanaf € {SHOP.prijs.opgestuurd} per m²</b></a></li></ul>
      </section>
      <section className="bon"><div className="bonkaart" aria-hidden="true"><img src="/brand/woordmerk-primair.svg" alt="" width={784} height={167} /><span>Tegoed voor een tuin</span><b>€ {SHOP.bon[1]}</b></div>
        <div><Kop>Geef een tuin cadeau.</Kop><p>Vanaf € {SHOP.bon[0]} of een eigen bedrag. Digitaal met eigen bonnummer, of als kaart in een luxe doosje per post.</p><a className="knop" href={`${WINKEL}/cadeaubon`}>Stel een bon samen</a></div></section>
      <Oproep kop="Twijfel je wat er past?" alineas={["Stuur een foto van de plek. Dan zeg ik wat daar wel en niet gaat groeien."]} knop="App mij" bericht="Hoi Nick, ik zag je shop en twijfel wat er in mijn tuin past." />
    </Pagina>
  );
}
