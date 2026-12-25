"use client";
import { useEffect, useRef, useState } from "react";
import { leesVorm, type Extra, type Ontwerp as Scene, type Punt, type Vorm } from "./tekentuin";

/** De bezoeker tekent zelf een vijver; daar groeit een tuin omheen. De schets gaat als plaatje mee met de aanvraag. */
const KEUS: { id: Extra; naam: string }[] = [{ id: "bloemen", naam: "Bloemen" }, { id: "boom", naam: "Boom" }, { id: "muur", naam: "Stapelmuur" }, { id: "steiger", naam: "Steiger" }];
const INSTAGRAM = "https://www.instagram.com/gronn.studio";
const oordeel = (v: Vorm, m: number) => {
  if (v.lang / v.smal > 2) return (v.lang * m) / 2 >= 10 ? "Een lange. Daar kun je baantjes in trekken." : "Een lange. Voor baantjes mag hij nog wat groeien.";
  if (v.bol < 0.9) return "Met een bocht erin. Dan zie je hem nooit in één keer.";
  if (v.rond > 0.93) return "Bijna rond. Vaste hand.";
  return "Geen rechte lijn te bekennen. Zo hoort het.";
};
/** Voor wie niet wil of kan tekenen: elke keer een andere vorm. */
const verzin = (): Punt[] => { const f = Math.random() * 6, a2 = 0.05 + Math.random() * 0.09, a3 = 0.03 + Math.random() * 0.06, b = 1.05 + Math.random() * 0.35, d = Math.random() * 0.8 - 0.4; return Array.from({ length: 70 }, (_, i) => { const a = (i / 70) * Math.PI * 2, q = 0.44 + a2 * Math.sin(a * 2 + f) + a3 * Math.sin(a * 3 + f * 2), x = Math.cos(a) * q * b, z = Math.sin(a) * q * 0.85; return [x * Math.cos(d) - z * Math.sin(d), x * Math.sin(d) + z * Math.cos(d)]; }); };

