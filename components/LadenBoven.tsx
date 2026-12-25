"use client";
import { useEffect, useRef } from "react";

type P = [number, number];
/** Laadscherm naar oryzo.ai: een effen vlak met de Ø als constructietekening. De ring vult zich als een taartpunt; daarna kantelt de tekening en komt hij precies op zijn plek in het beeld te liggen.
 *  Alles staat op één doek, zodat lijnen en punten altijd even dun blijven. `waar` geeft de vier hoeken van het tekenvlak (2,6 keer de straal) in het echte beeld; zonder `waar` blijft de tekening plat. */
const KLUS = ["Gat in de grond graven", "Wormen terugleggen", "Egel wakker maken", "Kikker overhalen", "Schoenen uitkloppen"], RAND = 2.6;
/** De Ø uit public/brand/woordmerk-primair-antraciet.svg, nagemeten in delen van de buitenstraal (y omlaag): binnenstraal en de vier hoeken van de streep. De streep is recht afgesneden en staat net links van het midden. MUUR en KOM: waar streep en binnenring landen op de getekende tuin in de foto. */
const BINNEN = 0.5696, KOM = 0.237, STREEP: P[] = [[0.5644, -1.0597], [0.8505, -1.0597], [-0.6684, 1.1068], [-0.9545, 1.1068]], MUUR: P[] = [[0.5751, -0.8483], [0.6524, -0.7252], [-0.4785, 0.9167], [-0.5932, 0.822]];
const klem = (v: number) => Math.min(1, Math.max(0, v)), zacht = (v: number) => { const k = klem(v); return k * k * k * (k * (k * 6 - 15) + 10); };

