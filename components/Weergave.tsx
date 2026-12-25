"use client";
import { useEffect, useState, type ReactNode } from "react";

export type Bocht = "rond" | "wijd" | "vlak"; export type DockStand = "vol" | "klein" | "uit";
export const lees = <T extends string>(naam: string, mag: readonly T[], anders: T): T => { try { const v = localStorage.getItem(`gronn-${naam}`) as T | null; return v && mag.includes(v) ? v : anders; } catch { return anders; } };
export const bewaar = (naam: string, v: string) => { try { localStorage.setItem(`gronn-${naam}`, v); } catch { /* geen opslag */ } };
const Rij = <T extends string>({ naam, keuzes, nu, kies, onder }: { naam: string; keuzes: readonly (readonly [T, string])[]; nu: T; kies: (v: T) => void; onder?: ReactNode }) => (
  <div role="group" aria-label={naam}><span>{naam}</span><div>{keuzes.map(([v, t]) => <button type="button" key={v} aria-pressed={nu === v} onClick={() => kies(v)}>{t}</button>)}</div>{onder}</div>
);
/** Weergave: alles wat je aan de site kunt aanpassen op één plek. Beweging en tekst gelden voor de hele site (het script in layout.tsx leest ze vóór het tekenen). */
export default function Weergave({ open, bocht, zetBocht, dock, zetDock }: { open: boolean; bocht: Bocht; zetBocht: (b: Bocht) => void; dock: DockStand; zetDock: (d: DockStand) => void }) {
  const [tekst, zetTekst] = useState<"gewoon" | "groot">("gewoon"), [rust, zetRust] = useState<"aan" | "rustig">("aan");
  useEffect(() => { zetTekst(lees<"gewoon" | "groot">("tekst", ["gewoon", "groot"], "gewoon")); zetRust(lees<"aan" | "rustig">("beweging", ["aan", "rustig"], matchMedia("(prefers-reduced-motion: reduce)").matches ? "rustig" : "aan")); }, []);
  return (
    <div className="weergave" id="weergave" data-open={open} inert={!open} role="dialog" aria-label="Weergave">
      <Rij naam="Tekst" keuzes={[["gewoon", "Gewoon"], ["groot", "Groter"]]} nu={tekst} kies={(v) => { zetTekst(v); bewaar("tekst", v); if (v === "groot") document.documentElement.dataset.tekst = v; else delete document.documentElement.dataset.tekst; }} />
      <Rij naam="Beweging" keuzes={[["aan", "Aan"], ["rustig", "Rustig"]]} nu={rust} kies={(v) => { if (v === rust) return; zetRust(v); bewaar("beweging", v); location.reload(); }} />
      <Rij naam="Balk" keuzes={[["vol", "Vol"], ["klein", "Klein"], ["uit", "Uit"]]} nu={dock} kies={zetDock} />
      <Rij naam="Menu" keuzes={[["rond", "Rond"], ["wijd", "Wijd"], ["vlak", "Vlak"]]} nu={bocht} kies={zetBocht} />
    </div>
  );
}
