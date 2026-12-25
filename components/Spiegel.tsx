"use client";
import { useEffect, useRef, type Ref } from "react";

type Tag = "h1" | "h2" | "p" | "span" | "div";
/**
 * Letters die omslaan van donker naar licht waar er iets donkers onderdoor schuift, en andersom.
 * De echte tekst blijft in de pagina staan (voor schermlezers en het afbreken van regels), maar is doorzichtig. Erbovenop ligt een vlak
 * dat het beeld erachter vervaagt, omkeert en tot zwart of wit maakt, uitgesneden in de vorm van de letters.
 */
export default function Spiegel({ als: Als = "span", tekst, className = "", wortel, ...rest }: { als?: Tag; tekst: string; className?: string; wortel?: Ref<HTMLElement> } & React.AriaAttributes) {
  const echt = useRef<HTMLSpanElement>(null), vlak = useRef<HTMLElement>(null);
  const punt = useRef<HTMLElement>(null);
  useEffect(() => {
    const e = echt.current!, v = vlak.current!; let weg = false; const urls = new Map<HTMLElement, string>();
    /** Legt een getekend masker op een vlak, samen met de golf die er van links naar rechts overheen loopt (--in en --uit). */
    const leg = (el: HTMLElement, c: HTMLCanvasElement, b: number, h: number) => c.toBlob(async (blob) => {
      if (!blob || weg) return;
      const nieuw = URL.createObjectURL(blob), beeld = new Image(); beeld.src = nieuw; await beeld.decode().catch(() => {}); // pas wisselen als het beeld klaar is
      if (weg) { URL.revokeObjectURL(nieuw); return; }
      const oud = urls.get(el), maat = `${b}px ${h}px,100% 100%`, m = `url(${nieuw}),var(--golf)`, zet = (k: string, w: string) => el.style.setProperty(k, w); urls.set(el, nieuw); // vaste maat, zodat oude letters niet uitrekken bij een nieuwe tekst
      zet("-webkit-mask-image", m); zet("-webkit-mask-size", maat); zet("-webkit-mask-composite", "source-in"); zet("mask-image", m); zet("mask-size", maat); zet("mask-composite", "intersect"); el.dataset.klaar = "";
      if (oud) setTimeout(() => URL.revokeObjectURL(oud), 500);
    });
    const snij = () => {
      if (weg) return;
      const kader = v.getBoundingClientRect(), stijl = getComputedStyle(e), d = Math.min(3, Math.max(2, devicePixelRatio)); if (!kader.width) return;
      const doek = () => { const c = document.createElement("canvas"), g = c.getContext("2d")!; c.width = Math.ceil(kader.width * d); c.height = Math.ceil(kader.height * d); g.scale(d, d); g.font = `${stijl.fontWeight} ${stijl.fontSize} ${stijl.fontFamily}`; g.textBaseline = "alphabetic"; return { c, g }; };
      const a = doek(), p = punt.current ? doek() : null, top = a.g.measureText("Hg").fontBoundingBoxAscent, r = document.createRange(), n = e.firstChild as Text;
      for (let i = 0; i < n.length; i++) { // letter voor letter op de plek waar de browser hem zelf neerzet; in koppen gaat de laatste punt naar het oranje vlak
        r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect();
        if (b.width && n.data[i] !== " ") (p && i === n.length - 1 && n.data[i] === "." ? p.g : a.g).fillText(n.data[i], b.left - kader.left, b.top - kader.top + top);
      }
      leg(v, a.c, kader.width, kader.height); if (p) leg(punt.current!, p.c, kader.width, kader.height);
    };
    document.fonts.ready.then(snij);
    const kijk = new ResizeObserver(snij); kijk.observe(e.parentElement!);
    return () => { weg = true; kijk.disconnect(); for (const u of urls.values()) URL.revokeObjectURL(u); };
  }, [tekst]);
  return (
    <Als ref={wortel as never} className={`spiegel ${className}`} {...rest}>
      <span ref={echt}>{tekst}</span>
      <i ref={vlak} aria-hidden="true" />
      {Als === "h2" && <em ref={punt} aria-hidden="true" />}
    </Als>
  );
}
