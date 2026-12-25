/** Laadscherm: een kiem die meegroeit met wat er al binnen is. Het woord wandelt van GRØNN via het Limburgse greun naar groen en green. */
const WOORD = ["GRØNN", "GREUN", "GROEN", "GREEN"];
const KLUS = ["Gat in de grond graven", "Wormen terugleggen", "Egel wakker maken", "Kikker overhalen", "Schoenen uitkloppen"];
export default function Laden({ deel, klaar }: { deel: number; klaar: boolean }) {
  const d = klaar ? 1 : deel, stap = (van: number, tot: number) => Math.min(1, Math.max(0, (d - van) / (tot - van)));
  return (
    <div className="laad" data-klaar={klaar} role="progressbar" aria-label="De tuin wordt geladen" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(d * 100)}>
      <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="hulp" d="M20 142H180M100 20V190" />
        <path pathLength={1} style={{ strokeDashoffset: 1 - stap(0, 0.2) }} d="M34 142c18-3 40 2 66 0s46 3 66-1" />
        <path pathLength={1} style={{ strokeDashoffset: 1 - stap(0.05, 0.45) }} d="M100 142c-1 12 3 20 0 30M100 152c-7 5-11 9-17 11M101 158c6 4 11 5 16 11" />
        <path pathLength={1} style={{ strokeDashoffset: 1 - stap(0.15, 0.65) }} d="M100 142c-3-22 4-42 0-72" />
        <path pathLength={1} style={{ strokeDashoffset: 1 - stap(0.5, 0.85) }} d="M100 98c-10-20-26-25-43-23 5 18 21 27 43 23zM100 98c-14-10-24-15-34-18" />
        <path pathLength={1} style={{ strokeDashoffset: 1 - stap(0.62, 1) }} d="M101 82c6-22 22-31 42-31-1 20-17 34-42 31zM101 82c10-13 20-20 31-25" />
      </svg>
      <b>{WOORD[Math.min(3, Math.floor(d * 4))]}</b>
      <p>{KLUS[Math.min(4, Math.floor(d * 5))]} <span>{Math.round(d * 100)}%</span></p>
    </div>
  );
}
