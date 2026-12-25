import JUR from "@/lib/live/juridisch.json";
import Pagina, { Kop } from "./Pagina";

const Alinea = ({ t }: { t: string }) => t.startsWith("· ") ? <p className="streep">{t.slice(2)}</p> : <p>{t}</p>;
/** Voorwaarden, privacy en bedenktijd: letterlijk de vastgestelde teksten, met een inhoud die meeloopt. */
export default function Juridisch({ welk, kop, zin }: { welk: keyof typeof JUR; kop: string; zin: string }) {
  const d = JUR[welk];
  return (
    <Pagina soort="juridisch">
      <header className="top"><Kop als="h1">{kop}</Kop><p>{zin}</p></header>
      <section className="vel juridisch"><nav aria-label="Inhoud"><b>Inhoud</b><ol>{d.sections.map((s, i) => <li key={s.heading}><a href={`#a${i + 1}`}>{s.heading}</a></li>)}</ol><p>Bijgewerkt op {new Date(`${d.updated}T12:00`).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" })}</p></nav>
        <div><p className="aanhef">{d.intro}</p>{d.sections.map((s, i) => <section key={s.heading} id={`a${i + 1}`}><h2><span>{i + 1}</span>{s.heading}</h2>{s.body.map((t) => <Alinea key={t.slice(0, 60)} t={t} />)}</section>)}</div></section>
    </Pagina>
  );
}
