import type { Metadata } from "next";
import Juridisch from "@/components/Juridisch";
import { meta } from "@/lib/site";

export const metadata: Metadata = meta("/voorwaarden", "Afspraken die je kunt lezen", "De algemene voorwaarden voor particuliere opdrachtgevers.");
export default function Pagina() { return <Juridisch welk="voorwaarden" kop="Afspraken die je kunt lezen." zin="De algemene voorwaarden voor particuliere opdrachtgevers." />; }
