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
  useEffect(() => {
    const e = echt.current!, v = vlak.current!;
    let weg = false, url = "";
    const snij = () => {
      if (weg) return;
      const kader = v.getBoundingClientRect(), stijl = getComputedStyle(e), d = Math.min(3, Math.max(2, devicePixelRatio)), c = document.createElement("canvas"), g = c.getContext("2d");
      if (!g || !kader.width) return;
      c.width = Math.ceil(kader.width * d); c.height = Math.ceil(kader.height * d); g.scale(d, d);
      g.font = `${stijl.fontWeight} ${stijl.fontSize} ${stijl.fontFamily}`; g.textBaseline = "alphabetic";
      const top = g.measureText("Hg").fontBoundingBoxAscent, r = document.createRange(), n = e.firstChild as Text;
      for (let i = 0; i < n.length; i++) { // letter voor letter op de plek waar de browser hem zelf neerzet
        r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect();
        if (b.width && n.data[i] !== " ") g.fillText(n.data[i], b.left - kader.left, b.top - kader.top + top);
      }
      c.toBlob(async (blob) => {
        if (!blob || weg) return;
        const nieuw = URL.createObjectURL(blob), beeld = new Image(); beeld.src = nieuw; await beeld.decode().catch(() => {}); // pas wisselen als het beeld klaar is
        if (weg) { URL.revokeObjectURL(nieuw); return; }
        const oud = url; url = nieuw;
        v.style.setProperty("mask-image", `url(${url})`); v.style.setProperty("-webkit-mask-image", `url(${url})`); const maat = `${kader.width}px ${kader.height}px`; v.style.setProperty("mask-size", maat); v.style.setProperty("-webkit-mask-size", maat); v.dataset.klaar = ""; // vaste maat, zodat oude letters niet uitrekken bij een nieuwe tekst
        if (oud) setTimeout(() => URL.revokeObjectURL(oud), 500);
      });
    };
    document.fonts.ready.then(snij);
    const kijk = new ResizeObserver(snij); kijk.observe(e.parentElement!);
    return () => { weg = true; kijk.disconnect(); if (url) URL.revokeObjectURL(url); };
  }, [tekst]);
  return (
    <Als ref={wortel as never} className={`spiegel ${className}`} {...rest}>
      <span ref={echt}>{tekst}</span>
      <i ref={vlak} aria-hidden="true" />
    </Als>
  );
}
