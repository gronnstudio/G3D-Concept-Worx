"use client";
import { useEffect, useRef, useState } from "react";

const ZINNEN = ["Tik op de grond.", "Kijk, water.", "Daar komt de rand.", "Een boom erbij.", "Bijna.", "Zo. Nu wel."], N = 50;
/** De 404: een kale schijf die bij elke tik een stuk verder groeit (dezelfde beelden als bij de werkwijze). */
export default function Kaal() {
  const doek = useRef<HTMLCanvasElement>(null), doel = useRef(0), start = useRef(() => {}), [n, zetN] = useState(0), laatste = ZINNEN.length - 1;
  useEffect(() => {
    const g = doek.current!.getContext("2d")!, l: HTMLImageElement[] = [], stil = matchMedia("(prefers-reduced-motion: reduce)").matches; let p = 0, raf = 0, oud = -1;
    const lus = () => { p += (doel.current - p) * (stil ? 1 : 0.055); let i = Math.round(p); while (i > 0 && !(l[i]?.complete && l[i].naturalWidth)) i--; if (l[i]?.naturalWidth && i !== oud) { oud = i; g.drawImage(l[i], 0, 0, 960, 528); } raf = Math.abs(doel.current - p) > 0.3 || i !== Math.round(p) ? requestAnimationFrame(lus) : 0; };
    start.current = () => { if (!raf) raf = requestAnimationFrame(lus); };
    for (let i = 0; i < N; i++) { const im = new Image(); im.onload = () => { if (i <= Math.max(1, doel.current)) start.current(); }; im.src = `/film/m/${String(i).padStart(2, "0")}.webp`; l[i] = im; }
    return () => cancelAnimationFrame(raf);
  }, []);
  const tik = () => { const k = n >= laatste ? 0 : n + 1; zetN(k); doel.current = Math.round((k / laatste) * (N - 1)); start.current(); };
  return <div className="kaal"><button type="button" onClick={tik} aria-label={n >= laatste ? "Begin opnieuw met kale grond" : "Laat er iets groeien"}><canvas ref={doek} width={960} height={528} /></button><p role="status">{ZINNEN[n]}</p></div>;
}
