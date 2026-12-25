"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";

type Rij = { slug: string; titel: string; rubriek: string; datum: string; datumTekst: string; src: string };
/** Alle stukken als rustige regels. Met een muis zweeft de foto als bubbel met je mee; op een telefoon staat hij klein naast de titel. */
export default function Stukken({ lijst, themas }: { lijst: Rij[]; themas: string[] }) {
  const [thema, zetThema] = useState(""), [op, zetOp] = useState(-1), bol = useRef<HTMLDivElement>(null), l = thema ? lijst.filter((s) => s.rubriek === thema) : lijst;
  useEffect(() => {
    if (op < 0) return; let raf = 0, x = -1, y = 0, dx = 0, dy = 0; const wijs = (e: PointerEvent) => { dx = e.clientX; dy = e.clientY; if (x < 0) { x = dx; y = dy; } if (!raf) raf = requestAnimationFrame(lus); };
    const lus = () => { x += (dx - x) * 0.14; y += (dy - y) * 0.14; if (bol.current) bol.current.style.transform = `translate3d(${x}px,${y}px,0) rotate(${Math.max(-14, Math.min(14, (dx - x) * 0.09))}deg)`; raf = Math.hypot(dx - x, dy - y) > 0.3 ? requestAnimationFrame(lus) : 0; };
    addEventListener("pointermove", wijs, { passive: true }); return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", wijs); };
  }, [op < 0]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <section className="vel stukken" aria-label="Alle stukken">
      <div className="themas" role="group" aria-label="Kies een onderwerp">{["", ...themas].map((t) => <button type="button" key={t} aria-pressed={thema === t} onClick={() => zetThema(t)}>{t || "Alles"}</button>)}</div>
      <ul onPointerLeave={() => zetOp(-1)}>{l.map((s) => <li key={s.slug}><a href={`/journaal/${s.slug}`} onPointerEnter={(e) => { if (e.pointerType === "mouse") zetOp(lijst.indexOf(s)); }}><Image src={s.src} alt="" width={160} height={160} sizes="72px" /><strong>{s.titel}</strong><time dateTime={s.datum}>{s.datumTekst}</time></a></li>)}</ul>
      <div className="zweef" ref={bol} data-er={op >= 0} aria-hidden="true">{op >= 0 && <div key={op}><Image src={lijst[op].src} alt="" fill sizes="280px" style={{ objectFit: "cover" }} /></div>}</div>
    </section>
  );
}
