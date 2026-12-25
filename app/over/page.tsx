import type { Metadata } from "next";
import Pagina, { Beeld, Kop, Oproep } from "@/components/Pagina";
import Bubbel from "@/components/Bubbel";
import { FOTOS, fotosVoor, type Foto } from "@/lib/live/vijverrenovatie";
import { OVER_MIJ, UITGANGSPUNTEN, WERKWIJZE } from "@/lib/live/teksten";

export const metadata: Metadata = { title: "Studio · GRØNN", description: OVER_MIJ[0].nl };
const TUIN: Foto = { src: "/studio/M01.jpg", width: 600, height: 800, alt: "Nick gehurkt in de moestuin, lachend, met een handvol pas gerooide aardappels.", bijschrift: "In de moestuin." };
export default function Over() {
  const beeld: Record<number, Foto> = { 2: fotosVoor("F11")[0], 3: TUIN, 5: fotosVoor("F08")[1] };
  return (
    <Pagina soort="over">
      <header className="top metschijf"><div><Kop als="h1">Van ontwerp tot uitvoering: één aanspreekpunt.</Kop><p>{OVER_MIJ[0].nl}</p></div><Bubbel src="/nick/portret-espresso.jpg" alt="Nick Peters met een espressokopje op een terras, kijkend in de camera." focus="50% 22%" gauw /></header>
      <section className="vel overmij">{OVER_MIJ.slice(1, -1).map((a, i) => <div key={i} data-foto={!!beeld[i + 1]}><p>{a.nl}</p>{beeld[i + 1] && <Beeld foto={beeld[i + 1]} sizes="(min-width:900px) 34vw, 92vw" />}</div>)}</section>
      <section className="werkwijze" id="werkwijze"><Kop>Eerst kijken. Dan keuzes maken.</Kop><ol>{WERKWIJZE.map((w) => <li key={w.titel.nl}><h3>{w.titel.nl}</h3><p>{w.tekst.nl}</p></li>)}</ol></section>
      <section className="punten"><Beeld foto={FOTOS.F10 as Foto} sizes="(min-width:900px) 50vw, 100vw" /><div><Kop>Waar ik op let.</Kop><ul>{UITGANGSPUNTEN.map((u) => <li key={u.nl}>{u.nl}</li>)}</ul></div></section>
      <Oproep kop="Met die aandacht werk ik ook aan jouw tuin" alineas={["Een kennismaking is vrijblijvend; je hoort meestal binnen twee werkdagen iets."]} knop="App mij" bericht="Hoi Nick, ik wil graag kennismaken over mijn tuin." />
    </Pagina>
  );
}
