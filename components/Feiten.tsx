"use client";
import type { Ref } from "react";

/** Drie kaarten met droge feiten, naar het duurzaamheidsdeel van oryzo.ai maar in de kleuren van GRØNN. Ze schuiven met de scroll over de tuin heen. */
const KWAAK: [string, string][] = [["Kwaak", "Nederlands"], ["Quak", "Duits"], ["Coâ", "Frans"], ["Ribbit", "Engels"], ["Croac", "Spaans"], ["Kum kum", "Pools"], ["ケロケロ", "Japans"], ["Vrak", "Turks"]];
const STAM: [number, number, number][] = [[62, 214, 44], [150, 216, 42], [238, 213, 45], [106, 139, 43], [194, 138, 44], [150, 64, 42]];

export default function Feiten({ wortel }: { wortel: Ref<HTMLDivElement> }) {
  return (
    <div className="feiten" ref={wortel}>
      <article className="feit feitgroen"><h3>Uren in de vijver van Elsloo</h3><p>Ongeveer, inclusief het denkwerk. De waterlelies doen de rest onbetaald.</p><b aria-hidden="true">120</b></article>
      <article className="feit"><h3>Onderhoud aan een stapel hout</h3>
        <svg viewBox="0 0 300 280" aria-hidden="true"><circle cx="150" cy="146" r="122" />{STAM.map(([x, y, r], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${i * 67})`}><path className="bast" d={`M${r} 2C${r + 2} ${r * 0.6} ${r * 0.55} ${r + 1} 1 ${r}C${-r * 0.6} ${r + 1} ${-r - 1} ${r * 0.55} ${-r} 0C${-r + 1} ${-r * 0.6} ${-r * 0.5} ${-r - 1} 2 ${-r}C${r * 0.6} ${-r + 1} ${r + 1} ${-r * 0.5} ${r} 2Z`} />{[0.74, 0.5, 0.27].map((k, j) => <ellipse key={k} cx={j - 1} cy={1 - j} rx={r * k} ry={r * (k - 0.04)} strokeDasharray={`${r * k * 4.6} ${4 + j * 3} ${r * k * 1.1} 5`} />)}<path d={`M0 0L${r * 0.62} ${-r * 0.2}M-2 3L${-r * 0.4} ${r * 0.42}`} /></g>)}<path className="spriet" d="M178 34c10-16 6-26 18-32M190 16c8 0 14-4 17-10-9-2-15 2-17 10ZM183 26c-8-1-13-6-14-13 8 0 13 5 14 13Z" /></svg>
        <p>Geen. Laten liggen is genoeg: egels, padden en insecten trekken er vanzelf in.</p></article>
      <article className="feit"><h3>Talen waarin een kikker je bedankt</h3>
        <div className="kwaak" aria-hidden="true"><i /><i /><i /><div>{[...KWAAK, ...KWAAK].map(([k], i) => <span key={i} style={{ marginLeft: `${Math.round(Math.sin((i % 8) * 2.4) * 46)}px` }}>{k}</span>)}</div></div>
        <p>Je hoeft hem niet uit te nodigen. Zodra er water is, meldt hij zich. Meestal &rsquo;s nachts.</p></article>
    </div>
  );
}
