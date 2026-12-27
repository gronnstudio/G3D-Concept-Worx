import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Bestel from "@/components/Bestel";
import Bubbel from "@/components/Bubbel";
import Pagina, { Kop } from "@/components/Pagina";
import SHOP from "@/lib/live/shop.json";
import { betaalAan } from "@/lib/betalen";
import { meta } from "@/lib/site";

type P = { params: Promise<{ pakket: string }> };
type Waar = { slug: string; naam: string; zin: string; src: string; alt: string; sfeer: boolean; tags?: string[]; planten?: { naam: string; lat: string; aantal: number }[] };
const WAREN: Waar[] = [
  ...SHOP.borders.map((b) => ({ ...b, src: `/borderpakketten/${b.slug}.jpg`, sfeer: true })), ...SHOP.bodem.map((b) => ({ ...b, src: `/borderpakketten/${b.slug}.jpg`, sfeer: true })),
  { slug: "op-maat", naam: "Border op maat", zin: "Ik kom kijken naar het licht, de grond en de plek, en stel daar een border voor samen. Vanaf € 30 per m² als je zelf plant.", src: "/projecten/vijverrenovatie/F09-1.jpg", alt: "Een hand zet een jong plantje in een mand met grind.", sfeer: false },
];
export const dynamicParams = false;
export const generateStaticParams = () => WAREN.map((w) => ({ pakket: w.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const s = (await params).pakket, w = WAREN.find((x) => x.slug === s); return w ? meta(`/shop/${w.slug}`, w.naam, w.zin, w) : {}; }
export default async function Pakket({ params }: P) {
  const s = (await params).pakket, w = WAREN.find((x) => x.slug === s); if (!w) notFound(); const border = !!w.planten;
  return (
    <Pagina soort="pakket">
      <header className="top metschijf"><div><Kop als="h1">{`${w.naam}.`}</Kop><p>{w.zin}</p>{w.tags && <ul className="tags">{w.tags.map((t) => <li key={t}>{t}</li>)}</ul>}</div><div><Bubbel src={w.src} alt={w.alt} gauw />{w.sfeer && <p className="sfeer">Sfeerbeeld</p>}</div></header>
      {border && <section className="vel plantplan"><div className="plan"><Kop>Zo staat hij in de grond.</Kop><figure><img src={`/borderpakketten/plan-${w.slug}.svg`} alt={`Beplantingsplan van de ${w.naam.toLowerCase()} van boven gezien.`} /><figcaption>Van boven, 5 m²</figcaption></figure><figure><img src={`/borderpakketten/doorsnede-${w.slug}.svg`} alt={`De ${w.naam.toLowerCase()} van opzij, met de hoogte van de planten.`} /><figcaption>Van opzij</figcaption></figure></div>
        <div><Kop als="h3">In het pakket van 5 m²</Kop><dl>{w.planten!.map((p) => <div key={p.lat}><dt>{p.naam}<small>{p.lat}</small></dt><dd>{p.aantal}</dd></div>)}</dl></div></section>}
      <section className="formvlak bestelvlak" id="bestel"><Kop>{border ? "Zet hem in je tuin." : "Vraag hem aan."}</Kop><Bestel naam={border ? `de ${w.naam.toLowerCase()}` : w.naam.toLowerCase()} vast={border} slug={w.slug} betalen={border && betaalAan()} /></section>
    </Pagina>
  );
}
