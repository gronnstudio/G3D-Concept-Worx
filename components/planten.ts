import * as T from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

/** Alles hier staat in de maat van het model zelf (de schijf is daar 0,46 breed). */
type Uni = { tijd: { value: number }; wind: { value: number }; hand: Record<string, { value: unknown }> };
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);

class Bouw {
  p: number[] = []; n: number[] = []; c: number[] = []; h: number[] = [];
  /** Driehoek met per hoek een kleur en een hoogte (0 = grond, 1 = top) voor de wind. */
  drie(a: T.Vector3, b: T.Vector3, d: T.Vector3, k: T.Color[], hs: number[], n: T.Vector3) {
    [a, b, d].forEach((q, i) => { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.c.push(k[i].r, k[i].g, k[i].b); this.h.push(hs[i]); });
  }
  /** Eén normaal per blad of halm: rustiger licht, en de hoekpunten kunnen gedeeld worden. */
  blad(voet: T.Vector3, richting: T.Vector3, lang: number, breed: number, knik: number, k0: T.Color, k1: T.Color, h0: number, h1: number) {
    const d = richting.clone().normalize(), z = d.clone().cross(V(0, 1, 0)); if (z.lengthSq() < 0.01) z.set(1, 0, 0); z.normalize();
    const m = voet.clone().addScaledVector(d, lang * 0.45), t = voet.clone().addScaledVector(d, lang).add(V(0, -knik * lang, 0)), l = m.clone().addScaledVector(z, breed).add(V(0, breed * 0.35, 0)), r = m.clone().addScaledVector(z, -breed).add(V(0, breed * 0.35, 0)), km = k0.clone().lerp(k1, 0.55), hm = (h0 + h1) / 2, n = z.clone().cross(d); if (n.y < 0) n.negate(); n.lerp(V(0, 1, 0), 0.55).normalize();
    this.drie(voet, l, m, [k0, km, km], [h0, hm, hm], n); this.drie(voet, m, r, [k0, km, km], [h0, hm, hm], n);
    this.drie(l, t, m, [km, k1, km], [hm, h1, hm], n); this.drie(m, t, r, [km, k1, km], [hm, h1, hm], n);
  }
  halm(a: number, lang: number, helling: number, breed: number, k0: T.Color, k1: T.Color, x = 0, z = 0) {
    const co = Math.cos(a), si = Math.sin(a), pt = (u: number) => V(x + co * helling * u * u * lang, lang * u * (1 - helling * 0.35 * u), z + si * helling * u * u * lang), w = V(-si * breed, 0, co * breed);
    const u = [0, 0.4, 0.75, 1], n = V(co * 0.45, 1, si * 0.45).normalize(), kl = u.map((v) => k0.clone().lerp(k1, Math.pow(v, 0.8)));
    for (let i = 0; i < 3; i++) {
      const p0 = pt(u[i]), p1 = pt(u[i + 1]), b0 = 1 - u[i] * 0.55, b1 = i === 2 ? 0 : 1 - u[i + 1] * 0.55, h0 = u[i] * lang, h1 = u[i + 1] * lang;
      const a0 = p0.clone().addScaledVector(w, b0), a1 = p0.clone().addScaledVector(w, -b0), c0 = p1.clone().addScaledVector(w, b1), c1 = p1.clone().addScaledVector(w, -b1);
      this.drie(a0, a1, c0, [kl[i], kl[i], kl[i + 1]], [h0, h0, h1], n); if (b1) this.drie(a1, c1, c0, [kl[i], kl[i + 1], kl[i + 1]], [h0, h1, h1], n);
    }
    return pt(1);
  }
  klaar() {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(this.n, 3)); g.setAttribute("color", new T.Float32BufferAttribute(this.c, 3)); g.setAttribute("hh", new T.Float32BufferAttribute(this.h, 1));
    return mergeVertices(g, 1e-5);
  }
}

