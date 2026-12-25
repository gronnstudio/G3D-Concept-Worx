import { KALENDER } from "@/lib/kalender";

export const dynamic = "force-static";
/** De twaalf klussen als agenda: elke eerste zaterdag van de maand, elk jaar opnieuw. */
export function GET() {
  const veilig = (t: string) => t.replace(/([,;\\])/g, "\\$1"), twee = (n: number) => String(n).padStart(2, "0"), eerste = (m: number) => { const d = new Date(Date.UTC(2027, m, 1)); return 1 + ((6 - d.getUTCDay() + 7) % 7); };
  const vouw = (r: string) => { const uit: string[] = []; let nu = ""; for (const c of r) { if (new TextEncoder().encode(nu + c).length > 73) { uit.push(nu); nu = " "; } nu += c; } return [...uit, nu].join("\r\n"); };
  const regels = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GRONN Studio//Tuinkalender//NL", "CALSCALE:GREGORIAN", "X-WR-CALNAME:Tuinkalender GRØNN",
    ...KALENDER.flatMap(([, klus, uitleg], m) => ["BEGIN:VEVENT", `UID:tuin-${m + 1}@gronn.studio`, "DTSTAMP:20261225T000000Z", `DTSTART;VALUE=DATE:2027${twee(m + 1)}${twee(eerste(m))}`, `RRULE:FREQ=YEARLY;BYMONTH=${m + 1};BYDAY=1SA`, `SUMMARY:${veilig(klus)}`, `DESCRIPTION:${veilig(uitleg)}`, "TRANSP:TRANSPARENT", "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${veilig(klus)}`, "TRIGGER:PT9H", "END:VALARM", "END:VEVENT"]), "END:VCALENDAR"];
  return new Response(regels.map(vouw).join("\r\n") + "\r\n", { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="tuinkalender-gronn.ics"' } });
}
