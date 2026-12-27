import { readFileSync } from "node:fs";
import { join } from "node:path";
import { SITE, ZAAK as z } from "@/lib/site";

export const dynamic = "force-static";
/** De contactkaart (vCard 3.0), met foto en zonder adres. "inline": de telefoon biedt hem meteen aan als nieuw contact. */
export function GET() {
  const foto = readFileSync(join(process.cwd(), "public/nick/contactfoto.jpg")).toString("base64"), [voor, achter] = z.wie.split(" ");
  const regels = ["BEGIN:VCARD", "VERSION:3.0", `N:${achter};${voor};;;`, `FN:${z.wie}`, `ORG:${z.naam}`, `TEL;TYPE=WORK,VOICE:${z.tel}`, `EMAIL;TYPE=INTERNET,WORK:${z.mail}`, `URL:${SITE}`, "TITLE:Vijvers en natuurlijke tuinen", `PHOTO;ENCODING=b;TYPE=JPEG:${foto}`.match(/.{1,74}/g)!.join("\r\n "), `ADR;TYPE=WORK:;;;${z.plaats};${z.provincie};;Nederland`, "END:VCARD"];
  return new Response(regels.join("\r\n") + "\r\n", { headers: { "Content-Type": "text/vcard; charset=utf-8", "Content-Disposition": 'inline; filename="gronn-studio.vcf"' } });
}
