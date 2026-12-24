"use client";
import { useEffect, useRef, useState } from "react";
import type { Scene } from "./scene";

/** van/tot: waar in de scroll de tekst staat (0 = boven, 1 = onder). */
const TEKST = [
  { van: 0.13, tot: 0.29, kop: "Dit is wat je ziet.", zin: "Bomen, water, een muurtje om op te zitten." },
  { van: 0.42, tot: 0.56, kop: "Het mooiste deel zie je niet.", zin: "Onder elke tuin groeit er nog een." },
  { van: 0.62, tot: 0.78, kop: "Wortels staan er niet alleen voor.", zin: "Planten geven suikers aan schimmels. Schimmels brengen er water en voeding voor terug." },
  { van: 0.85, tot: 1.2, kop: "Maak het wakker.", zin: "Beweeg door de aarde en kijk wat er oplicht." },
] as const;

const klem = (v: number) => Math.min(1, Math.max(0, v));

export default function Diepte() {
  const reis = useRef<HTMLElement>(null), doek = useRef<HTMLCanvasElement>(null), merk = useRef<HTMLHeadingElement>(null), klein = useRef<HTMLDivElement>(null), hint = useRef<HTMLParagraphElement>(null);
  const blok = useRef<(HTMLDivElement | null)[]>([]);
  const [staat, zetStaat] = useState<"laden" | "klaar" | "fout">("laden");

  useEffect(() => {
    const el = reis.current!, cv = doek.current!, rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const licht = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
    let sc: Scene | null = null, raf = 0, nu = -1, vorige = 0, uit = false, greep: number | null = null, lx = 0, ly = 0;

    const lus = (t: number) => {
      raf = requestAnimationFrame(lus);
      const echt = (t - vorige) / 1000 || 0.016, dt = echt > 0.25 ? 0.016 : Math.min(0.05, echt); vorige = t; // een lange pauze (venster op de achtergrond) telt niet als traag
      const b = el.getBoundingClientRect(), doel = klem(-b.top / Math.max(1, b.height - innerHeight));
      nu = nu < 0 || rustig ? doel : nu + (doel - nu) * (1 - Math.exp(-dt * 4.2)); // traag en zwaar, zonder de scroll over te nemen
      sc?.stap(nu, dt);
      document.documentElement.style.setProperty("--diep", klem((nu - 0.34) / 0.1).toFixed(3));
      const weg = klem(nu / 0.1);
      merk.current!.style.opacity = `${1 - weg}`; merk.current!.style.transform = `translate3d(-50%,${-weg * 60}px,0)`;
      klein.current!.style.opacity = `${klem((nu - 0.09) / 0.05)}`; hint.current!.style.opacity = `${1 - klem(nu / 0.05)}`;
      blok.current.forEach((d, i) => {
        if (!d) return;
        const { van, tot } = TEKST[i], in_ = klem((nu - van) / 0.045), op = klem((nu - tot + 0.035) / 0.035);
        d.style.visibility = in_ > 0 && op < 1 ? "visible" : "hidden";
        d.style.setProperty("--in", in_.toFixed(3)); d.style.setProperty("--uit", op.toFixed(3));
      });
    };
    const start = () => { if (!raf && !document.hidden) { vorige = performance.now(); raf = requestAnimationFrame(lus); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const zicht = () => (document.hidden ? stop() : start());

    import("./scene").then(({ maakScene }) => {
      if (uit) return;
      try {
        sc = maakScene(cv, { licht, rustig, model: licht ? "/model/tuin-licht.glb" : "/model/tuin.glb", klaar: () => zetStaat("klaar"), fout: () => zetStaat("fout") });
      } catch { zetStaat("fout"); }
    });
    const maat = () => sc?.maat();
    const wijs = (e: PointerEvent) => {
      sc?.wijs((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
      if (greep === e.pointerId) { sc?.sleep(e.clientX - lx, e.pointerType === "mouse" ? e.clientY - ly : 0); lx = e.clientX; ly = e.clientY; }
    };
    const pak = (e: PointerEvent) => { if (e.button) return; greep = e.pointerId; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); };
    const los = () => { greep = null; };
    const toets = (e: KeyboardEvent) => { const k = e.key === "ArrowLeft" ? -26 : e.key === "ArrowRight" ? 26 : 0; if (k) { e.preventDefault(); sc?.sleep(k, 0); } };
    addEventListener("resize", maat); addEventListener("pointermove", wijs); cv.addEventListener("pointerdown", pak); addEventListener("pointerup", los); addEventListener("pointercancel", los);
    cv.addEventListener("keydown", toets); document.addEventListener("visibilitychange", zicht); start();
    return () => {
      uit = true; stop(); sc?.weg();
      removeEventListener("resize", maat); removeEventListener("pointermove", wijs); cv.removeEventListener("pointerdown", pak); removeEventListener("pointerup", los); removeEventListener("pointercancel", los);
      cv.removeEventListener("keydown", toets); document.removeEventListener("visibilitychange", zicht);
    };
  }, []);

  return (
    <section className="diepte" ref={reis}>
      <div className="raam" data-staat={staat}>
        <canvas ref={doek} tabIndex={0} role="img" aria-label="Een ronde tuin met vijver en stenen muur, van boven tot onder de grond. Draai met de pijltjestoetsen links en rechts." />
        <h1 ref={merk}>GRØNN</h1>
        <div className="naam" ref={klein} aria-hidden="true">GRØNN</div>
        <p className="hint" ref={hint}>{staat === "laden" ? "De tuin groeit" : staat === "fout" ? "De 3D-tuin kon niet laden. Ververs de pagina." : "Pak de tuin vast en draai. Scrol om af te dalen."}</p>
        {TEKST.map((t, i) => (
          <div className="regel" key={t.kop} ref={(d) => { blok.current[i] = d; }}>
            <h2>{t.kop}</h2>
            <p>{t.zin}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
