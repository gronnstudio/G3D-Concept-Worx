import type { Metadata } from "next";
import Juridisch from "@/components/Juridisch";
import { meta } from "@/lib/site";

export const metadata: Metadata = meta("/herroeping", "Veertien dagen bedenktijd", "Bedacht dat het toch niet wordt? Zo zeg je op.");
export default function Pagina() { return <Juridisch welk="herroeping" kop="Veertien dagen bedenktijd." zin="Bedacht dat het toch niet wordt? Zo zeg je op." />; }
