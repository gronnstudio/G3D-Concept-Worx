"use client";
import { useImperativeHandle, useRef, useState, type Ref } from "react";

export type VerhaalHand = { zet: (v: number) => void };
/** Van vol naar kaal naar leefbaar: de tekst bij de 3D-tuin, die ondertussen op de tekening terugspoelt en weer aangroeit (kaal.ts). */
const DELEN = [
  { tot: 0.21, kop: "Zo mag het worden.", zin: "Maar zo begint het nooit." },
  { tot: 0.45, kop: "Zo begin ik.", zin: "Kale grond. Eerst kijken: waar valt het licht, waar blijft het water staan?" },
  { tot: 0.61, kop: "Water eerst.", zin: "Regen vasthouden waar hij valt. De rest van de tuin drinkt mee." },
  { tot: 0.74, kop: "Dan de rand.", zin: "Waar water en land elkaar raken, leeft het meest. Dus maak ik die rand lang." },
  { tot: 0.865, kop: "Dan in lagen.", zin: "Boom, struik, kruid, bodem. Elke laag geeft schaduw of voeding aan de volgende." },
  { tot: 1, kop: "Daarna doet de tuin het zelf.", zin: "Blad wordt bodem, regen wordt vijver. Ik kom alleen nog kijken." },
];
export default function Verhaal({ hand }: { hand: Ref<VerhaalHand> }) {
  const vak = useRef<HTMLDivElement>(null), [nu, zetNu] = useState(-1), was = useRef(-1);
  useImperativeHandle(hand, () => ({ zet: (v) => {
    const s = v < 0.03 || v > 0.985 ? -1 : DELEN.findIndex((d) => v < d.tot); if (s === was.current) return; was.current = s; zetNu(s); vak.current!.dataset.aan = String(s >= 0);
  } }), []);
  return (
    <div className="verhaal2" ref={vak} data-aan="false">
      {DELEN.map((d, i) => <div key={d.kop} data-nu={i === nu} data-was={nu < 0 || i < nu} aria-hidden={i !== nu}><h2>{d.kop.slice(0, -1)}<b className="punt">.</b></h2><p>{d.zin}</p></div>)}
      <ol aria-hidden="true">{DELEN.slice(1).map((d, i) => <li key={d.kop} data-af={i < nu} />)}</ol>
    </div>
  );
}
