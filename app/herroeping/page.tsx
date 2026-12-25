import type { Metadata } from "next";
import Juridisch from "@/components/Juridisch";

export const metadata: Metadata = { title: "Veertien dagen bedenktijd · GRØNN", description: "Bedacht dat het toch niet wordt? Zo zeg je op." };
export default function Pagina() { return <Juridisch welk="herroeping" kop="Veertien dagen bedenktijd." zin="Bedacht dat het toch niet wordt? Zo zeg je op." />; }
