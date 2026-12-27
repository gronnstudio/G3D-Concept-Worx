import SHOP from "@/lib/live/shop.json";

/** De cadeaubon zoals hij op gronn.studio staat (GRONN26, components/cadeaubon/kaart.tsx): oranje voorkant met het vingerhoedskruid, donkere achterkant met de boodschap. */
export const Voorkant = ({ bedrag, voor }: { bedrag: number; voor: string }) => (
  <span className="bk-zijde bk-voor"><img src="/bon/woordmerk-antraciet.svg" alt="" className="bk-logo" /><img src="/bon/vingerhoed.webp" alt="" className="bk-plant" /><span className="bk-label">Cadeaubon</span><span className="bk-cadeau">Cadeau.</span>
    <span className="bk-onder"><span className="bk-bedrag">€ {bedrag.toLocaleString("nl-NL")}</span><span className="bk-voor-wie">{voor ? `voor ${voor}` : "voor …"}</span></span></span>
);
export const Achterkant = ({ voor, van, boodschap, nummer = "GR-····-····" }: { voor: string; van: string; boodschap: string; nummer?: string }) => (
  <span className="bk-zijde bk-achter"><span className="bk-wie">Voor {voor || "…"}, van {van || "…"}</span><span className="bk-boodschap">{boodschap || "Voor je vijver, je tuin of een border. Veel plezier ermee!"}</span>
    <span className="bk-gebruik">Inwisselen: app een foto van je vijver of tuin naar 06 18 11 80 14 en noem je bonnummer. Voor elk werk van GRØNN Studio.</span>
    <span className="bk-voet"><span className="bk-nummer">{nummer}</span><span>{SHOP.bonJaren} jaar geldig</span></span></span>
);
