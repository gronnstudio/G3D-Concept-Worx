// Haalt het originele woordmerk van de merkpagina (gronn.studio/merk) en zet het in public/brand. Nooit natekenen of aanpassen.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
const map = new URL("../public/brand/", import.meta.url);
mkdirSync(map, { recursive: true });
for (const naam of ["woordmerk-primair.svg", "woordmerk-primair-antraciet.svg"]) {
  const doel = new URL(naam, map);
  if (existsSync(doel)) continue;
  try {
    const a = await fetch(`https://gronn.studio/brand/${naam}`), t = await a.text();
    if (!a.ok || !t.includes("<svg")) throw new Error(`antwoord ${a.status}`);
    writeFileSync(doel, t); console.log("merk:", naam, t.length);
  } catch (f) { console.error("Het woordmerk kon niet worden opgehaald:", f.message); if (process.env.VERCEL) process.exit(1); }
}
