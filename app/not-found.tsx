import type { Metadata } from "next";
import Kaal from "@/components/Kaal";
import Pagina, { Kop } from "@/components/Pagina";

export const metadata: Metadata = { title: "Hier groeit nog niets · GRØNN", description: "Deze pagina bestaat niet (meer)." };
export default function NietGevonden() {
  return (
    <Pagina soort="kaal">
      <section className="kaalvlak"><div><Kop als="h1">Hier groeit nog niets.</Kop><p>Deze pagina bestaat niet, of niet meer. Laat er zelf iets groeien, of loop terug.</p><nav aria-label="Terug"><a className="knop" href="/">Naar het begin</a><a className="lijnknop" href="/werk">Projecten</a><a className="lijnknop" href="/kennismaken">Kennismaken</a></nav></div><Kaal /></section>
    </Pagina>
  );
}
