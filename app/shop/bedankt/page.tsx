import type { Metadata } from "next";
import { Achterkant, Voorkant } from "@/components/BonKaart";
import Pagina, { app, Kop } from "@/components/Pagina";
import Print from "@/components/Print";
import { bonNummer, haal, isProef } from "@/lib/betalen";
import SHOP from "@/lib/live/shop.json";

export const metadata: Metadata = { title: "Je bestelling · GRØNN", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
/** Hierheen stuurt Mollie de koper terug. De stand vragen we zelf op bij Mollie; bij een cadeaubon ís deze pagina de bon. */
export default async function Bedankt({ searchParams }: { searchParams: Promise<{ b?: string | string[] }> }) {
  const q = (await searchParams).b, b = typeof q === "string" ? await haal(q) : null, m = b?.metadata, betaald = b?.status === "paid", bezig = !!b && ["open", "pending", "authorized"].includes(b.status), wie = m?.naam.split(" ")[0];
  const [kop, zin] = !b || !m ? ["Deze bestelling ken ik niet.", "Klopt de link wel? Heb je betaald en zie je dit toch, app mij dan even."] : betaald ? (m.soort === "bon" ? ["Je bon is klaar.", `Dank je wel, ${wie}. Print hem, bewaar hem als pdf of stuur de link van deze pagina door naar ${m.voor}.`] : ["Dank je wel.", `${wie}, je betaling is binnen. ${m.hoe === "opgestuurd" ? "Ik stuur je de planten met het plan zodra ze de grond in kunnen, en app je vooraf." : "Ik neem contact op om een plantdag af te spreken."}`]) : bezig ? ["Nog heel even.", "Je betaling wordt verwerkt. Ververs deze pagina over een minuut."] : ["Niet gelukt.", "De betaling is afgebroken of niet gelukt. Er is niets afgeschreven."];
  const tot = b ? new Date(new Date(b.createdAt).setFullYear(new Date(b.createdAt).getFullYear() + SHOP.bonJaren)).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" }) : "";
  return (
    <Pagina soort="bedankt">
      <header className="top"><Kop als="h1">{kop}</Kop><p>{zin}</p></header>
      {isProef() && b && <p className="proefbalk">Proefbestelling. Er is niets afgeschreven en deze bon is niet geldig.</p>}
      {betaald && m?.soort === "bon" && <section className="bonvlak klaarbon"><div className="bonnen"><div className="bonmaat"><div className="bonlos"><Voorkant bedrag={m.bedrag} voor={m.voor} /></div></div><div className="bonmaat"><div className="bonlos"><Achterkant voor={m.voor} van={m.van} boodschap={m.boodschap} nummer={bonNummer(b!)} /></div></div></div>
        <div className="bonuitleg"><p>Bonnummer <b>{bonNummer(b!)}</b>, geldig tot en met {tot}.</p>{m.adres && <p>De kaart in het doosje gaat naar {m.adres}.</p>}<Print /></div></section>}
      {betaald && m?.soort === "border" && <section className="vel cijfers colofon"><dl>{[["Pakket", m.pakket], ["Maat", `${m.maat} m²`], ["Hoe", m.hoe === "opgestuurd" ? "Opgestuurd" : "Aangeplant"], ["Betaald", `€ ${Number(b!.amount.value).toLocaleString("nl-NL")}`], ["Adres", m.adres]].map(([a, c]) => <div key={a}><dt>{a}</dt><dd>{c}</dd></div>)}</dl></section>}
      <section className="oproep nabestel"><div>{!betaald && !bezig && <a className="knop" href={m?.soort === "border" ? "/shop" : "/shop/cadeaubon"}>Opnieuw proberen</a>}<a className={betaald || bezig ? "knop" : "lijnknop"} href={app(`Hoi Nick, ik heb een vraag over mijn bestelling${b ? ` (${b.id})` : ""}.`)} target="_blank" rel="noopener">App mij</a><a className="lijnknop" href="/">Naar het begin</a></div></section>
    </Pagina>
  );
}
