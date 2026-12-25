import type { Metadata } from "next";
import Pagina, { Kop, Oproep } from "@/components/Pagina";
import { PRICING } from "@/lib/live/pricing";
import { SERVICES } from "@/lib/live/services";

export const metadata: Metadata = { title: "Prijzen · GRØNN", description: "Wat vijver- en tuinwerk van GRØNN Studio kost, op één pagina. Alles inclusief btw." };
const GROEPEN = [
  { id: "vijvers", kop: "Vijvers.", zin: "Aanleggen, renoveren en het jaar rond onderhouden.", lijst: ["pond-survey", "water-systems", "pond-autumn-service", "leaf-net", "winterising", "maintenance-subscription"] },
  { id: "tuinen", kop: "Tuinen.", zin: "Van advies en ontwerp tot aanleg en beplanting.", lijst: ["consultancy", "garden-design", "planting-habitat", "garden-transformation", "implementation"] },
];
const euro = (n: number) => `€ ${n.toLocaleString("nl-NL")}`;
export default function Prijzen() {
  return (
    <Pagina soort="prijzen">
      <header className="top"><Kop als="h1">Wat het kost.</Kop><p>Vaste prijzen waar het kan, vanaf-prijzen waar de plek de rest bepaalt. Alles inclusief btw.</p></header>
      {GROEPEN.map((g) => (
        <section className="vel prijslijst" id={g.id} key={g.id}><div className="prijskop"><Kop>{g.kop}</Kop><p>{g.zin}</p></div>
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
