"use client";
import { useEffect, useRef, type Ref } from "react";
import { klank, opzij } from "./klank";

/** De strook die opzij schuift. Twee panelen zijn vensters: daar tekent scene.ts de bloem en de tak in. Geluid wordt ter plekke gemaakt, zonder bestanden. */
const speel = (() => {
  return (wat: "kikker" | "bij" | "regen") => {
    const c = klank(); opzij({ kikker: 1.5, bij: 2.5, regen: 3 }[wat]); const t = c.currentTime + 0.03, uit = c.createGain(); uit.connect(c.destination); uit.gain.value = 0.34;
    if (wat === "kikker") for (const s of [0, 0.42, 1.0]) for (let i = 0; i < 9; i++) { const o = c.createOscillator(), g = c.createGain(), w = t + s + i * 0.026; o.type = "sawtooth"; o.frequency.setValueAtTime(620 + i * 34, w); o.frequency.exponentialRampToValueAtTime(880 + i * 26, w + 0.018); g.gain.setValueAtTime(0, w); g.gain.linearRampToValueAtTime(0.5 * Math.sin(((i + 1) / 10) * Math.PI), w + 0.004); g.gain.exponentialRampToValueAtTime(0.001, w + 0.022); o.connect(g).connect(uit); o.start(w); o.stop(w + 0.03); }
    if (wat === "bij") { const o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(), v = c.createOscillator(), vg = c.createGain(); o.type = "sawtooth"; o.frequency.setValueAtTime(205, t); o.frequency.linearRampToValueAtTime(248, t + 0.9); o.frequency.linearRampToValueAtTime(188, t + 2.2); v.frequency.value = 13; vg.gain.value = 9; v.connect(vg).connect(o.frequency); f.type = "bandpass"; f.frequency.value = 620; f.Q.value = 0.8; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9, t + 0.8); g.gain.linearRampToValueAtTime(0, t + 2.3); o.connect(f).connect(g).connect(uit); o.start(t); v.start(t); o.stop(t + 2.4); v.stop(t + 2.4); }
    if (wat === "regen") { const b = c.createBuffer(1, c.sampleRate * 3, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) { d[i] = (Math.random() * 2 - 1) * 0.22; if (Math.random() < 0.0016) for (let k = 0; k < 60 && i + k < d.length; k++) d[i + k] += (Math.random() * 2 - 1) * Math.exp(-k / 14) * 0.9; } const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = "highpass"; f.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.6); g.gain.linearRampToValueAtTime(0, t + 2.9); s.connect(f).connect(g).connect(uit); s.start(t); }
  };
})();

export default function Strook({ wortel }: { wortel: Ref<HTMLDivElement> }) {
  const gat = useRef<HTMLButtonElement>(null);
  useEffect(() => { // de ogen in de egelpoort volgen je
    const kijk = (e: PointerEvent) => { const g = gat.current; if (!g) return; const b = g.getBoundingClientRect(); if (b.right < 0 || b.left > innerWidth) return; const x = e.clientX - b.left - b.width / 2, y = e.clientY - b.top - b.height / 2, l = Math.max(1, Math.hypot(x, y)), k = Math.min(1, l / 160); g.style.setProperty("--x", `${(x / l) * k * 34}%`); g.style.setProperty("--y", `${(y / l) * k * 30}%`); };
    addEventListener("pointermove", kijk); return () => removeEventListener("pointermove", kijk);
  }, []);
  return (
    <div className="strook" ref={wortel}>
      <section className="vak venster" data-venster="1"><h3>Bezorgdienst zonder app</h3><p>De bij komt voor nectar en neemt per ongeluk stuifmeel mee.</p></section>
      <section className="vak oranje"><h3>Updates elk voorjaar.<br />Automatisch<b>.</b></h3><p>Geen wachtwoord nodig. Wel laarzen.</p></section>
      <section className="vak nacht"><h3>Altijd aan</h3><img src="/lagen/schijf.webp" alt="" width={1280} height={704} draggable={false} /><p>24 uur per dag open. Stroom is niet nodig.</p></section>
      <section className="vak poort"><h3>Kattenluik,<br />maar dan voor egels</h3><button type="button" ref={gat} aria-label="Een egel in de poort. Tik en hij knippert." onClick={(e) => { const b = e.currentTarget; b.dataset.knip = ""; setTimeout(() => delete b.dataset.knip, 260); }}><i /><i /></button><p>13 bij 13 cm in de schutting. Meer vraagt hij niet.</p></section>
      <section className="vak venster" data-venster="2"><h3>Ontbijt inbegrepen</h3><p>Gaatjes in het blad? Dat was de rups. En de rups is het ontbijt van de koolmees.</p></section>
      <section className="vak geluid"><h3>Surround sound</h3><div>{([["kikker", "Kikker"], ["bij", "Bij"], ["regen", "Regen"]] as const).map(([w, n]) => <button type="button" key={w} onClick={() => speel(w)}><svg viewBox="0 0 46 46" aria-hidden="true"><path d={w === "kikker" ? "M8 32c0-9 6-14 15-14s15 5 15 14c-8 5-22 5-30 0zM12 20a5 5 0 1 1 9-2M34 20a5 5 0 1 0-9-2M15 29c5 3 11 3 16 0" : w === "bij" ? "M14 27a9 7 0 1 0 18 0 9 7 0 1 0-18 0M20 21v12M26 21v12M22 20c-8-2-10-9-5-11 5-1 7 5 6 11M25 20c0-7 5-12 9-9 3 4-3 9-9 9M32 27h4" : "M12 22c-6-1-5-10 2-10 2-6 13-7 16 0 8-1 9 10 2 10zM15 28l-3 7M23 28l-3 7M31 28l-3 7"} /></svg>{n}</button>)}</div><p>Stroom: 0 watt. Tik er een aan.</p></section>
    </div>
  );
}
