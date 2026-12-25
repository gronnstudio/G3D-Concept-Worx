import type { Metadata } from "next";
import Juridisch from "@/components/Juridisch";

export const metadata: Metadata = { title: "Afspraken die je kunt lezen · GRØNN", description: "De algemene voorwaarden voor particuliere opdrachtgevers." };
export default function Pagina() { return <Juridisch welk="voorwaarden" kop="Afspraken die je kunt lezen." zin="De algemene voorwaarden voor particuliere opdrachtgevers." />; }