export function maakPlanten(punten: { blad: T.Vector3[]; planten: T.Vector3[]; water: T.Vector3[] }, rnd: () => number, licht: boolean, uni: Uni) {
  const k = (s: string) => new T.Color(s), groep = new T.Group(), weg: { dispose(): void }[] = [];
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.78, envMapIntensity: 0.75 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.tijd = uni.tijd; s.uniforms.wind = uni.wind; Object.assign(s.uniforms, uni.hand);
    s.vertexShader = "attribute float hh;uniform float tijd,wind,streel;uniform vec3 ro,rd;\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 pl=instanceMatrix[3].xyz;float vl=sin(tijd*1.25+pl.x*9.+pl.z*7.)+.45*sin(tijd*3.1+pl.x*31.+pl.y*17.);
        transformed.xz+=vec2(vl,vl*.55+.3*sin(tijd*2.3+pl.z*23.))*hh*hh*.055*wind;
        // de hand van de bezoeker duwt het blad opzij
        vec3 naarH=pl-ro;naarH-=rd*dot(naarH,rd);float ah=length(naarH);vec3 duw=(naarH/max(ah,.001)+vec3(0.,-.5,0.))*exp(-ah*ah*420.)*streel*hh*hh*.034;
        transformed+=transpose(mat3(instanceMatrix))*duw/dot(instanceMatrix[0].xyz,instanceMatrix[0].xyz);
      #endif`);
    // blad laat licht door: de achterkant blijft warm in plaats van zwart
    s.fragmentShader = s.fragmentShader.replace("float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;", "float faceDirection = 1.0;")
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal=normalize(vNormal);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(.05,.06,.01);");
  };
  weg.push(mat);
  const dm = new T.Object3D(), tint = new T.Color();
  const zet = (g: T.BufferGeometry, plek: T.Vector3[], maat: () => number, kleur: () => T.Color, kantel = 0.16, zak = 0.002) => {
    const m = new T.InstancedMesh(g, mat, plek.length);
    plek.forEach((p, i) => { dm.position.set(p.x, p.y - zak, p.z); dm.rotation.set((rnd() - 0.5) * kantel, rnd() * 6.283, (rnd() - 0.5) * kantel); dm.scale.setScalar(maat()); dm.updateMatrix(); m.setMatrixAt(i, dm.matrix); m.setColorAt(i, kleur()); });
    m.castShadow = m.receiveShadow = true; m.frustumCulled = false; groep.add(m); weg.push(g, m);
  };

  /* Bomen: takjes met samengesteld, fijn blad */
  const tak = new Bouw(), b0 = k("#2c4419"), b1 = k("#6f8f3c");
  for (let i = 0; i < 5; i++) {
    const u = i / 5, voet = V(u * 0.8, -u * u * 0.26, 0);
    for (const z of [-1, 1]) tak.blad(voet, V(0.55, -0.12 - u * 0.3, z * 0.95), 0.46 * (1 - u * 0.35), 0.085, 0.22, b0, b1, 0.35 + u * 0.4, 0.6 + u * 0.4);
  }
  tak.blad(V(0.8, -0.17, 0), V(1, -0.5, 0), 0.4, 0.08, 0.2, b0, b1, 0.8, 1);
  const groei = (n: number) => { const uit: T.Vector3[] = []; for (let i = 0; i < n; i++) { const p = punten.blad[Math.floor(rnd() * punten.blad.length)]; uit.push(p.clone().add(V((rnd() - 0.5) * 0.035, (rnd() - 0.35) * 0.035, (rnd() - 0.5) * 0.035))); } return uit; };
  zet(tak.klaar(), groei(licht ? 1000 : 1900), () => 0.026 + rnd() * 0.024, () => tint.setHSL(0.17 + rnd() * 0.12, 0.2 + rnd() * 0.3, 0.5 + rnd() * 0.42).clone(), 0.9, 0);

  /* Bodem: de punten worden verdeeld over gras, kruid, varen en bloemen; langs het water komt riet */
  const vak = new Map<string, number>(); punten.water.forEach((w) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) vak.set(`${Math.round(w.x / 0.028) + a},${Math.round(w.z / 0.028) + b}`, 1); });
  const nat = (p: T.Vector3) => vak.has(`${Math.round(p.x / 0.028)},${Math.round(p.z / 0.028)}`);
  const soort: Record<"gras" | "pol" | "kruid" | "varen" | "paars" | "wit" | "riet", T.Vector3[]> = { gras: [], pol: [], kruid: [], varen: [], paars: [], wit: [], riet: [] };
  punten.planten.forEach((p, i) => {
    if ((licht && i % 2) || p.y < -0.107) return; // lager liggen alleen de lelies, die blijven vrij
    const veld = Math.sin(p.x * 17 + 1.3) + Math.cos(p.z * 14 - p.x * 9), r = rnd(); // planten groeien in groepjes
    if (nat(p)) { if (r < 0.1 && soort.riet.length < 26) soort.riet.push(p); else if (r > 0.55) soort.kruid.push(p); }
    else if (veld > 0.95 && r < 0.3) soort.paars.push(p);
    else if (veld < -0.9 && r < 0.28) soort.wit.push(p);
    else if (r > 0.93) soort.varen.push(p);
    else if (r > 0.86) soort.pol.push(p);
    else if (r > 0.58) soort.kruid.push(p);
    else soort.gras.push(p);
  });
  const gras = new Bouw(); for (let i = 0; i < 11; i++) gras.halm(i * 2.4, 0.65 + rnd() * 0.4, 0.35 + rnd() * 0.6, 0.026, k("#26351a"), k(i % 4 ? "#788b43" : "#a9a062"), (rnd() - 0.5) * 0.35, (rnd() - 0.5) * 0.35);
  zet(gras.klaar(), soort.gras, () => 0.026 + rnd() * 0.022, () => tint.setHSL(0.19 + rnd() * 0.07, 0.3, 0.6 + rnd() * 0.34).clone());
  const pol = new Bouw(); for (let i = 0; i < 26; i++) pol.halm(i * 2.4, 0.7 + rnd() * 0.45, 0.55 + rnd() * 0.75, 0.017, k("#3e4d22"), k(i % 3 ? "#a8ad66" : "#cbb98a"), (rnd() - 0.5) * 0.16, (rnd() - 0.5) * 0.16);
  zet(pol.klaar(), soort.pol, () => 0.055 + rnd() * 0.035, () => tint.setHSL(0.17 + rnd() * 0.08, 0.2, 0.78 + rnd() * 0.18).clone());
  const kruid = new Bouw(); for (let i = 0; i < 15; i++) { const a = i * 2.4, u = i / 15; kruid.blad(V(Math.cos(a) * 0.1, 0.05 + (1 - u) * 0.4, Math.sin(a) * 0.1), V(Math.cos(a), 0.75 - u * 0.7, Math.sin(a)), 0.42 + rnd() * 0.16, 0.13, 0.12, k("#213817"), k("#63823a"), 0.25, 0.6); }
  zet(kruid.klaar(), soort.kruid, () => 0.024 + rnd() * 0.02, () => tint.setHSL(0.22 + rnd() * 0.08, 0.32, 0.55 + rnd() * 0.36).clone(), 0.4);
  const varen = new Bouw(); for (let v = 0; v < 8; v++) { const a = v * 0.785 + rnd() * 0.3, d = V(Math.cos(a), 0, Math.sin(a)), z = V(-d.z, 0, d.x); for (let i = 1; i < 9; i++) { const u = i / 9, q = d.clone().multiplyScalar(u * 0.85).add(V(0, 0.62 * Math.sin(u * 2.3), 0)); for (const s of [-1, 1]) varen.blad(q, z.clone().multiplyScalar(s).addScaledVector(d, 0.45), 0.25 * (1.08 - u), 0.034, 0.2, k("#284617"), k("#6a8f3c"), u * 0.5, u * 0.7); } }
  zet(varen.klaar(), soort.varen, () => 0.05 + rnd() * 0.028, () => tint.setHSL(0.23, 0.22, 0.78 + rnd() * 0.18).clone());
  const paars = new Bouw(); for (let i = 0; i < 9; i++) { const t = paars.halm(i * 2.4, 0.8 + rnd() * 0.35, 0.22 + rnd() * 0.2, 0.012, k("#40521f"), k("#7f8f4d"), (rnd() - 0.5) * 0.25, (rnd() - 0.5) * 0.25); for (let j = 0; j < 7; j++) { const a = j * 2.4; paars.blad(t.clone().add(V(0, -0.045 * j + 0.05, 0)), V(Math.cos(a), 0.65, Math.sin(a)), 0.075, 0.028, 0, k("#6a5590"), k("#b9a3d6"), 0.75, 0.85); } }
  zet(paars.klaar(), soort.paars, () => 0.042 + rnd() * 0.026, () => tint.setHSL(0.75, 0.1, 0.88 + rnd() * 0.1).clone());
  const wit = new Bouw(); for (let i = 0; i < 8; i++) { const t = wit.halm(i * 2.4, 0.65 + rnd() * 0.4, 0.35 + rnd() * 0.3, 0.012, k("#40521f"), k("#7f8f4d"), (rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3); for (let j = 0; j < 8; j++) { const a = j * 0.785; wit.blad(t.clone(), V(Math.cos(a), 0.5, Math.sin(a)), 0.1, 0.034, 0, k("#d9cf9a"), k("#f7f3ea"), 0.7, 0.8); } }
  zet(wit.klaar(), soort.wit, () => 0.036 + rnd() * 0.024, () => tint.setHSL(0.1, 0.1, 0.94).clone());
  const riet = new Bouw(); for (let i = 0; i < 13; i++) riet.halm(i * 2.4, 0.75 + rnd() * 0.4, 0.12 + rnd() * 0.3, 0.017, k("#34491c"), k(i % 4 ? "#8da053" : "#b79c63"), (rnd() - 0.5) * 0.22, (rnd() - 0.5) * 0.22);
  zet(riet.klaar(), soort.riet, () => 0.07 + rnd() * 0.05, () => tint.setHSL(0.2 + rnd() * 0.04, 0.2, 0.8 + rnd() * 0.15).clone());
  return { groep, bloemen: [...soort.paars, ...soort.wit], weg() { for (const w of weg) w.dispose(); } };
}
