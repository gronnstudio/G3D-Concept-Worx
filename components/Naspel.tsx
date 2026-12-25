"use client";
import { useState } from "react";
import Ontwerp from "./Ontwerp";

/** Na de 3D-tuin: een formulespel, een niet zo serieuze vergelijking en het slot. Alles op tekenpapier. */
const DING = { water: "Water", steen: "Stapelstenen", hout: "Dood hout", bloem: "Bloemen", blad: "Oud blad", niks: "Niksdoen", tegel: "Tegels", blazer: "Bladblazer" } as const;
type Ding = keyof typeof DING;
const ICOON: Record<Ding, string> = {
  water: "M6 18c5-4 8 4 13 0s8 4 13 0 7 2 8 1M8 27c5-4 8 4 13 0s8 4 13 0",
  steen: "M9 34c-2-6 3-8 9-8h14c6 1 8 5 5 8zM13 26c-1-5 3-7 8-7h7c5 0 7 4 5 7M18 19c0-4 3-6 6-6s5 3 4 6",
  hout: "M8 30 34 15M11 35 38 20M34 15c3-1 6 3 4 5M8 30c-2 2 0 6 3 5s2-6-3-5M22 22l-3-8",
  bloem: "M23 40c-1-8 1-12 0-18M23 32c-5-1-8-4-9-8 5 0 8 3 9 8M23 18c-6 3-9-3-5-6-3-5 4-8 6-4 4-3 8 2 5 5 4 4-2 8-6 5",
  blad: "M9 36C8 20 18 9 37 9c1 18-10 29-28 27zM9 36C17 27 24 20 31 15M19 26v-7M24 21h-6M25 21v-6",
  niks: "M7 32c8 5 22 5 31 0M7 32c0-3 1-14 1-20M38 32V12M10 28c8 3 17 3 25 0M31 9h5l-5 6h5M24 14h3l-3 4h3",
  tegel: "M7 10h31v27H7zM17 10v27M28 10v27M7 19h31M7 28h31",
  blazer: "M8 21h12l3-4h8l8-3v17l-8-3h-8l-3-4H8zM13 21v-7h7v5M2 20c-1 3-1 5 0 8",
};
const paar = (a: Ding, b: Ding) => [a, b].sort().join("+");
const F: [Ding, Ding, string, string][] = [
  ["water", "water", "Een diepere vijver", "Heeft minder last van hitte en vorst. Dieper graven is dus geen hobby."],
  ["water", "steen", "Kikker", "Met een trappetje van steen komt hij er ook weer uit."],
  ["water", "hout", "Libel", "Een tak boven water is haar uitkijktoren."],
  ["water", "bloem", "Bij met dorst", "Ook een bij moet drinken."],
  ["water", "blad", "Bruine soep", "Haal in de herfst het meeste blad eruit. Ja, met je armen."],
  ["water", "niks", "Eerst groen water", "En dan vaak vanzelf helder. Geduld is ook een filter."],
  ["water", "tegel", "Natte voeten", "Het water kan nergens heen."],
  ["water", "blazer", "Golfslagbad", "Niemand had erom gevraagd."],
  ["steen", "steen", "Stapelmuur", "Elke kier is binnen de kortste keren verhuurd."],
  ["steen", "hout", "Salamander", "Overwintert graag in zo'n koele, vochtige kier."],
  ["steen", "bloem", "Vlinder", "Warmt zich op aan de steen voor het eerste rondje."],
  ["steen", "blad", "Pissebedden", "Klein, grijs en onmisbaar. Net een hovenier."],
  ["steen", "niks", "Mos", "Gratis geleverd."],
  ["steen", "tegel", "Oven", "In juli kun je er een ei op bakken. Bijna."],
  ["steen", "blazer", "Schone stenen", "Gefeliciteerd."],
  ["hout", "hout", "Takkenril", "Rommel, maar dan met een plan."],
  ["hout", "bloem", "Wilde bij", "Sommige soorten nestelen in oud hout. De bar zit ernaast."],
  ["hout", "blad", "Egel", "Bed opgemaakt, kamer bezet."],
  ["hout", "niks", "Paddenstoelen", "De opruimdienst is begonnen."],
  ["hout", "tegel", "Pallet", "Nee, dat is geen tuin."],
  ["hout", "blazer", "Boze egel", "Hij lag daar."],
  ["bloem", "bloem", "Gezoem", "Van het vroege voorjaar tot in de herfst, als je goed kiest."],
  ["bloem", "blad", "Volgend jaar meer bloemen", "Oud blad wordt nieuwe grond."],
  ["bloem", "niks", "Zaad", "Volgend jaar staat alles ergens anders."],
  ["bloem", "tegel", "Eén pot geraniums", "Het is een begin."],
  ["bloem", "blazer", "Confetti", "Heel even feestelijk."],
  ["blad", "blad", "Bodem", "Duurt even, kost niks."],
  ["blad", "niks", "Merel", "Gooit alles om, op zoek naar wormen."],
  ["blad", "tegel", "Glijbaan", "Pas op je heup."],
  ["blad", "blazer", "Blad bij de buren", "Probleem verplaatst."],
  ["niks", "niks", "Berken", "Uiteindelijk vaak berken."],
  ["niks", "tegel", "Paardenbloem", "Die wint altijd."],
  ["niks", "blazer", "Stilte", "Heerlijk."],
  ["tegel", "tegel", "Hittegolf, met plassen", "Knap, allebei tegelijk."],
  ["tegel", "blazer", "Zondagochtend", "Je kent de straat."],
  ["blazer", "blazer", "Burenruzie", "Wij doen wel vijvers, geen bemiddeling."],
];
const KAART = new Map(F.map(([a, b, kop, zin]) => [paar(a, b), { kop, zin }]));

