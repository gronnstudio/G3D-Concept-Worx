import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Pagina, { app, Beeld, Groot, Kop } from "@/components/Pagina";
import Bubbel from "@/components/Bubbel";
import { STUKKEN } from "@/lib/journaal";
import { artikel, meta } from "@/lib/site";
import Weetje from "@/components/Weetje";

type P = { params: Promise<{ slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => STUKKEN.map((s) => ({ slug: s.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const g = (await params).slug, s = STUKKEN.find((x) => x.slug === g); return s ? meta(`/journaal/${s.slug}`, s.titel, s.beschrijving, s.beeld) : {}; }
/** Een bron eindigt vaak op een adres; dat wordt een link. */
const Bron = ({ t }: { t: string }) => { const i = t.search(/https?:\/\//); return i < 0 ? t : <>{t.slice(0, i)}<a href={t.slice(i)} target="_blank" rel="noopener">{new URL(t.slice(i)).hostname.replace("www.", "")}</a></>; };

export default async function Stuk({ params }: P) {
  const g = (await params).slug, i = STUKKEN.findIndex((x) => x.slug === g), s = STUKKEN[i]; if (!s) notFound(); const na = STUKKEN[(i + 1) % STUKKEN.length];
  return (
    <Pagina soort="stuk"><Weetje data={artikel(s)} />
      <article>
        <header className="top stukkop" data-foto={!!s.beeld}><div><p className="stukinfo"><time dateTime={s.datum}>{s.datumTekst}</time><span>{s.leestijd} minuten lezen</span></p><Kop als="h1">{s.titel}</Kop><p>{s.beschrijving}</p></div>{s.beeld && <div className="stukfoto"><Groot foto={s.beeld} sizes="(min-width:900px) 42vw, 92vw" gauw /></div>}</header>
        <div className="vel stuktekst">
          <div>{s.blokken.map((b, k) => b.soort === "kop" ? <h2 key={k}>{b.tekst}</h2> : b.soort === "alinea" ? <p key={k}>{b.tekst}</p> : b.soort === "lijst" ? <ul key={k}>{b.regels.map((r) => <li key={r}>{r}</li>)}</ul> : b.foto.src === s.beeld?.src ? null : <Beeld key={k} foto={b.foto} sizes="(min-width:900px) 50vw, 92vw" />)}
            {!!s.bronnen?.length && <details className="bronnen"><summary>Bronnen</summary><ul>{s.bronnen.map((t) => <li key={t}><Bron t={t} /></li>)}</ul></details>}</div>
          <aside><strong>Nick Peters</strong><span>Hovenier, GRØNN Studio</span><a className="knop" href={app(`Hoi Nick, ik las "${s.titel}" en heb een vraag. Ik stuur er een foto bij.`)} target="_blank" rel="noopener">Stuur een foto</a></aside>
        </div>
      </article>
      <a className="volgende" href={`/journaal/${na.slug}`}><Bubbel src={na.kaart.src} alt="" /><div><span>Lees verder</span><strong>{na.titel}</strong></div></a>
    </Pagina>
  );
}
