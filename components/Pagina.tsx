import Image from "next/image";
import type { ReactNode } from "react";
import type { Foto } from "@/lib/live/vijverrenovatie";
import Beginscherm from "./Beginscherm";
import Cursor from "./Cursor";
import Dock from "./Dock";
import Komt from "./Komt";
import Kopieer from "./Kopieer";
import Lichtbak from "./Lichtbak";
import Schuif from "./Schuif";
import { PullToRefresh } from "./Vernieuw";

/** De schil van elke gewone pagina: woordmerk, dock, inhoud en voet. */
export default function Pagina({ children, soort }: { children: ReactNode; soort: string }) {
  return (
    <div className="blad" data-soort={soort}>
      <a className="bladmerk" href="/" aria-label="GRØNN, naar het begin"><img src="/brand/woordmerk-primair.svg" alt="" width={156} height={33} /></a>
      <main>{children}</main>
      <footer className="voet">
        <p>GRØNN Studio. Vijvers en natuurlijke tuinen in Stein en omgeving.</p>
        <nav aria-label="Voet"><a href="/werk">Projecten</a><a href="/over">Studio</a><a href="/prijzen">Prijzen</a><a href="/journaal">Journaal</a><a href="/shop">Shop</a><a href="/vragen">Vragen</a><a href="/kennismaken">Kennismaken</a><a href="/vijvers/aanleggen">Vijver aanleggen</a><a href="/vijvers/renoveren-en-onderhoud">Vijver renoveren</a><a href="/vijvers/waterval-en-beekloop">Waterval en beekloop</a><a href="/tuinen/materialen">Materialen</a><a href="/voorwaarden">Voorwaarden</a><a href="/herroeping">Bedenktijd</a><a href="/privacy">Privacy</a><a href="/colofon">Colofon</a></nav>
        <address>Stein, Limburg<br /><a href="tel:+31618118014">06 181 180 14</a><br /><a href="mailto:hello@gronn.studio">hello@gronn.studio</a></address>
        <Kopieer />
        <img src="/brand/woordmerk-primair.svg" alt="GRØNN" width={784} height={167} loading="lazy" />
      </footer>
      <Komt /><Lichtbak /><Dock /><Schuif /><Cursor /><Beginscherm /><PullToRefresh />
    </div>
  );
}

/** Kop met alleen op het eind een oranje punt. */
export const Kop = ({ als: T = "h2", children, id }: { als?: "h1" | "h2" | "h3"; children: string; id?: string }) => { const punt = children.endsWith("."); return <T id={id} data-komt="kop">{punt ? children.slice(0, -1) : children}{punt && <b className="punt">.</b>}</T>; };

/** Een foto die groot opent in de lichtbak. */
export const Groot = ({ foto, sizes, gauw }: { foto: Foto; sizes: string; gauw?: boolean }) => <button type="button" className="vergroot" data-lb={foto.src} data-bij={foto.bijschrift} data-w={foto.width} data-h={foto.height} aria-label={`Vergroot: ${foto.alt}`}><Image src={foto.src} alt={foto.alt} width={foto.width} height={foto.height} sizes={sizes} preload={gauw} /></button>;

export const Beeld = ({ foto, sizes, gauw }: { foto: Foto; sizes: string; gauw?: boolean }) => (
  <figure className="beeld" data-komt="beeld"><div><Groot foto={foto} sizes={sizes} gauw={gauw} /></div>{foto.bijschrift && <figcaption>{foto.bijschrift}</figcaption>}</figure>
);

export const app = (tekst: string) => `https://wa.me/31618118014?text=${encodeURIComponent(tekst)}`;
export const Oproep = ({ kop, alineas, knop, bericht }: { kop: string; alineas: string[]; knop: string; bericht: string }) => (
  <section className="oproep"><Kop>{kop.endsWith(".") ? kop : `${kop}.`}</Kop><div>{alineas.map((a) => <p key={a.slice(0, 30)}>{a}</p>)}<a className="knop" href={app(bericht)} target="_blank" rel="noopener">{knop}</a><a className="lijnknop" href="/kennismaken">Liever een formulier</a></div></section>
);
