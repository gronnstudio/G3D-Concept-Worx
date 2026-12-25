"use client";
import { useEffect } from "react";

/** Geen rechtermuisknop, geen beelden wegslepen en geen 'opslaan als'. Invoervelden blijven gewoon werken. Het houdt kopiëren niet tegen voor wie echt wil, maar wel voor wie het even snel probeert. */
export default function Schild() {
  useEffect(() => {
    const vrij = (e: Event) => !!(e.target as Element)?.closest?.("input,textarea,[contenteditable=true]"), nee = (e: Event) => { if (!vrij(e)) e.preventDefault(); }, toets = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && ["s", "u"].includes(e.key.toLowerCase())) e.preventDefault(); };
    addEventListener("contextmenu", nee); addEventListener("dragstart", nee); addEventListener("keydown", toets); return () => { removeEventListener("contextmenu", nee); removeEventListener("dragstart", nee); removeEventListener("keydown", toets); };
  }, []);
  return null;
}
