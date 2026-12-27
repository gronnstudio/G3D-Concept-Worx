import type { Metadata } from "next";
import Bon from "@/components/Bon";
import Pagina, { Kop } from "@/components/Pagina";
import SHOP from "@/lib/live/shop.json";
import { betaalAan } from "@/lib/betalen";
import { meta } from "@/lib/site";

export const metadata: Metadata = meta("/shop/cadeaubon", "Cadeaubon", "Een cadeaubon van GRØNN Studio voor een vijver, een tuin of een border in Stein en omgeving.");
export default function Cadeaubon() {
  return (
    <Pagina soort="bon">
      <header className="top"><Kop als="h1">Geef een tuin cadeau.</Kop><p>Beter dan sokken. Kies het bedrag, zet erop voor wie en van wie, en draai de kaart om te zien wat je geeft.</p></header>
      <section className="bonvlak"><Bon betalen={betaalAan()} /></section>
      <section className="vel intro2"><p>Te besteden aan elk werk van mij in Stein en omgeving: vijveronderhoud, een voorjaars- of najaarsbeurt, een borderpakket of een ontwerp.</p><p>De bon is {SHOP.bonJaren} jaar geldig en niet in te wisselen voor geld. Is het werk duurder, dan betaal je het verschil bij.</p></section>
    </Pagina>
  );
}
