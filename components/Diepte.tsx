"use client";
import { useEffect, useRef, useState } from "react";
import Laden from "./Laden";
import Spiegel from "./Spiegel";
import type { Werk } from "./bodem";
import type { Dier } from "./leven";
import type { Scene } from "./scene";

/** van/tot: waar in de scroll de tekst staat (0 = boven, 1 = onder). */
const TEKST = [
  { van: 0.13, tot: 0.29, kop: "Dit is wat je ziet.", zin: "Bomen, water, een muurtje om op te zitten." },
  { van: 0.42, tot: 0.56, kop: "Het mooiste deel zie je niet.", zin: "Onder elke tuin groeit er nog een." },
  { van: 0.62, tot: 0.78, kop: "Wortels staan er niet alleen voor.", zin: "Planten geven suikers aan schimmels. Schimmels brengen er water en voeding voor terug." },
  { van: 0.85, tot: 1.05, kop: "Hier wordt gewerkt.", zin: "Beweeg door de aarde, of kies wie je wilt volgen." },
  { van: 1.2, tot: 1.42, kop: "Dan komt de regen.", zin: "Zodra droge grond nat wordt, komen de bacteriën in actie." },
  { van: 1.47, tot: 1.76, kop: "Het leven komt vanzelf.", zin: "Wij maken de plek. De dieren kiezen zelf." },
  { van: 1.8, tot: 9, kop: "Waar zou jij gaan zitten?", zin: "Beweeg de warmtecamera over de tuin. Op een hete dag blijven water en schaduw koeler dan steen. En er is er één met eigen verwarming." },
] as const;

const EIND = 1.92;
const WERKERS: { id: Werk; naam: string; weetje: string }[] = [
  { id: "stikstof", naam: "Stikstofbinders", weetje: "In knolletjes op de wortels van klaver en els leven bacteriën. Ze halen stikstof uit de lucht en maken er plantenvoeding van." },
  { id: "schimmel", naam: "Schimmels", weetje: "Goud is suiker van de plant. Blauwgroen is water en voeding die de schimmel terugbrengt." },
  { id: "afbraak", naam: "Afbrekers", weetje: "Dood blad is geen afval. Het bodemleven eet het op en de wortels nemen op wat vrijkomt." },
];
const DIEREN: { id: Dier; naam: string; weetje: string }[] = [
  { id: "bij", naam: "Wilde bij", weetje: "Veel wilde bijen nestelen in de grond. Een kaal plekje in de zon is genoeg." },
  { id: "vlinder", naam: "Citroenvlinder", weetje: "Overwintert als vlinder, bijvoorbeeld tussen klimop of hulst." },
  { id: "libel", naam: "Libel", weetje: "Begint haar leven als larve onder water. Pas later kruipt ze omhoog en vliegt ze uit." },
  { id: "kikker", naam: "Groene kikker", weetje: "Vindt een nieuwe vijver zelf. Uitzetten hoeft niet." },
  { id: "salamander", naam: "Alpenwatersalamander", weetje: "Komt in het voorjaar naar het water om eitjes te leggen. Vissen eten die op." },
  { id: "egel", naam: "Egel", weetje: "Eet kevers, rupsen en wormen. Slaapt in de winter onder blad en takken." },
  { id: "worm", naam: "Regenworm", weetje: "Trekt gevallen blad de grond in en maakt er weer bodem van." },
];

/** Vaste stops in de scroll: plek in de scène, hoeveel schermhoogtes je er blijft staan, en hoe lang de scène minstens stilstaat (seconden). */
const STOPS = [
  { q: 0.2, vh: 60, sec: 0.25 }, { q: 0.5, vh: 60, sec: 0.25 }, { q: 0.7, vh: 60, sec: 0.25 },
  { q: 0.95, vh: 130, sec: 3.2 }, // de stikstofbinders gaan vanzelf aan
  { q: 1.3, vh: 130, sec: 4.6 }, // droge tuin, schakelaar gaat aan, regen
  { q: 1.62, vh: 110, sec: 0.6 },
  { q: EIND, vh: 130, sec: 0 }, // warmtecamera
];
const LENGTE = 1950, REIS = LENGTE - STOPS.reduce((n, s) => n + s.vh, 0);
/** Van scroll (0 tot 1) naar plek in de scène, met vlakke stukken bij de stops. */
const plek = (deel: number) => {
  let over = deel * LENGTE, q = 0;
  for (const s of STOPS) { const weg = ((s.q - q) / EIND) * REIS; if (over < weg) return q + (over / weg) * (s.q - q); over -= weg; q = s.q; if (over < s.vh) return q; over -= s.vh; }
  return q;
};

