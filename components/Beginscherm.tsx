"use client";
import { useEffect, useState } from "react";

type Vraag = Event & { prompt(): Promise<void>; userChoice: Promise<{ outcome: string }> };
/** Alleen op een telefoon, niet in de app zelf: zet de site op je beginscherm. Waar de browser het kan (Android) met één tik, anders met de twee stappen van de iPhone. Wie hem wegtikt, ziet hem een maand niet. Bij scrollen schuift hij vanzelf weg, voor de rest van dit bezoek. */
export default function Beginscherm() {
  const [soort, zetSoort] = useState<"" | "tik" | "ios" | "menu">(""), [vraag, zetVraag] = useState<Vraag | null>(null), [weg, zetWeg] = useState(false);
  useEffect(() => {
    const n = navigator as Navigator & { standalone?: boolean }; if (!matchMedia("(pointer: coarse) and (max-width: 820px)").matches || matchMedia("(display-mode: standalone)").matches || n.standalone) return;
    try { if (sessionStorage.getItem("gronn-beginscherm")) return; if (Date.now() - Number(localStorage.getItem("gronn-beginscherm") ?? 0) < 2.6e9) return; } catch { /* zonder opslag gewoon tonen */ }
    const ios = /iPhone|iPad|iPod/.test(n.userAgent); let klok = 0; const vang = (e: Event) => { e.preventDefault(); zetVraag(e as Vraag); zetSoort((s) => (s ? "tik" : s)); }; addEventListener("beforeinstallprompt", vang);
    const toon = () => { if (scrollY < 60) zetSoort(ios ? "ios" : "menu"); }, kijk = () => { const r = document.querySelector<HTMLElement>(".raam"); if (r?.dataset.staat === "laden") klok = window.setTimeout(kijk, 500); else klok = window.setTimeout(toon, r ? 3400 : 1200); }; kijk();
    return () => { clearTimeout(klok); removeEventListener("beforeinstallprompt", vang); };
  }, []);
  useEffect(() => {
    if (!soort) return; const van = scrollY; let klok = 0;
    const rol = () => { if (klok || Math.abs(scrollY - van) < 40) return; zetWeg(true); try { sessionStorage.setItem("gronn-beginscherm", "1"); } catch { /* geen opslag */ } klok = window.setTimeout(() => zetSoort(""), 450); };
    addEventListener("scroll", rol, { passive: true }); return () => { clearTimeout(klok); removeEventListener("scroll", rol); };
  }, [soort]);
  const dicht = () => { zetSoort(""); try { localStorage.setItem("gronn-beginscherm", String(Date.now())); } catch { /* geen opslag */ } };
  if (!soort) return null;
  return (
    <aside className="beginscherm" data-weg={weg || undefined} inert={weg} aria-label="Zet GRØNN op je beginscherm">
      <img src="/icons/icon-192.png" alt="" width={52} height={52} />
      <div><strong>Zet GRØNN op je beginscherm</strong>{vraag ? <p>Dan opent hij als app, zonder balken.</p> : soort === "ios" ? <p>Tik op <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-4 4 4M7 11H5v10h14V11h-2" /></svg> Deel en kies ‘Zet op beginscherm’.</p> : <p>Open het menu van je browser en kies ‘Toevoegen aan startscherm’.</p>}
        {vraag && <button type="button" className="ja" onClick={async () => { await vraag.prompt(); await vraag.userChoice; dicht(); }}>Zet erop</button>}</div>
      <button type="button" className="nee" onClick={dicht} aria-label="Melding sluiten"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg></button>
    </aside>
  );
}
