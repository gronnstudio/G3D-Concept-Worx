"use client";
import { useEffect } from "react";

/** Koppen vegen open en foto's worden scherp zodra ze in beeld komen, zoals op de voorpagina. Zonder JavaScript staat alles er gewoon. */
export default function Komt() {
  useEffect(() => {
    const l = [...document.querySelectorAll<HTMLElement>("[data-komt]")]; if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver((r) => { for (const i of r) if (i.isIntersecting) { (i.target as HTMLElement).dataset.er = "ja"; io.unobserve(i.target); } }, { rootMargin: "0px 0px -9% 0px" });
    for (const e of l) { if (e.getBoundingClientRect().top > innerHeight * 0.92) e.dataset.er = "nee"; io.observe(e); }
    return () => io.disconnect();
  }, []);
  return null;
}