export default function LadenBoven({ deel, klaar, waar }: { deel: number; klaar: boolean; waar?: () => P[] | null }) {
  const doek = useRef<HTMLCanvasElement>(null), stand = useRef({ deel, klaar, waar }); stand.current = { deel, klaar, waar };
  useEffect(() => {
    const c = doek.current!, g = c.getContext("2d")!, rustig = matchMedia("(prefers-reduced-motion: reduce)").matches; let raf = 0, vol = 0, los = -1, begin = -1, vorig = 0;
    const teken = (nu: number) => {
      if (begin < 0) begin = vorig = nu; const t = rustig ? 9 : (nu - begin) / 1000, dt = Math.min(0.1, (nu - vorig) / 1000); vorig = nu;
      const s = stand.current, B = c.clientWidth, H = c.clientHeight, d = Math.min(2, devicePixelRatio || 1); if (s.klaar && los < 0) los = nu; const k = los < 0 ? 0 : (nu - los) / 1000;
      vol += ((s.klaar ? 1 : s.deel) - vol) * (1 - Math.exp(-dt * (s.klaar ? 9 : 4))); if (s.klaar && vol > 0.995) vol = 1;
      if (c.width !== Math.round(B * d) || c.height !== Math.round(H * d)) { c.width = Math.round(B * d); c.height = Math.round(H * d); }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, B, H); if (k > 3.6) return;
      const staand = B < H, stijl = getComputedStyle(c), inkt = stijl.color, hendel = stijl.outlineColor, in_ = klem(t / 1.1), veer = 1 + 0.34 * Math.exp(-in_ * 5) * -Math.cos(in_ * 7.5) * (in_ < 1 ? 1 : 0);
      const R = (staand ? B * 0.74 : H * 0.56) / 2 * veer, cx = B / 2, cy = H * (staand && !s.waar ? 0.475 : 0.5), f = zacht((k - 0.35) / 1.15), doel = f > 0 && s.waar ? s.waar() : null;
      // projectie: van plat naar de hoeken in het echte beeld
      const plat: P[] = [[cx - RAND * R, cy - RAND * R], [cx + RAND * R, cy - RAND * R], [cx + RAND * R, cy + RAND * R], [cx - RAND * R, cy + RAND * R]], [a, b, q, e] = plat.map((p, i) => (doel ? [p[0] + (doel[i][0] - p[0]) * f, p[1] + (doel[i][1] - p[1]) * f] : p)) as P[];
      const x1 = b[0] - q[0], x2 = e[0] - q[0], y1 = b[1] - q[1], y2 = e[1] - q[1], x3 = a[0] - b[0] + q[0] - e[0], y3 = a[1] - b[1] + q[1] - e[1], n = x1 * y2 - x2 * y1, u = (x3 * y2 - x2 * y3) / n, v = (x1 * y3 - x3 * y1) / n;
      const op = (x: number, y: number): P => { const X = (x / RAND + 1) / 2, Y = (y / RAND + 1) / 2, w = u * X + v * Y + 1; return [((b[0] - a[0] + u * b[0]) * X + (e[0] - a[0] + v * e[0]) * Y + a[0]) / w, ((b[1] - a[1] + u * b[1]) * X + (e[1] - a[1] + v * e[1]) * Y + a[1]) / w]; };
      const pad = (l: P[]) => { g.beginPath(); l.forEach(([x, y], i) => { const [X, Y] = op(x, y); if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); }, boog = (r: number, van = 0, tot = 1): P[] => Array.from({ length: 73 }, (_, i) => { const h = (van + ((tot - van) * i) / 72) * Math.PI * 2 - Math.PI / 2; return [Math.cos(h) * r, Math.sin(h) * r]; });
      const uit = 1 - zacht((k - 2.35) / 0.95), er = klem(t / 0.6) * uit, land = s.waar ? f : 0, r2 = BINNEN + (KOM - BINNEN) * land, hk = 0.5523;
      g.lineCap = "round"; g.strokeStyle = g.fillStyle = inkt;
      g.globalAlpha = er * 0.28 * (1 - zacht((k - 0.6) / 0.8)); g.lineWidth = 1; g.setLineDash([4, 6]); for (const m of [-1, 1]) { pad([[m, -2.5], [m, 2.5]]); g.stroke(); pad([[-2.5, m], [2.5, m]]); g.stroke(); }
      if (vol > 0.002) { g.globalAlpha = er * 0.17 * (1 - zacht((k - 0.5) / 0.9)); pad([...boog(1, 0, vol), ...boog(r2, 0, vol).reverse()]); g.closePath(); g.fill(); }
      g.globalAlpha = er; g.lineWidth = 1.5; g.setLineDash([2.5, 4]); for (const r of [1, r2]) { pad(boog(r)); g.stroke(); }
      const [tl, tr, or, ol] = STREEP.map((p, i): P => [p[0] + (MUUR[i][0] - p[0]) * land, p[1] + (MUUR[i][1] - p[1]) * land]); for (const l of [[tl, ol], [tr, or]]) { pad(l); g.stroke(); }
      g.setLineDash([]); g.strokeStyle = g.fillStyle = hendel; g.lineWidth = 1.6; for (const l of [[tl, tr], [ol, or]]) { pad(l); g.stroke(); for (const p of l) { const [X, Y] = op(...p); g.fillRect(X - 2.6, Y - 2.6, 5.2, 5.2); } }
      for (const [r, m] of [[1, 3.4], [r2, 2.6]]) for (let i = 0; i < 4; i++) { const co = [1, 0, -1, 0][i], si = [0, 1, 0, -1][i], z = (x: number, y: number): P => [x * co - y * si, x * si + y * co]; pad([z(-r * hk, -r), z(r * hk, -r)]); g.stroke(); const [x, y] = op(...z(0, -r)); g.fillRect(x - m, y - m, m * 2, m * 2); for (const w of [-1, 1]) { const [X, Y] = op(...z(w * r * hk, -r)); g.beginPath(); g.arc(X, Y, m * 0.95, 0, 7); g.fill(); } }
      raf = requestAnimationFrame(teken);
    };
    raf = requestAnimationFrame(teken); return () => cancelAnimationFrame(raf);
  }, []);
  const d = klaar ? 1 : deel;
  return (
    <div className="laadb" data-klaar={klaar} role="progressbar" aria-label="De tuin wordt geladen" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(d * 100)}>
      <div className="laadvlak" />
      <canvas ref={doek} aria-hidden="true" />
      <p>{KLUS[Math.min(4, Math.floor(d * 5))]} <span>{Math.round(d * 100)}%</span></p>
      <button type="button" className="volscherm" onClick={() => document.documentElement.requestFullscreen?.().catch(() => {})}>Komt het best tot zijn recht op <b>volledig scherm</b></button>
    </div>
  );
}
