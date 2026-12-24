"use client";
/**
 * Eén doorlopend beeld. Dezelfde schijf groeit van kale grond naar tuin, schuift dan uit elkaar in lagen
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

/**
 * Haltes van de camera, in de maat van het filmbeeld (1280 bij 704). x en y: waar de camera op staat, zoom: ten opzichte van de hele schijf.
 * De eerste twee haltes zijn dezelfde schijf als in de film: `schijf.webp` is uit het laatste filmbeeld gesneden, dus er wordt niets gewisseld.
 */
const HALTES = [
  { titel: "Bomen en planten", zin: "Bloemen voeden wilde bijen en zweefvliegen. Gevallen blad wordt weer bodem.", leven: "insecten", alt: "Een wilde bij op een paarse bloem, met een zweefvlieg erachter", x: 636, y: 340, zoom: 1, vlak: 0 },
  { titel: "Water en oever", zin: "Langs een flauwe, begroeide oever kruipen salamanders het water in en uit. Zonder vissen krijgen hun eitjes een kans.", leven: "waterdieren", alt: "Een alpenwatersalamander onder water tussen de planten", x: 800, y: 440, zoom: 1.5, vlak: 0 },
  { titel: "Levende bodem", zin: "Schimmels brengen voeding naar de wortels en krijgen er suikers voor terug. Wormen maken van blad weer bodem.", leven: "schimmels", alt: "Wortels met witte schimmeldraden en een regenworm in donkere aarde", x: 640, y: 845, zoom: 1, vlak: 1 },
  { titel: "Grind en steen", zin: "Op elk steentje leeft een dun laagje bacteriën. Zij doen het meeste werk om het water schoon te houden.", leven: "bacterien", alt: "Een laagje bacteriën op een natte steen, sterk vergroot", x: 640, y: 1235, zoom: 1, vlak: 2 },
  { titel: "Leem en gesteente", zin: "Regen die hier wegzakt, is er nog als het droog wordt.", leven: null, alt: "", x: 640, y: 1625, zoom: 1, vlak: 3 },
] as const;
/** Diepere lagen: midden in open stand. Gesloten liggen ze onzichtbaar achter de schijf. */
const VLAKKEN = [{ naam: "bodem", y: 845 }, { naam: "grind", y: 1235 }, { naam: "leem", y: 1625 }] as const;
const DICHT = 432, FILM_W = 1280, FILM_H = 704;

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

    // De schijf blijft staan. Alleen het filmbeeld met zijn schaduw verdwijnt, daarna schuiven de lagen eronder vandaan.
    const sluit = zacht(klem((q - UIT) / 0.09)), open = zacht(klem((q - 0.04) / (IN - 0.04))) * (1 - sluit);
    cv.style.opacity = `${1 - klem((q - 0.004) / 0.035)}`;
    toon(kolom.current!, q > 0 ? 1 : 0);
    toon(tussen.current!, klem((q - 0.012) / 0.03) * (1 - klem((q - 0.105) / 0.03)));
    toon(einde.current!, klem((q - 0.955) / 0.03));
    lijst.current!.style.setProperty("--open", open.toFixed(3));
    if (q <= 0) return;

    const laatste = HALTES.length - 1, plek = klem((q - IN) / (UIT - IN)) * HALTES.length - 0.5, vast = klem(plek, 0, laatste);
    const l0 = Math.floor(vast), l1 = Math.min(l0 + 1, laatste), stap = zacht(klem((vast - l0 - 0.3) / 0.4)), van = HALTES[l0], naar = HALTES[l1];
    const naast = W > 820; // tekst naast de schijf in plaats van eronder
    const kant = (i: number) => (naast ? (HALTES[i].vlak % 2 ? 0.7 : 0.3) : 0.5); // per schijf wisselen beeld en tekst van kant
    const basis = Math.min((naast ? W * 0.5 : W * 1.0) / 790, (naast ? H * 0.95 : H * 0.6) / 640);
    const zoom = basis * meng(naast ? van.zoom : Math.min(van.zoom, 1.35), naast ? naar.zoom : Math.min(naar.zoom, 1.35), stap);
    const s0 = w / FILM_W, maat = Math.exp(meng(Math.log(s0), Math.log(zoom), open));
    const x1 = W * meng(kant(l0), kant(l1), stap) - meng(van.x, naar.x, stap) * zoom, y1 = H * (naast ? 0.5 : 0.31) - meng(van.y, naar.y, stap) * zoom;
    kolom.current!.style.transform = `translate3d(${meng(x, x1, open)}px,${meng(y, y1, open)}px,0) scale(${maat})`;

    const actief = meng(van.vlak, naar.vlak, stap), dof = klem((open - 0.88) / 0.12); // pas doorzichtig als de lagen los van elkaar liggen
    vlakken.current.forEach((im, k) => {
      if (!im) return;
      const ver = Math.abs(actief - k);
      if (k) im.style.transform = `translate3d(0,${(DICHT - VLAKKEN[k - 1].y) * (1 - open)}px,0)`;
      im.style.opacity = `${1 - dof * (0.62 * zacht(klem((ver - 0.35) / 0.4)) + (naast ? 0 : 0.38 * klem(ver - 1)))}`;
      if (k) im.style.visibility = open > 0 ? "visible" : "hidden";
    });
    uitleg.current.forEach((tx, k) => {
      if (!tx) return;
      const ver = Math.abs(vast - k);
      toon(tx, open > 0.6 ? (1 - klem((ver - 0.3) / 0.15)) * klem((open - 0.6) / 0.3) : 0);
      tx.style.transform = `translate3d(0,${(k - vast) * 40}px,0)`;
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
          {[...VLAKKEN].reverse().map((v, i) => {
            const k = VLAKKEN.length - i;
            // eslint-disable-next-line @next/next/no-img-element
            return <img key={v.naam} ref={(el) => { vlakken.current[k] = el; }} src={`/lagen/${v.naam}.webp`} width={1080} height={600} alt="" draggable={false} style={{ left: 235, top: v.y - 225, width: 810, height: 450 }} />;
          })}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img ref={(el) => { vlakken.current[0] = el; }} src="/lagen/schijf.webp" width={FILM_W} height={FILM_H} alt="" draggable={false} style={{ left: 0, top: 0 }} />
        </div>
        <div className="slot" ref={slot}>
          <h2>Van kale grond naar levende tuin.</h2>
          <button type="button" onClick={() => naarLagen()}>Kijk wat eronder leeft</button>
        </div>
        <div className="slot" ref={tussen}><h2>Geen laag leeft alleen.</h2></div>
        <div className="slot" ref={einde}><h2>Wij beginnen met kijken. <br />Dan pas met graven.</h2></div>
        <ol ref={lijst}>
          {HALTES.map((l, i) => (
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
