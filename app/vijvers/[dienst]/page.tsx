import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Bubbel from "@/components/Bubbel";
import Lagen from "@/components/Lagen";
import Pagina, { Groot, Kop, Oproep } from "@/components/Pagina";
import { BEELD, VIJVERS } from "@/lib/vijvers";
import { dienst as wat, meta, vragenlijst } from "@/lib/site";
import Weetje from "@/components/Weetje";

type P = { params: Promise<{ dienst: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => VIJVERS.map((v) => ({ dienst: v.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const d = (await params).dienst, v = VIJVERS.find((x) => x.slug === d); return v ? meta(`/vijvers/${v.slug}`, v.seo, v.beschrijving, BEELD[v.slug].bol) : {}; }

export default async function Vijver({ params }: P) {
  const d = (await params).dienst, i = VIJVERS.findIndex((x) => x.slug === d), v = VIJVERS[i]; if (!v) notFound(); const na = VIJVERS[(i + 1) % VIJVERS.length], b = BEELD[v.slug], nb = BEELD[na.slug];
  return (
    <Pagina soort="vijver"><Weetje data={wat(`/vijvers/${v.slug}`, v.seo, v.beschrijving)} /><Weetje data={vragenlijst(v.vragen)} />
      <header className="top metschijf"><div><Kop als="h1">{v.titel}</Kop><p>{v.zin}</p></div><figure className="bolfiguur"><Bubbel src={b.bol.src} alt={b.bol.alt} focus={b.focus} naam={`vijver-${v.slug}`} gauw />{b.sfeer && <figcaption>Sfeerbeeld</figcaption>}</figure></header>
      <section className="vel intro2">{v.tekst.map((t) => <p key={t.slice(0, 30)}>{t}</p>)}</section>
      <section className="lagenvlak"><Kop>{b.lagen}</Kop><Lagen regels={v.lijst} /></section>
      <section className="reeks"><p>Uit de vijverrenovatie in Elsloo.</p><div className="rol" aria-label="Foto's" tabIndex={0}>{b.reeks.map((f) => <Groot key={f.src} foto={f} sizes="(min-width:900px) 60vw, 80vw" />)}</div></section>
      <section className="vel verhaal vraaglijst"><Kop>Wat mensen vragen.</Kop>{v.vragen.map(([q, a], k) => <details key={q} name="vraag" open={k === 0}><summary>{q}</summary><div><p>{a}</p></div></details>)}
        <div className="verderlezen"><dl>{v.feiten.map(([a, c]) => <div key={a}><dt>{a}</dt><dd>{c}</dd></div>)}</dl><nav aria-label="Verder lezen"><b>Verder lezen</b>{v.links.map(([h, n]) => <a key={h} href={h}>{n}</a>)}</nav></div>
      </section>
      <Oproep kop="Stuur een foto van de plek" alineas={["Dan zeg ik wat er kan en wat ik zou doen. Je krijgt een vaste prijs, voordat er iets gebeurt."]} knop="App een foto" bericht={`Hoi Nick, ik heb een vraag over ${v.naam.toLowerCase()}. Ik stuur er een foto bij.`} />
      <a className="volgende" href={`/vijvers/${na.slug}`}><Bubbel src={nb.bol.src} alt="" focus={nb.focus} naam={`vijver-${na.slug}`} /><div><span>Ook over vijvers</span><strong>{na.naam}</strong></div></a>
    </Pagina>
  );
}
