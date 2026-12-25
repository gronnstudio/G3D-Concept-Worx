"use client";
import { useEffect, useRef, useState, type Ref } from "react";
import { KALENDER } from "@/lib/kalender";

/** Drie kaarten, naar het duurzaamheidsdeel van oryzo.ai maar in de kleuren van GRØNN: uren, een houtstapel die leeft en een tuinkalender. Ze schuiven met de scroll over de tuin heen. */
const STAM: [number, number, number, number][] = [[62, 214, 44, -330], [150, 216, 42, -420], [238, 213, 45, 330], [106, 139, 43, -400], [194, 138, 44, 400], [150, 64, 42, -460]]; // x, y, straal en waar hij vandaan komt rollen
const PAD = "M15 214A47 47 0 0 1 85 173A46 46 0 0 1 129 99A45 45 0 1 1 172 103A47 47 0 0 1 217 172A48 48 0 0 1 286 213";

function Houtstapel() {
  const el = useRef<SVGSVGElement>(null);
  useEffect(() => { const io = new IntersectionObserver(([i]) => { if (i.intersectionRatio > 0.45) el.current?.setAttribute("data-rolt", ""); else if (!i.isIntersecting) el.current?.removeAttribute("data-rolt"); }, { threshold: [0, 0.5] }); io.observe(el.current!); return () => io.disconnect(); }, []);
  return (
    <svg viewBox="0 0 300 280" aria-hidden="true" ref={el} className="hout">
      <circle className="maan" cx="150" cy="146" r="122" />
      {[[106, 189], [194, 189], [150, 114]].map(([x, y], i) => <g key={i} className="ogen" style={{ animationDelay: `${3.4 + i * 1.7}s` }}><circle cx={x - 3.6} cy={y} r="2.5" /><circle cx={x + 3.6} cy={y} r="2.5" /></g>)}
      {STAM.map(([x, y, r, van], i) => (
        <g key={i} transform={`translate(${x} ${y})`}><g className="rolt" style={{ ["--van" as string]: `${van}px`, ["--om" as string]: `${(van / r) * 1}rad`, animationDelay: `${i * 0.24}s` }}><g transform={`rotate(${i * 67})`}>
          <path className="bast" d={`M${r} 2C${r + 2} ${r * 0.6} ${r * 0.55} ${r + 1} 1 ${r}C${-r * 0.6} ${r + 1} ${-r - 1} ${r * 0.55} ${-r} 0C${-r + 1} ${-r * 0.6} ${-r * 0.5} ${-r - 1} 2 ${-r}C${r * 0.6} ${-r + 1} ${r + 1} ${-r * 0.5} ${r} 2Z`} />
          {[0.74, 0.5, 0.27].map((k, j) => <ellipse key={k} cx={j - 1} cy={1 - j} rx={r * k} ry={r * (k - 0.04)} strokeDasharray={`${r * k * 4.6} ${4 + j * 3} ${r * k * 1.1} 5`} />)}<path d={`M0 0L${r * 0.62} ${-r * 0.2}M-2 3L${-r * 0.4} ${r * 0.42}`} />
        </g></g></g>
      ))}
      <path className="spriet" d="M178 34c10-16 6-26 18-32M190 16c8 0 14-4 17-10-9-2-15 2-17 10ZM183 26c-8-1-13-6-14-13 8 0 13 5 14 13Z" />
      <g className="tor"><g><path className="poot" d="M-5 0l-3 5M0 0v6M5 0l3 5" /><path className="lijf" d="M-9-1a9 8 0 0 1 18 0Z" /><path d="M0-9v8M9-2l5-4" /></g></g>
      <style>{`.tor{offset-path:path("${PAD}")}`}</style>
    </svg>
  );
}

