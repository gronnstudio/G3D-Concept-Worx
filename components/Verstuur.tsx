"use client";
import { useState, type ReactNode } from "react";
import { betaal } from "@/app/shop/acties";

/** Het verzendstuk van elk formulier: de bezoeker verstuurt zijn eigen bericht, via WhatsApp of mail. Er gaat niets langs een server en er wordt niets bewaard. */
export const Veld = ({ naam, label, regels, vrij, ...r }: { naam: string; label: string; regels?: number; vrij?: boolean; type?: string; autoComplete?: string; placeholder?: string; inputMode?: "email" | "tel" | "numeric"; maxLength?: number; value?: string; min?: number; max?: number; onChange?: (e: { target: { value: string } }) => void }) => (
  <label className="veld"><span>{label}{vrij && <small> mag leeg</small>}</span>{regels ? <textarea name={naam} rows={regels} required={!vrij} {...r} /> : <input name={naam} required={!vrij} {...r} />}</label>
);
export const Keuzes = ({ naam, titel, keuzes, nu, kies }: { naam: string; titel: string; keuzes: readonly (readonly [string, string])[]; nu: string; kies: (v: string) => void }) => (
  <fieldset className="keuzes"><legend>{titel}</legend>{keuzes.map(([v, t]) => <label key={v}><input type="radio" name={naam} value={v} checked={nu === v} onChange={() => kies(v)} /><span>{t}</span></label>)}</fieldset>
);
export default function Verstuur({ onderwerp, tekst, children, eronder, stap, betalen, knop = "Verstuur via WhatsApp" }: { betalen?: boolean; stap?: { nu: number; laatste: number; naar: (n: number) => void }; onderwerp: string; tekst: (d: FormData) => string; children: ReactNode; eronder?: ReactNode; knop?: string }) {
  const [bezig, zetBezig] = useState(false), [fout, zetFout] = useState(""), [weg, zetWeg] = useState(""), verder = !!stap && stap.nu < stap.laatste;
  return (
    <form className="formulier" onSubmit={async (e) => {
      e.preventDefault(); if (verder) { stap.naar(stap.nu + 1); return; } const d = new FormData(e.currentTarget), t = tekst(d), knopje = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value, mail = knopje === "mail";
      if (betalen && knopje === "betaal") { zetBezig(true); zetFout(""); const u = await betaal(d).catch(() => ({ naar: undefined, fout: "Geen verbinding. Probeer het zo nog eens." })); if (u.naar) location.href = u.naar; else { zetFout(u.fout ?? ""); zetBezig(false); } return; }
      if (mail) location.href = `mailto:hello@gronn.studio?subject=${encodeURIComponent(onderwerp)}&body=${encodeURIComponent(t)}`; else window.open(`https://wa.me/31618118014?text=${encodeURIComponent(t)}`, "_blank", "noopener"); zetWeg(mail ? "je mailprogramma" : "WhatsApp");
    }}>
      {children}{eronder}
      {betalen && <label className="akkoord"><input type="checkbox" name="akkoord" required /><span>Ik ga akkoord met de <a href="/voorwaarden" target="_blank">voorwaarden</a> en heb gelezen hoe de <a href="/herroeping" target="_blank">bedenktijd</a> werkt.</span></label>}
      <div className="formknoppen">{verder ? <button className="knop" key="verder">Verder</button> : <>{betalen && <button className="knop" value="betaal" disabled={bezig}>{bezig ? "Naar de betaalpagina" : "Bestel en betaal"}</button>}<button className={betalen ? "lijnknop" : "knop"} value="app">{knop}</button><button className="lijnknop" value="mail">Liever per mail</button></>}{!!stap?.nu && <button type="button" className="terugknop" onClick={() => stap.naar(stap.nu - 1)}>Terug</button>}</div>
      <p role="status">{fout || (betalen && !weg) ? fout || "Je betaalt op de beveiligde pagina van Mollie, met iDEAL, Wero of een kaart." : weg ? `Je bericht staat klaar in ${weg}. Druk daar op versturen, dan heb ik het.` : "Je bericht wordt voor je klaargezet. Je verstuurt het zelf, er wordt hier niets bewaard."}</p>
    </form>
  );
}
