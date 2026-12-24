"use client";
import { useEffect, useRef, useState } from "react";
import Spiegel from "./Spiegel";
import type { Dier } from "./leven";
import type { Scene } from "./scene";

/** van/tot: waar in de scroll de tekst staat (0 = boven, 1 = onder). */
const TEKST = [
  { van: 0.13, tot: 0.29, kop: "Dit is wat je ziet.", zin: "Bomen, water, een muurtje om op te zitten." },
  { van: 0.42, tot: 0.56, kop: "Het mooiste deel zie je niet.", zin: "Onder elke tuin groeit er nog een." },
  { van: 0.62, tot: 0.78, kop: "Wortels staan er niet alleen voor.", zin: "Planten geven suikers aan schimmels. Schimmels brengen er water en voeding voor terug." },
  { van: 0.85, tot: 1.05, kop: "Maak het wakker.", zin: "Beweeg door de aarde en kijk wat er oplicht." },
  { van: 1.2, tot: 1.42, kop: "Dan komt de regen.", zin: "Zodra droge grond nat wordt, komen de bacteriën in actie." },
  { van: 1.47, tot: 9, kop: "Het leven komt vanzelf.", zin: "Wij maken de plek. De dieren kiezen zelf." },
] as const;

const EIND = 1.62;
const DIEREN: { id: Dier; naam: string; weetje: string }[] = [
  { id: "bij", naam: "Wilde bij", weetje: "Veel wilde bijen nestelen in de grond. Een kaal plekje in de zon is genoeg." },
  { id: "vlinder", naam: "Citroenvlinder", weetje: "Overwintert als vlinder, bijvoorbeeld tussen klimop of hulst." },
  { id: "libel", naam: "Libel", weetje: "Begint haar leven als larve onder water. Pas later kruipt ze omhoog en vliegt ze uit." },
  { id: "kikker", naam: "Groene kikker", weetje: "Vindt een nieuwe vijver zelf. Uitzetten hoeft niet." },
  { id: "salamander", naam: "Alpenwatersalamander", weetje: "Komt in het voorjaar naar het water om eitjes te leggen. Vissen eten die op." },
  { id: "egel", naam: "Egel", weetje: "Eet kevers, rupsen en wormen. Slaapt in de winter onder blad en takken." },
  { id: "worm", naam: "Regenworm", weetje: "Trekt gevallen blad de grond in en maakt er weer bodem van." },
];

const klem = (v: number) => Math.min(1, Math.max(0, v));

