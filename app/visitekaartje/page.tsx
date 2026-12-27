import type { Metadata } from "next";
import Bubbel from "@/components/Bubbel";
import { Kop } from "@/components/Pagina";
import { ZAAK } from "@/lib/site";

const ZIN = "Vijvers en natuurlijke tuinen in Stein en omgeving.";
export const metadata: Metadata = { title: { absolute: `${ZAAK.wie} · ${ZAAK.naam}` }, description: `${ZIN} Tik om me in je contacten te zetten.`, alternates: { canonical: "/visitekaartje" }, robots: { index: false, follow: true }, openGraph: { type: "profile", locale: "nl_NL", siteName: ZAAK.naam, title: `${ZAAK.wie} · ${ZAAK.naam}`, description: `${ZIN} Tik om me in je contacten te zetten.`, images: [{ url: "/nick/contactfoto.jpg", width: 400, height: 400, alt: ZAAK.wie }] }, twitter: { card: "summary" } };
/** Het digitale kaartje: één link om na een kennismaking te sturen. */
export default function Visitekaartje() {
  return (
    <main className="blad kaartje" data-soort="visite">
      <img className="kaartmerk" src="/brand/woordmerk-primair.svg" alt="GRØNN" width={156} height={33} />
      <div className="kaartkop"><Bubbel src="/nick/contactfoto.jpg" alt="Nick Peters." gauw /><div><Kop als="h1">Nick Peters.</Kop><p>{ZIN}</p></div></div>
      <nav aria-label="Contact"><a className="knop" href="/contact.vcf">Zet me in je contacten</a><a className="lijnknop" href={ZAAK.whatsapp}>App {ZAAK.telTekst}</a><a className="lijnknop" href={`tel:${ZAAK.tel}`}>Bel mij</a><a className="lijnknop" href={`mailto:${ZAAK.mail}`}>{ZAAK.mail}</a></nav>
      <p className="kaartvoet"><a href="/">Naar de site</a><a href={ZAAK.instagram}>Instagram</a></p>
    </main>
  );
}
