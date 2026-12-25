"use client";
import { useEffect, useState } from "react";
import { klank, natuur } from "./klank";

/** Natuurgeluid uit de eerdere 3D-voorpagina van GRØNN. Staat altijd uit bij binnenkomst. Het verandert mee met waar je bent (data-klank op <html>, gezet door Diepte). */
export default function Geluid() {
  const [aan, zetAan] = useState(false);
  useEffect(() => { if (!aan) return; const kies = () => void natuur(document.documentElement.dataset.klank || "vogels"); kies(); const klok = setInterval(kies, 250); return () => { clearInterval(klok); void natuur(""); }; }, [aan]);
  return <button type="button" className="klankknop" aria-pressed={aan} aria-label={`Geluid ${aan ? "uit" : "aan"}`} onClick={() => { if (!aan) klank(); zetAan(!aan); }}>{aan ? <span aria-hidden="true"><i /><i /><i /><i /></span> : <svg viewBox="0 0 24 24" aria-hidden="true"><path className="hoorn" d="M4 9.500h3.500L12.500 5v14l-5-4.500H4z" /><path d="M16.500 9.500l4.500 5M21 9.500l-4.500 5" /></svg>}<b>Geluid {aan ? "uit" : "aan"}</b></button>;
}
