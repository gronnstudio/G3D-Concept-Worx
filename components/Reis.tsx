"use client";
/**
 * Eén doorlopend beeld. Dezelfde schijf groeit van kale grond naar tuin, schuift dan uit elkaar in vijf lagen
 * en sluit weer. Alles staat op één podium en volgt één scrollvoortgang.
 */
import { useCallback, useEffect, useRef } from "react";
import { useVoortgang } from "./useVoortgang";

const AANTAL = { w: 75, m: 50 } as const;
const MAAT = { w: [1280, 704], m: [960, 528] } as const;
/** Plek van de schijf (met muur) in het filmbeeld. */
const SCHIJF = { w: 0.575, x: 0.4845, y: 0.572 };
/** Verdeling van de scroll: tot KLAAR groeit de tuin, vanaf LOS gaat de schijf open. */
const KLAAR = 0.27, LOS = 0.33;
/** Binnen het lagendeel: vanaf IN sta je stil bij de eerste laag, vanaf UIT sluit de schijf weer. */
const IN = 0.17, UIT = 0.87;
const STAPPEN: [number, string][] = [
  [0, "Sleep of scrol"], [0.03, "Kale grond"], [0.08, "De bodem opent zich"], [0.2, "Het water komt"],
  [0.3, "De oever wordt groen"], [0.42, "De eerste boom groeit"], [0.6, "Het groen steekt de muur over"],
  [0.8, "Bomen aan de overkant"], [0.975, "Levende tuin"],
];

/** dicht: zoveel schuift een laag omhoog in de gesloten schijf, zodat die precies zo dik is als in de film. kern: midden van de laag. */
const LAGEN = [
  { titel: "Bomen en planten", zin: "Schaduw houdt het water koeler. Bloemen voeden wilde bijen en zweefvliegen.", leven: "insecten", alt: "Een wilde bij op een paarse bloem, met een zweefvlieg erachter", dicht: 0, kern: 320 },
  { titel: "Water en oever", zin: "Langs een flauwe, begroeide oever kruipen salamanders het water in en uit. Zonder vissen krijgen hun eitjes een kans.", leven: "waterdieren", alt: "Een alpenwatersalamander onder water tussen de planten", dicht: 175, kern: 580 },
  { titel: "Levende bodem", zin: "Schimmels brengen voeding naar de wortels en krijgen er suikers voor terug. Wormen maken van blad weer bodem.", leven: "schimmels", alt: "Wortels met witte schimmeldraden en een regenworm in donkere aarde", dicht: 350, kern: 765 },
  { titel: "Grind en steen", zin: "Op elk steentje leeft een dun laagje bacteriën. Zij doen het meeste werk om het water schoon te houden.", leven: "bacterien", alt: "Een laagje bacteriën op een natte steen, sterk vergroot", dicht: 535, kern: 945 },
  { titel: "Leem en gesteente", zin: "Regen die hier wegzakt, is er nog als het droog wordt.", leven: null, alt: "", dicht: 705, kern: 1115 },
] as const;
const HOOG = 1344, BREED = 756;

const klem = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const meng = (a: number, b: number, t: number) => a + (b - a) * t;
const zacht = (x: number) => x * x * (3 - 2 * x);

