"use client";
import { useEffect, useState } from "react";
import Verstuur, { Keuzes, Veld } from "./Verstuur";

const SOORT = [["vijver", "Vijver of water"], ["ontwerp", "Meekijken of een plan"], ["aanleg", "Tuin aanleggen"], ["onderhoud", "Onderhoud"], ["border", "Borderpakket"], ["anders", "Weet ik nog niet"]] as const;
const BUDGET = [["tot 3.250", "Tot € 3.250"], ["3.250 tot 5.250", "€ 3.250 tot 5.250"], ["5.250 tot 15.000", "€ 5.250 tot 15.000"], ["boven 15.000", "Boven € 15.000"], ["nog geen idee", "Nog geen idee"]] as const;
export default function Kennis() {
  const [soort, zetSoort] = useState("vijver"), [budget, zetBudget] = useState("nog geen idee");
  useEffect(() => { const s = new URLSearchParams(location.search).get("soort"); if (SOORT.some(([v]) => v === s)) zetSoort(s!); }, []);
  return (
    <Verstuur onderwerp="Kennismaken" tekst={(d) => [`Hoi Nick, ik ben ${d.get("naam")}${d.get("plaats") ? ` uit ${d.get("plaats")}` : ""}.`, `Het gaat over: ${SOORT.find(([v]) => v === soort)![1].toLowerCase()}.`, `Budget: ${budget}.`, "", String(d.get("bericht")), d.get("bereik") ? `\nBereikbaar op: ${d.get("bereik")}` : ""].join("\n").trim()}>
      <Keuzes naam="soort" titel="Waar gaat het over?" keuzes={SOORT} nu={soort} kies={zetSoort} />
      <Veld naam="bericht" label="Wat wil je buiten?" regels={5} placeholder="Bijvoorbeeld: een vijver van zo'n 3 bij 4 meter die elke zomer groen wordt." />
      <Keuzes naam="budget" titel="Wat is je budget?" keuzes={BUDGET} nu={budget} kies={zetBudget} />
      <div className="twee"><Veld naam="naam" label="Je naam" autoComplete="name" /><Veld naam="plaats" label="Je plaats" autoComplete="address-level2" vrij /></div>
      <Veld naam="bereik" label="Telefoon of mail" autoComplete="tel" vrij />
    </Verstuur>
  );
}