const TUIN = [
  { naam: "Tegels", sub: "Eén kleur. Eén taak. Warm worden.", tek: "M10 60 100 28l90 32-90 34zM40 49l90 34M70 39l90 32M40 71l90-33M70 82l90-33", rij: ["Bakplaat", "Zwembad, heel even", "Schuivende stoel", "Nooit", "Voegen", "Mieren"] },
  { naam: "Kunstgras", sub: "Net echt. Van een afstand. Met je ogen dicht.", tek: "M10 60 100 28l90 32-90 34zM40 58l3-7 3 7M62 50l3-7 3 7M70 70l3-7 3 7M98 60l3-7 3 7M94 42l3-7 3 7M126 70l3-7 3 7M128 50l3-7 3 7M152 61l3-7 3 7M98 82l3-7 3 7", rij: ["Slippers aan", "Nat plastic", "Stofzuiger", "Ooit een hele nieuwe", "Lijm", "Een verdwaalde kever"] },
  { naam: "GRØNN", sub: "Een gat in de grond, met een plan.", tek: "M8 62c18-34 160-40 184-6-6 42-172 48-184 6zM52 62c20-17 76-17 90-2-10 21-78 23-90 2zM74 60c8-3 13 3 21 0s13 3 21 0M40 48c-2-16 4-22 0-34M40 32c-9-3-13-8-14-15 8 1 13 6 14 15M40 26c8-3 12-8 13-15-8 1-12 7-13 15M160 50c-2-14 3-18 0-28M166 52c2-10 6-13 9-22M154 52c-2-9-5-12-8-19", rij: ["Schaduw en water", "Dorst", "Merel, vijf uur 's ochtends", "Elk voorjaar, automatisch", "Schimmels, zonder wachtwoord", "Kiezen zelf"] },
];
const KENMERK = ["Bij 30 graden", "Bij een bui", "Geluid", "Updates", "Verbinding", "Bewoners"];

export default function Naspel() {
  const [a, zetA] = useState<Ding | null>("hout"), [b, zetB] = useState<Ding | null>("blad"), [gezien, zetGezien] = useState<string[]>([paar("hout", "blad")]), [t, zetT] = useState(2);
  const uit = a && b ? KAART.get(paar(a, b))! : null;
  const kies = (d: Ding) => {
    if (!a || b) { zetA(d); zetB(null); return; }
    zetB(d); const p = paar(a, d); if (!gezien.includes(p)) zetGezien([...gezien, p]);
  };
  const Tegel = ({ d }: { d: Ding | null }) => <span className="vak" data-leeg={!d}>{d && <><svg viewBox="0 0 46 46" aria-hidden="true"><path d={ICOON[d]} /></svg>{DING[d]}</>}</span>;
  return (
    <div className="naspel">
      <section className="formule">
        <h2>Ecologie is optellen.</h2>
        <p>Kies er twee en kijk wat eruit komt.</p>
        <div className="som" aria-live="polite">
          <Tegel d={a} /><em>+</em><Tegel d={b} /><em>=</em>
          <span className="uitkomst" key={uit ? uit.kop : "?"}>{uit ? <><b>{uit.kop}</b>{uit.zin}</> : <b>…</b>}</span>
        </div>
        <div className="keuze">
          {(Object.keys(DING) as Ding[]).map((d) => (
            <button type="button" key={d} aria-pressed={d === a || d === b} onClick={() => kies(d)}><svg viewBox="0 0 46 46" aria-hidden="true"><path d={ICOON[d]} /></svg>{DING[d]}</button>
          ))}
        </div>
        <p className="teller">{gezien.length === F.length ? "Alle 36 gevonden. Kom bij ons werken." : `${gezien.length} van de ${F.length} gevonden`}</p>
      </section>

      <section className="soorten">
        <h2>Tegels, kunstgras of GRØNN?</h2>
        <div className="pillen">{TUIN.map((x, i) => <button type="button" key={x.naam} aria-pressed={t === i} onClick={() => zetT(i)}>{x.naam}</button>)}</div>
        <figure key={t}><svg viewBox="0 0 200 110" aria-hidden="true"><path pathLength={1} d={TUIN[t].tek} /></svg><figcaption>{TUIN[t].sub}</figcaption></figure>
        <dl>{KENMERK.map((k, i) => <div key={k}><dt>{k}</dt><dd>{TUIN[t].rij[i]}</dd></div>)}</dl>
      </section>

      <Ontwerp />

      <section className="einde">
        <h2>Deze tuin was zestig centimeter. De jouwe mag groter.</h2>
        <p>Vijvers, watervallen, zwemvijvers en tuinen waar water de baas is.</p>
        <a href="https://www.instagram.com/gronn.studio">Stuur ons een berichtje</a>
        <dl className="woord"><dt>GRØNN <i>(greun)</i></dt><dd>1. Groen, op z&rsquo;n Limburgs. Engels: <i>green</i>.</dd><dd>2. Iemand die een gat in de grond ziet en denkt: vijver.</dd></dl>
        <small>Bij het maken van deze website zijn geen egels weggeblazen. De kikker is digitaal, ons werk niet.</small>
      </section>
    </div>
  );
}
