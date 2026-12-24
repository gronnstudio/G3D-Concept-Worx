"use client";
import { useCallback, useRef } from "react";
import { useVoortgang } from "./useVoortgang";

/** dicht: zoveel schuift de laag omhoog als de schijf gesloten is. kern: hoogte van het midden van de laag. Beeld is 756 bij 1344. */
const LAGEN = [
  { titel: "Bomen en planten", zin: "Schaduw houdt het water koeler. Bloemen voeden wilde bijen en zweefvliegen.", leven: "insecten", alt: "Een wilde bij op een paarse bloem, met een zweefvlieg erachter", dicht: 0, kern: 320 },
  { titel: "Water en oever", zin: "Langs een flauwe, begroeide oever kruipen salamanders het water in en uit. Zonder vissen krijgen hun eitjes een kans.", leven: "waterdieren", alt: "Een alpenwatersalamander onder water tussen de planten", dicht: 150, kern: 580 },
  { titel: "Levende bodem", zin: "Schimmels brengen voeding naar de wortels en krijgen er suikers voor terug. Wormen maken van blad weer bodem.", leven: "schimmels", alt: "Wortels met witte schimmeldraden en een regenworm in donkere aarde", dicht: 260, kern: 765 },
  { titel: "Grind en steen", zin: "Op elk steentje leeft een dun laagje bacteriën. Zij doen het meeste werk om het water schoon te houden.", leven: "bacterien", alt: "Een laagje bacteriën op een natte steen, sterk vergroot", dicht: 388, kern: 945 },
  { titel: "Leem en gesteente", zin: "Regen die hier wegzakt, is er nog als het droog wordt.", leven: null, alt: "", dicht: 498, kern: 1115 },
] as const;
const HOOG = 1344, BREED = 756, IN = 0.14, UIT = 0.86;

const klem = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const zacht = (x: number) => x * x * (3 - 2 * x);

export default function Lagen() {
  const sectie = useRef<HTMLElement>(null), kolom = useRef<HTMLDivElement>(null), start = useRef<HTMLDivElement>(null), eind = useRef<HTMLDivElement>(null);
  const beelden = useRef<(HTMLImageElement | null)[]>([]), teksten = useRef<(HTMLLIElement | null)[]>([]);

  const teken = useCallback((p: number) => {
    const k = kolom.current;
    if (!k) return;
    const W = innerWidth, H = k.parentElement!.clientHeight, breed = W > 820;
    const open = zacht(klem(p / IN)) * (1 - zacht(klem((p - UIT) / (1 - UIT - 0.04))));
    const plek = klem((p - IN) / (UIT - IN)) * LAGEN.length - 0.5; // 0 = eerste laag in het midden
    const vast = klem(plek, 0, LAGEN.length - 1), a = Math.floor(vast), b = Math.min(a + 1, LAGEN.length - 1);
    // blijf even hangen op een laag en ga dan pas door
    const t = zacht(klem((vast - a - 0.3) / 0.4)), kern = LAGEN[a].kern + (LAGEN[b].kern - LAGEN[a].kern) * t;

    const dichtSchaal = Math.min((breed ? W * 0.6 : W * 1.02) / 560, (H * 0.6) / 600);
    const openSchaal = Math.min((breed ? W * 0.52 : W * 1.02) / 560, (breed ? H * 0.95 : H * 0.62) / 560);
    const s = dichtSchaal + (openSchaal - dichtSchaal) * open;
    const midden = 430 + (kern - 430) * open;
    const doelX = breed ? W * (0.5 - 0.2 * open) : W / 2, doelY = breed ? H * (0.6 - 0.1 * open) : H * (0.6 - 0.31 * open);
    k.style.transform = `translate3d(${doelX - (BREED / 2) * s}px,${doelY - midden * s}px,0) scale(${s})`;

    LAGEN.forEach((l, i) => {
      const ver = Math.abs(vast - i), im = beelden.current[i], tx = teksten.current[i];
      if (im) {
        im.style.transform = `translate3d(0,${-l.dicht * (1 - open)}px,0)`;
        im.style.opacity = `${1 - open * (0.62 * zacht(klem((ver - 0.35) / 0.4)) + (breed ? 0 : 0.38 * klem(ver - 1)))}`;
      }
      if (tx) {
        const zicht = open > 0.6 ? 1 - klem((ver - 0.3) / 0.15) : 0;
        tx.style.opacity = `${zicht}`;
        tx.style.visibility = zicht > 0.01 ? "visible" : "hidden";
        tx.style.transform = `translate3d(0,${(i - vast) * 40}px,0)`;
      }
    });
    k.parentElement!.style.setProperty("--open", open.toFixed(3));
    start.current!.style.opacity = `${1 - klem(p / (IN * 0.55))}`;
    const e = klem((p - 0.94) / 0.04);
    eind.current!.style.opacity = `${e}`;
    eind.current!.style.visibility = e > 0.01 ? "visible" : "hidden";
  }, []);
  useVoortgang(sectie, teken);

  return (
    <section ref={sectie} className="lagen" id="lagen">
      <div className="podium">
        <div className="kop" ref={start}><h2>Geen laag leeft alleen.</h2></div>
        <div className="kolom" ref={kolom} aria-hidden="true">
          {[...LAGEN].map((_, i) => 4 - i).map((i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} ref={(el) => { beelden.current[i] = el; }} src={`/lagen/${i + 1}.webp`} width={BREED} height={HOOG} alt="" draggable={false} />
          ))}
        </div>
        <ol>
          {LAGEN.map((l, i) => (
            <li key={l.titel} ref={(el) => { teksten.current[i] = el; }}>
              {l.leven && (
                <figure>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/leven/${l.leven}.webp`} width={720} height={720} alt={l.alt} loading="lazy" />
                </figure>
              )}
              <div><h3>{l.titel}</h3><p>{l.zin}</p></div>
            </li>
          ))}
        </ol>
        <div className="kop" ref={eind}><h2>Wij beginnen met kijken. Dan pas met graven.</h2></div>
      </div>
    </section>
  );
}