export default function Ontwerp() {
  const doek = useRef<HTMLCanvasElement>(null), scene = useRef<Scene | null>(null), pen = useRef(false);
  const [fase, zetFase] = useState<"leeg" | "teken" | "tuin">("leeg"), [vorm, zetVorm] = useState<Vorm | null>(null), [extra, zetExtra] = useState<Extra[]>(["bloemen"]), [breed, zetBreed] = useState(12), [melding, zetMelding] = useState(""), [klaar, zetKlaar] = useState(false), [kapot, zetKapot] = useState(false);
  const stand = useRef(fase); stand.current = fase;
  const opp = vorm ? Math.max(1, Math.round(vorm.opp * (breed / 2) ** 2)) : 0;

  const graaf = (l: Punt[]) => {
    const v = leesVorm(l);
    if (!v) { scene.current?.opnieuw(); zetFase("leeg"); zetMelding("Iets groter. De kikker moet er ook in."); return; }
    zetMelding(""); zetVorm(v); zetFase("tuin"); scene.current?.graaf(v);
  };
  const opnieuw = () => { scene.current?.opnieuw(); zetVorm(null); zetFase("leeg"); zetMelding(""); pen.current = !matchMedia("(pointer: coarse)").matches; };
  const penPakken = () => { pen.current = true; zetFase("teken"); };

  useEffect(() => {
    const cv = doek.current!, licht = matchMedia("(max-width: 820px), (pointer: coarse)").matches, rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0, vorig = 0, inBeeld = false, weg = false, bezig = false, lijn: Punt[] = [], id = -1, lx = 0; pen.current = !matchMedia("(pointer: coarse)").matches;
    const lus = (t: number) => { raf = requestAnimationFrame(lus); const dt = Math.min(0.05, (t - vorig) / 1000 || 0.016); vorig = t; scene.current?.stap(dt); };
    const loop = () => { const aan = inBeeld && !document.hidden && !!scene.current; if (aan && !raf) { vorig = performance.now(); raf = requestAnimationFrame(lus); } else if (!aan && raf) { cancelAnimationFrame(raf); raf = 0; } };
    // pas laden als de bezoeker in de buurt komt
    const vroeg = new IntersectionObserver(([e]) => { if (!e.isIntersecting || bezig) return; bezig = true; vroeg.disconnect(); import("./tekentuin").then(({ maakOntwerp }) => { if (weg) return; try { scene.current = maakOntwerp(cv, { licht, rustig }); zetKlaar(true); scene.current.stap(0.016); loop(); } catch { zetKapot(true); } }).catch(() => zetKapot(true)); }, { rootMargin: "900px" });
    const zicht = new IntersectionObserver(([e]) => { inBeeld = e.isIntersecting; loop(); }); vroeg.observe(cv); zicht.observe(cv);
    const punt = (e: PointerEvent) => { const b = cv.getBoundingClientRect(); return scene.current?.plek(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2) ?? null; };
    const neer = (e: PointerEvent) => { if (e.button || !scene.current) return; lx = e.clientX; if (stand.current === "tuin") { id = e.pointerId; cv.setPointerCapture(id); return; } if (!pen.current) return; const p = punt(e); if (!p) return; id = e.pointerId; cv.setPointerCapture(id); lijn = [p]; zetMelding(""); zetFase("teken"); };
    const beweeg = (e: PointerEvent) => { if (e.pointerId !== id) return; if (stand.current === "tuin") { scene.current?.sleep(e.clientX - lx); lx = e.clientX; return; } const p = punt(e), o = lijn[lijn.length - 1]; if (p && o && Math.hypot(p[0] - o[0], p[1] - o[1]) > 0.008) { lijn.push(p); scene.current?.teken(lijn); } };
    const los = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; if (stand.current !== "tuin" && lijn.length) { const l = lijn; lijn = []; graafRef.current(l); } };
    // met het potlood in de hand scrolt de pagina niet mee
    const vast = (e: TouchEvent) => { if (pen.current && stand.current !== "tuin") e.preventDefault(); };
    const maat = () => scene.current?.maat();
    cv.addEventListener("pointerdown", neer); cv.addEventListener("pointermove", beweeg); cv.addEventListener("pointerup", los); cv.addEventListener("pointercancel", los); cv.addEventListener("touchstart", vast, { passive: false }); addEventListener("resize", maat); document.addEventListener("visibilitychange", loop);
    return () => { weg = true; cancelAnimationFrame(raf); raf = 0; vroeg.disconnect(); zicht.disconnect(); cv.removeEventListener("pointerdown", neer); cv.removeEventListener("pointermove", beweeg); cv.removeEventListener("pointerup", los); cv.removeEventListener("pointercancel", los); cv.removeEventListener("touchstart", vast); removeEventListener("resize", maat); document.removeEventListener("visibilitychange", loop); scene.current?.weg(); scene.current = null; };
  }, []);
  const graafRef = useRef(graaf); graafRef.current = graaf;
  useEffect(() => { scene.current?.zet(new Set(extra), breed); }, [extra, breed, klaar, vorm]);

  const stuur = () => {
    if (!scene.current || !vorm) return;
    const met = KEUS.filter((k) => extra.includes(k.id)).map((k) => k.naam.toLowerCase()), regels = [`Vijver van zo'n ${opp} m²`, `Tuin van ${breed} meter breed`, ...(met.length ? [`Met ${met.join(", ").replace(/, ([^,]*)$/, " en $1")}`] : [])];
    scene.current.plaat(regels).toBlob(async (b) => {
      if (!b) return; const f = new File([b], "mijn-gronn-vijver.jpg", { type: "image/jpeg" });
      if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: `Hoi GRØNN, dit is mijn schets. ${regels.join(". ")}.` }); return; } catch (e) { if ((e as Error).name === "AbortError") return; } }
      const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); zetMelding("bewaard");
    }, "image/jpeg", 0.9);
  };

  return (
    <section className="ontwerp" data-fase={fase}>
      <div className="uitleg">
        <h2>{fase === "tuin" ? "Kijk, een vijver." : "Nu jij."}</h2>
        <p aria-live="polite">{kapot ? "Het tekenvel wil niet laden. Ververs de pagina." : vorm ? oordeel(vorm, breed) : melding && melding !== "bewaard" ? melding : "Teken een vijver. Eén lijn is genoeg, wij zijn ook niet van de rechte."}</p>
      </div>
      <div className="vel">
        <canvas ref={doek} role="img" aria-label={vorm ? "Jouw tuin met vijver. Sleep om hem te draaien." : "Tekenvel waarop je met muis of vinger een vijver tekent."} />
        {fase === "leeg" && klaar && <button type="button" className="pen" onClick={penPakken}>Pak het potlood</button>}
      </div>
      <div className="knoppen">
        {vorm ? (
          <>
            <div className="maat"><b>{opp} m² water</b><label>Tuin van {breed} meter breed<input type="range" min={5} max={40} value={breed} onChange={(e) => zetBreed(+e.target.value)} /></label><small>De eend is op schaal.</small></div>
            <div className="pillen">{KEUS.map((k) => <button type="button" key={k.id} aria-pressed={extra.includes(k.id)} onClick={() => zetExtra((l) => (l.includes(k.id) ? l.filter((x) => x !== k.id) : [...l, k.id]))}>{k.naam}</button>)}</div>
            <div className="acties"><button type="button" className="hoofd" onClick={stuur}>Stuur je schets</button><button type="button" className="tekst" onClick={opnieuw}>Opnieuw tekenen</button></div>
            {melding === "bewaard" && <p className="na" role="status">Je schets staat bij je downloads. <a href={INSTAGRAM} target="_blank" rel="noreferrer">Stuur hem ons via Instagram</a>.</p>}
          </>
        ) : (
          <button type="button" className="tekst" disabled={!klaar} onClick={() => graaf(verzin())}>Ik kan niet tekenen, doe maar wat</button>
        )}
      </div>
    </section>
  );
}
