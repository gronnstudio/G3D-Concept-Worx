"use client";
import { useEffect, useRef, useState } from "react";
import { Kop } from "./Pagina";

/** De zes stappen in drie kolommen, met de schijf erbij: hij komt vol in beeld, spoelt terug naar kale grond en groeit dan per stap weer aan. Hij volgt de scroll; wijs een stap aan en hij springt naar dat moment. */
export default function Werkwijze({ stappen }: { stappen: { titel: string; tekst: string }[] }) {
  const vak = useRef<HTMLElement>(null), doek = useRef<HTMLCanvasElement>(null), rij = useRef<HTMLOListElement>(null), kies = useRef(-1), [nu, zetNu] = useState(0);
  useEffect(() => {
    const c = doek.current!, g = c.getContext("2d")!, soort = innerWidth < 900 ? "m" : "w", n = soort === "m" ? 50 : 75, l: HTMLImageElement[] = [], stil = matchMedia("(prefers-reduced-motion: reduce)").matches; let raf = 0, p = 1, vorig = 0, laatst = -1, stap = -1, begonnen = false;
    c.width = soort === "m" ? 960 : 1280; c.height = soort === "m" ? 528 : 704;
    const laad = () => { if (begonnen) return; begonnen = true; const vol = [0, n - 1, n >> 1, ...Array.from({ length: n }, (_, i) => i)]; for (const i of new Set(vol)) { const im = new Image(); im.decoding = "async"; im.onload = () => { laatst = -1; start(); }; im.src = `/film/${soort}/${String(i).padStart(2, "0")}.webp`; l[i] = im; } };
    const lus = (t: number) => {
      raf = 0; const dt = Math.min(0.05, (t - vorig) / 1000 || 0.016); vorig = t; const b = vak.current!.getBoundingClientRect(), smal = innerWidth < 900, H = innerHeight;
      let doel: number, s: number; const N = stappen.length - 1;
      if (smal) { const o = rij.current!.getBoundingClientRect(), x = (((H * 0.66 - o.top) / o.height) * stappen.length - 0.5) / N; doel = x < 0 ? Math.min(1, Math.max(0, -x * 5 - 0.1)) : Math.min(1, x); s = x < 0 ? 0 : Math.round(doel * N); }
      else { const t = -b.top / (b.height - H); doel = t < 0.1 ? 1 : t < 0.24 ? 1 - (t - 0.1) / 0.14 : Math.min(1, (t - 0.27) / 0.66); if (t >= 0.24) doel = Math.max(0, doel); s = t < 0.24 ? 0 : Math.round(doel * N); } // eerst even vol, dan terug naar kaal, daarna rustig stap voor stap
      if (kies.current >= 0) { doel = kies.current / N; s = kies.current; } p += (doel - p) * (stil ? 1 : 1 - Math.exp(-dt * 3.2));
      let i = Math.round(p * (n - 1)); for (let d = 0; d < n && !(l[i]?.complete && l[i].naturalWidth); d++) { const a = Math.round(p * (n - 1)) - d, z = Math.round(p * (n - 1)) + d; i = l[a]?.complete && l[a].naturalWidth ? a : z; }
      if (l[i]?.complete && l[i].naturalWidth && i !== laatst) { laatst = i; g.drawImage(l[i], 0, 0, c.width, c.height); }
      if (s !== stap) { stap = s; zetNu(s); } if (Math.abs(doel - p) > 0.0005) raf = requestAnimationFrame(lus);
    };
    const start = () => { if (!raf) { vorig = performance.now(); raf = requestAnimationFrame(lus); } };
    const io = new IntersectionObserver(([i]) => { if (i.isIntersecting) laad(); }, { rootMargin: "900px 0px" }); io.observe(vak.current!); addEventListener("scroll", start, { passive: true }); addEventListener("resize", start);
    const e = vak.current!; e.addEventListener("kies", start); return () => { cancelAnimationFrame(raf); io.disconnect(); removeEventListener("scroll", start); removeEventListener("resize", start); e.removeEventListener("kies", start); };
  }, [stappen.length]);
  const wijs = (i: number) => { kies.current = i; vak.current?.dispatchEvent(new Event("kies")); };
  return (
    <section className="werkwijze" id="werkwijze" ref={vak}>
      <div className="podium" data-rij={nu > 2 ? 2 : 1}><div className="groei"><Kop>Eerst kijken. Dan keuzes maken.</Kop><canvas ref={doek} role="img" aria-label="Een ronde schijf grond met een stenen muur, die stap voor stap verandert van kale aarde in een tuin met vijver en bomen." /></div>
      <div className="stapvak"><ol ref={rij} onPointerLeave={() => wijs(-1)}>{stappen.map((s, i) => <li key={s.titel} data-nu={i === nu} data-was={i <= nu} onPointerEnter={(e) => { if (e.pointerType === "mouse") wijs(i); }}><h3>{s.titel}</h3><p>{s.tekst}</p></li>)}</ol></div></div>
    </section>
  );
}
