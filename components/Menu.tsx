"use client";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { APP } from "./app";
import type { Bocht } from "./Weergave";

/** grond: het beeld in het grote vlak onderin, materiaal van dichtbij, altijd iets anders dan de bol erboven. */
/** Alles met een eigen pagina. Springen binnen de voorpagina doen de bubbels aan de zijkant daar al. */
const PAGINAS: { naam: string; zin: string; href: string; src: string; focus: string; grond: string; gf: string; gt?: string }[] = [
  { naam: "Voorpagina", zin: "De schijf, van boven tot onder.", href: "/", src: "/projecten/vijverrenovatie/F01.jpg", focus: "60% 55%", grond: "/leven/schimmels.webp", gf: "50% 45%" },
  { naam: "Projecten", zin: "Drie keer echt gegraven.", href: "/werk", src: "/projecten/vijverrenovatie/F10.jpg", focus: "20% 40%", grond: "/projecten/parkeerplaats-beek/E04.jpg", gf: "50% 75%" },
  { naam: "Studio", zin: "Wie er straks in je tuin staat.", href: "/over", src: "/nick/portret-espresso.jpg", focus: "50% 22%", grond: "/projecten/vijverrenovatie/F07-2.jpg", gf: "50% 48%", gt: "50% 60%" },
  { naam: "Prijzen", zin: "Kies je eigen stapel.", href: "/prijzen", src: "/projecten/vijverrenovatie/F08-1.jpg", focus: "50% 50%", grond: "/borderpakketten/compost-dennenschors.jpg", gf: "50% 50%" },
  { naam: "Journaal", zin: "Wat de egel deze maand doet.", href: "/journaal", src: "/blog/egel-close.jpg", focus: "45% 50%", grond: "/blog/honingzwam-op-stronk.jpg", gf: "50% 42%" },
  { naam: "Shop", zin: "Een tuin in een doos.", href: "/shop", src: "/borderpakketten/vlinderborder.jpg", focus: "50% 50%", grond: "/borderpakketten/inheemse.jpg", gf: "50% 45%" },
  { naam: "Vragen", zin: "Domme bestaan niet.", href: "/vragen", src: "/blog/paddenstoelen-op-mos.jpg", focus: "50% 40%", grond: "/blog/roodborst-in-de-winter.jpg", gf: "50% 42%", gt: "50% 72%" },
  { naam: "Kennismaken", zin: "Vrijblijvend, met koffie.", href: "/kennismaken", src: "/projecten/vijverrenovatie/F08-2.jpg", focus: "50% 0%", grond: "/projecten/vijverrenovatie/F09-1.jpg", gf: "50% 62%", gt: "50% 62%" },
];
const N = PAGINAS.length, om = (v: number) => ((((v + N / 2) % N) + N) % N) - N / 2; // afstand op het wiel, langs de kortste kant

