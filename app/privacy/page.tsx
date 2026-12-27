import type { Metadata } from "next";
import Juridisch from "@/components/Juridisch";
import { meta } from "@/lib/site";

export const metadata: Metadata = meta("/privacy", "Wat ik met je gegevens doe", "Zo min mogelijk. En hier staat precies wat dat is.");
export default function Pagina() { return <Juridisch welk="privacy" kop="Wat ik met je gegevens doe." zin="Zo min mogelijk. En hier staat precies wat dat is." />; }
