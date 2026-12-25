"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";

/** Een ronde foto met een witte ring, zoals de bubbels langs de rand van de voorpagina. De foto schuift binnen de ring een beetje mee met scroll en muis. */
export default function Bubbel({ src, alt, naam, focus, gauw }: { src: string; alt: string; naam?: string; focus?: string; gauw?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const e = el.current!; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0, x = 0, y = 0, dx = 0, dy = 0, ziet = false, vorig = 0; const muis = matchMedia("(hover:hover) and (pointer:fine)").matches;
    const lus = (t: number) => {
      raf = ziet ? requestAnimationFrame(lus) : 0; const dt = Math.min(0.05, (t - vorig) / 1000); vorig = t; const b = e.getBoundingClientRect(), mee = Math.max(-1, Math.min(1, (b.top + b.height / 2 - innerHeight / 2) / innerHeight));
      x += (dx - x) * (1 - Math.exp(-dt * 5)); y += (dy - y) * (1 - Math.exp(-dt * 5)); e.style.setProperty("--x", `${(-x * 2.2).toFixed(2)}%`); e.style.setProperty("--y", `${(-y * 2.2 - mee * 3.4).toFixed(2)}%`);
    };
    const wijs = (p: PointerEvent) => { const b = e.getBoundingClientRect(); dx = Math.max(-1, Math.min(1, (p.clientX - b.left - b.width / 2) / b.width)); dy = Math.max(-1, Math.min(1, (p.clientY - b.top - b.height / 2) / b.height)); };
    const io = new IntersectionObserver(([i]) => { ziet = i.isIntersecting; if (ziet && !raf) { vorig = performance.now(); raf = requestAnimationFrame(lus); } }, { rootMargin: "80px" }); io.observe(e);
    if (muis) addEventListener("pointermove", wijs, { passive: true });
    return () => { ziet = false; cancelAnimationFrame(raf); io.disconnect(); removeEventListener("pointermove", wijs); };
  }, []);
  return <div className="bubbel" ref={el}><div style={naam ? { viewTransitionName: naam } : undefined}><Image src={src} alt={alt} fill sizes="(min-width:900px) 48vw, 88vw" style={{ objectFit: "cover", objectPosition: focus }} preload={gauw} /></div></div>;
}
