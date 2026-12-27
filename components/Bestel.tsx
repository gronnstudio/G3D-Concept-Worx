"use client";
import { useState } from "react";
import SHOP from "@/lib/live/shop.json";
import Verstuur, { Keuzes, Veld } from "./Verstuur";

/** Een pakket aanvragen. `vast`: borderpakket met vaste maten en prijzen; anders op aanvraag. */
export default function Bestel({ naam, vast, slug, betalen }: { naam: string; vast: boolean; slug: string; betalen: boolean }) {
  const [maat, zetMaat] = useState(String(SHOP.maten[0])), [hoe, zetHoe] = useState("opgestuurd"), per = SHOP.prijs[hoe as "opgestuurd" | "aangeplant"], totaal = Number(maat) * per;
  return (
    <Verstuur betalen={betalen} onderwerp={`Bestelling ${naam}`} knop={vast ? "Bestel via WhatsApp" : "Vraag aan via WhatsApp"} tekst={(d) => [`Hoi Nick, ik wil graag ${naam}${vast ? `, ${maat} m², ${hoe}. Totaal € ${totaal}` : ""}.`, vast ? "" : `Oppervlak: ${d.get("m2")} m².`, `Naam: ${d.get("naam")}`, `Adres: ${d.get("straat")}, ${d.get("postcode")} ${d.get("plaats")}`, d.get("vraag") ? `\n${d.get("vraag")}` : ""].filter(Boolean).join("\n")}
      eronder={vast && <div className="totaal"><span>Totaal, inclusief btw</span><b>€ {totaal.toLocaleString("nl-NL")}</b></div>}>
      {betalen && <input type="hidden" name="pakket" value={slug} />}
      {vast ? <><Keuzes naam="maat" titel="Hoe groot?" keuzes={SHOP.maten.map((m) => [String(m), `${m} m²`] as const)} nu={maat} kies={zetMaat} />
        <Keuzes naam="hoe" titel="Zelf planten of laten planten?" keuzes={[["opgestuurd", `Opgestuurd, € ${SHOP.prijs.opgestuurd} per m²`], ["aangeplant", `Aangeplant, € ${SHOP.prijs.aangeplant} per m²`]]} nu={hoe} kies={zetHoe} />
        <p className="uitleg">{hoe === "opgestuurd" ? "De planten in kleine pot met het plan van boven, thuisbezorgd in Nederland en België." : "Ik maak de grond los, plant volgens plan en leg er compost over. Alleen in Stein en omgeving; ik neem contact op om een dag af te spreken."}</p></> : <Veld naam="m2" label="Hoeveel vierkante meter ongeveer?" inputMode="numeric" />}
      <div className="twee"><Veld naam="naam" label="Je naam" autoComplete="name" /><Veld naam="straat" label="Straat en huisnummer" autoComplete="street-address" /><Veld naam="postcode" label="Postcode" autoComplete="postal-code" /><Veld naam="plaats" label="Plaats" autoComplete="address-level2" />{betalen && <><Veld naam="mail" label="Je mailadres" type="email" autoComplete="email" inputMode="email" /><Veld naam="telefoon" label="Je telefoonnummer" type="tel" autoComplete="tel" inputMode="tel" /></>}</div>
      <Veld naam="vraag" label="Nog iets dat ik moet weten?" regels={3} vrij />
      {!betalen && <p className="uitleg">Ik bevestig je bestelling en stuur je een betaalverzoek. Lees vooraf de <a href="/voorwaarden">voorwaarden</a> en je <a href="/herroeping">bedenktijd</a>.</p>}
    </Verstuur>
  );
}
