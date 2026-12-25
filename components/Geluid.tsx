"use client";
import { useEffect, useRef, useState } from "react";

const KLANK = ["vogels", "onder", "water", "avond"] as const;
/** Natuurgeluid uit de eerdere 3D-voorpagina van GRØNN. Staat altijd uit bij binnenkomst. Het verandert mee met waar je bent (data-klank op <html>, gezet door Diepte). */
export default function Geluid() {
  const [aan, zetAan] = useState(false), l = useRef<Record<string, HTMLAudioElement>>({});
  useEffect(() => {
    if (!aan) return; const a = l.current, hard = a.vogels.volume === 1; // iPhone: volume is daar niet te regelen, dan meteen wisselen
    let uit = false; const klok = setInterval(() => { const nu = document.hidden || uit ? "" : (document.documentElement.dataset.klank ?? "vogels"); for (const k of KLANK) { const s = a[k], doel = k === nu ? 0.5 : 0; s.volume = Math.max(0, Math.min(1, s.volume + (doel - s.volume) * 0.09)); if (doel && s.paused) s.play().catch(() => {}); if (!doel && (hard || s.volume < 0.01) && !s.paused) s.pause(); } }, 50);
    return () => { uit = true; clearInterval(klok); for (const k of KLANK) a[k].pause(); };
  }, [aan]);
  return <button type="button" className="klankknop" aria-pressed={aan} onClick={() => { if (!aan) for (const k of KLANK) { const s = (l.current[k] ??= Object.assign(new Audio(`/geluid/${k}.mp3`), { loop: true, preload: "auto" })); s.volume = 0; s.muted = true; s.play().then(() => { s.pause(); s.muted = false; }).catch(() => { s.muted = false; }); } zetAan(!aan); }}><span aria-hidden="true"><i /><i /><i /><i /></span>Geluid {aan ? "uit" : "aan"}</button>;
}
