import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Regen, water in de grond, bacteriën en dieren. Maat: die van de scène (schijf heeft straal 1, maaiveld rond y = 0). */
type Vec = T.Vector3;
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const klem = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const zacht = (a: number, b: number, v: number) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;
export const DIEREN = ["bij", "vlinder", "libel", "kikker", "salamander", "egel", "worm"] as const;
export type Dier = (typeof DIEREN)[number];

/** Hoe ver de zijkant van de schijf uitsteekt, per hoek en hoogte. Gemeten aan het model zelf. */
export function meetRand(mesh: T.Mesh, naar: T.Matrix4) {
  const A = 120, H = 14, y0 = -0.35, y1 = 0.02, r = new Float32Array(A * H), p = V(), a = mesh.geometry.attributes.position;
  for (let i = 0; i < a.count; i++) {
    p.fromBufferAttribute(a, i).applyMatrix4(naar); if (p.y > y1 || p.y < y0) continue;
    const q = Math.hypot(p.x, p.z); if (q > 1.06) continue; // verder weg zit alleen de muur
    const k = Math.floor(((Math.atan2(p.x, p.z) / TAU + 1) % 1) * A) % A, h = Math.min(H - 1, Math.floor(((p.y - y0) / (y1 - y0)) * H));
    r[h * A + k] = Math.max(r[h * A + k], q);
  }
  for (let n = 0; n < 4; n++) for (let h = 0; h < H; h++) for (let k = 0; k < A; k++) if (r[h * A + k] < 0.8) r[h * A + k] = Math.max(r[h * A + ((k + 1) % A)], r[h * A + ((k + A - 1) % A)], h ? r[(h - 1) * A + k] : 0);
  const lees = (k: number, h: number) => r[Math.min(H - 1, Math.max(0, h)) * A + ((k % A) + A) % A] || 0.96;
  return (hoek: number, y: number) => { const u = ((hoek / TAU + 1) % 1) * A - 0.5, k = Math.floor(u), f = u - k, h = Math.floor(((y - y0) / (y1 - y0)) * H); return lees(k, h) * (1 - f) + lees(k + 1, h) * f; };
}
export type Rand = ReturnType<typeof meetRand>;
const opRand = (rand: Rand, hoek: number, y: number, uit: number, naar = V()) => { const q = rand(hoek, y) + uit; return naar.set(Math.sin(hoek) * q, y, Math.cos(hoek) * q); };
/** De muur steekt op twee plekken uit; daar loopt geen water langs de grond. */
const bijMuur = (h: number) => { const a = ((h % TAU) + TAU) % TAU; return (a > 4.95 && a < 5.5) || (a > 1.8 && a < 2.35); };
/** Hier kijk je door de doorsnede in de vijver. */
const bijWater = (h: number) => h > 0.06 && h < 0.78;

