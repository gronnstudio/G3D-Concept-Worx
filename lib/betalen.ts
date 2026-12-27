import "server-only";
import { OPENBAAR } from "./site";

/** Betalen via Mollie (iDEAL, Wero of kaart), zonder pakket: twee aanroepen. Aan zodra MOLLIE_API_KEY er is; een echte sleutel werkt alleen op de openbare site, zodat er in het concept nooit echt geld wordt afgeschreven.
 *  De bestelling zelf reist mee in de betaling bij Mollie (metadata), dus er is geen eigen opslag nodig. Bij de overstap schrijft de webhook hem ook in het dashboard. */
const sleutel = () => process.env.MOLLIE_API_KEY ?? "";
export const betaalAan = () => sleutel().startsWith("test_") || (sleutel().startsWith("live_") && OPENBAAR);
export const isProef = () => sleutel().startsWith("test_");
export type Gegevens = { soort: "bon"; bedrag: number; voor: string; van: string; boodschap: string; naam: string; adres?: string } | { soort: "border"; pakket: string; maat: number; hoe: string; naam: string; telefoon: string; adres: string };
export type Betaling = { id: string; status: string; createdAt: string; amount: { value: string }; metadata: (Gegevens & { mail: string }) | null; _links: { checkout?: { href: string } } };
const vraag = async (pad: string, method = "GET", body?: unknown): Promise<Betaling | null> => {
  const r = await fetch(`https://api.mollie.com/v2/payments${pad}`, { method, cache: "no-store", headers: { Authorization: `Bearer ${sleutel()}`, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) { console.error("Mollie", method, r.status); return null; } return r.json();
};
export const haal = (id: string) => (betaalAan() && /^tr_\w{4,40}$/.test(id) ? vraag(`/${id}`) : Promise.resolve(null));
export async function maak(basis: string, bedrag: number, omschrijving: string, metadata: Gegevens & { mail: string }) {
  const b = await vraag("", "POST", { amount: { currency: "EUR", value: bedrag.toFixed(2) }, description: omschrijving, redirectUrl: `${basis}/shop/bedankt`, locale: "nl_NL", metadata }); if (!b) return null;
  const n = await vraag(`/${b.id}`, "PATCH", { redirectUrl: `${basis}/shop/bedankt?b=${b.id}` }); // het nummer is pas na het aanmaken bekend
  return n ? (b._links.checkout?.href ?? null) : null;
}
/** Bonnummer dat bij deze ene betaling hoort: altijd hetzelfde, niet te raden. */
export const bonNummer = (b: Betaling) => { const T = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let h = 2166136261, u = ""; for (let i = 0; i < 6; i++) { for (const c of `${b.id}${i}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); u += T[(h >>> 5) % T.length]; } return `GR-${b.createdAt.slice(0, 4)}-${u}`; };
