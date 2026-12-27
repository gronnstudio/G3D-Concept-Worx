/** Laatste plek van de scène. */
export const EIND = 5.5;

/** Vaste stops in de scroll: plek in de scène, hoeveel schermhoogtes je er blijft staan, en hoe lang de scène minstens stilstaat (seconden). */
export const STOPS = [
  { q: 0.1, vh: 420, sec: 0 }, // van vol naar kaal naar leefbaar (VERH)
  { q: 0.2, vh: 60, sec: 0 }, { q: 0.5, vh: 60, sec: 0 }, { q: 0.7, vh: 60, sec: 0 },
  { q: 0.87, vh: 70, sec: 0 }, { q: 0.92, vh: 70, sec: 0 }, // onder de grond: stikstofbinders, schimmels
  { q: 1.17, vh: 440, sec: 0 }, // en de afbrekers: hier gaat het blad één keer rond (KRING)
  { q: 1.3, vh: 130, sec: 2.4 }, // droge tuin, schakelaar gaat aan, regen
  { q: 1.62, vh: 110, sec: 0 },
  { q: 1.92, vh: 110, sec: 0 }, // warmtecamera
  { q: 2.1, vh: 320, sec: 0 }, // het beeldmerk wordt een plan, dan gaat het schetsboek open (VEL)
  { q: 2.5, vh: 160, sec: 0 }, // de druppel
  { q: 2.9, vh: 90, sec: 0 }, // de muur
  { q: 3.24, vh: 0, sec: 0 }, // de strook schuift opzij terwijl je doorscrolt
  { q: 4.54, vh: 300, sec: 0 }, // de schijf slaat om: het merk op de onderkant (ONDER)
  { q: 4.65, vh: 130, sec: 0 }, // optellen
  { q: 4.735, vh: 300, sec: 0 }, // drie feiten schuiven eroverheen (FEIT)
  { q: 5.06, vh: 150, sec: 0 }, // vergelijken
  { q: 5.265, vh: 420, sec: 0 }, // echt werk langs de draaiende schijf (BUITEN)
  { q: EIND, vh: 60, sec: 0 }, // slot
];
/** Tussen deze twee plekken is niets te zien: daar schiet de scène in één keer doorheen. */
const GAT = [3.8, 4.5], PER = 558;
const weg = (a: number, b: number) => (b - a - Math.max(0, Math.min(b, GAT[1]) - Math.max(a, GAT[0]))) * PER;
const LENGTE = STOPS.reduce((n, s) => n + s.vh, 0) + weg(0, EIND);
/** Het verhaal van de schijf: binnen deze stop loopt `verh` van 0 (onder het beeld) tot 1 (erboven). */
export const VERH = 0.1;
/** De kringloop: plek van de stop waar het blad rondgaat. */
export const KRING = 1.17;
/** Het schetsboek: binnen deze stop loopt `vel` van 0 tot 1. */
export const VEL = 2.1;
/** De onderkant: binnen deze stop loopt `om` van 0 (rechtop) via 0,5 (onderkant naar je toe) tot 1 (weer rechtop). */
export const ONDER = 4.54;
/** De feiten: binnen deze stop loopt `feit` van 0 (onder het beeld) tot 1 (erboven). */
export const FEIT = 4.735;
/** Echt werk: binnen deze stop loopt `buiten` van 0 tot 1. */
export const BUITEN = 5.265;
/** Van scroll (0 tot 1) naar plek in de scène, met vlakke stukken bij de stops. `rond` is hoe ver het blad is, van 0 tot 1. */
export const plek = (deel: number) => {
  let over = deel * LENGTE, q = 0; const uit = (n: number, f = -1) => ({ q: n, verh: f >= 0 && q === VERH ? f : q >= VERH ? 1 : 0, rond: f >= 0 && q === KRING ? f : q >= KRING ? 1 : 0, vel: f >= 0 && q === VEL ? f : q >= VEL ? 1 : 0, om: f >= 0 && q === ONDER ? f : q >= ONDER ? 1 : 0, feit: f >= 0 && q === FEIT ? f : q >= FEIT ? 1 : 0, buiten: f >= 0 && q === BUITEN ? f : q >= BUITEN ? 1 : 0 });
  for (const s of STOPS) {
    const w = weg(q, s.q);
    if (over < w) { const n = q + over / PER; return uit(n > GAT[0] && q < GAT[0] ? n + GAT[1] - GAT[0] : n); }
    over -= w; q = s.q; if (over < s.vh) return uit(q, over / s.vh); over -= s.vh;
  }
  return uit(q);
};

/** Omgekeerd: hoe ver je moet scrollen (0 tot 1) om bij een stop uit te komen. */
export const deelVan = (q: number) => { let n = 0, vorig = 0; for (const s of STOPS) { n += weg(vorig, s.q); if (s.q === q) return (n + s.vh * (q === VEL ? 0.12 : 0.35)) / LENGTE; n += s.vh; vorig = s.q; } return 0; };

/** Hetzelfde voor elke plek, ook tussen twee stops in; `f` is hoe ver je in de stop zelf bent. */
export const deelBij = (q: number, f = 0) => { let n = weg(0, q); for (const s of STOPS) if (s.q < q) n += s.vh; else if (s.q === q) n += s.vh * f; return n / LENGTE; };
/** De strook loopt van plek 3.14 tot 3.74; zoveel van de hele scroll kost dat. */
export const STROOK = [3.14, 0.6], STROOKDEEL = (STROOK[1] * PER) / LENGTE;
/** Rustpunten: laat je los in de buurt, dan loopt de scroll er vanzelf naartoe. De panelen van de strook komen er in Diepte.tsx bij. */
export const RUST = [0, ...STOPS.flatMap((s) => (s.q === VERH ? [0.12, 0.4, 0.575, 0.705, 0.835, 0.965].map((f) => deelBij(s.q, f)) : s.q === KRING ? [0.17, 0.42, 0.62, 0.86].map((f) => deelBij(s.q, f)) : s.q === VEL ? [0.12, 0.9].map((f) => deelBij(s.q, f)) : s.q === BUITEN ? [deelBij(s.q, 0.1)] : s.q === ONDER || s.q === FEIT ? [deelBij(s.q, 0.5)] : s.vh ? [deelBij(s.q, s.q === EIND ? 1 : 0.4)] : []))];