function verloop(c: CanvasRenderingContext2D, w: number, h: number, x1: number, y1: number, a: number, b: number) {
  const g = c.createLinearGradient(0, 0, x1, y1);
  for (let i = 0; i <= 8; i++) {
    const v = `rgba(0,0,0,${zacht(i / 8)})`;
    g.addColorStop((i / 8) * a, v);
    g.addColorStop(1 - (i / 8) * b, v);
  }
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

function toon(el: HTMLElement, o: number) {
  el.style.opacity = `${o}`;
  el.style.visibility = o > 0.01 ? "visible" : "hidden";
}

type Toneel = {
  n: number; fw: number; fh: number; beelden: (HTMLImageElement | undefined)[];
  film: HTMLCanvasElement; rand: HTMLCanvasElement; mist: HTMLCanvasElement;
};

export default function Reis() {
  const sectie = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const naam = useRef<HTMLSpanElement>(null), merk = useRef<HTMLParagraphElement>(null), slot = useRef<HTMLDivElement>(null);
  const schuif = useRef<HTMLInputElement>(null), tekst = useRef<HTMLParagraphElement>(null), balk = useRef<HTMLDivElement>(null);
  const toneel = useRef<Toneel | null>(null);
  const bediening = useRef<HTMLDivElement>(null), kolom = useRef<HTMLDivElement>(null), tussen = useRef<HTMLDivElement>(null), einde = useRef<HTMLDivElement>(null);
  const vlakken = useRef<(HTMLImageElement | null)[]>([]), uitleg = useRef<(HTMLLIElement | null)[]>([]), lijst = useRef<HTMLOListElement>(null);

  const teken = useCallback((p: number) => {
    const t = toneel.current, cv = canvas.current;
    if (!t || !cv) return;
    const cur = klem(p / KLAAR), W = cv.clientWidth, H = cv.clientHeight, D = Math.min(devicePixelRatio || 1, 2);
    if (!W) return;
    if (cv.width !== Math.round(W * D) || cv.height !== Math.round(H * D)) { cv.width = Math.round(W * D); cv.height = Math.round(H * D); }
    const c = cv.getContext("2d", { alpha: false })!, f = t.film.getContext("2d")!;

    const breed = W > H, ruim = W > H * 0.7;
    const begin = Math.min(W * 0.76, H * 0.66), eind = breed ? Math.min(W * 0.93, H * 0.94) : Math.min(W * 0.93, (H - 420) / 0.8);
    const eindY = breed ? H * 0.555 : Math.min(Math.max(H * 0.57, 295 + 0.456 * eind), H - 130 - 0.345 * eind);
    const z = zacht(klem(cur / 0.42)), dw = meng(begin, eind, z), w = dw / SCHIJF.w, h = (w * t.fh) / t.fw;
    const x = W / 2 - w * SCHIJF.x, y = meng(H * (ruim ? 0.605 : 0.57), eindY, z) - h * SCHIJF.y;

    const pos = cur * (t.n - 1), a = Math.floor(pos), rest = pos - a;
    let i = a;
    if (!t.beelden[i]) { // neem het dichtstbijzijnde beeld dat al binnen is
      i = -1;
      for (let k = 1; k < t.n && i < 0; k++) i = t.beelden[a - k] ? a - k : t.beelden[a + k] ? a + k : -1;
    }
    c.setTransform(D, 0, 0, D, 0, 0);
    c.imageSmoothingQuality = "high";
    c.drawImage(t.mist, 0.5, 0.5, 1, 1, 0, 0, W, H);
    if (i >= 0) {
      f.globalCompositeOperation = "source-over"; f.globalAlpha = 1;
      f.drawImage(t.beelden[i]!, 0, 0, t.fw, t.fh);
      const volgend = t.beelden[a + 1];
      if (i === a && rest > 0.02 && volgend) { f.globalAlpha = rest; f.drawImage(volgend, 0, 0, t.fw, t.fh); f.globalAlpha = 1; }
      f.globalCompositeOperation = "destination-in";
      f.drawImage(t.rand, 0, 0);
      verloop(f, t.fw, t.fh, 0, t.fh, meng(0.25, 0.085, klem((cur - 0.3) / 0.3)), 0.13);
      c.drawImage(t.film, x, y, w, h);
    }

    const o = 1 - klem((cur - 0.03) / 0.15), e = klem((cur - 0.93) / 0.06);
    const n = naam.current!, s = slot.current!;
    n.style.fontSize = `${Math.min(H * 0.33, W * 0.262)}px`;
    n.style.top = `${H * (ruim ? 0.23 : 0.29)}px`;
    n.style.opacity = `${o}`;
    n.style.transform = `translate(-50%,${-52 - (1 - o) * 14}%)`;
    merk.current!.style.opacity = `${klem((cur - 0.2) / 0.12)}`;
    const q = klem((p - LOS) / (1 - LOS)), weg = 1 - klem((p - LOS + 0.03) / 0.025); // q: voortgang in het lagendeel
    toon(s, e * weg);
    toon(bediening.current!, 1 - klem((p - KLAAR - 0.02) / 0.025));
    let zin = STAPPEN[0][1];
    for (const [v, w2] of STAPPEN) if (cur >= v) zin = w2;
    if (tekst.current!.textContent !== zin) { tekst.current!.textContent = zin; schuif.current!.setAttribute("aria-valuetext", zin); }
    if (document.activeElement !== schuif.current || !schuif.current!.matches(":active")) schuif.current!.value = `${Math.round(cur * 1000)}`;

    // Van film naar losse lagen: zelfde plek, zelfde maat
    const sluit = zacht(klem((q - UIT) / 0.1)), open = zacht(klem((q - 0.045) / (IN - 0.045))) * (1 - sluit);
    const wissel = klem(q / 0.022);
    cv.style.opacity = `${1 - klem((q - 0.012) / 0.04)}`;
    toon(kolom.current!, wissel);
    toon(tussen.current!, klem((q - 0.012) / 0.03) * (1 - klem((q - 0.105) / 0.03)));
    toon(einde.current!, klem((q - 0.945) / 0.03));
    lijst.current!.style.setProperty("--open", open.toFixed(3));
    if (!wissel) return;

    const plek = klem((q - IN) / (UIT - IN)) * LAGEN.length - 0.5, vast = klem(plek, 0, LAGEN.length - 1);
    const l0 = Math.floor(vast), l1 = Math.min(l0 + 1, LAGEN.length - 1), stap = zacht(klem((vast - l0 - 0.3) / 0.4));
    const kern = LAGEN[l0].kern + (LAGEN[l1].kern - LAGEN[l0].kern) * stap;
    const naast = W > 820; // tekst naast de schijf in plaats van eronder
    // gesloten: valt samen met de schijf in de film (muuruiteinden als ijkpunt)
    const s0 = (w * (1035 - 265)) / 1344 / (617 - 115), rek = 1.1;
    const x0 = x + (w * 265) / 1344 - 115 * s0, y0 = y + (h * 358.5) / 756 - 321 * s0 * rek;
    // open: de camera staat bij de laag die aan de beurt is
    const s1 = Math.min((naast ? W * 0.52 : W * 1.02) / 560, (naast ? H * 0.95 : H * 0.62) / 560);
    // naast elkaar: per laag wisselen schijf en tekst van kant
    const kant = (i: number) => (naast ? (i % 2 ? 0.7 : 0.3) : 0.5);
    const x1 = W * meng(kant(l0), kant(l1), stap) - (BREED / 2) * s1, y1 = H * (naast ? 0.5 : 0.29) - kern * s1;
    const sx = meng(s0, s1, open), sy = meng(s0 * rek, s1, open);
    kolom.current!.style.transform = `translate3d(${meng(x0, x1, open)}px,${meng(y0, y1, open)}px,0) scale(${sx},${sy})`;
    LAGEN.forEach((l, k) => {
      const ver = Math.abs(vast - k), im = vlakken.current[k], tx = uitleg.current[k];
      if (im) {
        im.style.transform = `translate3d(0,${-l.dicht * (1 - open)}px,0)`;
        im.style.opacity = `${1 - open * (0.62 * zacht(klem((ver - 0.35) / 0.4)) + (naast ? 0 : 0.38 * klem(ver - 1)))}`;
      }
      if (tx) {
        toon(tx, open > 0.6 ? (1 - klem((ver - 0.3) / 0.15)) * klem((open - 0.6) / 0.3) : 0);
        tx.style.transform = `translate3d(0,${(k - vast) * 40}px,0)`;
      }
    });
  }, []);
  useVoortgang(sectie, teken);

  useEffect(() => {
    const klein = Math.min(screen.width, screen.height) < 700, soort = klein ? "m" : "w", n = AANTAL[soort], [fw, fh] = MAAT[soort];
    const maak = (w: number, h: number) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
    const rand = maak(fw, fh), mist = maak(2, 2), mc = mist.getContext("2d")!;
    verloop(rand.getContext("2d")!, fw, fh, fw, 0, 0.17, 0.17);
    ([["#faf9fc", 0, 0], ["#e0e5ee", 1, 0], ["#e9edf3", 0, 1], ["#d8dfe8", 1, 1]] as const).forEach(([k, x, y]) => { mc.fillStyle = k; mc.fillRect(x, y, 1, 1); });
    const beelden: Toneel["beelden"] = Array(n);
    toneel.current = { n, fw, fh, beelden, film: maak(fw, fh), rand, mist };
    const wek = () => sectie.current?.dispatchEvent(new Event("wek"));
    wek();

    // Eerst grof, dan fijn: het scherm is meteen te gebruiken
    const volgorde = [0];
    for (const s of [8, 4, 2, 1]) for (let i = 0; i < n; i++) if ((i % s === 0 || i === n - 1) && !volgorde.includes(i)) volgorde.push(i);
    let vol = 0, rij = 0, weg = false;
    const haal = () => {
      if (weg || rij >= n) return;
      const i = volgorde[rij++], im = new Image();
      const klaar = () => {
        if (weg) return;
        vol++;
        if (balk.current) { balk.current.style.width = `${(vol / n) * 100}%`; if (vol === n) balk.current.style.opacity = "0"; }
        wek(); haal();
      };
      im.onload = () => { beelden[i] = im; klaar(); };
      im.onerror = klaar;
      im.src = `/film/${soort}/${String(i).padStart(2, "0")}.webp`;
    };
    for (let k = 0; k < 8; k++) haal();
    return () => { weg = true; };
  }, []);

  /** Slepen en scrollen sturen hetzelfde aan: de plek op de pagina. */
  const ga = useCallback((v: number, gedrag: ScrollBehavior = "instant") => {
    const s = sectie.current!;
    scrollTo({ top: s.offsetTop + klem(v) * KLAAR * (s.offsetHeight - innerHeight), behavior: gedrag });
  }, []);
  const naarLagen = useCallback(() => {
    const s = sectie.current!, p = LOS + (IN + 0.05) * (1 - LOS);
    scrollTo({ top: s.offsetTop + p * (s.offsetHeight - innerHeight), behavior: "smooth" });
  }, []);
  const greep = useRef<{ x: number; v: number } | null>(null);

  return (
    <section ref={sectie} className="reis">
      <div className="podium">
        <canvas
          ref={canvas} aria-hidden="true"
          onPointerDown={(e) => { if (e.button) return; greep.current = { x: e.clientX, v: Number(schuif.current!.value) / 1000 }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { const g = greep.current; if (g) ga(g.v + (e.clientX - g.x) / Math.max(280, Math.min(innerWidth * 0.75, 900))); }}
          onPointerUp={() => { greep.current = null; }} onPointerCancel={() => { greep.current = null; }}
        />
        <h1 aria-label="GRØNN"><span ref={naam} aria-hidden="true">GRØNN</span></h1>
        <p className="merk" ref={merk} aria-hidden="true">GRØNN</p>
        <div className="kolom" ref={kolom} aria-hidden="true">
          {[4, 3, 2, 1, 0].map((i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} ref={(el) => { vlakken.current[i] = el; }} src={`/lagen/${i + 1}.webp`} width={BREED} height={HOOG} alt="" draggable={false} />
          ))}
        </div>
        <div className="slot" ref={slot}>
          <h2>Van kale grond naar levende tuin.</h2>
          <button type="button" onClick={() => naarLagen()}>Kijk wat eronder leeft</button>
        </div>
        <div className="slot" ref={tussen}><h2>Geen laag leeft alleen.</h2></div>
        <div className="slot" ref={einde}><h2>Wij beginnen met kijken. <br />Dan pas met graven.</h2></div>
        <ol ref={lijst}>
          {LAGEN.map((l, i) => (
            <li key={l.titel} ref={(el) => { uitleg.current[i] = el; }}>
              {l.leven && (
                <figure>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/leven/${l.leven}.webp`} width={720} height={720} alt={l.alt} loading="lazy" />
                </figure>
              )}
              <div><h3>{l.titel}</h3><p>{l.zin}</p></div>
            </li>
          ))}
        </ol>
        <div className="schuif" ref={bediening}>
          <input
            ref={schuif} type="range" min={0} max={1000} defaultValue={0} id="tijd" aria-label="Van kale grond naar levende tuin"
            onInput={(e) => ga(Number(e.currentTarget.value) / 1000)}
            onKeyDown={(e) => {
              const s = ({ ArrowRight: 25, ArrowUp: 25, ArrowLeft: -25, ArrowDown: -25 } as Record<string, number>)[e.key];
              if (s) { e.preventDefault(); ga((Number(e.currentTarget.value) + s) / 1000); }
            }}
          />
          <p ref={tekst}>Sleep of scrol</p>
        </div>
        <div className="laden" ref={balk} />
      </div>
    </section>
  );
}
