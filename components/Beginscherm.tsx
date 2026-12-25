"use client";
import { useEffect, useState } from "react";

type Vraag = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
/** Alleen op een telefoon, niet in de app zelf: zet de site op je beginscherm. Waar de browser het kan (Android) met één tik, anders met de twee stappen van de iPhone. Wie hem wegtikt, ziet hem een maand niet. */
export default function Beginscherm() {
  const [soort, zetSoort] = useState<"" | "tik" | "ios" | "menu">(""), [vraag, zetVraag] = useState<Vraag | null>(null);
  useEffect(() => {
    const n = navigator as Navigator & { standalone?: boolean }; if (!matchMedia("(pointer: coarse) and (max-width: 820px)").matches || matchMedia("(display-mode: standalone)").matches || n.standalone) return;
    try { if (Date.now() - Number(localStorage.getItem("gronn-beginscherm") ?? 0) < 2.6e9) return; } catch { /* zonder opslag gewoon tonen */ }
    const ios = /iPhone|iPad|iPod/.test(n.userAgent); let klok = 0; const vang = (e: Event) => { e.preventDefault(); zetVraag(e as Vraag); zetSoort((s) => (s ? "tik" : s)); }; addEventListener("beforeinstallprompt", vang);
    const kijk = () => { const r = document.querySelector<HTMLElement>(".raam"); if (r?.dataset.staat === "laden") klok = window.setTimeout(kijk, 500); else klok = window.setTimeout(() => zetSoort(ios ? "ios" : "menu"), r ? 4200 : 1800); }; kijk();
    return () => { clearTimeout(klok); removeEventListener("beforeinstallprompt", vang); };
  }, []);
  const dicht = () => { zetSoort(""); try { localStorage.setItem("gronn-beginscherm", String(Date.now())); } catch { /* geen opslag */ } };
  if (!soort) return null;
  return (
    <aside className="beginscherm" aria-label="Zet GRØNN op je beginscherm">
      <img src="/icons/icon-192.png" alt="" width={52} height={52} />
      <div><strong>Zet GRØNN op je beginscherm</strong>{vraag ? <p>Dan opent hij als app, zonder balken.</p> : soort === "ios" ? <p>Tik op <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-4 4 4M7 11H5v10h14V11h-2" /></svg> Deel en kies ‘Zet op beginscherm’.</p> : <p>Open het menu van je browser en kies ‘Toevoegen aan startscherm’.</p>}
        {vraag && <button type="button" className="ja" onClick={async () => { await vraag.prompt(); await vraag.userChoice; dicht(); }}>Zet erop</button>}</div>
      <button type="button" className="nee" onClick={dicht} aria-label="Melding sluiten"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
    </aside>
  );
}
