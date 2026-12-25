"use client";
import { useEffect, useRef, useState } from "react";
import Menu from "./Menu";
import { naar } from "./Stappen";
import Weergave, { bewaar, lees, type Bocht, type DockStand } from "./Weergave";

/**
 * De dock van gronn.studio (iconen en vorm overgenomen), op maat voor deze pagina: wie snel iets zoekt, hoeft niet te scrollen.
 * Overal onderin. Scrol je naar beneden, dan schuift hij weg; scrol je terug, ga je met de muis naar de onderrand of gebruik je het toetsenbord, dan is hij er weer. De komeet om de rand is die van gronn.studio: een felle kop met een staart die uitdooft.
 */
export const APP = `https://wa.me/31618118014?text=${encodeURIComponent("Hoi Nick, ik zag je website en ik heb een vraag over mijn tuin.")}`;
const KEUZE = [
  { naam: "Projecten", href: "/werk", d: "M8 2.5h6M11 2.5v9M7 11.5h8v4a4 4 0 0 1-8 0z" },
  { naam: "Studio", href: "/over", d: "M11 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM4 19c1-4 4-5.5 7-5.5s6 1.5 7 5.5" },
  { naam: "Prijzen", href: "/prijzen", d: "M18.5 3.5h-7L3.7 11.3a1.6 1.6 0 0 0 0 2.2l4.8 4.8a1.6 1.6 0 0 0 2.2 0l7.8-7.8zM14.7 7.3h.01" },
];
const STUKJES = 14, STUK = 0.14 / STUKJES; // de staart van de komeet, van uitgedoofd naar fel

