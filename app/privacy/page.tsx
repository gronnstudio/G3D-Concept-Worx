import type { Metadata } from "next";
import Juridisch from "@/components/Juridisch";

export const metadata: Metadata = { title: "Wat ik met je gegevens doe · GRØNN", description: "Zo min mogelijk. En hier staat precies wat dat is." };
export default function Pagina() { return <Juridisch welk="privacy" kop="Wat ik met je gegevens doe." zin="Zo min mogelijk. En hier staat precies wat dat is." />; }
