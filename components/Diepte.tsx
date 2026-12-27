"use client";
import { useEffect, useRef, useState } from "react";
import LadenBoven from "./LadenBoven";
import { Optellen, Slot, Vergelijken } from "./spel";
import { BUITEN, FEIT, plek, STOPS, deelBij, RUST, STROOK, STROOKDEEL } from "./stops";
import Buiten, { type Rij } from "./Buiten";
import Feiten from "./Feiten";
import Verhaal, { type VerhaalHand } from "./Verhaal";
import Spiegel from "./Spiegel";
import Strook from "./strook";
import type { Werk } from "./bodem";
import type { Dier } from "./leven";
import type { Poetser } from "./onderwater";
import type { Scene } from "./scene";

/** van/tot: waar in de scroll de tekst staat (0 = boven, 1 = onder). */
const TEKST = [
  { id: "zie", van: 0.13, tot: 0.29, kop: "Dit is wat je ziet.", zin: "Bomen, water en een zitmuurtje." },
  { id: "wortels", van: 0.42, tot: 0.56, kop: "Het mooiste zie je niet.", zin: "Onder elke tuin groeit er nog een." },
  { id: "samen", van: 0.62, tot: 0.775, kop: "Wortels hebben hulp.", zin: "Planten geven suikers aan schimmels. Schimmels brengen er water en voeding voor terug." },
  { id: "bodem", van: 0.81, tot: 1.225, kop: "Hier wordt gewerkt.", zin: "" },
  { id: "regen", van: 1.24, tot: 1.42, kop: "Dan komt de regen.", zin: "Zodra droge grond nat wordt, komen de bacteriën in actie." },
  { id: "leven", van: 1.47, tot: 1.76, kop: "Het leven komt vanzelf.", zin: "Ik maak de plek. De dieren kiezen zelf." },
  { id: "warmte", van: 1.8, tot: 1.99, kop: "Waar zou jij gaan zitten?", zin: "Beweeg de warmtecamera over de tuin. Op een hete dag blijven water en schaduw koeler dan steen. En er is er één met eigen verwarming." },
  { id: "schets", van: 2.03, tot: 2.18, kop: "Eerst kijken. Dan graven.", zin: "Mijn schetsboek ligt open. Schijn eroverheen of draai een rondje." },
  { id: "water", van: 2.4, tot: 2.68, kop: "Eén druppel vijver.", zin: "Dit water is groen van de algen. Zet er hulp bij en kijk wat er gebeurt." },
  { id: "muur", van: 2.82, tot: 3.02, kop: "Eén kier in de muur.", zin: "Ik stapel zonder voegen. Salamanders, pissebedden en metselbijen trekken erin. Schijn maar naar binnen." },
  { id: "strook", van: 3.12, tot: 3.76, kop: "Alles inbegrepen.", zin: "" },
  { id: "onderkant", van: 4.5, tot: 4.585, kop: "Ook de onderkant klopt.", zin: "Daar kijkt niemand. Behalve de wormen." },
  { id: "optellen", van: 4.6, tot: 4.73, kop: "Ecologie is optellen.", zin: "" },
  { id: "vergelijk", van: 4.9, tot: 5.2, kop: "Tegels, kunstgras of GRØNN?", zin: "" },
  { id: "buiten", van: 5.22, tot: 5.31, kop: "Geloof de schijf niet.", zin: "Dat is een 3D-model. Kijk liever naar wat er buiten al ligt." },
  { id: "slot", van: 5.34, tot: 9, kop: "De jouwe mag groter groeien.", zin: "" },
] as const;

/** Droge formules in de hoek; bij een paar delen een bijschrift en de som. */
const FORMULE: Record<string, [string, string]> = {
  bodem: ["Bemesten zonder zak", "N₂ → NH₄⁺"],
  leven: ["Aantal dieren door mij uitgezet", "n = 0"],
  muur: ["Voegmiddel per muur", "V = 0"],
};

