import type { Metadata } from "next";
import Pagina, { Kop, Oproep } from "@/components/Pagina";
import Kies, { type Keuze } from "@/components/Kies";
import { PRICING } from "@/lib/live/pricing";
import { SERVICES } from "@/lib/live/services";
import { meta } from "@/lib/site";

export const metadata: Metadata = meta("/prijzen", "Prijzen", "Wat vijver- en tuinwerk van GRØNN Studio kost, op één pagina. Alles inclusief btw.");
const GROEPEN = [
  { id: "vijvers", kop: "Vijvers.", zin: "Aanleggen, renoveren en het jaar rond onderhouden.", lijst: ["pond-survey", "water-systems", "pond-autumn-service", "leaf-net", "winterising", "maintenance-subscription"], links: [["/vijvers/aanleggen", "Vijver aanleggen"], ["/vijvers/renoveren-en-onderhoud", "Renoveren en onderhoud"], ["/vijvers/waterval-en-beekloop", "Waterval en beekloop"]] },
  { id: "tuinen", kop: "Tuinen.", zin: "Van advies en ontwerp tot aanleg en beplanting.", lijst: ["consultancy", "garden-design", "planting-habitat", "garden-transformation", "implementation"], links: [["/tuinen/materialen", "Alle materialen"], ["/shop", "Borderpakketten"]] },
];
const laagste = (...l: string[]) => Math.min(...l.flatMap((s) => PRICING[s].tiers.map((t) => t.amount)));
/** Vier manieren om te beginnen. Bedragen komen uit de prijslijst; hoe meer werk, hoe hoger de stapel. Het abonnement is een kleine schijf. */
const KEUZES: Keuze[] = [
  { naam: "Meekijken", prijs: laagste("pond-survey", "consultancy"), zin: "Ik kom kijken, meet en zeg eerlijk wat ik zou doen. Ook als dat niets is.", punten: ["Een bezoek aan je tuin", "Gemeten, niet geraden", "Komt er een project uit, dan verreken ik het volledig"], anker: "vijvers", stapel: ["/tafel.jpg"], focus: "62% 45%" },
  { naam: "Tuin", prijs: laagste("implementation"), zin: "Van de grond tot de laatste plant. Daarna mag de rest van Limburg erin komen wonen.", punten: ["Een planning die je vooraf kent", "Planten in lagen", "Plek voor vogels, insecten en egels"], anker: "tuinen", stapel: ["/projecten/parkeerplaats-beek/P06.jpg", "/projecten/parkeerplaats-beek/E03.jpg"], focus: "50% 50%" },
  { naam: "Vijver", prijs: laagste("water-systems"), zin: "Een gat, folie, stenen en veel denkwerk. Het water vindt de weg daarna zelf.", punten: ["Water dat met planten schoon blijft", "Beken en watervallen", "Een veilige rand voor wie komt drinken"], anker: "vijvers", stapel: ["/projecten/vijverrenovatie/F04-1.jpg", "/projecten/vijverrenovatie/F08-1.jpg", "/projecten/vijverrenovatie/F10.jpg"], focus: "20% 40%" },
  { naam: "Abonnement", prijs: laagste("maintenance-subscription"), maand: true, zin: "Een tuin is nooit af. Twee keer per jaar kom ik langs, of je neemt 8 uur en verdeelt ze zelf.", punten: ["8 uur per jaar, uit te breiden naar 16 of 32", "Bezoeken staan vooraf in de agenda", "Een verslag per seizoen"], anker: "vijvers", stapel: ["/projecten/vijverrenovatie/F01.jpg"], focus: "50% 50%" },
];
const euro = (n: number) => `€ ${n.toLocaleString("nl-NL")}`;
export default function Prijzen() {
  return (
    <Pagina soort="prijzen">
      <Kies keuzes={KEUZES} />
      {GROEPEN.map((g) => (
        <section className="vel prijslijst" id={g.id} key={g.id}><div className="prijskop"><Kop>{g.kop}</Kop><p>{g.zin}</p><nav aria-label={`Meer over ${g.id}`}>{g.links.map(([h, n]) => <a key={h} href={h}>{n}</a>)}</nav></div>
          <div>{g.lijst.map((slug) => { const s = SERVICES.find((x) => x.slug === slug)!, p = PRICING[slug], laag = Math.min(...p.tiers.map((t) => t.amount)); return (
            <details key={slug} name={g.id}><summary><span>{s.title.nl}</span><b>{p.tiers.length > 1 || p.basis === "from" ? <small>vanaf </small> : null}{euro(laag)}{p.basis === "monthly" && <small> per maand</small>}{slug === "planting-habitat" && <small> per m²</small>}</b></summary>
              <div className="prijsin"><div><p>{s.summary.nl}</p><h3>Wat je krijgt</h3><ul>{s.includes.map((x) => <li key={x.nl}>{x.nl}</li>)}</ul>{!!s.excludes?.length && <><h3>Wat je niet krijgt</h3><ul className="niet">{s.excludes.map((x) => <li key={x.nl}>{x.nl}</li>)}</ul></>}</div>
                <div><dl>{p.tiers.map((t) => <div key={t.label.nl}><dt>{t.label.nl}{t.note && <small>{t.note.nl}</small>}</dt><dd>{p.basis === "from" && "vanaf "}{euro(t.amount)}{t.amountMax && ` tot ${euro(t.amountMax)}`}</dd></div>)}</dl>{p.offset && <p className="noot">{p.offset.nl}</p>}</div></div>
            </details>); })}</div>
        </section>
      ))}
      <Oproep kop="Eerst kijken, dan een vaste prijs" alineas={["Wat niet blind te prijzen is, bekijk ik eerst ter plaatse. Daarna krijg je een vaste prijs, voordat er iets gebeurt."]} knop="App mij" bericht="Hoi Nick, ik zag je prijzen en ik heb een vraag over mijn tuin." />
    </Pagina>
  );
}
