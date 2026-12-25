"use client";
import { useEffect, useState } from "react";
import { klank, natuur } from "./klank";

/** Natuurgeluid uit de eerdere 3D-voorpagina van GRØNN. Staat altijd uit bij binnenkomst. Het verandert mee met waar je bent (data-klank op <html>, gezet door Diepte). */
export default function Geluid() {
  const [aan, zetAan] = useState(false);
  useEffect(() => { if (!aan) return; const kies = () => void natuur(document.documentElement.dataset.klank || "vogels"); kies(); const klok = setInterval(kies, 250); return () => { clearInterval(klok); void natuur(""); }; }, [aan]);
  return <button type="button" className="klankknop" aria-pressed={aan} aria-label={`Geluid ${aan ? "uit" : "aan"}`} onClick={() => { if (!aan) klank(); zetAan(!aan); }}><span aria-hidden="true"><i /><i /><i /><i /></span><b>Geluid {aan ? "uit" : "aan"}</b></button>;
}
