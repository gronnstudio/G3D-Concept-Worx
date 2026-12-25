"use client";
import { useEffect, useRef } from "react";

type P = [number, number];
/** Vervorming die een vierkant van maat w op vier willekeurige hoeken legt. */
const leg = (w: number, [a, b, c, d]: P[]) => {
  const x1 = b[0] - c[0], x2 = d[0] - c[0], y1 = b[1] - c[1], y2 = d[1] - c[1], x3 = a[0] - b[0] + c[0] - d[0], y3 = a[1] - b[1] + c[1] - d[1], n = x1 * y2 - x2 * y1, g = (x3 * y2 - x2 * y3) / n, h = (x1 * y3 - x3 * y1) / n;
  return `matrix3d(${[(b[0] - a[0] + g * b[0]) / w, (b[1] - a[1] + g * b[1]) / w, 0, g / w, (d[0] - a[0] + h * d[0]) / w, (d[1] - a[1] + h * d[1]) / w, 0, h / w, 0, 0, 1, 0, a[0], a[1], 0, 1].map((v) => v.toFixed(8)).join(",")})`;
};

/** Laadscherm naar oryzo.ai: een effen vlak in de kleur van de snijmat, met de Ø als constructietekening. De ring vult zich als een taartpunt; daarna blijkt de Ø de tuin te zijn. */
const KLUS = ["Gat in de grond graven", "Wormen terugleggen", "Egel wakker maken", "Kikker overhalen", "Schoenen uitkloppen"];
const Hendels = ({ r, n }: { r: number; n: number }) => {
  const g = r * 0.5523;
  return <g className="hendel">{[0, 90, 180, 270].map((h) => <g key={h} transform={`rotate(${h})`}><path d={`M${-g} ${-r}H${g}`} /><rect x={-n} y={-r - n} width={n * 2} height={n * 2} /><circle cx={-g} cy={-r} r={n * 0.85} /><circle cx={g} cy={-r} r={n * 0.85} /></g>)}</g>;
};
export default function LadenBoven({ deel, klaar, waar }: { deel: number; klaar: boolean; waar?: () => P[] | null }) {
  const ring = useRef<HTMLDivElement>(null);
  // de tekening kantelt en komt precies op de tekening op tafel te liggen
  useEffect(() => {
    if (!klaar || !waar) return; let raf = 0; const t0 = performance.now(), el = ring.current!;
    const kantel = () => {
      const t = (performance.now() - t0) / 1000, k = Math.min(1, Math.max(0, (t - 0.3) / 1.15)), f = k * k * k * (k * (k * 6 - 15) + 10), doel = waar(), w = el.offsetWidth, x = el.offsetLeft, y = el.offsetTop;
      if (doel && w) { const vlak: P[] = [[0, 0], [w, 0], [w, w], [0, w]]; el.style.transform = leg(w, vlak.map(([a, b], i) => [a + (doel[i][0] - x - a) * f, b + (doel[i][1] - y - b) * f])); }
      if (t < 4) raf = requestAnimationFrame(kantel);
    };
    kantel(); return () => cancelAnimationFrame(raf);
  }, [klaar]); // eslint-disable-line react-hooks/exhaustive-deps
  const d = klaar ? 1 : deel;
  return (
    <div className="laadb" data-klaar={klaar} role="progressbar" aria-label="De tuin wordt geladen" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(d * 100)}>
      <div className="laadvlak" />
      <div className="laadring" ref={ring} aria-hidden="true"><div>
      <svg viewBox="-260 -260 520 520" fill="none">
        <g className="hulplijn">{[-100, 100].map((q) => <path key={q} d={`M${q} -250V250M-250 ${q}H250`} />)}</g>
        <circle className="taart" r="76" pathLength={1} strokeWidth="48" transform="rotate(-90)" style={{ strokeDashoffset: 1 - d }} />
        <g className="buiten"><circle className="stippel" r="100" /><Hendels r={100} n={2.6} /></g>
        <g className="streep" transform="rotate(-55)"><path className="stippel" d="M-132 -13H132M-132 13H132" /><path d="M-132 -13V13M132 -13V13" /></g>
      </svg>
      <svg className="binnen" viewBox="-260 -260 520 520" fill="none"><circle className="stippel" r="52" /><Hendels r={52} n={2} /></svg>
      </div></div>
      <p>{KLUS[Math.min(4, Math.floor(d * 5))]} <span>{Math.round(d * 100)}%</span></p>
    </div>
  );
}