export function maakRegen(rand: Rand, rnd: () => number, licht: boolean) {
  const groep = new T.Group(), weg: { dispose(): void }[] = [];
  const u = { regen: { value: 0 }, zak: { value: 0 }, na: { value: 0 }, klok: { value: 0 }, px: { value: 1 } };

  // vallende druppels
  const n = licht ? 260 : 560, p: number[] = [], s: number[] = [];
  for (let i = 0; i < n; i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * 1.18, f = rnd(), v = 0.8 + rnd() * 0.5; for (const e of [0, 1]) { p.push(Math.cos(a) * q, 0, Math.sin(a) * q); s.push(f, v, e); } }
  const rg = new T.BufferGeometry(); rg.setAttribute("position", new T.Float32BufferAttribute(p, 3)); rg.setAttribute("st", new T.Float32BufferAttribute(s, 3));
  const rm = new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `attribute vec3 st;uniform float klok;varying float vA;void main(){float f=fract(klok*st.y*1.15+st.x);float y=mix(2.5,-.02,f)+st.z*.13;
      vA=st.z*smoothstep(0.,.12,f);gl_Position=projectionMatrix*viewMatrix*vec4(position.x+(y-.8)*.05,y,position.z,1.);}`,
    fragmentShader: "varying float vA;uniform float regen;void main(){gl_FragColor=vec4(.93,.96,1.,vA*.62*regen);}",
  });
  const druppels = new T.LineSegments(rg, rm); druppels.frustumCulled = false; weg.push(rg, rm);

  // water dat langs de aardlagen naar beneden zakt
  const lp: number[] = [], ln: number[] = [], ls: number[] = [], li: number[] = [], stralen = licht ? 70 : 150, stap = 15, m = V(), m2 = V();
  for (let i = 0; i < stralen; i++) {
    let h = rnd() * TAU; while (bijMuur(h) || bijWater(h)) h = rnd() * TAU;
    const f = rnd(), diep = 0.17 + rnd() * 0.12, b = lp.length / 3, zw = rnd() * 9; let hk = h;
    for (let k = 0; k <= stap; k++) {
      const t = k / stap, y = -0.015 - diep * t; hk += Math.sin(k * 1.3 + zw) * 0.011 + (rnd() - 0.5) * 0.014;
      opRand(rand, hk, y, 0.008, m); m2.set(Math.cos(hk), 0, -Math.sin(hk));
      for (const z of [-1, 1]) { lp.push(m.x, m.y, m.z); ln.push(m2.x * z, 0, m2.z * z); ls.push(z, (diep * t) / 0.35, f, 1 - t * 0.55); }
      if (k < stap) { const q = b + k * 2; li.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); }
    }
  }
  const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(lp, 3)); lg.setAttribute("ri", new T.Float32BufferAttribute(ln, 3)); lg.setAttribute("st", new T.Float32BufferAttribute(ls, 4)); lg.setIndex(li);
  const lm = new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `attribute vec3 ri;attribute vec4 st;uniform float zak,na,klok;varying float vS,vA;void main(){vS=st.x;
      float kop=zak*1.55-st.z*.5,d=kop-st.y;vA=smoothstep(0.,.03,d)*(.28+.72*smoothstep(.42,0.,d)+.25*sin(st.y*40.-klok*5.+st.z*30.))*na;
      vec3 q=position+ri*(.0042+.0045*smoothstep(.1,0.,abs(d-.03)))*st.w;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
    fragmentShader: "varying float vS,vA;void main(){float k=1.-abs(vS);gl_FragColor=vec4(.70,.88,.97,clamp(vA*k*1.25,0.,1.));}",
  });
  const water = new T.Mesh(lg, lm); water.frustumCulled = false; weg.push(lg, lm);

  // bacteriën: slapen tot het water langskomt, vooral tussen het grind
  const bp: number[] = [], bs: number[] = [], bn = licht ? 420 : 1000;
  for (let i = 0; i < bn; i++) {
    let h = rnd() * TAU; while (bijMuur(h) || (bijWater(h) && rnd() < 0.8)) h = rnd() * TAU;
    const nest = Math.sin(h * 11) + Math.sin(h * 23 + 1), y = rnd() < 0.7 ? -0.115 - rnd() * 0.075 + nest * 0.012 : -0.04 - rnd() * 0.28;
    opRand(rand, h, y, 0.012, m); bp.push(m.x, m.y, m.z); bs.push(-y / 0.35, rnd(), rnd());
  }
  const bg = new T.BufferGeometry(); bg.setAttribute("position", new T.Float32BufferAttribute(bp, 3)); bg.setAttribute("st", new T.Float32BufferAttribute(bs, 3));
  const bm = new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 st;uniform float zak,na,klok,px;varying vec3 vK;void main(){vec4 m=modelViewMatrix*vec4(position,1.);
      float aan=smoothstep(0.,.16,zak*1.55-.22-st.x-st.y*.12)*na;float l=aan*(.45+.55*sin(klok*(1.2+st.z*2.)+st.y*40.));
      vK=mix(vec3(1.,.70,.28),vec3(.62,.95,.66),step(.6,st.z))*l;gl_PointSize=px*(.011+.017*st.y)*(.6+.6*aan)/-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: "varying vec3 vK;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vK*(pow(max(0.,1.-d),2.2)+.7*smoothstep(.34,.2,d)),1.);}",
  });
  const bac = new T.Points(bg, bm); bac.frustumCulled = false; weg.push(bg, bm);
  groep.add(water, bac);
  return { groep, druppels, u, weg() { for (const w of weg) w.dispose(); } };
}

/* ---------- Dieren ---------- */
export const verf = (g: T.BufferGeometry, kleur: string | ((p: Vec, n: Vec) => T.Color)) => {
  const h = g.index ? g.toNonIndexed() : g, a = h.attributes.position, nn = h.attributes.normal, c = new Float32Array(a.count * 3), p = V(), n = V(), vast = typeof kleur === "string" ? new T.Color(kleur) : null;
  for (let i = 0; i < a.count; i++) { const k = vast ?? (kleur as (p: Vec, n: Vec) => T.Color)(p.fromBufferAttribute(a, i), n.fromBufferAttribute(nn, i)); c.set([k.r, k.g, k.b], i * 3); }
  h.setAttribute("color", new T.BufferAttribute(c, 3)); h.deleteAttribute("uv"); return h;
};
export const bol = (x: number, y: number, z: number, sx: number, sy: number, sz: number, kleur: Parameters<typeof verf>[1], fijn = 14) => verf(new T.SphereGeometry(1, fijn, Math.round(fijn * 0.7)).scale(sx, sy, sz).translate(x, y, z), kleur);
export const pees = (a: Vec, b: Vec, r0: number, r1: number, kleur: string) => { const d = b.clone().sub(a), g = new T.CylinderGeometry(r1, r0, d.length(), 6).translate(0, d.length() / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); return verf(g.translate(a.x, a.y, a.z), kleur); };
const vorm = (pt: [number, number][], kleur: (p: Vec) => T.Color) => { const s = new T.Shape(); s.moveTo(0, 0); s.splineThru(pt.map(([x, y]) => new T.Vector2(x, y))); return verf(new T.ShapeGeometry(s, 10).rotateX(-Math.PI / 2), kleur); };
const K = (s: string) => new T.Color(s);

export function maakDieren(o: { rand: Rand; rnd: () => number; bloemen: Vec[]; blad: Vec[]; water: Vec[]; hoogte: (x: number, z: number) => number; licht: boolean }) {
  const { rnd, rand } = o, groep = new T.Group(), weg: { dispose(): void }[] = [];
  const huid = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, envMapIntensity: 0.9 }), vel = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, envMapIntensity: 0.7, side: T.DoubleSide });
  const vlies = new T.MeshStandardMaterial({ color: "#e8f2f4", transparent: true, opacity: 0.42, roughness: 0.15, side: T.DoubleSide, depthWrite: false }), schub = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: T.DoubleSide, envMapIntensity: 0.9 });
  const nat = new T.MeshStandardMaterial({ vertexColors: true, color: "#b9c4b4", roughness: 0.5, envMapIntensity: 0.35 }); // onder water: gedempt
  weg.push(huid, vel, vlies, schub, nat);
  const maakMesh = (g: T.BufferGeometry, m: T.Material, schaduw = true) => { weg.push(g); const q = new T.Mesh(g, m); q.castShadow = schaduw; return q; };
  const plekken = {} as Record<Dier, Vec>, stappen: ((t: number, dt: number, aan: number, bui: number) => void)[] = [];
  const kies = <X,>(l: X[]) => l[Math.floor(rnd() * l.length)];
  const kijk = (g: T.Object3D, d: Vec, hel = 0) => { g.rotation.set(0, 0, 0); g.rotation.order = "YXZ"; g.rotation.y = Math.atan2(d.x, d.z); g.rotation.x = hel; };
  /** Vlucht van plek naar plek: op elke plek even blijven, dan met een boogje door. */
  const vlucht = (route: Vec[], duur: number, rust: number, boog: number) => (t: number, uit: Vec, richting: Vec) => {
    const k = Math.floor(t / duur), f = t / duur - k, a = route[((k % route.length) + route.length) % route.length], b = route[(((k + 1) % route.length) + route.length) % route.length], w = zacht(rust, 1, f);
    uit.lerpVectors(a, b, w); uit.y += Math.sin(w * Math.PI) * boog; richting.subVectors(b, a).setY(0); return w;
  };

  /* Wilde bijen */
  // het dier dat je kunt kiezen blijft bij bloemen aan de rand, uit de schaduw van de bomen
  const vrij = o.bloemen.filter((b) => Math.hypot(b.x, b.z) > 0.5 && !o.blad.some((q) => Math.hypot(q.x - b.x, q.z - b.z) < 0.24)), open = vrij.length > 3 ? vrij : o.bloemen;
  const buurt = (n: number, ver: number) => { const m = kies(open), l = open.filter((b) => b.distanceTo(m) < ver); return Array.from({ length: n }, () => kies(l)); };
  const voor = o.bloemen.filter((b) => b.z > -0.25), bijLijf = mergeGeometries([
    bol(0, 0, -0.013, 0.0078, 0.0076, 0.0135, (p) => K(Math.sin((p.z + 0.02) * 900) > 0.15 ? "#c98a35" : "#2b1b0e")), bol(0, 0.001, 0.003, 0.0076, 0.0078, 0.0076, "#b8792c"), bol(0, -0.0005, 0.0122, 0.0056, 0.0056, 0.0044, "#241812"),
    pees(V(0.002, 0.003, 0.015), V(0.005, 0.006, 0.021), 0.0005, 0.0004, "#1a120c"), pees(V(-0.002, 0.003, 0.015), V(-0.005, 0.006, 0.021), 0.0005, 0.0004, "#1a120c"),
  ])!, bijVlerk = new T.CircleGeometry(1, 12).scale(0.0145, 0.0062, 1).rotateX(-Math.PI / 2).translate(0.0145, 0, -0.004);
  weg.push(bijLijf, bijVlerk);
  const bijen = o.licht ? 7 : 12;
  for (let i = 0; i < bijen; i++) {
    const g = new T.Group(), l = new T.Mesh(bijLijf, huid), v1 = new T.Mesh(bijVlerk, vlies), v2 = new T.Mesh(bijVlerk, vlies); l.castShadow = true; v1.position.set(0.003, 0.007, 0.002); v2.position.copy(v1.position).setX(-0.003); g.add(l, v1, v2); groep.add(g);
    const vl = vlucht((i ? Array.from({ length: 6 }, () => kies(voor.length ? voor : o.bloemen)) : buurt(6, 0.35)).map((b) => b.clone().add(V(0, i ? 0.018 : 0.05, 0))), 4.6 + rnd() * 2.4, 0.42, 0.16 + rnd() * 0.12), zaad = rnd() * 60, d = V(), maat = 1.1 + rnd() * 0.35;
    if (!i) plekken.bij = g.position;
    stappen.push((t, _dt, aan, bui) => {
      const w = vl(t + zaad, g.position, d), beweegt = Math.sin(w * Math.PI);
      g.position.x += Math.sin(t * 7 + zaad) * 0.004 + Math.sin(t * 2.3 + zaad) * 0.03 * beweegt; g.position.y += Math.sin(t * 9 + zaad) * 0.003; g.position.z += Math.cos(t * 6 + zaad) * 0.004;
      kijk(g, d, -0.15 * beweegt); const f = Math.sin(t * 95 + zaad) * 0.75 + 0.25; v1.rotation.z = f; v2.rotation.z = Math.PI - f; v2.rotation.y = 0;
      g.scale.setScalar(maat * zacht(i / bijen * 0.6, i / bijen * 0.6 + 0.3, aan) * (1 - bui) + 1e-4);
    });
  }

  /* Citroenvlinders */
  const geel = (p: Vec) => K("#f0e46a").lerp(K("#d8c23c"), klem(Math.hypot(p.x, p.z) * 14)).lerp(K("#e07b2e"), Math.hypot(p.x - 0.022, p.z - 0.002) < 0.0032 ? 1 : 0);
  const vlVleugel = mergeGeometries([vorm([[0.006, 0.012], [0.03, 0.031], [0.041, 0.028], [0.036, 0.012], [0.03, 0], [0, -0.004]], geel), vorm([[0.018, 0.002], [0.033, -0.004], [0.032, -0.018], [0.02, -0.028], [0.007, -0.02], [0, -0.006]], geel)])!, vlLijf = mergeGeometries([bol(0, 0, -0.004, 0.0021, 0.0021, 0.013, "#5b5636"), bol(0, 0.0005, 0.0095, 0.0026, 0.0026, 0.003, "#4a4530"), pees(V(0.001, 0.001, 0.011), V(0.006, 0.006, 0.022), 0.0004, 0.0005, "#6b4a35"), pees(V(-0.001, 0.001, 0.011), V(-0.006, 0.006, 0.022), 0.0004, 0.0005, "#6b4a35")])!;
  weg.push(vlVleugel, vlLijf);
  for (let i = 0; i < (o.licht ? 2 : 3); i++) {
    const g = new T.Group(), a = new T.Mesh(vlVleugel, schub), b = new T.Mesh(vlVleugel, schub), l = new T.Mesh(vlLijf, huid); a.castShadow = b.castShadow = true; b.scale.x = -1; g.add(a, b, l); groep.add(g);
    const vl = vlucht((i ? Array.from({ length: 5 }, () => kies(o.bloemen)) : buurt(5, 0.6)).map((b) => b.clone().add(V(0, i ? 0.03 : 0.06, 0))), 8 + i * 1.7, 0.3, 0.34), zaad = i * 13.7, d = V(); if (!i) plekken.vlinder = g.position;
    stappen.push((t, _dt, aan, bui) => {
      const w = vl(t + zaad, g.position, d), los = Math.sin(w * Math.PI), kl = Math.sin(t * (9 + 5 * los) + zaad) * los;
      g.position.y += Math.sin(t * 5.1 + zaad) * 0.05 * los; g.position.x += Math.sin(t * 1.9 + zaad) * 0.11 * los; g.position.z += Math.cos(t * 1.6 + zaad) * 0.09 * los;
      kijk(g, d, -0.25 * los); const f = los > 0.03 ? 0.35 + kl * 0.95 : 0.85 + Math.sin(t * 0.9 + zaad) * 0.4; a.rotation.z = f; b.rotation.z = -f; g.scale.setScalar(1.35 * zacht(0.25 + i * 0.15, 0.55 + i * 0.15, aan) * (1 - bui) + 1e-4);
    });
  }

  /* Libel boven de vijver */
  {
    const blauw = (p: Vec) => K(Math.sin((p.z + 0.1) * 420) > 0.75 ? "#16242c" : "#3f8fbd"), vlg = (lang: number, z: number) => new T.CircleGeometry(1, 14).scale(lang, 0.0082, 1).rotateX(-Math.PI / 2).translate(lang, 0, z);
    const g = new T.Group(), lijf = maakMesh(mergeGeometries([bol(0, 0, -0.046, 0.0034, 0.0034, 0.042, blauw), bol(0, 0.001, 0, 0.0068, 0.008, 0.0115, "#2c5f55"), bol(0, 0.001, 0.0145, 0.0072, 0.0058, 0.005, "#6d9f3a")])!, vel), vg = mergeGeometries([vlg(0.033, 0.003), vlg(0.03, -0.0075)])!, a = maakMesh(vg, vlies, false), b = new T.Mesh(vg, vlies);
    a.position.y = b.position.y = 0.008; g.add(lijf, a, b); groep.add(g); plekken.libel = g.position;
    const vrijWater = o.water.filter((w) => w.z > 0.1), basis = vrijWater.length ? vrijWater : o.water, vl = vlucht(Array.from({ length: 7 }, () => kies(basis).clone().add(V(0, 0.13 + rnd() * 0.16, 0))), 3.4, 0.62, 0.03), d = V(), oud = V(0, 0, 1);
    stappen.push((t, dt, aan, bui) => { const w = vl(t, g.position, d); g.position.y += Math.sin(t * 3) * 0.006; oud.lerp(d.normalize(), 1 - Math.exp(-dt * 5)); kijk(g, oud, 0.3 * Math.sin(w * Math.PI)); const f = Math.sin(t * 70) * 0.35; a.rotation.z = f + 0.1; b.rotation.z = Math.PI - f - 0.1; g.scale.setScalar(1.3 * zacht(0.1, 0.4, aan) * (1 - bui) + 1e-4); });
  }

  /* Groene kikker op een lelieblad */
  {
    const groen = (p: Vec, n: Vec) => K("#6f8f35").lerp(K("#d9d6a6"), zacht(-0.05, -0.6, n.y)).lerp(K("#3d4d1f"), Math.sin(p.x * 420) * Math.sin(p.z * 380 + 1) > 0.42 && n.y > 0.1 ? 0.75 : 0).lerp(K("#a9c25a"), Math.abs(p.x) < 0.0016 && n.y > 0.5 ? 0.8 : 0), G = "#667f33";
    const poot = (s: number) => [pees(V(s * 0.014, 0.01, 0.017), V(s * 0.022, 0.001, 0.026), 0.0036, 0.0026, G), pees(V(s * 0.022, 0.001, 0.026), V(s * 0.024, 0, 0.034), 0.0024, 0.0012, G), bol(s * 0.021, 0.009, -0.014, 0.0072, 0.0078, 0.0165, groen), pees(V(s * 0.025, 0.004, -0.024), V(s * 0.029, 0.002, 0.004), 0.0044, 0.003, G), pees(V(s * 0.029, 0.002, 0.004), V(s * 0.036, 0.0005, 0.02), 0.0028, 0.001, G), bol(s * 0.0095, 0.0288, 0.0235, 0.0052, 0.0054, 0.0052, "#8a8f3a", 10), bol(s * 0.0118, 0.0295, 0.0256, 0.0034, 0.0036, 0.0032, "#11130d", 8)];
    const g = maakMesh(mergeGeometries([bol(0, 0.015, -0.004, 0.0185, 0.0145, 0.0265, groen, 18), bol(0, 0.021, 0.0165, 0.0165, 0.0108, 0.0165, groen, 18), ...poot(1), ...poot(-1)])!, vel), x = 0.44, z = 0.5; // in de buurt van de lelies rechtsvoor
    g.position.set(x, o.hoogte(x, z), z); g.rotation.y = 0.35; groep.add(g); plekken.kikker = g.position;
    stappen.push((t, _dt, aan) => { const a = Math.pow(Math.max(0, Math.sin(t * 2.1)), 3) * 0.05; g.scale.set(1.55 * (1 + a), 1.55 * (1 + a * 0.6), 1.55).multiplyScalar(zacht(0.15, 0.4, aan) + 1e-4); });
  }

  /* Egel op het kale stukje tussen de muren */
  {
    const st = new T.ConeGeometry(0.00075, 0.0125, 4).translate(0, 0.006, 0), N = 620, stekels = new T.InstancedMesh(verf(st, (p) => K("#4b3a2a").lerp(K("#d9c6a2"), klem(p.y / 0.0125))), huid, N), dm = new T.Object3D(), q = V();
    for (let i = 0; i < N; i++) { const y = 1 - (i / N) * 1.08, a = i * 2.39996, rr = Math.sqrt(Math.max(0, 1 - y * y)); q.set(Math.cos(a) * rr, y, Math.sin(a) * rr); dm.position.set(q.x * 0.0215, 0.0175 + q.y * 0.0185, -0.004 + q.z * 0.0285); dm.quaternion.setFromUnitVectors(V(0, 1, 0), V(q.x + (rnd() - 0.5) * 0.4, q.y * 0.9 + 0.12, q.z - 0.55 + (rnd() - 0.5) * 0.4).normalize()); dm.scale.setScalar(q.z > 0.82 ? 0.001 : 0.85 + rnd() * 0.35); dm.updateMatrix(); stekels.setMatrixAt(i, dm.matrix); }
    stekels.castShadow = true; weg.push(stekels.geometry, stekels);
    const g = new T.Group(), lijf = maakMesh(mergeGeometries([bol(0, 0.0165, -0.004, 0.0215, 0.0175, 0.028, "#5a4635", 18), bol(0, 0.0125, 0.023, 0.0118, 0.0105, 0.0125, "#a58a68"), verf(new T.ConeGeometry(0.0072, 0.02, 10).rotateX(Math.PI / 2).translate(0, 0.0105, 0.039), "#b59a77"), bol(0, 0.0115, 0.0495, 0.0024, 0.0022, 0.002, "#14100d", 8), bol(0.0068, 0.0165, 0.031, 0.0017, 0.0018, 0.0017, "#0d0b0a", 8), bol(-0.0068, 0.0165, 0.031, 0.0017, 0.0018, 0.0017, "#0d0b0a", 8), bol(0.0098, 0.021, 0.0205, 0.0036, 0.0038, 0.0016, "#8b7054", 8), bol(-0.0098, 0.021, 0.0205, 0.0036, 0.0038, 0.0016, "#8b7054", 8)])!, huid);
    g.add(lijf, stekels); groep.add(g); plekken.egel = g.position;
    const a = V(-0.17, 0, -0.15), b = V(0.0, 0, -0.02), h: number[] = []; for (let i = 0; i <= 12; i++) h.push(o.hoogte(a.x + ((b.x - a.x) * i) / 12, a.z + ((b.z - a.z) * i) / 12));
    let kant = 0;
    stappen.push((t, dt, aan) => {
      const f = (t / 26) % 2, heen = f < 1, u0 = zacht(0.06, 0.94, heen ? f : 2 - f), u = u0 * 12, i = Math.min(11, Math.floor(u)), loopt = Math.min(1, 8 * u0 * (1 - u0));
      g.position.lerpVectors(a, b, u0); g.position.y = h[i] + (h[i + 1] - h[i]) * (u - i) + Math.abs(Math.sin(t * 7)) * 0.0022 * loopt; const doel = Math.atan2(b.x - a.x, b.z - a.z) + (heen ? 0 : Math.PI); kant += (doel - kant) * (1 - Math.exp(-dt * 1.6));
      g.rotation.set(Math.sin(t * 1.3) * 0.05, kant + Math.sin(t * 0.8) * 0.2, Math.sin(t * 7) * 0.035 * loopt); g.scale.setScalar(1.9 * zacht(0.4, 0.75, aan) + 1e-4);
    });
  }

  /* Dieren die langs de doorsnede bewegen: salamander in het water, regenworm in de aarde */
  const slang = (naam: Dier, w: { r: number; lang: number; van: number; tot: number; y: number; golf: number; gang: number; snel: number; dik: (u: number) => number; plat: number; kleur: (u: number, op: number, k: number) => T.Color; mat: T.Material; poten?: boolean }) => {
    const N = 34, S = 9, pos = new Float32Array((N + 1) * S * 3), nor = new Float32Array(pos.length), kl = new Float32Array(pos.length), ix: number[] = [];
    for (let i = 0; i <= N; i++) for (let k = 0; k < S; k++) { const c = w.kleur(i / N, Math.sin((k / S) * TAU), k); kl.set([c.r, c.g, c.b], (i * S + k) * 3); if (i < N) { const a = i * S + k, b = i * S + ((k + 1) % S); ix.push(a, b, a + S, b, b + S, a + S); } }
    const g = new T.BufferGeometry(), ap = new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage), an = new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage); g.setAttribute("position", ap); g.setAttribute("normal", an); g.setAttribute("color", new T.BufferAttribute(kl, 3)); g.setIndex(ix);
    const m = maakMesh(g, w.mat, false); m.frustumCulled = false; groep.add(m); const plek = V(); plekken[naam] = plek;
    const poten = w.poten ? [0.3, 0.3, 0.62, 0.62].map(() => { const q = maakMesh(pees(V(), V(0, 1, 0), 0.0034, 0.0018, "#2f4552"), w.mat, false); groep.add(q); return q; }) : [];
    const pt = Array.from({ length: N + 1 }, () => V()), ra = V(), uit = V(), op = V(), as = V(0, 1, 0);
    stappen.push((t, _dt, aan) => {
      const groot = zacht(0.05, 0.4, aan), sp = w.tot - w.van, f = (t * w.snel) % 2, heen = f < 1, h0 = zacht(0, 1, heen ? f : 2 - f), z = heen ? 1 : -1; m.visible = groot > 0.01; for (const q of poten) q.visible = m.visible;
      for (let i = 0; i <= N; i++) { const u = i / N, hk = w.van + sp * h0 - z * u * w.lang, y = w.y + Math.sin(h0 * 5 + 1) * w.gang + Math.sin(u * 9 - t * 5.2) * w.golf * (0.25 + u); opRand(rand, hk, y, w.r * 0.9, pt[i]); }
      plek.copy(pt[8]);
      for (let i = 0; i <= N; i++) {
        ra.subVectors(pt[Math.min(N, i + 1)], pt[Math.max(0, i - 1)]).normalize(); uit.set(pt[i].x, 0, pt[i].z).normalize(); op.crossVectors(ra, uit).normalize(); if (op.y < 0) op.negate(); const d = w.r * w.dik(i / N) * groot;
        for (let k = 0; k < S; k++) { const a = (k / S) * TAU, c = Math.cos(a) * z, s = Math.sin(a), j = (i * S + k) * 3; nor[j] = uit.x * c + op.x * s; nor[j + 1] = uit.y * c + op.y * s; nor[j + 2] = uit.z * c + op.z * s; pos[j] = pt[i].x + (uit.x * c * w.plat + op.x * s) * d; pos[j + 1] = pt[i].y + (uit.y * c * w.plat + op.y * s) * d; pos[j + 2] = pt[i].z + (uit.z * c * w.plat + op.z * s) * d; }
      }
      ap.needsUpdate = an.needsUpdate = true;
      poten.forEach((q, k) => { const i = k < 2 ? 9 : 19, boven = k % 2 ? 1 : -1; q.position.copy(pt[i]); ra.subVectors(pt[i - 1], pt[i + 1]).normalize(); uit.set(pt[i].x, 0, pt[i].z).normalize(); op.set(0, boven, 0).addScaledVector(uit, 0.55).addScaledVector(ra, Math.sin(t * 5.2 + k * 1.7) * 0.8 - 0.2).normalize(); q.quaternion.setFromUnitVectors(as, op); q.scale.set(groot, 0.026 * groot + 1e-4, groot); });
    });
  };
  slang("salamander", { r: 0.0138, lang: 0.165, van: 0.34, tot: 0.52, y: -0.115, golf: 0.0075, gang: 0.018, snel: 0.06, plat: 0.85, mat: nat, poten: true, dik: (u) => (u < 0.16 ? 0.72 + 0.4 * Math.sin((u / 0.16) * Math.PI * 0.62) : u < 0.24 ? 0.92 : u < 0.58 ? 1.05 : 1.05 * Math.pow(Math.max(0, 1 - (u - 0.58) / 0.42), 0.6) + 0.04) * Math.min(1, Math.sqrt(u * 11) + 0.03), kleur: (u, op, k) => (op < -0.3 ? K("#e0601a") : K("#3f6f8c").lerp(K("#16242d"), (Math.floor(u * 34) * 5 + k * 3) % 5 === 0 ? 0.65 : op > 0.8 ? 0.35 : 0)) });
  slang("worm", { r: 0.0052, lang: 0.17, van: -0.62, tot: -0.14, y: -0.085, golf: 0.007, gang: 0.018, snel: 0.03, plat: 1, mat: vel, dik: (u) => Math.min(1, Math.sqrt(u * 7) + 0.03, Math.sqrt((1 - u) * 7) + 0.03) * (u > 0.26 && u < 0.35 ? 1.22 : 1), kleur: (u, op) => (u > 0.26 && u < 0.35 ? K("#b8705c") : K("#93473c").lerp(K("#6b322c"), (Math.floor(u * 34) % 2) * 0.35 + op * 0.2)) });

  return { groep, plekken, stap(t: number, dt: number, aan: number, bui: number) { for (const s of stappen) s(t, dt, aan, bui); }, weg() { for (const w of weg) w.dispose(); } };
}