const WERKERS: { id: Werk; naam: string; weetje: string }[] = [
  { id: "stikstof", naam: "Stikstofbinders", weetje: "Bacteriën in knolletjes op de wortels halen stikstof uit de lucht. Gratis mest, dus." },
  { id: "schimmel", naam: "Schimmels", weetje: "Goud is suiker van de plant. Blauwgroen is water en voeding die de schimmel terugbrengt." },
  { id: "afbraak", naam: "Afbrekers", weetje: "Het bodemleven eet dood blad op. De wortels nemen op wat vrijkomt." },
];
const POETSERS: { id: Poetser; naam: string; weetje: string }[] = [
  { id: "planten", naam: "Waterplanten", weetje: "Waterplanten nemen de voeding op waar algen van leven. Wat ze overhouden is zuurstof." },
  { id: "vlooien", naam: "Watervlooien", weetje: "Watervlooien zeven de algen uit het water. De hele dag door, zonder stekker." },
  { id: "bacterien", naam: "Bacteriën", weetje: "Op grind en stengels zitten bacteriën. Zij zetten afval in het water om in voeding voor de planten." },
];
const RONDJE = [
  "Een blad valt. Laat maar liggen, dat is straks eten.",
  "Wormen trekken het de grond in, schimmels maken het klein.",
  "Wat overblijft is voeding. De wortels nemen het op.",
  "En daar groeit een nieuw blad van. Dat valt straks ook weer.",
];
const ZICHT = ["Je ziet je eigen hand.", "Je ziet je knieën.", "Je ziet je tenen.", "Je ziet wie er woont."];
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

/** Ring met drie punten die met de scroll meeloopt; `--k` (0 tot 1) staat op het blok eromheen. */
const Ring = ({ stap }: { stap: number }) => (
  <svg viewBox="-50 -50 100 100" aria-hidden="true"><circle r="42" /><circle className="loop" r="42" pathLength={1} transform="rotate(-90)" />{[0, 1, 2].map((n) => <circle className="punt" key={n} r="6.5" cx={42 * Math.sin((n * Math.PI * 2) / 3)} cy={-42 * Math.cos((n * Math.PI * 2) / 3)} data-aan={stap >= n} />)}</svg>
);

