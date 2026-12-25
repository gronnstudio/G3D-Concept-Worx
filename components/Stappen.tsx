"use client";
import { useEffect, useRef } from "react";
import { deelVan } from "./stops";

/** Waar je bent in het verhaal. Telefoon: bolletjes. Breed scherm: kleine beelden aan de rand (public/stappen.jpg, één strook van zeven). */
const STAP = [{ naam: "De tuin", q: 0 }, { naam: "De wortels", q: 0.5 }, { naam: "De bodem", q: 0.95 }, { naam: "De regen", q: 1.3 }, { naam: "Het leven", q: 1.62 }, { naam: "De warmte", q: 1.92 }, { naam: "Onder water", q: 2.5 }, { naam: "Optellen", q: 9 }, { naam: "Ontwerp je tuin", q: 10 }];
const hoogte = (q: number) => {
  if (q > 8) { const n = document.querySelector(q > 9 ? ".ontwerp" : ".naspel"); return n ? n.getBoundingClientRect().top + scrollY : 0; }
  const d = document.querySelector<HTMLElement>(".diepte")!; return d.offsetTop + deelVan(q) * (d.offsetHeight - (d.firstElementChild as HTMLElement).offsetHeight);
};
export default function Stappen() {
  const rij = useRef<HTMLElement>(null);
  useEffect(() => {
    let plan = 0;
    const kijk = () => { plan = 0; let n = 0; STAP.forEach((s, i) => { if (scrollY >= hoogte(s.q) - innerHeight * 0.45) n = i; }); [...rij.current!.children].forEach((b, i) => (i === n ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"))); };
    const later = () => { if (!plan) plan = requestAnimationFrame(kijk); };
    kijk(); addEventListener("scroll", later, { passive: true }); addEventListener("resize", later);
    return () => { cancelAnimationFrame(plan); removeEventListener("scroll", later); removeEventListener("resize", later); };
  }, []);
  return (
    <nav className="stappen" aria-label="Onderdelen" ref={rij}>
      {STAP.map((s, i) => (
        <button type="button" key={s.naam} onClick={() => scrollTo({ top: hoogte(s.q), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}>
          <i style={{ backgroundPositionX: `${(i / (STAP.length - 1)) * 100}%` }} /><span>{s.naam}</span>
        </button>
      ))}
    </nav>
  );
}
