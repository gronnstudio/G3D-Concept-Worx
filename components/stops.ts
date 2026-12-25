/** Laatste plek van de scène. */
export const EIND = 5.5;

/** Vaste stops in de scroll: plek in de scène, hoeveel schermhoogtes je er blijft staan, en hoe lang de scène minstens stilstaat (seconden). */
export const STOPS = [
  { q: 0.2, vh: 60, sec: 0 }, { q: 0.5, vh: 60, sec: 0 }, { q: 0.7, vh: 60, sec: 0 },
  { q: 0.87, vh: 70, sec: 0 }, { q: 0.92, vh: 70, sec: 0 }, { q: 0.97, vh: 70, sec: 0 }, // onder de grond: stikstofbinders, schimmels, afbrekers
  { q: 1.3, vh: 130, sec: 2.4 }, // droge tuin, schakelaar gaat aan, regen
  { q: 1.62, vh: 110, sec: 0 },
  { q: 1.92, vh: 110, sec: 0 }, // warmtecamera
  { q: 2.1, vh: 190, sec: 0 }, // het schetsboek
  { q: 2.5, vh: 160, sec: 0 }, // de druppel
  { q: 2.9, vh: 90, sec: 0 }, // de muur
  { q: 3.2, vh: 20, sec: 0 }, // de strook schuift opzij terwijl je doorscrolt
  { q: 3.91, vh: 60, sec: 0 }, // het lichte moment
  { q: 4, vh: 50, sec: 0 }, { q: 4.12, vh: 60, sec: 0 }, { q: 4.24, vh: 60, sec: 0 }, { q: 4.36, vh: 90, sec: 0 }, // de kringloop: blad, bodem, wortel, nieuw blad
  { q: 4.65, vh: 130, sec: 0 }, // optellen
  { q: 5.06, vh: 150, sec: 0 }, // vergelijken
  { q: EIND, vh: 60, sec: 0 }, // slot
];
const LENGTE = 4929, REIS = LENGTE - STOPS.reduce((n, s) => n + s.vh, 0);
/** De kringloop: van deze plek tot deze plek in de scène gaat het blad één keer rond. */
export const KRING = [3.95, 4.36] as const;
/** Van scroll (0 tot 1) naar plek in de scène, met vlakke stukken bij de stops. */
export const plek = (deel: number) => {
  let over = deel * LENGTE, q = 0;
  for (const s of STOPS) { const weg = ((s.q - q) / EIND) * REIS; if (over < weg) return q + (over / weg) * (s.q - q); over -= weg; q = s.q; if (over < s.vh) return q; over -= s.vh; }
  return q;
};

/** Omgekeerd: hoe ver je moet scrollen (0 tot 1) om bij een stop uit te komen. */
export const deelVan = (q: number) => { let n = 0, vorig = 0; for (const s of STOPS) { n += ((s.q - vorig) / EIND) * REIS; if (s.q === q) return (n + s.vh * 0.35) / LENGTE; n += s.vh; vorig = s.q; } return 0; };