/** Het maandwiel: rolt bij binnenkomst het jaar door naar deze maand, draait daarna rustig verder en is met de hand te draaien (muis omhoog/omlaag, vinger opzij). */
function Kalender() {
  const [nu, zetNu] = useState(12 * 50), [ditMaand, zetDit] = useState(-1), [hand, zetHand] = useState(false); // doorlopend geteld, zodat december en januari naast elkaar liggen
  const wiel = useRef<HTMLDivElement>(null), laatst = useRef(0), greep = useRef<{ p: number; bezig: boolean } | null>(null);
  useEffect(() => {
    const dit = 12 * 50 + new Date().getMonth(); zetNu(dit); zetDit(dit % 12); if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let klok = 0, gerold = false, zicht = false;
    const rol = (over: number) => { if (over < 0) { laatst.current = performance.now() + 2600; return tik(); } zetNu(dit - over); klok = window.setTimeout(() => rol(over - 1), 70 + 240 * (1 - over / 11) ** 3); };
    const tik = () => { klok = window.setTimeout(() => { if (zicht && !greep.current && performance.now() > laatst.current + 2600) { laatst.current = performance.now(); zetHand(false); zetNu((n) => n + 1); } tik(); }, 200); };
    const io = new IntersectionObserver(([i]) => { zicht = i.isIntersecting; if (zicht && !gerold) { gerold = true; rol(11); } }, { threshold: 0.6 }); io.observe(wiel.current!);
    return () => { clearTimeout(klok); io.disconnect(); };
  }, []);
  const kies = (k: number) => { laatst.current = performance.now() + 9000; zetHand(true); zetNu(k); };
  const [maand, klus, uitleg] = KALENDER[nu % 12];
  return (
    <article className="feit kalender"><h3>Wat doe je {nu % 12 === ditMaand || ditMaand < 0 ? "nu in de tuin" : `in ${maand.toLowerCase()}`}?</h3>
      <div className="wiel" role="group" aria-label="Kies een maand" ref={wiel}
        onPointerDown={(e) => { greep.current = { p: e.pointerType === "mouse" ? e.clientY : e.clientX, bezig: false }; }}
        onPointerMove={(e) => { const g = greep.current; if (!g) return; const p = e.pointerType === "mouse" ? e.clientY : e.clientX, n = Math.trunc((g.p - p) / 34); if (n) { if (!g.bezig) { g.bezig = true; e.currentTarget.setPointerCapture(e.pointerId); } g.p -= n * 34; laatst.current = performance.now() + 9000; zetHand(true); zetNu((k) => k + n); } }}
        onPointerUp={() => { greep.current = null; }} onPointerCancel={() => { greep.current = null; }} onPointerLeave={() => { if (!greep.current?.bezig) greep.current = null; }}>
        <i /><i /><i />{[-3, -2, -1, 0, 1, 2, 3].map((d) => { const k = nu + d, naam = KALENDER[k % 12][0]; return <button type="button" key={k} aria-pressed={d === 0} tabIndex={Math.abs(d) > 2 ? -1 : 0} onFocus={() => { laatst.current = performance.now() + 9000; }} onClick={() => kies(k)} style={{ transform: `translate(calc(-50% + ${Math.round(Math.sin(k * 2.4) * 40)}px),calc(-50% + ${d * 58}px))` }}>{naam}</button>; })}</div>
      <div className="klus" aria-live={hand ? "polite" : "off"}><p key={maand}><b>{klus}.</b> {uitleg}</p><a href="/tuinkalender.ics" download="tuinkalender-gronn.ics">Zet in mijn agenda</a></div>
    </article>
  );
}

export default function Feiten({ wortel }: { wortel: Ref<HTMLDivElement> }) {
  return (
    <div className="feiten" ref={wortel}>
      <article className="feit feitgroen"><h3>Uren in de vijver van Elsloo</h3><p>Ongeveer, inclusief het denkwerk. De waterlelies doen de rest onbetaald.</p><b aria-hidden="true">120</b></article>
      <article className="feit"><h3>Onderhoud aan een stapel hout</h3><Houtstapel /><p>Geen. Laten liggen is genoeg: egels, padden en insecten trekken er vanzelf in.</p></article>
      <Kalender />
    </div>
  );
}
