"use client";
import { useEffect, type RefObject } from "react";

/** Geeft per beeld de vloeiende scrollvoortgang (0 tot 1) van een hoge sectie door. */
export function useVoortgang(ref: RefObject<HTMLElement | null>, teken: (p: number) => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let nu = -1, raf = 0, vorige = 0;
    const doel = () => {
      const r = el.getBoundingClientRect();
      return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    };
    const stap = (t: number) => {
      const d = doel(), dt = Math.min(0.05, (t - vorige) / 1000 || 0.016);
      vorige = t;
      nu = nu < 0 || rustig ? d : nu + (d - nu) * (1 - Math.exp(-dt * 8));
      if (Math.abs(d - nu) < 0.0002) nu = d;
      teken(nu);
      raf = nu === d ? 0 : requestAnimationFrame(stap);
    };
    const wek = () => {
      if (!raf) { vorige = performance.now(); raf = requestAnimationFrame(stap); }
    };
    wek();
    addEventListener("scroll", wek, { passive: true });
    addEventListener("resize", wek);
    el.addEventListener("wek", wek);
    return () => {
      cancelAnimationFrame(raf);
      removeEventListener("scroll", wek);
      removeEventListener("resize", wek);
      el.removeEventListener("wek", wek);
    };
  }, [ref, teken]);
}
