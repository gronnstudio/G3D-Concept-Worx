"use client";
import { useEffect, useRef } from "react";

/** Eigen scrollbalk: een blok aan de rand dat meeloopt en dat je kunt pakken. De gewone balk is verborgen. Alleen met een muis. */
export default function Schuif() {
  const blok = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const b = blok.current!; let plan = 0, greep = -1;
    const ver = () => Math.max(1, document.documentElement.scrollHeight - innerHeight), ruimte = () => innerHeight - b.offsetHeight;
    const zet = () => { plan = 0; b.style.transform = `translate3d(0,${(scrollY / ver()) * ruimte()}px,0)`; }, later = () => { if (!plan) plan = requestAnimationFrame(zet); };
    const pak = (e: PointerEvent) => { if (e.button) return; e.preventDefault(); greep = e.clientY - (scrollY / ver()) * ruimte(); b.setPointerCapture(e.pointerId); b.dataset.vast = ""; };
    const sleep = (e: PointerEvent) => { if (greep >= 0 || b.dataset.vast === "") scrollTo(0, ((e.clientY - greep) / ruimte()) * ver()); }, los = () => { greep = -1; delete b.dataset.vast; };
    const trek = (e: PointerEvent) => { if (b.dataset.vast === "") sleep(e); };
    zet(); addEventListener("scroll", later, { passive: true }); addEventListener("resize", later); b.addEventListener("pointerdown", pak); b.addEventListener("pointermove", trek); b.addEventListener("pointerup", los); b.addEventListener("pointercancel", los);
    return () => { cancelAnimationFrame(plan); removeEventListener("scroll", later); removeEventListener("resize", later); b.removeEventListener("pointerdown", pak); b.removeEventListener("pointermove", trek); b.removeEventListener("pointerup", los); b.removeEventListener("pointercancel", los); };
  }, []);
  return <div className="schuifbalk" ref={blok} aria-hidden="true" />;
}