export default function Diepte() {
  const reis = useRef<HTMLElement>(null), doek = useRef<HTMLCanvasElement>(null), merk = useRef<HTMLElement>(null), klein = useRef<HTMLElement>(null), hint = useRef<HTMLElement>(null);
  const blok = useRef<(HTMLDivElement | null)[]>([]);
  const scene = useRef<Scene | null>(null), balk = useRef<HTMLDivElement>(null), wolk = useRef<HTMLDivElement>(null), kring = useRef<HTMLDivElement>(null);
  const [regent, zetRegent] = useState(false), [geweest, zetGeweest] = useState(false), [dier, zetDier] = useState<Dier | null>(null);
  const kies = (d: Dier | null) => { zetDier(d); scene.current?.volg(d); };
  const [staat, zetStaat] = useState<"laden" | "klaar" | "fout">("laden");

  useEffect(() => {
    const el = reis.current!, cv = doek.current!, rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const licht = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
    let sc: Scene | null = null, raf = 0, nu = -1, vorige = 0, uit = false, greep: number | null = null, lx = 0, ly = 0, gevolgd = false, bx = 0, by = 0;

    const lus = (t: number) => {
      raf = requestAnimationFrame(lus);
      const echt = (t - vorige) / 1000 || 0.016, dt = echt > 0.25 ? 0.016 : Math.min(0.05, echt); vorige = t; // een lange pauze (venster op de achtergrond) telt niet als traag
      const b = el.getBoundingClientRect(), doel = klem(-b.top / Math.max(1, b.height - innerHeight));
      nu = nu < 0 || rustig ? doel : nu + (doel - nu) * (1 - Math.exp(-dt * 4.2)); // traag en zwaar, zonder de scroll over te nemen
      beeld(dt);
    };
    const beeld = (dt: number) => {
      const q = nu * EIND; // tot 1: van tuin naar netwerk, daarboven: regen en dieren
      const grijs = sc?.stap(q, dt) ?? 0;
      document.documentElement.style.setProperty("--diep", Math.max(klem(grijs * 1.6), (klem((q - 0.34) / 0.1) * (1 - klem((q - 1.1) / 0.07)))).toFixed(3));
      const weg = klem(q / 0.1);
      merk.current!.style.setProperty("--zicht", `${1 - weg}`); merk.current!.style.transform = `translate3d(-50%,${-weg * 60}px,0)`;
      klein.current!.style.setProperty("--zicht", `${klem((q - 0.09) / 0.05)}`); hint.current!.style.setProperty("--zicht", `${1 - klem(q / 0.05)}`);
      const w = sc?.waar() ?? null, k = kring.current!;
      k.style.opacity = `${w?.sterk ?? 0}`; if (w) k.style.transform = `translate3d(${((w.x + 1) / 2) * innerWidth}px,${((1 - w.y) / 2) * cv.clientHeight}px,0)`;
      const eind = q > 1.5; balk.current!.toggleAttribute("inert", !eind); wolk.current!.toggleAttribute("inert", !(q > 1.21 && q < 1.4));
      if (!eind && gevolgd) { gevolgd = false; zetDier(null); }
      if (eind) gevolgd = true;
      blok.current.forEach((d, i) => {
        if (!d) return;
        const { van, tot } = TEKST[i], in_ = klem((q - van) / 0.045), op = klem((q - tot + 0.035) / 0.035);
        d.style.visibility = in_ > 0 && op < 1 ? "visible" : "hidden";
        d.style.setProperty("--in", in_.toFixed(3)); d.style.setProperty("--uit", op.toFixed(3));
      });
    };
    // alleen om te controleren: met ?proef achter het adres zet window.proef(plek, seconden) de scène stap voor stap vooruit
    if (location.search.includes("proef")) Object.assign(window, { proef: (q: number, sec: number) => { stop(); nu = q / EIND; for (let i = 0; i < sec * 30; i++) beeld(1 / 30); } });
    const start = () => { if (!raf && !document.hidden) { vorige = performance.now(); raf = requestAnimationFrame(lus); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const zicht = () => (document.hidden ? stop() : start());

    import("./scene").then(({ maakScene }) => {
      if (uit) return;
      try {
        sc = maakScene(cv, { licht, rustig, model: licht ? "/model/tuin-licht.glb" : "/model/tuin.glb", klaar: () => zetStaat("klaar"), fout: () => zetStaat("fout"), weer: (r) => { zetRegent(r); if (r) zetGeweest(true); } }); scene.current = sc;
      } catch { zetStaat("fout"); }
    });
    const maat = () => sc?.maat();
    const wijs = (e: PointerEvent) => {
      sc?.wijs((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2);
      if (greep === e.pointerId) { sc?.sleep(e.clientX - lx, e.pointerType === "mouse" ? e.clientY - ly : 0); lx = e.clientX; ly = e.clientY; }
    };
    const pak = (e: PointerEvent) => { if (e.button) return; greep = e.pointerId; bx = e.clientX; by = e.clientY; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); };
    const los = (e: PointerEvent) => {
      if (greep === e.pointerId && Math.hypot(e.clientX - bx, e.clientY - by) < 7) { const d = sc?.raak((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / innerHeight) * 2) ?? null; if (gevolgd) { zetDier(d); sc?.volg(d); } }
      greep = null;
    };
    const toets = (e: KeyboardEvent) => { const k = e.key === "ArrowLeft" ? -26 : e.key === "ArrowRight" ? 26 : 0; if (k) { e.preventDefault(); sc?.sleep(k, 0); } };
    addEventListener("resize", maat); addEventListener("pointermove", wijs); cv.addEventListener("pointerdown", pak); addEventListener("pointerup", los); addEventListener("pointercancel", los);
    cv.addEventListener("keydown", toets); document.addEventListener("visibilitychange", zicht); start();
    return () => {
      uit = true; stop(); sc?.weg(); scene.current = null;
      removeEventListener("resize", maat); removeEventListener("pointermove", wijs); cv.removeEventListener("pointerdown", pak); removeEventListener("pointerup", los); removeEventListener("pointercancel", los);
      cv.removeEventListener("keydown", toets); document.removeEventListener("visibilitychange", zicht);
    };
  }, []);

  return (
    <section className="diepte" ref={reis}>
      <div className="raam" data-staat={staat}>
        <canvas ref={doek} tabIndex={0} role="img" aria-label="Een ronde tuin met vijver en stenen muur, van boven tot onder de grond. Draai met de pijltjestoetsen links en rechts." />
        <Spiegel als="h1" wortel={merk} tekst="GRØNN" />
        <Spiegel als="div" className="naam" wortel={klein} aria-hidden="true" tekst="GRØNN" />
        <Spiegel als="p" className="hint" wortel={hint} tekst={staat === "laden" ? "De tuin groeit" : staat === "fout" ? "De 3D-tuin kon niet laden. Ververs de pagina." : "Pak de tuin vast en draai. Scrol om af te dalen."} />
        <div className="kring" ref={kring} aria-hidden="true" />
        {TEKST.map((t, i) => (
          <div className={i > 3 ? "regel links" : "regel"} data-dier={i === 5 && dier !== null} key={t.kop} ref={(d) => { blok.current[i] = d; }}>
            <Spiegel als="h2" tekst={t.kop} />
            {i === 5 ? (
              <>
                <Spiegel als="p" className="weetje" aria-live="polite" tekst={dier ? DIEREN.find((d) => d.id === dier)!.weetje : `${t.zin} Zoek ze in de tuin, of tik een naam aan.`} />
                <div className="namen" ref={balk}>
                  {DIEREN.map((d) => (
                    <button type="button" key={d.id} aria-pressed={dier === d.id} onClick={() => kies(dier === d.id ? null : d.id)}><Spiegel tekst={d.naam} /></button>
                  ))}
                </div>
              </>
            ) : (
              <Spiegel als="p" tekst={t.zin} />
            )}
            {i === 4 && (
              <div className="weer" ref={wolk}>
                <button type="button" role="switch" aria-checked={regent} className="schakel" onClick={() => (regent ? scene.current?.droog() : scene.current?.regen(true))}>
                  <i aria-hidden="true" />Regen
                </button>
                <button type="button" className="bui" disabled={regent} onClick={() => scene.current?.regen()}>{geweest ? "Nog een bui" : "Eén bui"}</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
