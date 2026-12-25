import * as T from "three";

/** Eén groot woord per deel, achter de schijf. Van, tot (plek in de scroll) en het woord; het laatste is het woordmerk zelf. */
const WOORD: [number, number, string][] = [
  [0.42, 0.57, "verborgen"], [0.64, 0.775, "samen"], [0.84, 1.01, "bodem"], [1.2, 1.41, "regen"], [1.5, 1.74, "leven"], [1.8, 2.0, "warmte"],
  [2.3, 2.6, "water"], [2.78, 2.98, "kieren"], [3.18, 3.38, "bloei"], [3.58, 3.78, "ontbijt"], [3.86, 3.965, "kringloop"], [5.32, 9, "GRØNN"],
];
const klem = (v: number) => Math.min(1, Math.max(0, v));

export function maakWoorden(licht: boolean) {
  const B = licht ? 1024 : 2048, R = licht ? 200 : 400, c = document.createElement("canvas"), t = new T.CanvasTexture(c), vak = WOORD.map(() => ({ w: 1, h: 1 }));
  c.width = B; c.height = R * WOORD.length; t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.premultiplyAlpha = false;
  const u = { t: { value: t }, vak: { value: new T.Vector4() }, scherm: { value: new T.Vector4() }, open: { value: 0 }, dicht: { value: 0 }, dag: { value: 0 } };
  const m = new T.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, // 'ondoorzichtig' gemengd, zodat het woord vóór de tuin wordt getekend en erachter staat
    transparent: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor,
    vertexShader: "varying vec2 q;uniform vec4 scherm;void main(){q=uv;vec2 p=scherm.xy+(uv-.5)*scherm.zw;gl_Position=vec4(p*2.-1.,0.,1.);}",
    // letter voor letter van links naar rechts op, en aan het eind weer weg
    fragmentShader: "varying vec2 q;uniform sampler2D t;uniform vec4 vak;uniform float open,dicht,dag;void main(){vec4 k=texture2D(t,vak.xy+q*vak.zw);float a=smoothstep(q.x,q.x+.4,open*1.4)*(1.-smoothstep(q.x,q.x+.4,dicht*1.4));gl_FragColor=vec4(mix(k.rgb,vec3(.125),dag),k.a*a);}",
  });
  const g = new T.PlaneGeometry(1, 1), vlak = new T.Mesh(g, m); vlak.frustumCulled = false; vlak.renderOrder = -9;
  const merk = new Image(); merk.src = "/brand/woordmerk-primair.svg";
  const klaar = Promise.race([Promise.all([document.fonts.load('700 100px "Syne Variable"', "verborgen"), merk.decode().catch(() => {})]), new Promise((k) => setTimeout(k, 4000))]).then(() => {
    const d = c.getContext("2d")!; d.fillStyle = "#EFEEEA"; d.textBaseline = "alphabetic";
    WOORD.forEach(([, , woord], i) => {
      if (i === WOORD.length - 1) { const w = Math.min(B, (R * 784) / 167), h = (w * 167) / 784; if (merk.naturalWidth) d.drawImage(merk, 0, i * R, w, h); vak[i] = { w, h }; return; }
      d.font = '700 100px "Syne Variable"'; if ("letterSpacing" in d) d.letterSpacing = "-4px"; let k = d.measureText(woord); const f = Math.min((B - 12) / (k.actualBoundingBoxRight + k.actualBoundingBoxLeft), (R - 12) / (k.actualBoundingBoxAscent + k.actualBoundingBoxDescent)) * 100;
      d.font = `700 ${f}px "Syne Variable"`; if ("letterSpacing" in d) d.letterSpacing = `${-f * 0.04}px`; k = d.measureText(woord);
      const w = k.actualBoundingBoxRight + k.actualBoundingBoxLeft + 8, h = k.actualBoundingBoxAscent + k.actualBoundingBoxDescent + 8;
      d.fillText(woord, 4 + k.actualBoundingBoxLeft, i * R + 4 + k.actualBoundingBoxAscent); vak[i] = { w, h };
    });
    t.needsUpdate = true;
  });
  return {
    vlak, klaar,
    /** B, H: het scherm; zicht: hoogte die op een telefoon echt vrij is; dag: 1 op de lichte achtergrond. */
    stap(p: number, b: number, h: number, zicht: number, dag: number) {
      const i = WOORD.findIndex(([van, tot]) => p > van - 0.05 && p < tot + 0.05); vlak.visible = i >= 0; if (i < 0) return;
      const [van, tot] = WOORD[i], { w, h: hv } = vak[i], smal = b < h; if (smal && p > 2.2 && p < 3.84) { vlak.visible = false; return; } // op een telefoon hangt daar de druppel
      const breed = Math.min(smal ? b * 0.83 : b * 0.96 - 96, (((smal ? 0.16 : i === WOORD.length - 1 ? 0.36 : 0.33) * zicht) * w) / hv), hoog = (breed * hv) / w;
      u.vak.value.set(0, 1 - (i * R + hv) / c.height, w / B, hv / c.height);
      const boven = smal ? 128 + hoog / 2 : Math.max(84, zicht * 0.29 - hoog / 2) + hoog / 2, schuif = smal ? 0 : ((van + Math.min(tot, van + 0.3)) / 2 - Math.min(p, van + 0.3)) * 0.08;
      u.scherm.value.set((smal ? (20 + breed / 2) / b : 0.02 + (b - 96) / 2 / b) + schuif, 1 - boven / h, breed / b, hoog / h);
      u.open.value = klem((p - van + 0.045) / 0.075); u.dicht.value = klem((p - tot + 0.02) / 0.05); u.dag.value = i === WOORD.length - 1 ? 0 : dag;
    },
    weg() { t.dispose(); m.dispose(); g.dispose(); },
  };
}
