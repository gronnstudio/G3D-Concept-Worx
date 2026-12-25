"use client";
import Image from "next/image";
import type { Ref } from "react";

export type Rij = { slug: string; naam: string; soort: string; stand: string; zin: [string, string, string]; src: string; alt: string; focus?: string };
/** Echt werk naast de draaiende schijf, in de opzet van de recensies op oryzo.ai: links het verhaal, rechts de foto, de schijf in het midden. */
export default function Buiten({ rijen, vak, rol }: { rijen: Rij[]; vak: Ref<HTMLDivElement>; rol: Ref<HTMLDivElement> }) {
  return (
    <div className="buiten" ref={vak} hidden>
      <div ref={rol}>
        <p className="buitenkop"><span>Uitgevoerd werk</span><span>Zoals het er ligt</span></p>
        {rijen.map((r) => (
          <a href={`/werk/${r.slug}`} key={r.slug}>
            <span className="buitentekst"><strong>{r.zin[0]}<b>{r.zin[1]}</b>{r.zin[2]}</strong><span>{r.naam}<br />{r.soort}, {r.stand.toLowerCase()}</span></span>
            <span className="buitenfoto"><Image src={r.src} alt={r.alt} fill sizes="(min-width:900px) 24vw, 90vw" style={{ objectFit: "cover", objectPosition: r.focus }} /></span>
          </a>
        ))}
      </div>
    </div>
  );
}
