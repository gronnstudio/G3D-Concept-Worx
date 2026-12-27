"use client";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";

export type VerhaalHand = { zet: (v: number) => boolean };
/** Van vol naar kaal naar leefbaar: een vel schuift over de tuin, de volle schijf spoelt terug naar kale grond en groeit dan in de volgorde van permacultuur weer aan. `f` is de plek in de film (0 kaal, 1 vol). */
const DELEN = [
  { tot: 0.24, f: 1, kop: "Zo mag het worden.", zin: "Maar zo begint het nooit." },
  { tot: 0.4, f: 0, kop: "Zo begin ik.", zin: "Kale grond. Eerst kijken: waar valt het licht, waar blijft het water staan?" },
  { tot: 0.52, f: 0.25, kop: "Water eerst.", zin: "Regen vasthouden waar hij valt. De rest van de tuin drinkt mee." },
  { tot: 0.64, f: 0.43, kop: "Dan de rand.", zin: "Waar water en land elkaar raken, leeft het meest. Dus maak ik die rand lang." },
  { tot: 0.76, f: 0.66, kop: "Dan in lagen.", zin: "Boom, struik, kruid, bodem. Elke laag geeft schaduw of voeding aan de volgende." },
  { tot: 1, f: 1, kop: "Daarna doet de tuin het zelf.", zin: "Blad wordt bodem, regen wordt vijver. Ik kom alleen nog kijken." },
];
export const VERHAALRUST = [0.17, 0.33, 0.46, 0.58, 0.7, 0.82];
const klem = (v: number) => Math.min(1, Math.max(0, v)), zacht = (v: number) => v * v * (3 - 2 * v), IN = 0.12, UIT = 0.89;

export default function Verhaal({ hand, laad }: { hand: Ref<VerhaalHand>; laad: boolean }) {
  const vel = useRef<HTMLDivElement>(null), doek = useRef<HTMLCanvasElement>(null), film = useRef<{ l: HTMLImageElement[]; n: number; oud: number }>({ l: [], n: 0, oud: -1 }), [nu, zetNu] = useState(0), nuRef = useRef(0);
  useEffect(() => {
    if (!laad) return; const m = innerWidth < 900, n = m ? 50 : 75, c = doek.current!, F = film.current; c.width = m ? 960 : 1280; c.height = m ? 528 : 704; F.n = n; F.oud = -1;
    const haal = (i: number) => { if (F.l[i]) return; const im = new Image(); im.decoding = "async"; im.onload = () => { F.oud = -1; }; im.src = `/film/${m ? "m" : "w"}/${String(i).padStart(2, "0")}.webp`; F.l[i] = im; };
    haal(n - 1); haal(0); const klok = setTimeout(() => { for (let i = 0; i < n; i++) haal(i); }, 1200); return () => clearTimeout(klok);
  }, [laad]);
  /** Zet het vel op zijn plek; geeft terug of het hele beeld bedekt is, dan hoeft de 3D-tuin even niet te tekenen. */
  useImperativeHandle(hand, () => ({ zet: (v) => {
    const e = vel.current!, zie = v > 0.002 && v < 0.998; if (e.hidden === zie) e.hidden = !zie; if (!zie) return false;
    const y = v < IN ? 1 - zacht(v / IN) : v > UIT ? -zacht((v - UIT) / (1 - UIT)) : 0; e.style.transform = `translate3d(0,${(y * 100).toFixed(2)}%,0)`;
    let s = DELEN.findIndex((d) => v < d.tot); if (s < 0) s = DELEN.length - 1; if (s !== nuRef.current) { nuRef.current = s; zetNu(s); }
    // de film loopt in de tweede helft van een deel naar het volgende; het terugspoelen gaat vlot, het groeien rustig
    const van = s ? DELEN[s - 1].tot : 0, a = s ? DELEN[s - 1].f : 1, p = a + (DELEN[s].f - a) * zacht(klem((v - van + 0.03) / (s === 5 ? 0.13 : 0.1))), F = film.current, g = doek.current!.getContext("2d")!;
    let i = Math.round(p * (F.n - 1)); if (F.n) { for (let d = 0; d < F.n; d++) { const k = [i - d, i + d].find((x) => F.l[x]?.complete && F.l[x].naturalWidth); if (k !== undefined) { i = k; break; } } if (F.l[i]?.naturalWidth && i !== F.oud) { F.oud = i; g.drawImage(F.l[i], 0, 0, doek.current!.width, doek.current!.height); } }
    return y === 0;
  } }), []);
  return (
    <div className="verhaalvel" ref={vel} hidden>
      <canvas ref={doek} role="img" aria-label="Een ronde schijf tuin die terugspoelt naar kale grond en daarna laag voor laag weer aangroeit." />
      <div className="verhaaltekst">{DELEN.map((d, i) => <div key={d.kop} data-nu={i === nu} data-was={i < nu} aria-hidden={i !== nu}><h2>{d.kop.slice(0, -1)}<b className="punt">.</b></h2><p>{d.zin}</p></div>)}</div>
      <ol className="verhaalpad" aria-hidden="true">{DELEN.slice(1).map((d, i) => <li key={d.kop} data-af={nu > 0 && i < nu} />)}</ol>
    </div>
  );
}
