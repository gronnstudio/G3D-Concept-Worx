/** Wat er bij een klus hoort, als aardlagen onder elkaar: bovenaan het groen, onderaan de grond. Wijs er een aan en de laag zet uit. */
export default function Lagen({ regels }: { regels: string[] }) {
  return <ol className="lagen">{regels.map((r, i) => { const k = r.indexOf(":"); return <li key={r} data-laag={Math.round((i / Math.max(1, regels.length - 1)) * 5)} data-komt="beeld"><b>{k < 0 ? r : r.slice(0, k)}</b>{k >= 0 && <span>{r.slice(k + 1).trim().replace(/^./, (c) => c.toUpperCase())}</span>}</li>; })}</ol>;
}
