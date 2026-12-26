"use client";
import { useEffect, useRef, useState } from "react";
import Verstuur, { Keuzes, Veld } from "./Verstuur";

const SOORT = [["vijver", "Vijver of water"], ["ontwerp", "Meekijken of een plan"], ["aanleg", "Tuin aanleggen of vernieuwen"], ["onderhoud", "Onderhoud"], ["border", "Borderpakket"], ["anders", "Weet ik nog niet"]] as const;
const VIJVER = [["siervijver", "Siervijver"], ["natuurvijver", "Natuurvijver"], ["koivijver", "Koivijver"], ["zwemvijver", "Zwemvijver"], ["weet ik niet", "Weet ik niet"]] as const;
const BUDGET = [["tot 3.250", "Tot € 3.250"], ["3.250 tot 5.250", "€ 3.250 tot 5.250"], ["5.250 tot 15.000", "€ 5.250 tot 15.000"], ["boven 15.000", "Boven € 15.000"], ["nog geen idee", "Nog geen idee"]] as const;
const WANNEER = [["zo snel mogelijk", "Zo snel mogelijk"], ["komend voorjaar", "Komend voorjaar"], ["later in het jaar", "Later in het jaar"], ["ik kijk nog rond", "Ik kijk nog rond"]] as const;
const KOPPEN = ["Waar gaat het over?", "Hoe is het nu?", "Wat en wanneer?", "Wie ben je?"];
/** Kennismaken en Start een project in één: vier korte schermen, en aan het eind een bericht dat de bezoeker zelf verstuurt. */
export default function Kennis() {
  const [soort, zetSoort] = useState("vijver"), [vijver, zetVijver] = useState("weet ik niet"), [budget, zetBudget] = useState("nog geen idee"), [wanneer, zetWanneer] = useState("ik kijk nog rond"), [stap, zetStap] = useState(0), kop = useRef<HTMLHeadingElement>(null), eerst = useRef(true);
  useEffect(() => { const s = new URLSearchParams(location.search).get("soort"); if (SOORT.some(([v]) => v === s)) zetSoort(s!); }, []);
  useEffect(() => { if (eerst.current) { eerst.current = false; return; } kop.current?.focus({ preventScroll: true }); const r = kop.current!.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * 0.6) scrollBy({ top: r.top - 90 }); }, [stap]);
  return (
    <Verstuur onderwerp="Kennismaken" stap={{ nu: stap, laatste: KOPPEN.length - 1, naar: zetStap }} tekst={(d) => [`Hoi Nick, ik ben ${d.get("naam")}${d.get("plaats") ? ` uit ${d.get("plaats")}` : ""}.`, `Het gaat over: ${SOORT.find(([v]) => v === soort)![1].toLowerCase()}${soort === "vijver" && vijver !== "weet ik niet" ? ` (${vijver})` : ""}.`, `Budget: ${budget}.`, `Wanneer: ${wanneer}.`, d.get("nu") ? `\nZo is het nu: ${d.get("nu")}` : "", `\nDit wil ik: ${d.get("bericht")}`, d.get("bereik") ? `\nBereikbaar op: ${d.get("bereik")}` : ""].filter(Boolean).join("\n").trim()}>
      <ol className="voortgang" aria-label="Stappen">{KOPPEN.map((k, i) => <li key={k} data-af={i < stap || undefined} aria-current={i === stap ? "step" : undefined}><button type="button" disabled={i >= stap} onClick={() => zetStap(i)} aria-label={`Stap ${i + 1}: ${k}`} /></li>)}</ol>
      <h2 ref={kop} tabIndex={-1} className="stapkop">{KOPPEN[stap]}</h2>
      <div className="stapvak" hidden={stap !== 0}><Keuzes naam="soort" titel="Kies wat het beste past" keuzes={SOORT} nu={soort} kies={zetSoort} />{soort === "vijver" && <Keuzes naam="vijver" titel="Wat voor vijver?" keuzes={VIJVER} nu={vijver} kies={zetVijver} />}</div>
      <div className="stapvak" hidden={stap !== 1}><Veld naam="nu" label="Zo ziet het er nu uit" regels={3} vrij placeholder="Bijvoorbeeld: een oude vijver van 3 bij 4 meter, elke zomer groen." /><Veld naam="bericht" label="Dit wil ik buiten" regels={4} vrij={stap < 1} placeholder="Bijvoorbeeld: helder water, een zithoek en meer vogels." /></div>
      <div className="stapvak" hidden={stap !== 2}><Keuzes naam="budget" titel="Aan welk budget denk je? Het is geen toezegging." keuzes={BUDGET} nu={budget} kies={zetBudget} /><Keuzes naam="wanneer" titel="Wanneer wil je beginnen?" keuzes={WANNEER} nu={wanneer} kies={zetWanneer} /></div>
      <div className="stapvak" hidden={stap !== 3}><div className="twee"><Veld naam="naam" label="Je naam" autoComplete="name" vrij={stap < 3} /><Veld naam="plaats" label="Je plaats" autoComplete="address-level2" vrij /></div><Veld naam="bereik" label="Telefoon of mail" autoComplete="tel" vrij /><p className="uitleg">Heb je foto&apos;s? Stuur ze in WhatsApp meteen achter dit bericht aan. Daar heb ik het meeste aan.</p></div>
    </Verstuur>
  );
}
