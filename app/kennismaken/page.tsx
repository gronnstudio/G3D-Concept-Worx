import type { Metadata } from "next";
import Bubbel from "@/components/Bubbel";
import Kennis from "@/components/Kennis";
import Pagina, { app, Kop } from "@/components/Pagina";
import { meta } from "@/lib/site";

export const metadata: Metadata = meta("/kennismaken", "Kennismaken", "Een kennismaking is vrijblijvend; je hoort meestal binnen twee werkdagen iets.");
export default function Kennismaken() {
  return (
    <Pagina soort="kennis">
      <header className="top metschijf"><div><Kop als="h1">Vertel wat je buiten wilt.</Kop><p>Een kennismaking is vrijblijvend. Je hoort meestal binnen twee werkdagen iets, tenzij ik tot mijn middel in een vijver sta.</p></div><Bubbel src="/projecten/vijverrenovatie/F08-2.jpg" alt="Nick lacht naar de camera, gehurkt tussen de keien aan de rand van een vijver." focus="50% 0%" gauw /></header>
      <section className="vel formvlak"><Kennis /><aside><Kop als="h2">Liever direct.</Kop><a href={app("Hoi Nick, ik heb een vraag over mijn tuin.")} target="_blank" rel="noopener">App 06 181 180 14</a><a href="mailto:hello@gronn.studio">hello@gronn.studio</a><p>Appen werkt het best. Overdag heb ik vaak modder aan mijn handen.</p></aside></section>
    </Pagina>
  );
}
