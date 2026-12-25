"use client";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

type F = { src: string; alt: string; bij: string; w: number; h: number };
/** De eigen lichtbak: elke foto in een knop met `data-lb` opent groot, groeit uit zijn plek op de pagina en is te bladeren met pijltjes, vegen of de bubbels onderaan. */
export default function Lichtbak() {
  const bak = useRef<HTMLDialogElement>(null), beeld = useRef<HTMLDivElement>(null), rij = useRef<HTMLDivElement>(null), van = useRef<HTMLElement | null>(null), veeg = useRef<[number, number] | null>(null);
  const [lijst, zetLijst] = useState<F[]>([]), [nu, zetNu] = useState(-1); const f = lijst[nu], stil = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const knop = (src: string) => [...document.querySelectorAll<HTMLElement>("[data-lb]")].filter((k) => k.dataset.lb === src);
  useEffect(() => {
    const klik = (e: MouseEvent) => {
      const k = (e.target as Element).closest?.<HTMLElement>("[data-lb]"); if (!k) return; const l: F[] = [];
      for (const q of document.querySelectorAll<HTMLElement>("[data-lb]")) { const d = q.dataset; if (!l.some((x) => x.src === d.lb)) l.push({ src: d.lb!, alt: q.querySelector("img")?.alt ?? "", bij: d.bij ?? "", w: Number(d.w), h: Number(d.h) }); }
      van.current = k; zetLijst(l); zetNu(l.findIndex((x) => x.src === k.dataset.lb));
    };
    document.addEventListener("click", klik); return () => document.removeEventListener("click", klik);
  }, []);
  /** Van de foto op de pagina naar de grote foto, of terug. */
  const vlucht = useCallback((k: HTMLElement | null | undefined, terug = false) => {
    const e = beeld.current; if (!e || !k || stil()) return null; const a = k.getBoundingClientRect(), b = e.getBoundingClientRect(); if (!b.width || a.bottom < 0 || a.top > innerHeight || a.right < 0 || a.left > innerWidth) return null;
    const s = Math.max(a.width / b.width, a.height / b.height), ix = Math.max(0, (1 - a.width / (b.width * s)) * 50), iy = Math.max(0, (1 - a.height / (b.height * s)) * 50);
    return e.animate([{ transform: `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${s})`, clipPath: `inset(${iy}% ${ix}%)` }, { transform: "none", clipPath: "inset(0)" }], { duration: 560, easing: "cubic-bezier(.3,.9,.2,1)", direction: terug ? "reverse" : "normal" });
  }, []);
  const open = nu >= 0;
  useEffect(() => { const d = bak.current!; if (open && !d.open) { d.showModal(); document.documentElement.dataset.lichtbak = ""; vlucht(van.current?.querySelector("img")?.parentElement); } }, [open, vlucht]);
  useEffect(() => { const r = rij.current, k = r?.children[nu] as HTMLElement | undefined; if (r && k) r.scrollTo({ left: k.offsetLeft - r.clientWidth / 2 + k.offsetWidth / 2, behavior: stil() ? "auto" : "smooth" }); }, [nu]);
  const dicht = () => {
    const d = bak.current!; if (d.dataset.weg !== undefined || !f) return; d.dataset.weg = ""; const k = knop(f.src), doel = k.includes(van.current!) ? van.current : k[0], v = vlucht(doel, true);
    const klaar = () => { delete d.dataset.weg; delete document.documentElement.dataset.lichtbak; d.close(); zetNu(-1); doel?.focus({ preventScroll: true }); }; if (v) v.onfinish = klaar; else setTimeout(klaar, stil() ? 0 : 260);
  };
  const ga = (n: number) => { if (lijst.length < 2 || bak.current?.dataset.weg !== undefined) return; zetNu((i) => (i + n + lijst.length) % lijst.length); if (!stil()) beeld.current?.animate([{ opacity: 0, transform: `translateX(${n * 60}px)` }, { opacity: 1, transform: "none" }], { duration: 420, easing: "cubic-bezier(.2,.8,.2,1)" }); };
  return (
    <dialog className="lichtbak" ref={bak} aria-label="Foto's" onCancel={(e) => { e.preventDefault(); dicht(); }} onKeyDown={(e) => { if (e.key === "ArrowRight") ga(1); if (e.key === "ArrowLeft") ga(-1); }}
      onPointerDown={(e) => { veeg.current = [e.clientX, e.clientY]; }} onPointerUp={(e) => { const v = veeg.current; veeg.current = null; if (!v || (e.target as Element).closest("button,.lbrij")) return; const x = e.clientX - v[0], y = e.clientY - v[1]; if (Math.abs(x) > 50 && Math.abs(x) > Math.abs(y)) ga(x < 0 ? 1 : -1); else if (y > 90) dicht(); else if (Math.hypot(x, y) < 8 && !(e.target as Element).closest(".lbbeeld")) dicht(); }}>
      {f && <>
        <button type="button" className="lbdicht" onClick={dicht} aria-label="Sluiten"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19" /></svg></button>
        <div className="lbvak"><div className="lbbeeld" ref={beeld} style={{ ["--v" as string]: f.w / f.h }}><Image key={f.src} src={f.src} alt={f.alt} fill sizes="100vw" draggable={false} loading="eager" /></div></div>
        <div className="lbonder"><p aria-live="polite">{f.bij || f.alt}</p>
          {lijst.length > 1 && <div className="lbblader"><button type="button" onClick={() => ga(-1)} aria-label="Vorige foto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg></button>
            <div className="lbrij" ref={rij}>{lijst.map((x, i) => <button type="button" key={x.src} aria-label={`Foto ${i + 1} van ${lijst.length}`} aria-current={i === nu} onClick={() => { if (i !== nu) ga(i - nu); }}><Image src={x.src} alt="" width={96} height={96} sizes="48px" /></button>)}</div>
            <button type="button" onClick={() => ga(1)} aria-label="Volgende foto"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg></button></div>}
        </div>
      </>}
    </dialog>
  );
}
