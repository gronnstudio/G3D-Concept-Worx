// Haalt het 3D-model van de tuin op (gemaakt met Higgsfield, zelf schoongemaakt) en zet het in public/model.
// Staat het er al met de juiste inhoud, dan gebeurt er niets. De controlesom bewaakt dat het precies dit model is.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

const BRON = "https://d2ol7oe51mr4n9.cloudfront.net/user_3GAVJNepVCiM31P16uvNNKBzesS/d838037c-c226-46ce-a49f-5fe1f44f15d2.zip";
const SOM = {
  "tuin.glb": "1ce2f7f1cc4c655f75c08aba312d7117f9c3489278e93230d9df966ecb282b0d",
  "tuin-licht.glb": "f9703b4ab0dba59ee85718949326171f315487c8216fef6021f08b90fd8ffd66",
};
const map = new URL("../public/model/", import.meta.url), som = (b) => createHash("sha256").update(b).digest("hex");
if (Object.entries(SOM).every(([n, s]) => existsSync(new URL(n, map)) && som(readFileSync(new URL(n, map))) === s)) process.exit(0);

try {
  const antwoord = await fetch(BRON);
  if (!antwoord.ok) throw new Error(`antwoord ${antwoord.status}`);
  const zip = Buffer.from(await antwoord.arrayBuffer());
  mkdirSync(map, { recursive: true });
  let e = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6])), p = zip.readUInt32LE(e + 16);
  for (let i = zip.readUInt16LE(e + 10); i--; ) {
    const wijze = zip.readUInt16LE(p + 10), maat = zip.readUInt32LE(p + 20), nl = zip.readUInt16LE(p + 28), kop = zip.readUInt32LE(p + 42), naam = zip.toString("utf8", p + 46, p + 46 + nl);
    const begin = kop + 30 + zip.readUInt16LE(kop + 26) + zip.readUInt16LE(kop + 28), ruw = zip.subarray(begin, begin + maat), inhoud = wijze ? inflateRawSync(ruw) : ruw;
    if (SOM[naam]) { if (som(inhoud) !== SOM[naam]) throw new Error(`${naam} klopt niet`); writeFileSync(new URL(naam, map), inhoud); console.log("model:", naam, inhoud.length); }
    p += 46 + nl + zip.readUInt16LE(p + 30) + zip.readUInt16LE(p + 32);
  }
} catch (f) {
  console.error("Het 3D-model kon niet worden opgehaald:", f.message);
  if (process.env.VERCEL) process.exit(1);
}
