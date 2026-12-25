"use client";
import { useRef, useState } from "react";

const GEGEVENS = [["Naam", "GRØNN Studio"], ["KVK", "42072154"], ["Btw", "NL005473265B04"]];
/** Bedrijfsgegevens om in één tik te kopiëren, bijvoorbeeld voor een factuur. De stippellijn sluit zich als het gelukt is. */
export default function Kopieer() {
  const [klaar, zetKlaar] = useState(""), klok = useRef(0);
  const doe = async (naam: string, w: string) => {
    try { await navigator.clipboard.writeText(w); } catch { const t = document.createElement("textarea"); t.value = w; t.style.cssText = "position:fixed;opacity:0"; document.body.append(t); t.select(); const ok = document.execCommand("copy"); t.remove(); if (!ok) return; }
    zetKlaar(naam); clearTimeout(klok.current); klok.current = window.setTimeout(() => zetKlaar(""), 2200);
  };
  return (
    <div className="kopieer" role="group" aria-label="Bedrijfsgegevens kopiëren">
      {GEGEVENS.map(([naam, w]) => (
        <button type="button" key={naam} data-klaar={klaar === naam} onClick={() => doe(naam, w)} aria-label={`Kopieer ${naam}: ${w}`}>
          <svg className="krand" aria-hidden="true"><rect x="1" y="1" rx="14" /><rect x="1" y="1" rx="14" pathLength={1} /></svg>
          <small>{klaar === naam ? "Gekopieerd" : naam}</small><b>{w}</b>
          <svg className="kicoon" viewBox="0 0 24 24" aria-hidden="true">{klaar === naam ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M9 9h10v11H9zM15 9V4H5v11h4" />}</svg>
        </button>
      ))}
      <span role="status">{klaar && `${klaar} gekopieerd`}</span>
    </div>
  );
}
