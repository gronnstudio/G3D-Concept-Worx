"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export type Keuze = { naam: string; prijs: number; maand?: boolean; zin: string; punten: string[]; anker: string; stapel: string[]; focus: string };
const SCHEEF = [[0, 0, 0], [2.6, -1.6, 21], [-2.2, 1.4, -13], [1.6, 1, 34]];
/** De opening van de prijspagina, naar "Choose your own" op oryzo.ai: kies bovenaan, dan vallen de schijven op een stapel. De stapel kantelt met de muis mee; op een telefoon met je vinger. */
export default function Kies({ keuzes }: { keuzes: Keuze[] }) {
  const [n, zetN] = useState(2), tol = useRef<HTMLDivElement>(null), k = keuzes[n];
  useEffect(() => {
    const e = tol.current!; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return; let raf = 0, x = 0, y = 0, dx = 0, dy = 0, vorig = 0, spin = 0, vaart = 0, greep = false, lx = 0;
    const lus = (t: number) => { raf = scrollY < innerHeight ? requestAnimationFrame(lus) : 0; const dt = Math.min(0.05, (t - vorig) / 1000); vorig = t; x += (dx - x) * (1 - Math.exp(-dt * 4)); y += (dy - y) * (1 - Math.exp(-dt * 4)); if (!greep) { spin += (vaart + 5) * dt; vaart *= Math.exp(-dt * 1.6); } e.style.transform = `rotateX(${(60 - y * 12).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg) rotateZ(${(spin + x * 10).toFixed(2)}deg)`; };
    const start = () => { if (!raf) { vorig = performance.now(); raf = requestAnimationFrame(lus); } }, wijs = (p: PointerEvent) => { if (p.pointerType === "mouse") { dx = (p.clientX / innerWidth) * 2 - 1; dy = (p.clientY / innerHeight) * 2 - 1; } if (greep) { spin -= (p.clientX - lx) * 0.4; vaart = -(p.clientX - lx) * 22; lx = p.clientX; } };
    const vak = e.parentElement!, pak = (p: PointerEvent) => { greep = true; lx = p.clientX; }, los = () => { greep = false; };
    start(); addEventListener("scroll", start, { passive: true }); addEventListener("pointermove", wijs, { passive: true }); vak.addEventListener("pointerdown", pak); addEventListener("pointerup", los); addEventListener("pointercancel", los);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", start); removeEventListener("pointermove", wijs); vak.removeEventListener("pointerdown", pak); removeEventListener("pointerup", los); removeEventListener("pointercancel", los); };
  }, []);
  return (
    <header className="kies">
      <h1><span>Kies je eigen</span><img src="/brand/woordmerk-primair.svg" alt="GRØNN" width={784} height={167} /></h1>
      <div className="soort" role="group" aria-label="Kies waar je mee begint">{keuzes.map((x, i) => <button type="button" key={x.naam} aria-pressed={i === n} onClick={() => zetN(i)}>{x.naam}</button>)}</div>
      <div className="stapelvak" aria-hidden="true"><div className="stapel" ref={tol} style={{ ["--hoog" as string]: k.stapel.length }}>
        <div className="stapelschaduw" />
        {k.stapel.map((src, i) => (
          <div className="laag" key={`${n}-${i}`} style={{ ["--z" as string]: i, ["--x" as string]: `${SCHEEF[i][0]}%`, ["--y" as string]: `${SCHEEF[i][1]}%`, ["--d" as string]: `${SCHEEF[i][2]}deg`, animationDelay: `${i * 0.13}s` }}>
            {Array.from({ length: 11 }, (_, j) => <i key={j} style={{ transform: `translateZ(calc(${j} * var(--dun)))` }} />)}
            <span><Image src={src} alt="" fill sizes="(min-width:900px) 34vw, 70vw" preload={i === k.stapel.length - 1} style={{ objectFit: "cover", objectPosition: i === k.stapel.length - 1 ? k.focus : undefined }} /></span>
          </div>
        ))}
      </div></div>
      <div className="kieslinks" key={`l${n}`} aria-live="polite"><h2>{k.naam}</h2><p>{k.zin}</p><b><small>vanaf </small>€ {k.prijs.toLocaleString("nl-NL")}{k.maand && <small> per maand</small>}</b></div>
      <div className="kiesrechts" key={`r${n}`}><ul>{k.punten.map((p) => <li key={p}>{p}</li>)}</ul><a className="lijnknop" href={`#${k.anker}`}>Alle prijzen</a></div>
    </header>
  );
}
