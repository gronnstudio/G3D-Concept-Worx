"use client";
import { useEffect, useRef, useState } from "react";
import { naar } from "./Stappen";

/**
 * De dock van gronn.studio (iconen en vorm overgenomen), op maat voor deze pagina: wie snel iets zoekt, hoeft niet te scrollen.
 * Telefoon: onderin, met woorden. Breed scherm: rechtsboven. De komeet om de rand is die van gronn.studio: een felle kop met een staart die uitdooft.
 */
const SITE = "https://gronn.studio";
export const APP = `https://wa.me/31618118014?text=${encodeURIComponent("Hoi Nick, ik zag je website en ik heb een vraag over mijn tuin.")}`;
const KEUZE = [
  { naam: "Projecten", href: "/werk", d: "M8 2.5h6M11 2.5v9M7 11.5h8v4a4 4 0 0 1-8 0z" },
  { naam: "Studio", href: "/over", d: "M11 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM4 19c1-4 4-5.5 7-5.5s6 1.5 7 5.5" },
  { naam: "Prijzen", href: "/prijzen", d: "M18.5 3.5h-7L3.7 11.3a1.6 1.6 0 0 0 0 2.2l4.8 4.8a1.6 1.6 0 0 0 2.2 0l7.8-7.8zM14.7 7.3h.01" },
];
const SPRING = [{ naam: "Het begin", q: 0 }, { naam: "Onder de grond", q: 0.87 }, { naam: "De regen", q: 1.3 }, { naam: "Wie er woont", q: 1.62 }, { naam: "Het schetsboek", q: 2.1 }, { naam: "In de vijver", q: 2.5 }, { naam: "Alles inbegrepen", q: 3.24 }, { naam: "Tegels of tuin", q: 5.06 }, { naam: "Echt werk", q: 5.265 }];
const MEER = [{ naam: "Journaal", href: `${SITE}/journaal` }, { naam: "Shop", href: `${SITE}/shop` }, { naam: "Vragen", href: `${SITE}/faq` }];

const STUKJES = 14, STUK = 0.14 / STUKJES; // de staart van de komeet, van uitgedoofd naar fel

export default function Dock() {
  const [open, zetOpen] = useState(false), nav = useRef<HTMLElement>(null), knop = useRef<HTMLButtonElement>(null);
  const [hier, zetHier] = useState("");
  useEffect(() => { zetHier(location.pathname); const q = /^#q=([\d.]+)$/.exec(location.hash); if (q && document.querySelector(".diepte")) { history.replaceState(null, "", location.pathname + location.search); naar(+q[1]); } }, []);
  useEffect(() => {
    if (!open) return;
    const toets = (e: KeyboardEvent) => { if (e.key === "Escape") { zetOpen(false); knop.current?.focus(); } }, naast = (e: PointerEvent) => { if (!nav.current!.contains(e.target as Node)) zetOpen(false); };
    addEventListener("keydown", toets); addEventListener("pointerdown", naast); return () => { removeEventListener("keydown", toets); removeEventListener("pointerdown", naast); };
  }, [open]);
  return (
    <nav className="dock" aria-label="Snelkeuzes" ref={nav} data-open={open || undefined}>
      <div className="dockvel" id="dockvel" inert={!open}>
        <p>Spring naar</p>
        <ul>{SPRING.map((s) => <li key={s.naam}><button type="button" onClick={() => { zetOpen(false); if (document.querySelector(".diepte")) naar(s.q); else location.href = `/#q=${s.q}`; }}>{s.naam}</button></li>)}</ul>
        <div className="dockmeer">{MEER.map((m) => <a key={m.naam} href={m.href}>{m.naam}</a>)}<a href="tel:+31618118014">06 181 180 14</a><a href="mailto:hello@gronn.studio">hello@gronn.studio</a></div>
        <a className="dockken" href={`${SITE}/kennismaken`}>Kennismaken</a>
      </div>
      <div className="dockrij">
        <svg className="docklijn" aria-hidden="true"><rect width="100%" height="100%" pathLength={1} />{Array.from({ length: STUKJES }, (_, i) => <rect key={i} width="100%" height="100%" pathLength={1} strokeOpacity={((i + 1) / STUKJES) ** 1.5} strokeDasharray={`0 ${i * STUK} ${STUK} ${1 - (i + 1) * STUK}`} />)}</svg>
        {KEUZE.map((k) => <a key={k.naam} href={k.href} aria-current={hier.startsWith(k.href) ? "page" : undefined}><svg viewBox="0 0 22 22" aria-hidden="true"><path d={k.d} /></svg>{k.naam}</a>)}
        <button type="button" ref={knop} aria-expanded={open} aria-controls="dockvel" onClick={() => zetOpen(!open)}>
          <svg viewBox="0 0 22 22" aria-hidden="true">{open ? <path d="M5 5l12 12M17 5 5 17" /> : <g className="stip"><circle cx="6.5" cy="6.5" r="2.2" /><circle cx="15.5" cy="6.5" r="2.2" /><circle cx="6.5" cy="15.5" r="2.2" /><circle cx="15.5" cy="15.5" r="2.2" /></g>}</svg>Menu
        </button>
        <a className="dockapp" href={APP} target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" /><path d="M9 8.6c.2-.5.6-.6.9-.6h.4l.8 1.8-.6.8c.5 1 1.3 1.8 2.3 2.3l.8-.6 1.8.8v.4c0 .3-.1.7-.6.9-.7.3-1.8.2-3.3-.8a8.6 8.6 0 0 1-2.2-2.2C8.8 10.4 8.7 9.3 9 8.6z" /></svg>App mij</a>
      </div>
    </nav>
  );
}
