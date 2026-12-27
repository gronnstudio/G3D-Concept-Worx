import type { Metadata } from "next";
import Pagina, { Kop, Oproep } from "@/components/Pagina";
import VRAGEN from "@/lib/live/vragen.json";
import { meta, vragenlijst } from "@/lib/site";
import Weetje from "@/components/Weetje";

type Vraag = { id: string; vraag: string; alineas: string[]; lijst?: { kop?: string; tekst: string }[]; verder?: { href: string; label: string } };
export const metadata: Metadata = meta("/vragen", "Vragen", "Wat een vijver of tuin bij mij kost, waar ik werk, hoe lang het duurt en hoe je begint.");
export default function Vragen() {
  return (
    <Pagina soort="vragen"><Weetje data={vragenlijst((VRAGEN as Vraag[]).map((v) => [v.vraag, [...v.alineas, ...(v.lijst ?? []).map((r) => `${r.kop ? `${r.kop}: ` : ""}${r.tekst}`)].join(" ")]))} />
      <header className="top"><Kop als="h1">Vraag maar raak.</Kop><p>Wat het kost, waar ik werk, hoe lang het duurt en hoe je begint. Domme vragen bestaan niet, droge vijvers wel.</p></header>
      <section className="vel verhaal vraaglijst">{(VRAGEN as Vraag[]).map((v, i) => (
        <details key={v.id} id={v.id} name="vraag" open={i === 0}><summary>{v.vraag}</summary><div>{v.alineas.map((a) => <p key={a}>{a}</p>)}{v.lijst && <dl>{v.lijst.map((r) => <div key={r.tekst}><dt>{r.kop}</dt><dd>{r.tekst}</dd></div>)}</dl>}{v.verder && <a href={v.verder.href}>{v.verder.label}</a>}</div></details>
      ))}</section>
      <Oproep kop="Staat hij er niet bij?" alineas={["App me je vraag, liefst met een foto. Ik geef eerlijk antwoord, ook als dat 'nee' is."]} knop="App mij" bericht="Hoi Nick, ik heb een vraag die niet op je site staat." />
    </Pagina>
  );
}
