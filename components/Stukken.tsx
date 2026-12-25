"use client";
import Image from "next/image";
import { useState } from "react";
import { flushSync } from "react-dom";

type Rij = { slug: string; titel: string; rubriek: string; datum: string; datumTekst: string; src: string };
/** Alle stukken als fotowand: groot en klein door elkaar, in een vast ritme van zeven. Bij een ander onderwerp schuiven de foto's naar hun nieuwe plek. */
export default function Stukken({ lijst, themas }: { lijst: Rij[]; themas: string[] }) {
  const [thema, zetThema] = useState(""), l = thema ? lijst.filter((s) => s.rubriek === thema) : lijst;
  const kies = (t: string) => { const d = document as Document & { startViewTransition?: (f: () => void) => unknown }; if (d.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) { document.documentElement.dataset.schuift = ""; const v = d.startViewTransition(() => flushSync(() => zetThema(t))) as { finished: Promise<void> }; v.finished.finally(() => { delete document.documentElement.dataset.schuift; }); } else zetThema(t); };
  return (
    <section className="vel stukken" aria-label="Alle stukken">
      <div className="themas" role="group" aria-label="Kies een onderwerp">{["", ...themas].map((t) => <button type="button" key={t} aria-pressed={thema === t} onClick={() => kies(t)}>{t || "Alles"} <small>{t ? lijst.filter((s) => s.rubriek === t).length : lijst.length}</small></button>)}</div>
      <ul>{l.map((s, i) => <li key={s.slug} data-maat={[7, 5, 4, 4, 4, 5, 7][i % 7]} style={{ viewTransitionName: `s-${s.slug}` }}><a href={`/journaal/${s.slug}`}><div><Image src={s.src} alt="" fill sizes="(min-width:900px) 55vw, 92vw" style={{ objectFit: "cover", objectPosition: "50% 38%" }} /></div><strong>{s.titel}</strong><time dateTime={s.datum}>{s.rubriek}, {s.datumTekst}</time></a></li>)}</ul>
    </section>
  );
}