/** Omgekeerd: hoe ver je moet scrollen (0 tot 1) om bij een stop uit te komen. */
const deelVan = (q: number) => { let n = 0, vorig = 0; for (const s of STOPS) { n += ((s.q - vorig) / EIND) * REIS; if (s.q === q) return (n + s.vh * 0.35) / LENGTE; n += s.vh; vorig = s.q; } return 0; };
const MENU = [{ naam: "De tuin", q: 0.2 }, { naam: "De bodem", q: 0.95 }, { naam: "De regen", q: 1.3 }, { naam: "Het leven", q: 1.62 }];

const klem = (v: number) => Math.min(1, Math.max(0, v));

export default function Diepte() {
  const reis = useRef<HTMLElement>(null), doek = useRef<HTMLCanvasElement>(null), letters = useRef<HTMLSpanElement>(null), intro = useRef<HTMLParagraphElement>(null), klein = useRef<HTMLElement>(null), hint = useRef<HTMLElement>(null);
  const blok = useRef<(HTMLDivElement | null)[]>([]);
  const scene = useRef<Scene | null>(null), balk = useRef<HTMLDivElement>(null), wolk = useRef<HTMLDivElement>(null), kring = useRef<HTMLDivElement>(null);
  const [regent, zetRegent] = useState(false), [geweest, zetGeweest] = useState(false), [dier, zetDier] = useState<Dier | null>(null);
  const [werk, zetWerk] = useState<Werk | null>(null), ploeg = useRef<HTMLDivElement>(null), zelf = useRef(false);
  const volgWerk = (w: Werk | null) => { zelf.current = true; zetWerk(w); scene.current?.werk(w); };
  const kies = (d: Dier | null) => { zetDier(d); scene.current?.volg(d); };
  const [staat, zetStaat] = useState<"laden" | "klaar" | "fout">("laden"), [deel, zetDeel] = useState(0);

  useEffect(() => {
    const el = reis.current!, cv = doek.current!, rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const licht = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
    let sc: Scene | null = null, raf = 0, nu = -1, vorige = 0, uit = false, greep: number | null = null, lx = 0, ly = 0, gevolgd = false, bx = 0, by = 0, stop_ = -1, gestaan = 0, ondergronds = 0;

    const lus = (t: number) => {
      raf = requestAnimationFrame(lus);
      const echt = (t - vorige) / 1000 || 0.016, dt = echt > 0.25 ? 0.016 : Math.min(0.05, echt); vorige = t; // een lange pauze (venster op de achtergrond) telt niet als traag
      const b = el.getBoundingClientRect(), doel = plek(klem(-b.top / Math.max(1, b.height - innerHeight)));
      reisNaar(doel, dt); beeld(dt);
    };
    // Traag en zwaar, zonder de scroll over te nemen. Wie snel scrolt, staat bij elke stop toch even stil; bij een grote sprong niet.
    const reisNaar = (doel: number, dt: number) => {
      if (nu < 0 || rustig) { nu = doel; return; }
      if (stop_ >= 0 && Math.abs(nu - STOPS[stop_].q) > 0.03) stop_ = -1;
      const neer = doel > nu; let naar = doel, wacht = -1;
      if (Math.abs(doel - nu) < 1) for (let k = 0; k < STOPS.length; k++) {
        const i = neer ? k : STOPS.length - 1 - k, { q, sec } = STOPS[i];
        if (i === stop_ || !sec || (!neer && sec < 4)) continue; // omhoog alleen stilstaan bij de regen
        if (neer ? q > nu - 0.012 && q < doel - 1e-4 : q < nu + 0.012 && q > doel + 1e-4) { naar = q; wacht = i; break; }
      }
      nu += (naar - nu) * (1 - Math.exp(-dt * 4.2));
      if (wacht >= 0 && Math.abs(nu - naar) < 0.012) { gestaan += dt; if (gestaan > STOPS[wacht].sec) { stop_ = wacht; gestaan = 0; } } else gestaan = 0;
    };
    const beeld = (dt: number) => {
      const q = nu; // tot 1: van tuin naar netwerk, daarboven: regen en dieren
      const grijs = sc?.stap(q, dt) ?? 0;
      document.documentElement.style.setProperty("--diep", Math.max(klem(grijs * 1.6), (klem((q - 0.34) / 0.1) * (1 - klem((q - 1.1) / 0.07)))).toFixed(3));
      const weg = klem(q / 0.1);
      intro.current!.style.opacity = `${1 - klem(q / 0.07)}`; intro.current!.style.transform = `translate3d(0,${-weg * 60}px,0)`;
      klein.current!.style.setProperty("--zicht", `${klem((q - 0.09) / 0.05)}`); hint.current!.style.setProperty("--zicht", `${1 - klem(q / 0.05)}`);
      const w = sc?.waar() ?? null, k = kring.current!;
      k.style.opacity = `${w?.sterk ?? 0}`; if (w) k.style.transform = `translate3d(${((w.x + 1) / 2) * innerWidth}px,${((1 - w.y) / 2) * cv.clientHeight}px,0)`;
      const eind = q > 1.5 && q < 1.75; balk.current!.toggleAttribute("inert", !eind); wolk.current!.toggleAttribute("inert", !(q > 1.21 && q < 1.4));
      const graaf = q > 0.86 && q < 1.04; ploeg.current!.toggleAttribute("inert", !graaf);
      if (graaf) { ondergronds += dt; if (ondergronds > 1.4 && !zelf.current && !rustig && sc) { zelf.current = true; zetWerk("stikstof"); sc.werk("stikstof"); } }
      else if (ondergronds) { ondergronds = 0; zelf.current = false; zetWerk(null); }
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
    if (location.search.includes("proef")) Object.assign(window, { proef: (q: number, sec: number) => { stop(); nu = q; for (let i = 0; i < sec * 30; i++) beeld(1 / 30); }, scrol: (deel: number, sec: number) => { stop(); for (let i = 0; i < sec * 30; i++) { reisNaar(plek(deel), 1 / 30); beeld(1 / 30); } return nu; } });
    const start = () => { if (!raf && !document.hidden) { vorige = performance.now(); raf = requestAnimationFrame(lus); } };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    const zicht = () => (document.hidden ? stop() : start());

    import("./scene").then(({ maakScene }) => {
      if (uit) return;
      try {
        sc = maakScene(cv, { licht, rustig, letters: letters.current!, voortgang: zetDeel, model: licht ? "/model/tuin-licht.glb" : "/model/tuin.glb", klaar: () => zetStaat("klaar"), fout: () => zetStaat("fout"), weer: (r) => { zetRegent(r); if (r) zetGeweest(true); } }); scene.current = sc;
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
        {/* de letters zelf worden in de scène getekend, tussen de tafel en de bomen */}
        <h1><span ref={letters}>GRØNN</span></h1>
        <p className="intro" ref={intro}>Wij maken tuinen en vijvers waar het leven vanzelf komt.</p>
        <nav className="menu" aria-label="Onderdelen">
          {MENU.map((m) => <button type="button" key={m.naam} onClick={() => { const el = reis.current!; scrollTo({ top: el.offsetTop + deelVan(m.q) * (el.offsetHeight - innerHeight), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }}><Spiegel tekst={m.naam} /></button>)}
        </nav>
        <Spiegel als="div" className="naam" wortel={klein} aria-hidden="true" tekst="GRØNN" />
        <Spiegel als="p" className="hint" wortel={hint} tekst={staat === "laden" ? "De tuin groeit" : staat === "fout" ? "De 3D-tuin kon niet laden. Ververs de pagina." : "Pak de tuin vast, of scrol de grond in."} />
        <Laden deel={deel} klaar={staat !== "laden"} />
        <div className="kring" ref={kring} aria-hidden="true" />
        {TEKST.map((t, i) => (
          <div className={i === 3 ? "regel links graven" : i > 3 ? "regel links" : i === 0 ? "regel eerst" : "regel"} data-dier={i === 5 && dier !== null} key={t.kop} ref={(d) => { blok.current[i] = d; }}>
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
            ) : i === 3 ? (
              <>
                <Spiegel als="p" className="weetje" aria-live="polite" tekst={werk ? WERKERS.find((x) => x.id === werk)!.weetje : t.zin} />
                <div className="namen" ref={ploeg}>
                  {WERKERS.map((x) => (
                    <button type="button" key={x.id} aria-pressed={werk === x.id} onClick={() => volgWerk(werk === x.id ? null : x.id)}><Spiegel tekst={x.naam} /></button>
                  ))}
                </div>
              </>
            ) : (
              <Spiegel als="p" tekst={t.zin} />
            )}
            {i === 6 && <div className="schaal" aria-hidden="true"><i /><span>Bakplaat</span><span>Prima plek</span><span>Tenen erin</span></div>}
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
