"use client";
import { useEffect, useRef } from "react";
import { deelVan } from "./stops";

/** Waar je bent in het verhaal. Telefoon: bolletjes. Breed scherm: kleine beelden aan de rand (public/stappen.jpg, één strook van veertien). */
const STAP = [{ naam: "De tuin", q: 0 }, { naam: "De wortels", q: 0.5 }, { naam: "De bodem", q: 0.87 }, { naam: "De kringloop", q: 1.17 }, { naam: "De regen", q: 1.3 }, { naam: "Het leven", q: 1.62 }, { naam: "De warmte", q: 1.92 }, { naam: "Het schetsboek", q: 2.1 }, { naam: "Het water", q: 2.5 }, { naam: "De muur", q: 2.9 }, { naam: "Alles inbegrepen", q: 3.24 }, { naam: "Optellen", q: 4.65 }, { naam: "Vergelijken", q: 5.06 }, { naam: "Contact", q: 5.5 }];
const hoogte = (q: number) => {
  const d = document.querySelector<HTMLElement>(".diepte")!; return d.offsetTop + deelVan(q) * (d.offsetHeight - (d.firstElementChild as HTMLElement).offsetHeight);
};
const MENU = [{ naam: "Begin", q: 0 }, { naam: "Bodem", q: 0.5 }, { naam: "Kringloop", q: 1.17 }, { naam: "Leven", q: 1.62 }, { naam: "Contact", q: 5.5 }];
const naar = (q: number) => scrollTo({ top: hoogte(q), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
export default function Stappen() {
  const rij = useRef<HTMLElement>(null), menu = useRef<HTMLElement>(null);
  useEffect(() => {
    let plan = 0;
    const kijk = () => { plan = 0; let n = 0; STAP.forEach((s, i) => { if (scrollY >= hoogte(s.q) - innerHeight * 0.45) n = i; }); [...rij.current!.children].forEach((b, i) => (i === n ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"))); let k = 0; MENU.forEach((s, i) => { if (scrollY >= hoogte(s.q) - innerHeight * 0.45) k = i; }); [...menu.current!.children].forEach((b, i) => b.toggleAttribute("data-nu", i === k)); };
    const later = () => { if (!plan) plan = requestAnimationFrame(kijk); };
    kijk(); addEventListener("scroll", later, { passive: true }); addEventListener("resize", later);
    return () => { cancelAnimationFrame(plan); removeEventListener("scroll", later); removeEventListener("resize", later); };
  }, []);
  return (
    <>
    <nav className="menu" aria-label="Menu" ref={menu}>{MENU.map((s) => <button type="button" key={s.naam} onClick={() => naar(s.q)}><span data-t={s.naam}>{s.naam}</span></button>)}</nav>
    <nav className="stappen" aria-label="Onderdelen" ref={rij}>
      {STAP.map((s, i) => (
        <button type="button" key={s.naam} onClick={() => naar(s.q)}>
          <i style={{ backgroundPositionX: `${(i / (STAP.length - 1)) * 100}%` }} /><span>{s.naam}</span>
        </button>
      ))}
    </nav>
    </>
  );
}
