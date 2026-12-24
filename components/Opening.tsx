"use client";
import { useCallback, useEffect, useRef } from "react";
import { useVoortgang } from "./useVoortgang";

const AANTAL = { w: 75, m: 50 } as const;
const MAAT = { w: [1280, 704], m: [960, 528] } as const;
/** Plek van de schijf (met muur) in het filmbeeld. */
const SCHIJF = { w: 0.575, x: 0.4845, y: 0.572 };
/** Vanaf hier staat de tuin stil, zodat je de zin kunt lezen. */
const KLAAR = 0.86;
const STAPPEN: [number, string][] = [
  [0, "Sleep of scrol"], [0.03, "Kale grond"], [0.08, "De bodem opent zich"], [0.2, "Het water komt"],
  [0.3, "De oever wordt groen"], [0.42, "De eerste boom groeit"], [0.6, "Het groen steekt de muur over"],
  [0.8, "Bomen aan de overkant"], [0.975, "Levende tuin"],
];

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

type Toneel = {
  n: number; fw: number; fh: number; beelden: (HTMLImageElement | undefined)[];
  film: HTMLCanvasElement; rand: HTMLCanvasElement; mist: HTMLCanvasElement;
};

export default function Opening() {
  const sectie = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const naam = useRef<HTMLSpanElement>(null), merk = useRef<HTMLParagraphElement>(null), slot = useRef<HTMLDivElement>(null);
  const schuif = useRef<HTMLInputElement>(null), tekst = useRef<HTMLParagraphElement>(null), balk = useRef<HTMLDivElement>(null);
  const toneel = useRef<Toneel | null>(null);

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
    s.style.opacity = `${e}`; s.style.visibility = e > 0.02 ? "visible" : "hidden";
    let zin = STAPPEN[0][1];
    for (const [v, w2] of STAPPEN) if (cur >= v) zin = w2;
    if (tekst.current!.textContent !== zin) { tekst.current!.textContent = zin; schuif.current!.setAttribute("aria-valuetext", zin); }
    if (document.activeElement !== schuif.current || !schuif.current!.matches(":active")) schuif.current!.value = `${Math.round(cur * 1000)}`;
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
  const greep = useRef<{ x: number; v: number } | null>(null);

  return (
    <section ref={sectie} className="opening">
      <div className="podium">
        <canvas
          ref={canvas} aria-hidden="true"
          onPointerDown={(e) => { if (e.button) return; greep.current = { x: e.clientX, v: Number(schuif.current!.value) / 1000 }; e.currentTarget.setPointerCapture(e.pointerId); }}
          onPointerMove={(e) => { const g = greep.current; if (g) ga(g.v + (e.clientX - g.x) / Math.max(280, Math.min(innerWidth * 0.75, 900))); }}
          onPointerUp={() => { greep.current = null; }} onPointerCancel={() => { greep.current = null; }}
        />
        <h1 aria-label="GRØNN"><span ref={naam} aria-hidden="true">GRØNN</span></h1>
        <p className="merk" ref={merk} aria-hidden="true">GRØNN</p>
        <div className="slot" ref={slot}>
          <p>Van kale grond naar levende tuin.</p>
          <a href="#lagen">Kijk wat eronder leeft</a>
        </div>
        <div className="schuif">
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
