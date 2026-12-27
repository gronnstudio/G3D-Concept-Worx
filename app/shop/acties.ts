"use server";
import { headers } from "next/headers";
import { betaalAan, maak } from "@/lib/betalen";
import SHOP from "@/lib/live/shop.json";

export type Uitkomst = { naar?: string; fout?: string };
const MIS = { fout: "Betalen lukt nu even niet. Bestel via WhatsApp, dan regel ik het." };
/** De prijs rekent de server zelf uit; wat de browser stuurt is alleen de keuze. */
export async function betaal(d: FormData): Promise<Uitkomst> {
  if (!betaalAan()) return MIS;
  const k = (n: string, max: number) => String(d.get(n) ?? "").trim().slice(0, max), naam = k("naam", 60), mail = k("mail", 120);
  if (!naam || !/^\S+@\S+\.\S+$/.test(mail)) return { fout: "Vul je naam en je mailadres in." };
  if (!d.get("akkoord")) return { fout: "Ga eerst akkoord met de voorwaarden." };
  const h = await headers(), basis = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`; let naar: string | null = null;
  if (d.get("soort") === "bon") {
    const bedrag = Number(k("bedrag", 6) === "eigen" ? k("eigen", 6) : k("bedrag", 6)), voor = k("voor", 28), van = k("van", 28), doosje = d.get("vorm") === "doosje", adres = k("adres", 140);
    if (!Number.isInteger(bedrag) || bedrag < SHOP.bonMin || bedrag > SHOP.bonMax) return { fout: `Kies een heel bedrag tussen € ${SHOP.bonMin} en € ${SHOP.bonMax}.` };
    if (!voor || !van) return { fout: "Vul in voor wie de bon is en van wie." }; if (doosje && !adres) return { fout: "Vul in waar het doosje heen moet." };
    naar = await maak(basis, bedrag + (doosje ? SHOP.doosje : 0), `Cadeaubon € ${bedrag}${doosje ? " in doosje" : ""}`, { soort: "bon", bedrag, voor, van, boodschap: k("boodschap", 120), naam, mail, ...(doosje ? { adres } : {}) });
  } else {
    const w = SHOP.borders.find((b) => b.slug === d.get("pakket")), maat = Number(d.get("maat")), hoe = d.get("hoe") === "aangeplant" ? "aangeplant" : "opgestuurd", telefoon = k("telefoon", 30), straat = k("straat", 90), postcode = k("postcode", 10), plaats = k("plaats", 50);
    if (!w || !SHOP.maten.includes(maat)) return { fout: "Kies een pakket en een maat." }; if (!telefoon || !straat || !postcode || !plaats) return { fout: "Vul je telefoonnummer en adres in." };
    naar = await maak(basis, maat * SHOP.prijs[hoe], `${w.naam} ${maat} m² ${hoe}`, { soort: "border", pakket: w.naam, maat, hoe, naam, telefoon, adres: `${straat}, ${postcode} ${plaats}`, mail });
  }
  return naar ? { naar } : MIS;
}
