"use client";
import { useEffect, useRef } from "react";

/** De cursor: een stip met een ring die er traag achteraan komt. De ring groeit boven knoppen en zegt soms wat je kunt doen (data-doe op <html>). Alleen met een muis. */
export default function Cursor() {
  const stip = useRef<HTMLDivElement>(null), ring = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!matchMedia("(hover:hover) and (pointer:fine)").matches) return;
    const h = document.documentElement; let x = -99, y = -99, rx = -99, ry = -99, vorig = 0, raf = 0;
    const lus = (t: number) => {
      const dt = Math.min(0.05, (t - vorig) / 1000 || 0.016); vorig = t; const k = 1 - Math.exp(-dt * 11); rx += (x - rx) * k; ry += (y - ry) * k;
      stip.current!.style.transform = `translate3d(${x}px,${y}px,0)`; ring.current!.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      raf = Math.hypot(x - rx, y - ry) > 0.1 ? requestAnimationFrame(lus) : 0;
    };
    const ga = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; if (x < 0) { rx = e.clientX; ry = e.clientY; } x = e.clientX; y = e.clientY; h.dataset.muis = (e.target as Element).closest?.("button,a") ? "knop" : "vrij"; if (!raf) { vorig = performance.now(); raf = requestAnimationFrame(lus); } };
    const uit = () => { delete h.dataset.muis; }, neer = () => { h.dataset.druk = ""; }, op = () => { delete h.dataset.druk; };
    addEventListener("pointermove", ga); h.addEventListener("pointerleave", uit); addEventListener("pointerdown", neer); addEventListener("pointerup", op);
    return () => { cancelAnimationFrame(raf); removeEventListener("pointermove", ga); h.removeEventListener("pointerleave", uit); removeEventListener("pointerdown", neer); removeEventListener("pointerup", op); uit(); };
  }, []);
  return <><div className="cring" ref={ring} aria-hidden="true"><i /></div><div className="cstip" ref={stip} aria-hidden="true"><i /></div></>;
}
