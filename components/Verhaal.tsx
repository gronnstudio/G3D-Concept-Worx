"use client";
import { useImperativeHandle, useRef, useState, type Ref } from "react";
import type { Scene } from "./scene";

export type VerhaalHand = { zet: (v: number, sc: Scene | null) => void; geladen: () => boolean };
/** Kaal, half en vol: drie beelden van dezelfde schijf, precies op de plek van het 3D-model. Ze liggen op elkaar en verschillen alleen in wat er groeit. */
const DELEN = [
  { tot: 0.47, kop: "Zo begin ik.", zin: "Kale grond. Eerst kijken: waar valt het licht, waar blijft het water staan?" },
  { tot: 0.77, kop: "Water eerst.", zin: "De vijver en zijn rand. Waar water en land elkaar raken, leeft het meest." },
  { tot: 1, kop: "Daarna doet de tuin het zelf.", zin: "Blad wordt bodem, regen wordt vijver. Ik kom alleen nog kijken." },
];
const glad = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export default function Verhaal({ hand, klaar }: { hand: Ref<VerhaalHand>; klaar: boolean }) {
  const vak = useRef<HTMLDivElement>(null), foto = useRef<HTMLDivElement>(null), [nu, zetNu] = useState(-1), was = useRef(-1), zie = useRef(false);
  useImperativeHandle(hand, () => ({ geladen: () => { const l = foto.current?.children; return !!l?.length && [...l].every((i) => (i as HTMLImageElement).naturalWidth > 0); }, zet: (v, sc) => {
    const f = foto.current!, aan = v > 0.001 && v < 0.999 && !!sc && f.children.length === 4;
    if (aan !== zie.current) { zie.current = aan; f.style.visibility = aan ? "visible" : "hidden"; }
    if (aan) {
      const { x, y, r } = sc.schijf(), b = r / 0.449, [, , half, vol] = f.children as unknown as HTMLElement[]; // 0,449: straal van de schijf in het beeld
      f.style.transform = `translate3d(${(x - b * 0.504).toFixed(1)}px,${(y - b * 0.4253).toFixed(1)}px,0) scale(${(b / 1000).toFixed(4)})`;
      f.style.opacity = (glad(0, 0.07, v) * (1 - glad(0.96, 1, v))).toFixed(3); half.style.opacity = glad(0.42, 0.56, v).toFixed(3); vol.style.opacity = Math.max(1 - glad(0.11, 0.24, v), glad(0.72, 0.86, v)).toFixed(3);
    }
    const s = v < 0.16 || v > 0.985 ? -1 : DELEN.findIndex((d) => v < d.tot); if (s === was.current) return; was.current = s; zetNu(s); vak.current!.dataset.aan = String(s >= 0);
  } }), []);
  return (
    <>
      <div className="standen" ref={foto} aria-hidden="true">{klaar && ["schaduw", "kaal", "half", "vol"].map((n) => <img key={n} src={`/standen/${n}.webp`} alt="" decoding="async" draggable={false} />)}</div>
      <div className="verhaal2" ref={vak} data-aan="false">
        {DELEN.map((d, i) => <div key={d.kop} data-nu={i === nu} data-was={nu < 0 || i < nu} aria-hidden={i !== nu}><h2>{d.kop.slice(0, -1)}<b className="punt">.</b></h2><p>{d.zin}</p></div>)}
        <ol aria-hidden="true">{DELEN.map((d, i) => <li key={d.kop} data-af={i <= nu} />)}</ol>
      </div>
    </>
  );
}
