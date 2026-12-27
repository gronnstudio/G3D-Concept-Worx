"use client";
import { useRef, useState } from "react";
import SHOP from "@/lib/live/shop.json";
import { Achterkant, Voorkant } from "./BonKaart";
import Verstuur, { Keuzes, Veld } from "./Verstuur";

/** Een cadeaubon samenstellen: de kaart kantelt mee, draait om bij een tik en toont meteen wat je invult. */
export default function Bon({ betalen }: { betalen: boolean }) {
  const [vast, zetVast] = useState(String(SHOP.bon[1])), [eigen, zetEigen] = useState("75"), [vorm, zetVorm] = useState("digitaal"), [voor, zetVoor] = useState(""), [van, zetVan] = useState(""), [boodschap, zetBoodschap] = useState(""), [om, zetOm] = useState(false), kaart = useRef<HTMLButtonElement>(null);
  const bedrag = vast === "eigen" ? Math.min(SHOP.bonMax, Math.max(SHOP.bonMin, Math.round(Number(eigen) || SHOP.bonMin))) : Number(vast), totaal = bedrag + (vorm === "doosje" ? SHOP.doosje : 0);
  return (
    <div className="bonmaak">
      <div className="bonzicht" onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(), s = kaart.current!.style; s.setProperty("--rx", `${(-((e.clientY - b.top) / b.height - 0.5) * 22).toFixed(1)}deg`); s.setProperty("--ry", `${(((e.clientX - b.left) / b.width - 0.5) * 26).toFixed(1)}deg`); }} onPointerLeave={() => { kaart.current!.style.setProperty("--rx", "0deg"); kaart.current!.style.setProperty("--ry", "0deg"); }}>
        <div className="bonmaat"><button type="button" ref={kaart} className="bon3d" data-om={om} onClick={() => zetOm(!om)} aria-label={`Cadeaubon van ${bedrag} euro. Tik om hem om te draaien.`}>
          <Voorkant bedrag={bedrag} voor={voor} /><Achterkant voor={voor} van={van} boodschap={boodschap} />
        </button></div><p>Tik op de kaart om hem om te draaien.</p>
      </div>
      <Verstuur betalen={betalen} onderwerp="Cadeaubon" knop="Bestel via WhatsApp" tekst={(d) => [`Hoi Nick, ik wil graag een cadeaubon van € ${bedrag}, ${vorm === "doosje" ? `als kaart in een doosje per post (+ € ${SHOP.doosje})` : "digitaal"}. Totaal € ${totaal}.`, `Voor: ${voor}`, `Van: ${van}`, boodschap && `Boodschap: ${boodschap}`, d.get("adres") && `Verzendadres: ${d.get("adres")}`].filter(Boolean).join("\n")} eronder={<><div className="totaal"><span>Totaal</span><b>€ {totaal.toLocaleString("nl-NL")}</b></div><p className="uitleg">{betalen ? "Na het betalen staat je bon meteen klaar, met een eigen nummer." : "Ik stuur je een betaalverzoek. Daarna krijg je de bon met een eigen nummer."}</p></>}>
        <Keuzes naam="bedrag" titel="Hoeveel geef je?" keuzes={[...SHOP.bon.map((b) => [String(b), `€ ${b}`] as const), ["eigen", "Eigen bedrag"] as const]} nu={vast} kies={zetVast} />
        {vast === "eigen" && <Veld naam="eigen" label={`Bedrag in hele euro's, vanaf € ${SHOP.bonMin}`} type="number" inputMode="numeric" min={SHOP.bonMin} max={SHOP.bonMax} value={eigen} onChange={(e) => zetEigen(e.target.value)} />}
        <div className="twee"><Veld naam="voor" label="Voor wie?" maxLength={28} value={voor} onChange={(e) => { zetVoor(e.target.value); zetOm(false); }} /><Veld naam="van" label="Van wie?" maxLength={28} value={van} onChange={(e) => { zetVan(e.target.value); zetOm(true); }} /></div>
        <Veld naam="boodschap" label="Wat wil je erbij zeggen?" regels={3} maxLength={120} vrij value={boodschap} onChange={(e) => { zetBoodschap(e.target.value); zetOm(true); }} />
        <Keuzes naam="vorm" titel="Hoe wil je hem geven?" keuzes={[["digitaal", "Digitaal, zelf printen of doorsturen"], ["doosje", `In een luxe doosje per post, + € ${SHOP.doosje}`]]} nu={vorm} kies={zetVorm} />
        {vorm === "doosje" && <Veld naam="adres" label="Naar welk adres?" autoComplete="street-address" />}
        {betalen && <div className="twee"><input type="hidden" name="soort" value="bon" /><Veld naam="naam" label="Jouw naam" autoComplete="name" /><Veld naam="mail" label="Jouw mailadres" type="email" autoComplete="email" inputMode="email" /></div>}
      </Verstuur>
    </div>
  );
}
