/** Al het geluid van de site loopt door één AudioContext: het natuurgeluid op de achtergrond en de dieren die je aantikt. Op een iPhone kunnen twee losse spelers elkaar het zwijgen opleggen, en is volume alleen zo te regelen. */
type Sessie = { audioSession?: { type: string } };
let c: AudioContext | null = null, achter: GainNode, stilte: HTMLAudioElement | null = null, aan = false, nu = "", klok = 0;
const loopt = new Map<string, { bron: AudioBufferSourceNode; vol: GainNode }>(), geladen = new Map<string, Promise<AudioBuffer>>();

/** Aanroepen vanuit een tik: maakt het geluid wakker. Ook als het schuifje van de iPhone op stil staat, want de bezoeker vroeg er zelf om. */
export function klank() {
  if (!c) {
    c = new AudioContext(); achter = c.createGain(); achter.gain.value = 1; achter.connect(c.destination);
    const wek = () => { if (c && c.state !== "running" && c.state !== "closed" && !document.hidden) void c.resume().catch(() => {}); }; document.addEventListener("visibilitychange", () => { if (document.hidden) void c?.suspend().catch(() => {}); else wek(); }); addEventListener("pointerup", wek, { passive: true });
  }
  const s = (navigator as unknown as Sessie).audioSession; if (s) { try { s.type = "playback"; } catch { /* mag niet, dan gewoon */ } }
  else if (/iPhone|iPad|iPod/.test(navigator.userAgent) && !stilte) { // oudere iPhone: een stil bestandje zet de telefoon in afspeelstand
    const n = 2205, b = new Uint8Array(44 + n), d = new DataView(b.buffer), w = (o: number, t: string) => [...t].forEach((k, i) => { b[o + i] = k.charCodeAt(0); }); w(0, "RIFF"); d.setUint32(4, 36 + n, true); w(8, "WAVEfmt "); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 22050, true); d.setUint32(28, 22050, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, "data"); d.setUint32(40, n, true); b.fill(128, 44);
    stilte = new Audio(URL.createObjectURL(new Blob([b], { type: "audio/wav" }))); stilte.loop = true; void stilte.play().catch(() => {});
  }
  void c.resume().catch(() => {}); return c;
}
/** Het natuurgeluid even zachter, zodat je hoort wat je aantikt. */
export function opzij(sec: number) {
  if (!c || !aan) return; const t = c.currentTime, g = achter.gain; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0.12, t + 0.08); clearTimeout(klok);
  klok = window.setTimeout(() => { if (!c) return; const n = c.currentTime; g.cancelScheduledValues(n); g.setValueAtTime(g.value, n); g.linearRampToValueAtTime(1, n + 1.2); }, sec * 1000);
}
const haal = (naam: string) => { let p = geladen.get(naam); if (!p) { p = fetch(`/geluid/${naam}.mp3`).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.arrayBuffer(); }).then((b) => c!.decodeAudioData(b)); p.catch(() => geladen.delete(naam)); geladen.set(naam, p); } return p; };
/** Wissel naar een ander natuurgeluid; "" is stil. */
export async function natuur(naam: string) {
  if (!c || naam === nu) return; nu = naam; aan = !!naam; const t = c.currentTime;
  for (const [k, l] of loopt) if (k !== naam) { l.vol.gain.cancelScheduledValues(t); l.vol.gain.setValueAtTime(l.vol.gain.value, t); l.vol.gain.linearRampToValueAtTime(0, t + 1.4); l.bron.stop(t + 1.5); loopt.delete(k); }
  if (!naam) return; let b: AudioBuffer; try { b = await haal(naam); } catch { if (nu === naam) nu = ""; return; } if (nu !== naam || loopt.has(naam)) return;
  const bron = c.createBufferSource(), vol = c.createGain(), s = c.currentTime; bron.buffer = b; bron.loop = true; bron.loopStart = 0.06; bron.loopEnd = b.duration - 0.06; vol.gain.setValueAtTime(0, s); vol.gain.linearRampToValueAtTime(0.5, s + 1.6); bron.connect(vol).connect(achter); bron.start(s, 0.06); loopt.set(naam, { bron, vol });
}