export default function Diepte({ rijen }: { rijen: Rij[] }) {
  const reis = useRef<HTMLElement>(null), doek = useRef<HTMLCanvasElement>(null), letters = useRef<HTMLSpanElement>(null), intro = useRef<HTMLDivElement>(null), klein = useRef<HTMLDivElement>(null), hint = useRef<HTMLElement>(null);
  const blok = useRef<(HTMLDivElement | null)[]>([]), kaarten = useRef<HTMLDivElement>(null), vak = useRef<HTMLDivElement>(null), rol = useRef<HTMLDivElement>(null);
  const scene = useRef<Scene | null>(null), balk = useRef<HTMLDivElement>(null), wolk = useRef<HTMLDivElement>(null), kring = useRef<HTMLDivElement>(null);
  const [regent, zetRegent] = useState(false), [geweest, zetGeweest] = useState(false), [dier, zetDier] = useState<Dier | null>(null);
  const [werk, zetWerk] = useState(0), ploeg = useRef<HTMLDivElement>(null); // wie er onder de grond aan de beurt is
  const [hulp, zetHulp] = useState<Poetser[]>([]), [laatste, zetLaatste] = useState<Poetser | null>(null), kuip = useRef<HTMLDivElement>(null), eigen = useRef(false);
  useEffect(() => { scene.current?.poets(new Set(hulp)); }, [hulp]);
  useEffect(() => { if (hulp.length < 3) return; const k = setTimeout(() => zetLaatste(null), 7000); return () => clearTimeout(k); }, [hulp]); // tot slot: helder
  const [bocht, zetBocht] = useState(0), [speelt, zetSpeelt] = useState(false), verder = useRef<HTMLDivElement>(null), strook = useRef<HTMLDivElement>(null), rondje = useRef(-1);
  const verhaal = useRef<VerhaalHand>(null);
  const [naast, zetNaast] = useState(0);
  const helpt = (w: Poetser) => { eigen.current = true; const erbij = !hulp.includes(w); zetHulp(erbij ? [...hulp, w] : hulp.filter((x) => x !== w)); zetLaatste(erbij ? w : null); };
  const kies = (d: Dier | null) => { zetDier(d); scene.current?.volg(d); };
  const [staat, zetStaat] = useState<"laden" | "klaar" | "fout">("laden"), [deel, zetDeel] = useState(0);

  useEffect(() => {
    const el = reis.current!, cv = doek.current!, rustig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const licht = matchMedia("(max-width: 820px), (pointer: coarse)").matches;
    let sc: Scene | null = null, raf = 0, nu = -1, rond = 0, verh = 0, vel = 0, om = 0, feit = 0, buiten = 0, vorige = 0, uit = false, greep: number | null = null, lx = 0, ly = 0, gevolgd = false, meet = 0, bx = 0, by = 0, stop_ = -1, gestaan = 0, graaft = -1, water = 0, gezet = 0, vergeleken = false, laatsteBocht = 0, veegt = false;

    const lus = (t: number) => {
      raf = requestAnimationFrame(lus);
      const echt = (t - vorige) / 1000 || 0.016, dt = echt > 0.25 ? 0.016 : Math.min(0.05, echt); vorige = t; // een lange pauze (venster op de achtergrond) telt niet als traag
      const b = el.getBoundingClientRect(); if (b.bottom < -80) return; // voorbij de scène: niets tekenen, dan scrolt de rest lichter
      const doel = plek(klem(-b.top / Math.max(1, b.height - cv.clientHeight)));
      reisNaar(doel.q, dt); verh += (doel.verh - verh) * (rustig ? 1 : 1 - Math.exp(-dt * 6)); rond += (doel.rond - rond) * (rustig ? 1 : 1 - Math.exp(-dt * 4.2)); vel += (doel.vel - vel) * (rustig ? 1 : 1 - Math.exp(-dt * 4.2)); om += (doel.om - om) * (rustig ? 1 : 1 - Math.exp(-dt * 4.2)); feit += (doel.feit - feit) * (rustig ? 1 : 1 - Math.exp(-dt * 6)); buiten += (doel.buiten - buiten) * (rustig ? 1 : 1 - Math.exp(-dt * 6)); beeld(dt);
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
      nu += (naar - nu) * (1 - Math.exp(-dt * (veegt ? 22 : 4.2)));
      if (wacht >= 0 && Math.abs(nu - naar) < 0.012) { gestaan += dt; if (gestaan > STOPS[wacht].sec) { stop_ = wacht; gestaan = 0; } } else gestaan = 0;
    };
    const zet = (e: HTMLElement, naam: string, v: string) => { if (e.style.getPropertyValue(naam) !== v) e.style.setProperty(naam, v); }; // alleen bij verandering
    const beeld = (dt: number) => {
      const q = nu; // tot 1: van tuin naar netwerk, daarboven: regen en dieren
      // de kringloop loopt mee met de scroll, of één keer vanzelf na 'Nog een rondje'
      if (rondje.current >= 0) { rondje.current += dt / 13; if (rondje.current >= 1 || rond < 0.8 || rond > 0.96) { rondje.current = -1; zetSpeelt(false); } }
      const rk = rondje.current >= 0 ? rondje.current : klem((rond - 0.1) / 0.76), bo = rk < 0.27 ? 0 : rk < 0.56 ? 1 : rk < 0.8 ? 2 : 3, zacht = (v: number) => v * v * (3 - 2 * v);
      if (bo !== laatsteBocht) { laatsteBocht = bo; zetBocht(bo); }
      ploeg.current!.toggleAttribute("inert", !(rond > 0.7 && q < 1.2));
      // de strook schuift met de scroll van rechts naar links; de vensters geven door waar de bloem en de tak moeten staan
      const st = strook.current!; if (q > 3.08 && q < 3.82) { const f = (q - STROOK[0]) / STROOK[1], breed = st.scrollWidth; st.style.transform = `translate3d(${(innerWidth - f * (breed + innerWidth)).toFixed(1)}px,0,0)`; sc?.vensters([...st.querySelectorAll<HTMLElement>("[data-venster]")].map((v) => { const b = v.getBoundingClientRect(), c = cv.getBoundingClientRect(); return { n: Number(v.dataset.venster), x: b.left - c.left, y: b.top - c.top, b: b.width, h: b.height }; }).filter((v) => v.x < innerWidth && v.x + v.b > 0)); }
      verhaal.current?.zet(nu > 0.4 ? 1 : verh);
      const grijs = sc?.stap(q, dt, rk, zacht(klem(rond / 0.12)) * (1 - zacht(klem((rond - 0.93) / 0.07))), vel, om, buiten, nu > 0.4 ? 1 : verh) ?? 0;
      zet(document.documentElement, "--diep", klem(klem((q - 0.37) / 0.06) * (1 - klem((q - 4.56) / 0.05)) + klem((q - 4.79) / 0.06)).toFixed(2));
      const doe = q < 0.05 ? "Draai" : q > 2.03 && q < 2.17 ? (vel > 0.5 ? "Rondje" : "Schijn") : q > 2.84 && q < 3.0 ? "Schijn" : q > 2.42 && q < 2.66 ? "Roer" : q > 5.36 ? "Waai" : ""; if (document.documentElement.dataset.doe !== doe) document.documentElement.dataset.doe = doe; const klank = q > 0.44 && q < 1.22 ? "onder" : q > 1.24 && q < 1.5 ? "water" : q > 1.8 && q < 2.2 ? "avond" : q > 2.3 && q < 3.1 ? "water" : "vogels"; if (document.documentElement.dataset.klank !== klank) document.documentElement.dataset.klank = klank; { const h = document.documentElement, laag = q < 0.085; if (("groot" in h.dataset) !== laag) { if (laag) h.dataset.groot = ""; else delete h.dataset.groot; } }
      { const k = kaarten.current!, zie = feit > 0.002 && feit < 0.998; if (k.hidden === zie) k.hidden = !zie; if (zie) k.style.transform = `translate3d(0,${(cv.clientHeight - feit * (cv.clientHeight + k.offsetHeight)).toFixed(1)}px,0)`; }
      { // echt werk: de rij in het midden licht op en krijgt kleur
        const v = vak.current!, l = rol.current!, f = klem((buiten - 0.17) / 0.83), zie = f > 0.002 && f < 0.998; if (v.hidden === zie) v.hidden = !zie;
        if (zie) { const h = v.clientHeight, y = h - f * (h + l.offsetHeight); l.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`; for (const a of l.children) { const r = a as HTMLElement; zet(r, "--licht", (1 - klem((Math.abs(y + r.offsetTop + r.offsetHeight / 2 - h / 2) / h - 0.2) / 0.42)).toFixed(2)); } }
      }
      zet(document.documentElement, "--start", q < 0.33 ? "1" : "0");
      zet(verder.current!, "opacity", `${klem((q - 0.4) / 0.05) * (1 - klem((q - 5.25) / 0.05))}`);
      const weg = klem(q / 0.1);
      intro.current!.style.opacity = `${1 - klem(q / 0.07)}`; intro.current!.style.transform = `translate3d(0,${-weg * 60}px,0)`;
      zet(klein.current!, "--zicht", `${klem((q - 0.078) / 0.02)}`); zet(hint.current!, "--zicht", `${1 - klem(q / 0.05)}`);
      const w = sc?.waar() ?? null, k = kring.current!;
      k.style.opacity = `${w?.sterk ?? 0}`; if (w) k.style.transform = `translate3d(${((w.x + 1) / 2) * innerWidth}px,${((1 - w.y) / 2) * cv.clientHeight}px,0)`;
      const eind = q > 1.5 && q < 1.75; balk.current!.toggleAttribute("inert", !eind); wolk.current!.toggleAttribute("inert", !(q > 1.21 && q < 1.4));
      // onder de grond: drie werkers na elkaar, op het tempo van de scroll; de derde is de kringloop van het blad
      const w3 = q > 0.845 && q < 1.24 ? (q < 0.895 ? 0 : q < 1.03 ? 1 : 2) : -1;
      if (w3 !== graaft) { graaft = w3; sc?.werk(w3 < 0 || w3 > 1 ? null : WERKERS[w3].id); if (w3 >= 0) zetWerk(w3); }
      zet(ploeg.current!, "--k", (klem((q - 0.86) / 0.06) * 0.34 + klem((q - 0.94) / 0.2) * 0.327 + (q > 1.1 ? klem((rk - 0.05) / 0.9) * 0.333 : 0)).toFixed(3));
      // onder water komt de hulp vanzelf, één voor één, tot je zelf kiest
      const nat = q > 2.38 && q < 2.7; kuip.current!.toggleAttribute("inert", !nat);
      if (nat) { water += dt; if (!eigen.current && !rustig && sc && gezet < 3 && water > 2.2 + gezet * 4.5) { const w = POETSERS[gezet++].id; zetHulp((l) => (l.includes(w) ? l : [...l, w])); zetLaatste(w); } }
      else if (water && q < 2.1) { water = gezet = 0; eigen.current = false; zetHulp([]); zetLaatste(null); }
      const naast = q > 4.88 && q < 5.22; if (naast !== vergeleken) { vergeleken = naast; if (!naast) { zetNaast(0); sc?.vergelijk(0); } }
      if (!eind && gevolgd) { gevolgd = false; zetDier(null); }
      if (eind) gevolgd = true;
      // telefoon: de schijf hangt precies tussen de kop en de tekst eronder, hoe hoog het scherm ook is
      if (innerWidth < innerHeight && ++meet % 12 === 1) {
        const i = TEKST.findIndex((t) => q >= t.van && q < t.tot && !["strook", "buiten", "zie"].includes(t.id)), d = blok.current[i], kop = d?.children[0], onder = d?.children[1], c = cv.getBoundingClientRect().top;
        const a = kop?.getBoundingClientRect().bottom ?? 0, z = onder?.getBoundingClientRect().top ?? 0; sc?.midden(kop && onder ? (a + z) / 2 - c : null, z - a);
      }
      blok.current.forEach((d, i) => {
        if (!d) return;
        const { van, tot } = TEKST[i], in_ = TEKST[i].id === "schets" ? klem((vel - 0.48) / 0.14) * klem((q - van) / 0.03) : TEKST[i].id === "onderkant" ? klem((om - 0.26) / 0.12) * (q > 4.4 && q < 4.64 ? 1 : 0) : TEKST[i].id === "buiten" ? klem(buiten / 0.05) * (q < 5.4 ? 1 : 0) : klem((q - van) / 0.06), op = TEKST[i].id === "onderkant" ? klem((om - 0.7) / 0.08) : TEKST[i].id === "buiten" ? klem((buiten - 0.17) / 0.07) : klem((q - tot + 0.035) / 0.035);
        d.style.visibility = in_ > 0 && op < 1 ? "visible" : "hidden";
        zet(d, "--in", in_.toFixed(3)); zet(d, "--in2", klem((in_ - 0.3) / 0.7).toFixed(3)); zet(d, "--uit", op.toFixed(3));
      });
    };
    // alleen om te controleren: met ?proef achter het adres zet window.proef(plek, seconden) de scène stap voor stap vooruit
    if (location.search.includes("proef")) Object.assign(window, { proef: (q: number, sec: number, r = q > 1.17 ? 1 : 0, v = 1, o = q > 4.54 ? 1 : 0, ft = q > 4.735 ? 1 : 0, bt = q > 5.265 ? 1 : 0, vh = q > 0.1 ? 1 : 0) => { stop(); nu = q; verh = vh; rond = r; vel = v; om = o; feit = ft; buiten = bt; for (let i = 0; i < sec * 30; i++) beeld(1 / 30); }, scrol: (deel: number, sec: number) => { stop(); for (let i = 0; i < sec * 30; i++) { const w = plek(deel); reisNaar(w.q, 1 / 30); rond += (w.rond - rond) * 0.13; beeld(1 / 30); } return nu; } });
    // rustpunten: wie stopt met scrollen vlak voor of net na een onderdeel, wordt er zacht naartoe gebracht. Nooit terug tegen de richting in, behalve een klein stukje.
    let klok = 0, vast = false, punt = -1, oud = scrollY, kant = 1, aanraak = false;
    const ver = () => el.offsetHeight - cv.clientHeight, bovenrand = () => el.getBoundingClientRect().top + scrollY;
    const panelen = () => { const st = strook.current!, reik = st.scrollWidth + innerWidth; return [...st.children].map((p) => { const v = p as HTMLElement; return deelBij(STROOK[0] + (STROOK[1] * (innerWidth / 2 + v.offsetLeft + v.offsetWidth / 2)) / reik) * ver() + bovenrand(); }); };
    // naar een punt glijden: rustig op gang, rustig uit, langer als het verder is. Aanraken of scrollen breekt het meteen af.
    let glijdt = 0; const klaarMetGlijden = () => { cancelAnimationFrame(glijdt); glijdt = 0; };
    const glij = (y: number) => {
      klaarMetGlijden(); const van = scrollY, weg = y - van, duur = Math.min(2600, 650 + 520 * (Math.abs(weg) / innerHeight)), t0 = performance.now();
      const stapje = (t: number) => { const k = klem((t - t0) / duur), e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; scrollTo({ top: van + weg * e, behavior: "instant" }); glijdt = k < 1 ? requestAnimationFrame(stapje) : 0; if (!glijdt) { oud = punt = scrollY; } };
      glijdt = requestAnimationFrame(stapje);
    };
    // lange stukken krijgen een punt per kaart en per rij, zodat je niets overslaat
    const delen = (bak: HTMLElement, l: Element[], q: number, a: number, b: number) => { const H = cv.clientHeight, L = bak.offsetHeight; if (!L) return []; const r0 = bak.getBoundingClientRect().top; return l.map((e) => { const r = e.getBoundingClientRect(); return deelBij(q, a + ((H / 2 + r.top - r0 + r.height / 2) / (H + L)) * b) * ver() + bovenrand(); }); };
    const rust = () => {
      if (vast || aanraak || rustig || document.querySelector("[data-vast]")) return;
      const k = kaarten.current!, v = vak.current!, kh = k.hidden, vh = v.hidden; k.hidden = v.hidden = false; // even meten
      const l = [...RUST.map((r) => r * ver() + bovenrand()), ...panelen(), ...delen(k, [...k.children], FEIT, 0, 1), ...delen(rol.current!, [...rol.current!.children], BUITEN, 0.17, 0.83)].sort((a, b) => a - b); k.hidden = kh; v.hidden = vh;
      // een klein duwtje telt niet: dan terug naar het punt waar je was. Anders door naar het volgende punt in de richting waarin je ging.
      const y0 = scrollY, H = innerHeight, terug = punt >= 0 && Math.abs(y0 - punt) < H * 0.05; let y = terug ? punt : -1;
      if (y < 0) { const n = l.filter((q, i) => !i || q - l[i - 1] > H * 0.08); y = (kant > 0 ? n.find((q) => q >= y0 - H * 0.03) : [...n].reverse().find((q) => q <= y0 + H * 0.03)) ?? y0; }
      if (Math.abs(y - y0) > 3) glij(y); else punt = y;
    };
    const rolt = () => { if (glijdt) return; if (scrollY !== oud) kant = scrollY > oud ? 1 : -1; oud = scrollY; clearTimeout(klok); klok = window.setTimeout(rust, 150); };
    const wielt = (e: Event) => { if (e.type === "keydown" && !["ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End", " "].includes((e as KeyboardEvent).key)) return; if (glijdt) { klaarMetGlijden(); punt = -1; oud = scrollY; } };
    const raakt = () => { klaarMetGlijden(); oud = scrollY; aanraak = true; clearTimeout(klok); }, laatLos = (e: TouchEvent) => { if (e.touches.length) return; aanraak = false; clearTimeout(klok); klok = window.setTimeout(rust, 170); };
    // de strook: opzij vegen of slepen schuift hem mee, en hij stopt op een paneel
    const st = strook.current!; let sx = 0, sy = 0, van0 = 0, id = -1, vaart = 0, tx = 0, tt = 0, net = false;
    const schaal = () => (STROOKDEEL * ver()) / (st.scrollWidth + innerWidth);
    const sPak = (e: PointerEvent) => { if (e.button) return; id = e.pointerId; sx = tx = e.clientX; sy = scrollY; van0 = scrollY; tt = e.timeStamp; vaart = 0; net = false; };
    const sTrek = (e: PointerEvent) => { if (e.pointerId !== id) return; const dx = e.clientX - sx; if (!veegt) { if (Math.abs(dx) < 7) return; veegt = vast = true; st.setPointerCapture(id); st.dataset.pak = ""; sx = e.clientX; tx = sx; van0 = sy; return; } const dt = Math.max(1, e.timeStamp - tt); vaart += ((e.clientX - tx) / dt - vaart) * 0.5; tx = e.clientX; tt = e.timeStamp; scrollTo({ top: van0 - (e.clientX - sx) * schaal(), behavior: "instant" }); };
    const sLos = (e: PointerEvent) => { if (e.pointerId !== id) return; id = -1; if (!veegt) return; veegt = vast = false; net = true; delete st.dataset.pak; setTimeout(() => { net = false; }, 60); const doel = scrollY - vaart * 190 * schaal(), y = panelen().reduce((a, b) => (Math.abs(b - doel) < Math.abs(a - doel) ? b : a)); glij(y); };
    const sKlik = (e: MouseEvent) => { if (net) { e.preventDefault(); e.stopPropagation(); } };
    const sWiel = (e: WheelEvent) => { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); scrollBy({ top: e.deltaX * schaal(), behavior: "instant" }); };
    addEventListener("wheel", wielt, { passive: true }); addEventListener("keydown", wielt); addEventListener("pointerdown", wielt, true);
    addEventListener("scroll", rolt, { passive: true }); addEventListener("touchstart", raakt, { passive: true }); addEventListener("touchend", laatLos, { passive: true }); addEventListener("touchcancel", laatLos, { passive: true });
    st.addEventListener("pointerdown", sPak); st.addEventListener("pointermove", sTrek); st.addEventListener("pointerup", sLos); st.addEventListener("pointercancel", sLos); st.addEventListener("click", sKlik, true); st.addEventListener("wheel", sWiel, { passive: false });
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
      sc?.wijs((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / cv.clientHeight) * 2);
      if (greep === e.pointerId) { sc?.sleep(e.clientX - lx, e.pointerType === "mouse" ? e.clientY - ly : 0); lx = e.clientX; ly = e.clientY; }
    };
    const pak = (e: PointerEvent) => { if (e.button) return; greep = e.pointerId; bx = e.clientX; by = e.clientY; lx = e.clientX; ly = e.clientY; cv.setPointerCapture(e.pointerId); };
    const los = (e: PointerEvent) => {
      if (greep === e.pointerId && Math.hypot(e.clientX - bx, e.clientY - by) < 7) { const d = sc?.raak((e.clientX / innerWidth) * 2 - 1, 1 - (e.clientY / cv.clientHeight) * 2) ?? null; if (gevolgd) { zetDier(d); sc?.volg(d); } }
      greep = null;
    };
    const toets = (e: KeyboardEvent) => { const k = e.key === "ArrowLeft" ? -26 : e.key === "ArrowRight" ? 26 : 0; if (k) { e.preventDefault(); sc?.sleep(k, 0); } };
    addEventListener("resize", maat); addEventListener("pointermove", wijs); cv.addEventListener("pointerdown", pak); addEventListener("pointerup", los); addEventListener("pointercancel", los);
    cv.addEventListener("keydown", toets); document.addEventListener("visibilitychange", zicht); start();
    return () => {
      uit = true; stop(); sc?.weg(); scene.current = null; clearTimeout(klok);
      klaarMetGlijden(); removeEventListener("wheel", wielt); removeEventListener("keydown", wielt); removeEventListener("pointerdown", wielt, true);
      removeEventListener("scroll", rolt); removeEventListener("touchstart", raakt); removeEventListener("touchend", laatLos); removeEventListener("touchcancel", laatLos);
      st.removeEventListener("pointerdown", sPak); st.removeEventListener("pointermove", sTrek); st.removeEventListener("pointerup", sLos); st.removeEventListener("pointercancel", sLos); st.removeEventListener("click", sKlik, true); st.removeEventListener("wheel", sWiel);
      removeEventListener("resize", maat); removeEventListener("pointermove", wijs); cv.removeEventListener("pointerdown", pak); removeEventListener("pointerup", los); removeEventListener("pointercancel", los);
      cv.removeEventListener("keydown", toets); document.removeEventListener("visibilitychange", zicht);
    };
  }, []);

  return (
    <section className="diepte" ref={reis}>
      <div className="raam" data-staat={staat} data-boven="3">
        <canvas ref={doek} tabIndex={0} role="img" aria-label="Een ronde tuin met vijver en stenen muur, van boven tot onder de grond. Draai met de pijltjestoetsen links en rechts." />
        {/* de letters zelf worden in de scène getekend, tussen de tafel en de bomen */}
        <h1><span ref={letters} role="img" aria-label="GRØNN" /></h1>
        <div className="intro" ref={intro}><p>Ik maak tuinen en vijvers waar het leven vanzelf komt.</p><p className="greun">GRØNN = <i>greun</i>, Limburgs voor groen.</p></div>
        <div className="naam" ref={klein} aria-hidden="true"><img src="/brand/woordmerk-primair-antraciet.svg" alt="" /><img src="/brand/woordmerk-primair.svg" alt="" /></div>
        <Spiegel als="p" className="hint" wortel={hint} tekst={staat === "laden" ? "De tuin groeit" : staat === "fout" ? "De 3D-tuin kon niet laden. Ververs de pagina." : "Pak de tuin vast, of scrol de grond in."} />
        <LadenBoven deel={deel} klaar={staat !== "laden"} waar={() => scene.current?.opening() ?? null} />
        <Verhaal hand={verhaal} />
        <Buiten rijen={rijen} vak={vak} rol={rol} />
        <Feiten wortel={kaarten} />
        <div className="kring" ref={kring} aria-hidden="true" />
        <div className="verder" ref={verder} aria-hidden="true"><i />Scrol verder</div>
        {TEKST.map((t, i) => (
          <div className={t.id === "zie" ? "regel eerst" : t.id === "bodem" ? "regel links graven" : "regel links"} data-kant={["samen", "muur", "optellen"].includes(t.id) ? "r" : "l"} data-stap={t.id} data-dier={t.id === "leven" && dier !== null} key={t.id} ref={(d) => { blok.current[i] = d; }}>
            <Spiegel als="h2" tekst={t.id === "bodem" && werk === 2 ? "Niets is afval." : t.kop} />
            {t.id === "leven" ? (
              <>
                <Spiegel als="p" className="weetje" aria-live="polite" tekst={dier ? DIEREN.find((d) => d.id === dier)!.weetje : `${t.zin} Zoek ze in de tuin, of tik een naam aan.`} />
                <div className="namen" ref={balk}>
                  {DIEREN.map((d) => (
                    <button type="button" key={d.id} aria-pressed={dier === d.id} onClick={() => kies(dier === d.id ? null : d.id)}><Spiegel tekst={d.naam} /></button>
                  ))}
                </div>
              </>
            ) : t.id === "optellen" ? <Optellen /> : t.id === "vergelijk" ? <Vergelijken keuze={naast} kies={(n) => { zetNaast(n); scene.current?.vergelijk(n); }} /> : t.id === "slot" ? <Slot /> : t.id === "strook" ? <Strook wortel={strook} /> : t.id === "water" ? (
              <>
                <Spiegel als="p" className="weetje" aria-live="polite" tekst={laatste ? POETSERS.find((x) => x.id === laatste)!.weetje : hulp.length === 3 ? "Helder tot op de bodem. Zonder druppel chloor." : hulp.length ? "Nu mist er iemand. Zie je het verschil?" : t.zin} />
                <div className="zicht" data-zicht={hulp.length}><i /><i /><i /><span>{ZICHT[hulp.length]}</span></div>
                <div className="namen" ref={kuip}>
                  {POETSERS.map((x) => (
                    <button type="button" key={x.id} aria-pressed={hulp.includes(x.id)} onClick={() => helpt(x.id)}><Spiegel tekst={x.naam} /></button>
                  ))}
                </div>
              </>
            ) : t.id === "bodem" ? (
              <>
                <Spiegel als="p" className="weetje" aria-live="polite" tekst={werk < 2 ? WERKERS[werk].weetje : RONDJE[bocht]} />
                <div className="rondje" ref={ploeg}>
                  <Ring stap={werk} />
                  {werk === 2 && bocht === 3 && !speelt ? <button type="button" className="bui" onClick={() => { rondje.current = 0; zetSpeelt(true); }}>Nog een rondje</button> : <b>{WERKERS[werk].naam}</b>}
                </div>
              </>
            ) : (
              <Spiegel als="p" tekst={t.zin} />
            )}
            {FORMULE[t.id] && (t.id !== "bodem" || werk === 0) && <div className="formule" aria-hidden="true"><span>{FORMULE[t.id][0]}</span><b>{FORMULE[t.id][1]}</b></div>}
            {t.id === "warmte" && <div className="schaal" aria-hidden="true"><i /><span>Bakplaat</span><span>Prima plek</span><span>Tenen erin</span></div>}
            {t.id === "regen" && (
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
