import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import Pagina, { Beeld, Kop, Oproep } from "@/components/Pagina";
import Schijf from "@/components/Schijf";
import { PROJECTEN } from "@/lib/projecten";

type P = { params: Promise<{ project: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => PROJECTEN.map((p) => ({ project: p.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const s = (await params).project, p = PROJECTEN.find((x) => x.slug === s); return p ? { title: `${p.naam} · GRØNN`, description: p.omschrijving } : {}; }

export default async function Project({ params }: P) {
  const s = (await params).project, i = PROJECTEN.findIndex((x) => x.slug === s), p = PROJECTEN[i]; if (!p) notFound(); const na = PROJECTEN[(i + 1) % PROJECTEN.length];
  return (
    <Pagina soort="project">
      <header className="held">
        <div className="heldfoto" style={{ viewTransitionName: `foto-${p.slug}` }}><Image src={p.hoofd.src} alt={p.hoofd.alt} fill sizes="100vw" preload style={{ objectFit: "cover", objectPosition: p.brandpunt }} /></div>
        <Kop als="h1">{p.titel}</Kop><p className="heldonder">{p.onder}</p>
        <div className="heldkaart"><b>{p.soort} in {p.plaats}</b><i /><span>{p.wanneer}<br />{p.status}</span></div>
      </header>
      <section className="vel intro2">{p.intro.map((t) => <p key={t.slice(0, 30)}>{t}</p>)}</section>
      <section className="vel cijfers" aria-label="In cijfers">
        <ul className="groot">{p.groot.map(([a, b, c]) => <li key={c} data-komt="beeld"><strong>{a}<small>{b}</small></strong><span>{c}</span></li>)}</ul>
        <dl>{p.feiten.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>{p.noot && <p className="noot">{p.noot}</p>}
      </section>
      <section className="stappen2"><Kop>{p.stapkop}</Kop>
        <ol>{p.stappen.map((t) => <li key={t.wat} data-foto={!!t.foto}><div>{t.wanneer && <time>{t.wanneer}</time>}<h3>{t.wat}</h3>{t.uitleg && <p>{t.uitleg}</p>}</div>{t.foto && <Beeld foto={t.foto} sizes="(min-width:900px) 46vw, 92vw" />}</li>)}</ol>
      </section>
      <section className="rol" aria-label="Foto's" tabIndex={0}>{p.clips.map((v) => <video key={v.src} src={v.src} poster={v.poster} width={v.width} height={v.height} muted loop playsInline autoPlay preload="none" aria-label={v.beschrijving.nl} />)}{p.reeks.map((f) => <Image key={f.src} src={f.src} alt={f.alt} width={f.width} height={f.height} sizes="(min-width:900px) 40vw, 80vw" />)}</section>
      {p.blokken.length > 0 && <section className="vel verhaal">{p.blokken.map((b, k) => p.blokken.length > 1 ? <details key={b.kop} name="verhaal" open={k === 0}><summary>{b.kop}</summary><div>{b.alineas.map((a) => <p key={a.slice(0, 40)}>{a}</p>)}</div></details> : <div className="los" key={b.kop}><div><Kop>{`${b.kop}.`}</Kop>{b.alineas.map((a) => <p key={a.slice(0, 40)}>{a}</p>)}</div>{b.foto && <Beeld foto={b.foto} sizes="(min-width:900px) 50vw, 92vw" />}</div>)}</section>}
      {p.citaat && <blockquote className="citaat"><p>{p.citaat.tekst}</p><cite>{p.citaat.bron}</cite></blockquote>}
      <Oproep kop={p.slot.kop} alineas={p.slot.alineas} knop={p.knop} bericht={`Hoi Nick, ik zag ${p.naam} op je site en ik heb een vraag over ${p.vraag}.`} />
      <a className="volgende" href={`/werk/${na.slug}`}><Schijf src={na.hoofd.src} alt="" focus={na.brandpunt} naam={`foto-${na.slug}`} /><div><span>Volgend project</span><strong>{na.naam}</strong></div></a>
    </Pagina>
  );
}
