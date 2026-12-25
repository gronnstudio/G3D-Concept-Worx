/** Laadscherm naar oryzo.ai: een effen vlak in de kleur van de snijmat, met de Ø als constructietekening. De ring vult zich als een taartpunt; daarna blijkt de Ø de tuin te zijn. */
const KLUS = ["Gat in de grond graven", "Wormen terugleggen", "Egel wakker maken", "Kikker overhalen", "Schoenen uitkloppen"];
const Hendels = ({ r, n }: { r: number; n: number }) => {
  const g = r * 0.5523;
  return <g className="hendel">{[0, 90, 180, 270].map((h) => <g key={h} transform={`rotate(${h})`}><path d={`M${-g} ${-r}H${g}`} /><rect x={-n} y={-r - n} width={n * 2} height={n * 2} /><circle cx={-g} cy={-r} r={n * 0.85} /><circle cx={g} cy={-r} r={n * 0.85} /></g>)}</g>;
};
export default function LadenBoven({ deel, klaar }: { deel: number; klaar: boolean }) {
  const d = klaar ? 1 : deel;
  return (
    <div className="laadb" data-klaar={klaar} role="progressbar" aria-label="De tuin wordt geladen" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(d * 100)}>
      <div className="laadvlak" />
      <div className="laadring" aria-hidden="true">
      <svg viewBox="-260 -260 520 520" fill="none">
        <g className="hulplijn">{[-100, 100].map((q) => <path key={q} d={`M${q} -250V250M-250 ${q}H250`} />)}</g>
        <circle className="taart" r="76" pathLength={1} strokeWidth="48" transform="rotate(-90)" style={{ strokeDashoffset: 1 - d }} />
        <g className="buiten"><circle className="stippel" r="100" /><Hendels r={100} n={2.6} /></g>
        <g className="streep" transform="rotate(-55)"><path className="stippel" d="M-132 -13H132M-132 13H132" /><path d="M-132 -13V13M132 -13V13" /></g>
      </svg>
      <svg className="binnen" viewBox="-260 -260 520 520" fill="none"><circle className="stippel" r="52" /><Hendels r={52} n={2} /></svg>
      </div>
      <p>{KLUS[Math.min(4, Math.floor(d * 5))]} <span>{Math.round(d * 100)}%</span></p>
    </div>
  );
}
