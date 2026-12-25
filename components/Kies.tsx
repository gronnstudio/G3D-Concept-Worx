"use client";
import Image from "next/image";
import type { Stapel } from "./stapel";
import { useEffect, useRef, useState } from "react";

export type Keuze = { naam: string; prijs: number; maand?: boolean; zin: string; punten: string[]; anker: string; stapel: string[]; focus: string };
const SCHEEF = [[0, 0, 0], [2.6, -1.6, 21], [-2.2, 1.4, -13], [1.6, 1, 34]];
/** De opening van de prijspagina, naar "Choose your own" op oryzo.ai: kies bovenaan, dan vallen de schijven op een stapel met de tuin bovenop. Lukt 3D niet, dan liggen er schijven met foto's. */
export default function Kies({ keuzes }: { keuzes: Keuze[] }) {
  const [n, zetN] = useState(2), [staat, zetStaat] = useState<"laden" | "klaar" | "fout">("laden"), doek = useRef<HTMLCanvasElement>(null), stapel = useRef<Stapel | null>(null), k = keuzes[n], hoog = Math.min(3, k.stapel.length), jaar = !!k.maand;
  useEffect(() => {
    let uit = false; const licht = matchMedia("(max-width: 820px), (pointer: coarse)").matches, rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./stapel").then(({ maakStapel }) => { if (uit) return; try { stapel.current = maakStapel(doek.current!, { licht, rustig, klaar: () => zetStaat("klaar"), fout: () => zetStaat("fout") }); } catch { zetStaat("fout"); } });
    return () => { uit = true; stapel.current?.weg(); stapel.current = null; };
  }, []);
  useEffect(() => { stapel.current?.kies(hoog, jaar); }, [hoog, jaar, staat, n]);
  return (
    <header className="kies">
      <h1><span>Kies je eigen</span><img src="/brand/woordmerk-primair.svg" alt="GRØNN" width={784} height={167} /></h1>
      <div className="soort" role="group" aria-label="Kies waar je mee begint">{keuzes.map((x, i) => <button type="button" key={x.naam} aria-pressed={i === n} onClick={() => zetN(i)}>{x.naam}</button>)}</div>
      <div className="stapelvak" data-staat={staat}><canvas ref={doek} role="img" aria-label="Een stapel ronde schijven aarde, met bovenop een tuin met vijver en stenen muur. Sleep om te draaien." />{staat === "fout" && <div className="stapel" style={{ ["--hoog" as string]: k.stapel.length }}>
        <div className="stapelschaduw" />
        {k.stapel.map((src, i) => (
          <div className="laag" key={`${n}-${i}`} style={{ ["--z" as string]: i, ["--x" as string]: `${SCHEEF[i][0]}%`, ["--y" as string]: `${SCHEEF[i][1]}%`, ["--d" as string]: `${SCHEEF[i][2]}deg`, animationDelay: `${i * 0.13}s` }}>
            {Array.from({ length: 11 }, (_, j) => <i key={j} style={{ transform: `translateZ(calc(${j} * var(--dun)))` }} />)}
            <span><Image src={src} alt="" fill sizes="(min-width:900px) 34vw, 70vw" preload={i === k.stapel.length - 1} style={{ objectFit: "cover", objectPosition: i === k.stapel.length - 1 ? k.focus : undefined }} /></span>
          </div>
        ))}
      </div>}</div>
      <div className="kieslinks" key={`l${n}`} aria-live="polite"><h2>{k.naam}</h2><p>{k.zin}</p><b><small>vanaf </small>€ {k.prijs.toLocaleString("nl-NL")}{k.maand && <small> per maand</small>}</b></div>
      <div className="kiesrechts" key={`r${n}`}><ul>{k.punten.map((p) => <li key={p}>{p}</li>)}</ul><a className="lijnknop" href={`#${k.anker}`}>Alle prijzen</a></div>
    </header>
  );
}
