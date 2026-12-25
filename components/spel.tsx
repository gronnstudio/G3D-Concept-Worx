"use client";
import { useEffect, useState } from "react";
import { APP } from "./Dock";

/** De bediening rond de schijf aan het eind: optellen, vergelijken en contact. Alle grapjes staan hier bij elkaar. */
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
  ["blazer", "blazer", "Burenruzie", "Ik doe vijvers, geen bemiddeling."],
];
const KAART = new Map(F.map(([a, b, kop, zin]) => [paar(a, b), { kop, zin }]));

const TUIN = [
  { naam: "Tegels", sub: "Eén kleur. Eén taak. Warm worden.", rij: ["Bakplaat", "Zwembad, heel even", "Schuivende stoel", "Nooit", "Voegen", "Mieren"] },
  { naam: "Kunstgras", sub: "Net echt. Van een afstand. Met je ogen dicht.", rij: ["Slippers aan", "Nat plastic", "Stofzuiger", "Ooit een hele nieuwe", "Lijm", "Een verdwaalde kever"] },
  { naam: "GRØNN", sub: "Een gat in de grond, met een plan.", rij: ["Schaduw en water", "Dorst", "Merel, vijf uur 's ochtends", "Elk voorjaar, automatisch", "Schimmels, zonder wachtwoord", "Kiezen zelf"] },
];
const KENMERK = ["Bij 30 graden", "Bij een bui", "Geluid", "Updates", "Verbinding", "Bewoners"];


export function Optellen() {
  const [a, zetA] = useState<Ding | null>("hout"), [b, zetB] = useState<Ding | null>("blad"), [gezien, zetGezien] = useState<string[]>([paar("hout", "blad")]);
  const uit = a && b ? KAART.get(paar(a, b))! : null;
  const kies = (d: Ding) => {
    if (!a || b) { zetA(d); zetB(null); return; }
    zetB(d); const p = paar(a, d); if (!gezien.includes(p)) zetGezien([...gezien, p]);
  };
  return (
    <div className="paneel">
      <div className="uitkomst" aria-live="polite"><span>{a ? DING[a] : "…"} + {b ? DING[b] : "…"} =</span><b key={uit?.kop ?? "?"}>{uit ? uit.kop : "…"}</b><p>{uit ? uit.zin : "Kies er nog één."}</p></div>
      <div className="dingen">
        {(Object.keys(DING) as Ding[]).map((d) => (
          <button type="button" key={d} aria-pressed={d === a || d === b} onClick={() => kies(d)}><svg viewBox="0 0 46 46" aria-hidden="true"><path d={ICOON[d]} /></svg>{DING[d]}</button>
        ))}
      </div>
      <small>{gezien.length === F.length ? "Alle 36 gevonden. Pak een schep." : `${gezien.length} van de ${F.length} gevonden`}</small>
    </div>
  );
}

export function Vergelijken({ keuze, kies }: { keuze: number; kies: (n: number) => void }) {
  return (
    <div className="paneel">
      <div className="soort" role="group" aria-label="Kies een tuin">{TUIN.map((x, i) => <button type="button" key={x.naam} aria-pressed={keuze === i} onClick={() => kies(i)}>{x.naam}</button>)}</div>
      <p className="sub" aria-live="polite">{TUIN[keuze].sub}</p>
      <dl>{KENMERK.map((k, i) => <div key={k}><dt>{k}</dt><dd>{TUIN[keuze].rij[i]}</dd></div>)}</dl>
    </div>
  );
}

/** Schrijf een bericht, keer de schijf om: het staat in de onderkant gebeiteld. Versturen gaat via WhatsApp, met dezelfde tekst. */
const WENS = ["Meer kikkers, minder tegels", "Een vijver voor de kleinkinderen", "Nooit meer grasmaaien"];
export function Bericht({ zet, klaar }: { zet: (tekst: string, om: boolean) => void; klaar: boolean }) {
  const [tekst, zetTekst] = useState(""), [om, zetOm] = useState(false), schoon = tekst.trim();
  useEffect(() => { if (klaar) zet(schoon, om); }, [schoon, om, klaar]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <form className="paneel bericht" onSubmit={(e) => { e.preventDefault(); if (!schoon) return; (document.activeElement as HTMLElement | null)?.blur(); zetOm(!om); }}>
      <p aria-live="polite">{om ? "Nu kan alleen een worm het lezen. En jij." : "Typ wat je in je tuin wilt. Ik beitel het in de onderkant."}</p>
      <input value={tekst} maxLength={60} readOnly={om} onChange={(e) => zetTekst(e.target.value)} placeholder="Meer kikkers, minder tegels" aria-label="Wat wil je in je tuin?" enterKeyHint="done" />
      {!om && !schoon && <div className="wens">{WENS.map((w) => <button type="button" key={w} onClick={() => zetTekst(w)}>{w}</button>)}</div>}
      <div className="doen">
        <button type="submit" className={om ? "stil" : "vol"} disabled={!schoon}>{om ? "Draai terug" : "Draai de tuin om"}</button>
        {om && <a className="vol" href={`https://wa.me/31618118014?text=${encodeURIComponent(`Hoi Nick, dit staat onder mijn tuin: "${schoon}"`)}`} target="_blank" rel="noopener">App het aan mij</a>}
      </div>
    </form>
  );
}

export function Slot() {
  return (
    <div className="paneel contact">
      <p>Ik maak vijvers, watervallen, zwemvijvers en de tuin eromheen.</p>
      <a href={APP} target="_blank" rel="noopener">Stuur me een berichtje</a>
      <p className="woord"><b>GRØNN</b> <i>(greun)</i> Groen, op z&rsquo;n Limburgs. Of: iemand die een gat in de grond ziet en denkt: vijver.</p>
      <small>De schijf is een 3D-model, geen opgeleverde tuin. Er zijn geen egels weggeblazen.</small>
    </div>
  );
}