/** Het draaimenu: een groot rad dat uit de onderrand opkomt. Bovenaan ligt de gekozen pagina; draai met muis, vinger, scrolwiel of pijltjes. Het rad loopt eindeloos rond. */
export default function Menu({ open, dicht, bocht }: { open: boolean; dicht: () => void; bocht: Bocht }) {
  const vorm = useRef(bocht); vorm.current = bocht;
  const vak = useRef<HTMLDivElement>(null), rad = useRef<HTMLUListElement>(null), vlak = useRef<HTMLDivElement>(null), stand = useRef({ p: 0, doel: 0, v: 0, aan: 0, R: 0, zelf: true }), [nu, zetNu] = useState(0), [geladen, zetGeladen] = useState(false), start = useRef(() => {});
  useEffect(() => {
    const e = vak.current!, u = rad.current!, s = stand.current, stil = matchMedia("(prefers-reduced-motion: reduce)").matches; if (!open) { s.aan = 0; return; }
    zetGeladen(true); const i0 = Math.max(0, PAGINAS.findIndex((p) => p.href !== "/" && location.pathname.startsWith(p.href))); s.doel = i0; s.p = i0 - (stil ? 0 : 3.2); s.zelf = true; zetNu(i0);
    let raf = 0, vorig = performance.now(), wacht = 0, laatst = i0, greep: { x: number; p: number; t: number; lx: number; weg: boolean } | null = null, net = false;
    const lus = (t: number) => {
      raf = requestAnimationFrame(lus); const dt = Math.min(0.05, (t - vorig) / 1000); vorig = t; s.aan += (1 - s.aan) * (stil ? 1 : 1 - Math.exp(-dt * 5)); wacht += dt; if (s.zelf && !stil && wacht > 3.4) { wacht = 0; s.doel += 1; } // zolang niemand draait, loopt hij zelf door
      s.p += (s.doel - s.p) * (stil ? 1 : 1 - Math.exp(-dt * (greep ? 20 : 5.5)));
      const B = e.clientWidth, H = e.clientHeight, smal = B < H, f = vorm.current, doelR = smal ? B * { rond: 0.74, wijd: 1.15, vlak: 2 }[f] : B * { rond: 0.36, wijd: 0.6, vlak: 1.15 }[f]; s.R += ((s.R ? doelR : 0) - s.R) * (1 - Math.exp(-dt * 6)); if (!s.R) s.R = doelR;
      const R = s.R, top = smal ? Math.max(242, H * 0.36) : H * 0.395, stap = (smal ? B * 0.35 : B * 0.142) / R, y0 = top + R + (1 - s.aan) * H * 0.75;
      e.style.setProperty("--r", `${R}px`); const bol = (smal ? Math.min(124, Math.max(66, H * 0.13)) : Math.min(136, Math.max(74, H * 0.15))) * 1.22; e.style.setProperty("--c", `${R - Math.max(smal ? 0 : H * 0.17, bol / 2 + 56)}px`); /* onder de bol en zijn naam blijft altijd lucht vóór de foto */ e.style.setProperty("--y0", `${y0}px`); e.style.setProperty("--d", `${s.p * stap}rad`);
      [...u.children].forEach((c, i) => { const d = om(i - s.p), h = d * stap, k = Math.max(0, 1 - Math.abs(d)), l = c as HTMLElement, ver = Math.abs(h); l.style.transform = `translate(${B / 2 + Math.sin(h) * R}px,${y0 - Math.cos(h) * R}px) translate(-50%,-50%) scale(${(0.8 + 0.42 * k).toFixed(3)})`; l.style.opacity = String(Math.min(1, Math.max(0, (1.62 - ver) * 5))); l.style.zIndex = String(10 - Math.round(Math.abs(d))); l.style.visibility = ver > 1.62 ? "hidden" : "visible"; l.dataset.op = String(k > 0.5); });
      if (!stil) [...vlak.current!.children].forEach((c, i) => { (c as HTMLElement).style.rotate = `${Math.max(-1.5, Math.min(1.5, om(i - s.p))) * stap}rad`; }); // het vlak rolt mee met het rad
      const n = ((Math.round(s.doel) % N) + N) % N; if (n !== laatst) { laatst = n; zetNu(n); }
    };
    raf = requestAnimationFrame(lus);
    const zelf = () => { s.zelf = false; }, stapX = () => (e.clientWidth < e.clientHeight ? 92 : 150);
    const neer = (p: PointerEvent) => { if (p.button) return; greep = { x: p.clientX, p: s.doel, t: p.timeStamp, lx: p.clientX, weg: false }; s.v = 0; net = false; }, trek = (p: PointerEvent) => { if (!greep) return; const dx = p.clientX - greep.x; if (!greep.weg && Math.abs(dx) > 6) { greep.weg = true; zelf(); e.setPointerCapture(p.pointerId); } if (greep.weg) { s.v = s.v * 0.6 + ((p.clientX - greep.lx) / Math.max(1, p.timeStamp - greep.t)) * 0.4; greep.lx = p.clientX; greep.t = p.timeStamp; s.doel = greep.p - dx / stapX(); } };
    const op = () => { if (greep?.weg) { net = true; setTimeout(() => { net = false; }, 80); s.doel = Math.round(s.doel - (s.v * 190) / stapX()); } greep = null; }, klik = (c: MouseEvent) => { if (net) { c.preventDefault(); c.stopPropagation(); } };
    let rol = 0; const wiel = (w: WheelEvent) => { w.preventDefault(); zelf(); rol += Math.abs(w.deltaX) > Math.abs(w.deltaY) ? w.deltaX : w.deltaY; if (Math.abs(rol) > 55) { s.doel = Math.round(s.doel) + Math.sign(rol); rol = 0; } };
    const toets = (k: KeyboardEvent) => { if (k.key === "ArrowRight" || k.key === "ArrowDown") { k.preventDefault(); zelf(); s.doel = Math.round(s.doel) + 1; } if (k.key === "ArrowLeft" || k.key === "ArrowUp") { k.preventDefault(); zelf(); s.doel = Math.round(s.doel) - 1; } if (k.key === "Enter" && !(k.target as Element).closest("a,button")) location.href = PAGINAS[((Math.round(s.doel) % N) + N) % N].href; };
    const kijk = (f: FocusEvent) => { const li = (f.target as Element).closest("li"); if (!li || !(f.target as Element).matches(":focus-visible")) return; zelf(); s.doel += om([...u.children].indexOf(li) - s.doel); };
    e.addEventListener("pointerdown", neer); e.addEventListener("pointermove", trek); e.addEventListener("pointerup", op); e.addEventListener("pointercancel", op); e.addEventListener("click", klik, true); e.addEventListener("wheel", wiel, { passive: false }); e.addEventListener("focusin", kijk); addEventListener("keydown", toets); const h = document.documentElement; h.dataset.menu = "";
    start.current = () => { s.zelf = false; };
    return () => { cancelAnimationFrame(raf); e.removeEventListener("pointerdown", neer); e.removeEventListener("pointermove", trek); e.removeEventListener("pointerup", op); e.removeEventListener("pointercancel", op); e.removeEventListener("click", klik, true); e.removeEventListener("wheel", wiel); e.removeEventListener("focusin", kijk); removeEventListener("keydown", toets); delete h.dataset.menu; };
  }, [open]);
  const p = PAGINAS[nu];
  return (
    <div className="draaimenu" ref={vak} id="draaimenu" data-open={open} inert={!open} role="dialog" aria-label="Menu">
      <a className="draainaam" href={p.href} key={p.naam} tabIndex={-1} aria-hidden="true"><strong>{p.naam}</strong><span>{p.zin}</span></a>
      <div className="draaischijf" ref={vlak} aria-hidden="true">{geladen && PAGINAS.map((x, i) => <Image key={x.naam} src={x.grond} alt="" fill sizes="(min-width:900px) 120vw, 230vw" data-er={i === nu} draggable={false} style={{ objectFit: "cover", "--g": x.gf, "--gt": x.gt ?? x.gf } as CSSProperties} />)}</div>
      <svg className="draairand" viewBox="-100 -100 200 200" aria-hidden="true"><circle r="99" />{Array.from({ length: 48 }, (_, i) => <path key={i} d={`M0-99V-${i % 6 ? 96.4 : 93}`} transform={`rotate(${i * 7.5})`} />)}</svg>
      <ul ref={rad}>{PAGINAS.map((x) => <li key={x.naam}><a href={x.href} draggable={false} onPointerEnter={(e) => { if (e.pointerType === "mouse") { start.current(); zetNu(PAGINAS.indexOf(x)); } }}><i>{geladen && <Image src={x.src} alt="" width={256} height={256} sizes="128px" draggable={false} style={{ objectPosition: x.focus }} />}</i><span>{x.naam}</span></a></li>)}</ul>
      <a className="draaidicht draaiapp" href={APP} target="_blank" rel="noopener">App mij</a>
      <button type="button" className="draaidicht" onClick={dicht}>Sluiten</button>
    </div>
  );
}