export default function Dock() {
  const [open, zetOpen] = useState(false), nav = useRef<HTMLElement>(null), knop = useRef<HTMLButtonElement>(null);
  const [hier, zetHier] = useState(""), [stand, zetStand] = useState<DockStand>("vol"), [ver, zetVer] = useState(false); // ver: meer dan een scherm naar beneden, dan staat Omhoog in de balk
  const [bocht, zetBocht] = useState<Bocht>("wijd"), [paneel, zetPaneel] = useState(false), oog = useRef<HTMLButtonElement>(null);
  useEffect(() => { zetStand(lees<DockStand>("dock", ["vol", "klein", "uit"], "vol")); zetBocht(lees<Bocht>("bocht", ["rond", "wijd", "vlak"], "wijd")); }, []);
  useEffect(() => {
    if (!paneel) return; const naast = (e: PointerEvent) => { if (!nav.current?.contains(e.target as Node) && !(e.target as Element).closest?.(".draaimenu")) zetPaneel(false); }, toets = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopImmediatePropagation(); zetPaneel(false); oog.current?.focus(); } };
    addEventListener("pointerdown", naast); addEventListener("keydown", toets, true); return () => { removeEventListener("pointerdown", naast); removeEventListener("keydown", toets, true); };
  }, [paneel]);
  useEffect(() => { zetHier(location.pathname); const q = /^#q=([\d.]+)$/.exec(location.hash); if (q && document.querySelector(".diepte")) { history.replaceState(null, "", location.pathname + location.search); naar(+q[1]); } }, []);
  useEffect(() => {
    if (!open) return; const oud = document.documentElement.style.overflow; document.documentElement.style.overflow = "hidden";
    const toets = (e: KeyboardEvent) => {
      if (e.key === "Escape") { zetOpen(false); knop.current?.focus(); }
      if (e.key === "Tab") { const l = [...document.querySelectorAll<HTMLElement>("#draaimenu li a, #draaimenu button, .weergave[data-open=true] button, .dockrij > *")].filter((x) => x.tabIndex >= 0 && x.tagName !== "svg"), i = l.indexOf(document.activeElement as HTMLElement); if (i < 0 || (e.shiftKey ? i === 0 : i === l.length - 1)) { e.preventDefault(); l[e.shiftKey ? l.length - 1 : 0]?.focus(); } }
    };
    addEventListener("keydown", toets); return () => { document.documentElement.style.overflow = oud; removeEventListener("keydown", toets); };
  }, [open]);
  useEffect(() => { // wegschuiven en terugkomen
    const h = document.documentElement; let y = scrollY, neer = 0, op = 0;
    const zet = (weg: boolean) => { if (weg && nav.current?.contains(document.activeElement)) (document.activeElement as HTMLElement).blur(); if (weg) h.dataset.dock = "weg"; else delete h.dataset.dock; };
    const rol = () => { zetPaneel(false); zetVer(scrollY > innerHeight * 0.8); const d = scrollY - y; y = scrollY; if (d > 0) { neer += d; op = 0; } else { op -= d; neer = 0; } if (scrollY < 60) zet(false); else if (neer > 26) zet(true); else if (op > 46) zet(false); };
    const wijs = (e: PointerEvent) => { if (e.pointerType === "mouse" && e.clientY > innerHeight - 34) zet(false); }, kijk = (e: FocusEvent) => { if (nav.current?.contains(e.target as Node)) zet(false); };
    zetVer(scrollY > innerHeight * 0.8); addEventListener("scroll", rol, { passive: true }); addEventListener("pointermove", wijs, { passive: true }); addEventListener("focusin", kijk);
    return () => { removeEventListener("scroll", rol); removeEventListener("pointermove", wijs); removeEventListener("focusin", kijk); delete h.dataset.dock; };
  }, []);
  return (<>
    <Menu open={open} bocht={bocht} dicht={() => { zetOpen(false); knop.current?.focus(); }} />
    <nav className="dock" data-ver={(ver && !open) || undefined} aria-label="Snelkeuzes" ref={nav} data-open={open || undefined} data-stand={stand}>
      <Weergave open={paneel} bocht={bocht} zetBocht={(b) => { zetBocht(b); bewaar("bocht", b); }} dock={stand} zetDock={(d) => { zetStand(d); bewaar("dock", d); }} />
      <div className="dockrij">
        <svg className="docklijn" aria-hidden="true"><rect width="100%" height="100%" pathLength={1} />{Array.from({ length: STUKJES }, (_, i) => <rect key={i} width="100%" height="100%" pathLength={1} strokeOpacity={((i + 1) / STUKJES) ** 1.5} strokeDasharray={`0 ${i * STUK} ${STUK} ${1 - (i + 1) * STUK}`} />)}</svg>
        {stand === "vol" && KEUZE.map((k) => <a key={k.naam} className={k.naam === "Studio" ? "wijkt" : undefined} href={k.href} aria-current={hier.startsWith(k.href) ? "page" : undefined}><svg viewBox="0 0 22 22" aria-hidden="true"><path d={k.d} /></svg>{k.naam}</a>)}
        {ver && !open && <button type="button" className="omhoog" aria-label="Terug naar boven" onClick={(e) => { e.currentTarget.blur(); scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }}><svg viewBox="0 0 22 22" aria-hidden="true"><path d="M11 18.500V4M4.500 10.500L11 4l6.500 6.500" /></svg>Omhoog</button>}
        <button type="button" ref={knop} aria-expanded={open} aria-controls="draaimenu" onClick={() => { zetPaneel(false); zetOpen(!open); }}>
          <svg viewBox="0 0 22 22" aria-hidden="true">{open ? <path d="M5 5l12 12M17 5 5 17" /> : <g className="stip"><circle cx="6.5" cy="6.5" r="2.2" /><circle cx="15.5" cy="6.5" r="2.2" /><circle cx="6.5" cy="15.5" r="2.2" /><circle cx="15.5" cy="15.5" r="2.2" /></g>}</svg>Menu
        </button>
        <button type="button" className="oogknop" aria-label="Weergave" ref={oog} aria-expanded={paneel} aria-controls="weergave" onClick={() => zetPaneel(!paneel)}><svg viewBox="0 0 22 22" aria-hidden="true"><circle cx="11" cy="4.2" r="1.7" /><path d="M4.2 8.2c2.2.7 4.4 1 6.8 1s4.6-.3 6.8-1M11 9.2v4.3M11 13.5l-2.8 5.7M11 13.5l2.8 5.7" /></svg>Weergave</button>
        {stand !== "uit" && <a className="dockapp" aria-label="App mij" href={APP} target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" /><path d="M9 8.6c.2-.5.6-.6.9-.6h.4l.8 1.8-.6.8c.5 1 1.3 1.8 2.3 2.3l.8-.6 1.8.8v.4c0 .3-.1.7-.6.9-.7.3-1.8.2-3.3-.8a8.6 8.6 0 0 1-2.2-2.2C8.8 10.4 8.7 9.3 9 8.6z" /></svg><span>App<span className="mij"> mij</span></span></a>}
      </div>
    </nav>
  </>);
}
