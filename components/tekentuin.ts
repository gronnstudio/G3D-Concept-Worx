import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bol, pees, verf } from "./leven";
import { maakPlanten } from "./planten";

/** Van potloodlijn naar tuin. Alles op een schijf met straal 1; de getekende vijver bepaalt grond, water en beplanting. */
export type Punt = [number, number];
export const EXTRA = ["boom", "muur", "steiger", "bloemen"] as const;
export type Extra = (typeof EXTRA)[number];
export type Vorm = { lijn: Punt[]; opp: number; lang: number; smal: number; rond: number; bol: number };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), TAU = Math.PI * 2, M = 2.175, WATER = -0.024;
const klem = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v)), zacht = (a: number, b: number, v: number) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };

/** Maakt van een losse krabbel een vloeiende, gesloten vorm. Geeft null als er geen vijver in te zien is. */
export function leesVorm(ruw: Punt[]): Vorm | null {
  if (ruw.length < 6) return null;
  const N = 110, p = [...ruw, ruw[0]], s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const tot = s[s.length - 1]; if (tot < 0.6) return null;
  let l: Punt[] = []; for (let k = 0, i = 1; k < N; k++) { const d = (k / N) * tot; while (i < s.length - 1 && s[i] < d) i++; const f = (d - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]); l.push([p[i - 1][0] + (p[i][0] - p[i - 1][0]) * f, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * f]); }
  for (let n = 0; n < 9; n++) l = l.map((q, i) => { const a = l[(i + N - 1) % N], b = l[(i + 1) % N]; return [q[0] * 0.5 + (a[0] + b[0]) * 0.25, q[1] * 0.5 + (a[1] + b[1]) * 0.25]; });
  l = l.map(([x, z]) => { const r = Math.hypot(x, z), m = r > 0.78 ? 0.78 / r : 1; return [x * m, z * m]; });
  let opp = 0, om = 0; l.forEach((q, i) => { const b = l[(i + 1) % N]; opp += q[0] * b[1] - b[0] * q[1]; om += Math.hypot(b[0] - q[0], b[1] - q[1]); }); if (opp < 0) l.reverse(); opp = Math.abs(opp) / 2; if (opp < 0.09) return null;
  let lang = 0, smal = 9; for (let k = 0; k < 24; k++) { const c = Math.cos((k / 24) * Math.PI), d = Math.sin((k / 24) * Math.PI); let a = 9, b = -9; for (const [x, z] of l) { const v = x * c + z * d; a = Math.min(a, v); b = Math.max(b, v); } lang = Math.max(lang, b - a); smal = Math.min(smal, b - a); }
  const g = [...l].sort((a, b) => a[0] - b[0] || a[1] - b[1]), helft = (q: Punt[]) => { const h: Punt[] = []; for (const c of q) { while (h.length > 1) { const [a, b] = [h[h.length - 2], h[h.length - 1]]; if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0) break; h.pop(); } h.push(c); } h.pop(); return h; }, om2 = [...helft(g), ...helft(g.reverse())];
  let ho = 0; om2.forEach((q, i) => { const b = om2[(i + 1) % om2.length]; ho += q[0] * b[1] - b[0] * q[1]; });
  return { lijn: l, opp, lang, smal, rond: (4 * Math.PI * opp) / (om * om), bol: opp / (Math.abs(ho) / 2) };
}

/** Afstand tot de waterkant: negatief in de vijver, positief op het land. */
const afstand = (l: Punt[], x: number, z: number) => { let d = 9, in_ = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [ax, az] = l[j], [bx, bz] = l[i], vx = bx - ax, vz = bz - az, t = klem(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz + 1e-9)); d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t)); if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) in_ = !in_; } return in_ ? -d : d; };
const hobbel = (x: number, z: number) => (Math.sin(x * 7.1 + z * 3) + Math.sin(z * 8.3 - x * 4.1)) * 0.009;
/** Eerst een ondiepe moerasrand, daarna de diepte in. */
const hoogte = (d: number, x: number, z: number) => (d > 0 ? 0.004 + zacht(0, 0.12, d) * (0.022 + hobbel(x, z)) : -0.055 * zacht(0, 0.035, -d) - 0.2 * zacht(0.075, 0.2, -d));

export function maakOntwerp(canvas: HTMLCanvasElement, opties: { licht: boolean; rustig: boolean }) {
  const { licht, rustig } = opties; let zaad = 11; const rnd = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true }); r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(35, 1, 0.1, 20), vast: { dispose(): void }[] = [r];
  { const pm = new T.PMREMGenerator(r), h = new T.Scene(), g = new T.SphereGeometry(10, 24, 16), m = new T.ShaderMaterial({ side: T.BackSide, vertexShader: "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 v;void main(){vec3 d=normalize(v);vec3 c=mix(vec3(.95,.95,.94),vec3(.58,.70,.88),smoothstep(0.,.9,d.y));c=mix(vec3(.38,.33,.27),c,smoothstep(-.12,.08,d.y));c+=vec3(1.,.9,.74)*pow(max(0.,dot(d,normalize(vec3(-2.4,4.,2.)))),50.)*5.;gl_FragColor=vec4(c,1.);}" }); h.add(new T.Mesh(g, m)); sc.environment = pm.fromScene(h, 0.01).texture; vast.push(sc.environment); g.dispose(); m.dispose(); pm.dispose(); }
  const zon = new T.DirectionalLight("#fff1dc", 2.5); zon.position.set(-2.2, 3.6, 1.8); zon.castShadow = true; zon.shadow.mapSize.setScalar(licht ? 1024 : 2048); zon.shadow.radius = 4; zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.008; Object.assign(zon.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4, near: 1, far: 8 }); sc.add(zon); sc.environmentIntensity = 0.8;
  const tuin = new T.Group(); sc.add(tuin);
  const u = { tijd: { value: 0 }, golf: { value: -0.2 }, wind: { value: rustig ? 0 : 1 } };

  /* Het papier: een tekening die later vanzelf grond wordt */
  const S = licht ? 1024 : 1536, vel = document.createElement("canvas"); vel.width = vel.height = S; const p2 = vel.getContext("2d")!, tex = new T.CanvasTexture(vel); tex.flipY = false; tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4; vast.push(tex);
  const pt = ([x, z]: Punt): Punt => [(x * 0.5 + 0.5) * S, (z * 0.5 + 0.5) * S];
  const leeg = () => {
    p2.fillStyle = "#f3ead6"; p2.fillRect(0, 0, S, S); p2.strokeStyle = "rgba(43,33,25,.2)"; p2.lineWidth = S / 900; for (let i = 0; i <= 24; i++) { const k = (i / 24) * S; p2.beginPath(); p2.moveTo(k, 0); p2.lineTo(k, S); p2.moveTo(0, k); p2.lineTo(S, k); p2.stroke(); }
    p2.strokeStyle = "rgba(43,33,25,.75)"; p2.lineWidth = S / 330; for (const q of [0.972, 0.965]) { p2.beginPath(); for (let i = 0; i <= 90; i++) { const a = (i / 90) * TAU, w = q + Math.sin(a * 5 + q * 90) * 0.0025; p2.lineTo(...pt([Math.cos(a) * w, Math.sin(a) * w])); } p2.stroke(); }
    tex.needsUpdate = true;
  };
  const potlood = (l: Punt[], dicht: boolean) => { if (l.length < 2) return; p2.lineCap = p2.lineJoin = "round"; for (const [br, al, sch] of [[S / 120, 0.75, 0], [S / 260, 0.5, S / 420]]) { p2.strokeStyle = `rgba(38,30,24,${al})`; p2.lineWidth = br; p2.beginPath(); l.forEach((q, i) => { const [x, y] = pt(q); if (i) p2.lineTo(x + sch, y + sch); else p2.moveTo(x + sch, y + sch); }); if (dicht) p2.closePath(); p2.stroke(); } };
  const voorbeeld = () => { p2.save(); p2.setLineDash([S / 60, S / 50]); p2.strokeStyle = "rgba(43,33,25,.5)"; p2.lineWidth = S / 300; p2.beginPath(); for (let i = 0; i <= 80; i++) { const a = (i / 80) * TAU, q = 0.42 + 0.1 * Math.sin(a * 2 + 0.6) + 0.05 * Math.sin(a * 3); p2.lineTo(...pt([Math.cos(a) * q * 1.25, Math.sin(a) * q * 0.9])); } p2.stroke(); p2.restore(); tex.needsUpdate = true; };

  /* De grond */
  const R = licht ? 54 : 84, H = licht ? 120 : 190, g = new T.BufferGeometry(), n0 = (R + 1) * (H + 1), pos = new Float32Array(n0 * 3), nor = new Float32Array(n0 * 3), uv = new Float32Array(n0 * 2), eind = new Float32Array(n0 * 3), af = new Float32Array(n0), kl = new Float32Array(n0 * 3), ix: number[] = [];
  for (let i = 0; i <= R; i++) for (let k = 0; k <= H; k++) { const j = i * (H + 1) + k, a = (k / H) * TAU, q = i / R, x = Math.cos(a) * q, z = Math.sin(a) * q; pos.set([x, 0, z], j * 3); nor.set([0, 1, 0], j * 3); uv.set([x * 0.5 + 0.5, z * 0.5 + 0.5], j * 2); af[j] = 9; if (i < R && k < H) ix.push(j, j + 1, j + H + 1, j + 1, j + H + 2, j + H + 1); }
  g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("normal", new T.BufferAttribute(nor, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setAttribute("eind", new T.BufferAttribute(eind, 3)); g.setAttribute("af", new T.BufferAttribute(af, 1)); g.setAttribute("grond", new T.BufferAttribute(kl, 3)); g.setAttribute("hoog", new T.BufferAttribute(new Float32Array(n0), 1)); g.setIndex(ix);
  const gm = new T.MeshStandardMaterial({ map: tex, roughness: 0.95, side: T.DoubleSide });
  gm.onBeforeCompile = (h) => { h.uniforms.golf = u.golf; h.uniforms.tijd = u.tijd;
    h.vertexShader = "attribute vec3 eind,grond;attribute float af,hoog;uniform float golf;varying float vM;varying vec3 vG,vQ;\n" + h.vertexShader.replace("#include <beginnormal_vertex>", "vM=1.-smoothstep(golf-.16,golf,abs(af));vG=grond;vec3 objectNormal=normalize(mix(vec3(0.,1.,0.),eind,vM));").replace("#include <begin_vertex>", "vec3 transformed=position;transformed.y+=hoog*vM;vQ=transformed;");
    h.fragmentShader = "varying float vM;varying vec3 vG,vQ;uniform float tijd;\n" + h.fragmentShader.replace("#include <map_fragment>", `#include <map_fragment>
      {vec3 k=vG*(.82+.36*fract(sin(dot(floor(vQ.xz*190.),vec2(12.98,78.23)))*43758.5));
       if(vQ.y<${WATER.toFixed(3)}){vec2 q=vQ.xz*26.;float c=0.;for(int i=0;i<3;i++){float f=float(i);q+=vec2(sin(q.y*.9+tijd*.8+f*1.7),cos(q.x*.8-tijd*.65+f*2.3))*.62;c+=pow(1.-abs(sin(q.x)+sin(q.y))*.5,7.);}k*=1.+c*.5;}
       diffuseColor.rgb=mix(diffuseColor.rgb,k,smoothstep(.0,.35,vM));}`); };
  const grond = new T.Mesh(g, gm); grond.receiveShadow = true; grond.frustumCulled = false; tuin.add(grond); vast.push(g, gm);
  // zijkant met aardlagen
  const zg = (() => { const A = 170, L = 26, p: number[] = [], c: number[] = [], id: number[] = [], k = new T.Color(), LAAG: [number, string][] = [[0, "#2e2115"], [0.14, "#3a2918"], [0.2, "#4a3520"], [0.42, "#5a4229"], [0.5, "#6f6252"], [0.66, "#6a6157"], [0.74, "#5d564d"], [1, "#48433d"]];
    for (let i = 0; i <= L; i++) for (let j = 0; j <= A; j++) { const v = i / L, a = (j / A) * TAU, golf = Math.sin(a * 6) * 0.02 + Math.sin(a * 17) * 0.012; let q = 1 - Math.pow(Math.max(0, v - 0.55) / 0.45, 2.6) * 0.5 + (Math.sin(a * 23 + v * 21) * Math.sin(a * 11 - v * 33)) * 0.013 * zacht(0, 0.1, v); if (i === L) q = 0; p.push(Math.cos(a) * q, -0.46 * v, Math.sin(a) * q); let m = 0; const w = klem(v + golf); while (m < LAAG.length - 2 && w > LAAG[m + 1][0]) m++; k.set(LAAG[m][1]).lerp(new T.Color(LAAG[m + 1][1]), klem((w - LAAG[m][0]) / (LAAG[m + 1][0] - LAAG[m][0]))).multiplyScalar(0.8 + 0.4 * rnd()); c.push(k.r, k.g, k.b); if (i < L && j < A) { const b = i * (A + 1) + j; id.push(b, b + A + 1, b + 1, b + 1, b + A + 1, b + A + 2); } }
    const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(p, 3)); q.setAttribute("color", new T.Float32BufferAttribute(c, 3)); q.setIndex(id); q.computeVertexNormals(); return q; })();
  const zm = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide }), zij = new T.Mesh(zg, zm); tuin.add(zij); vast.push(zg, zm);
  const sg = new T.PlaneGeometry(2.9, 2.9).rotateX(-Math.PI / 2), sm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: 0.3 } }, vertexShader: "varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform float s;void main(){gl_FragColor=vec4(.17,.12,.08,smoothstep(1.,.25,length(v))*s);}" }), slag = new T.Mesh(sg, sm); slag.position.set(0.08, -0.02, 0.05); slag.renderOrder = -1; sc.add(slag); vast.push(sg, sm);

  /* Water */
  const wg = new T.CircleGeometry(0.93, 72).rotateX(-Math.PI / 2), wm = new T.MeshStandardMaterial({ color: "#1c3a35", roughness: 0.06, transparent: true, opacity: 0.74, envMapIntensity: 1.1 });
  wm.onBeforeCompile = (h) => { h.uniforms.tijd = u.tijd; h.vertexShader = "varying vec2 vX;\n" + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvX=position.xz;"); h.fragmentShader = "varying vec2 vX;uniform float tijd;\n" + h.fragmentShader.replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal=normalize(normal+vec3(sin(vX.x*31.+tijd*1.1+sin(vX.y*23.))+sin(vX.y*47.-tijd*1.6)*.6,0.,cos(vX.y*29.-tijd*.9+sin(vX.x*19.)))*.028);"); };
  const water = new T.Mesh(wg, wm); water.visible = false; tuin.add(water); vast.push(wg, wm);

  /* Wat er bij elke tekening opnieuw groeit */
  type Deel = { groep: T.Group; aan: number };
  let delen: Record<Extra | "flora" | "eend", Deel> | null = null, los: { dispose(): void }[] = [], vorm: Vorm | null = null, extra: ReadonlySet<Extra> = new Set<Extra>(["bloemen"]), breedte = 12, eendPlek: Punt = [0, 0];
  const hout = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }), steenM = new T.MeshStandardMaterial({ roughness: 0.85 }), leliM = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: T.DoubleSide }); vast.push(hout, steenM, leliM);
  const ruimOp = () => { if (delen) for (const d of Object.values(delen)) tuin.remove(d.groep); for (const x of los) x.dispose(); los = []; delen = null; };
  const instan = (geo: T.BufferGeometry, m: T.Material, lijst: { p: T.Vector3; q: T.Euler; s: T.Vector3; k?: T.Color }[]) => { const o = new T.InstancedMesh(geo, m, Math.max(1, lijst.length)), d = new T.Object3D(); o.count = lijst.length; lijst.forEach((e, i) => { d.position.copy(e.p); d.rotation.copy(e.q); d.scale.copy(e.s); d.updateMatrix(); o.setMatrixAt(i, d.matrix); if (e.k) o.setColorAt(i, e.k); }); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; los.push(geo, o); return o; };
  const STEEN = ["#a39a86", "#8a8474", "#b3a68c", "#77736a", "#978769"].map((k) => new T.Color(k)), kies = <X,>(l: X[]) => l[Math.floor(rnd() * l.length)];

  const plant = (v: Vorm) => {
    ruimOp(); zaad = 11 + Math.floor(v.opp * 1e4); const l = v.lijn, N = l.length, d = (x: number, z: number) => afstand(l, x, z), y = (x: number, z: number) => hoogte(d(x, z), x, z);
    const hg = g.attributes.hoog as T.BufferAttribute, k = new T.Color(), a0 = new T.Color("#2f2315"), a1 = new T.Color("#39401f"), b0 = new T.Color("#6b5638"), b1 = new T.Color("#332c1c");
    for (let i = 0; i < n0; i++) { const x = pos[i * 3], z = pos[i * 3 + 2], q = d(x, z), e = 0.006, h = hoogte(q, x, z), rand = zacht(1, 0.975, Math.hypot(x, z)); af[i] = q; hg.setX(i, h * (h > 0 ? rand : 1)); const nx = (y(x + e, z) - y(x - e, z)) / (2 * e), nz = (y(x, z + e) - y(x, z - e)) / (2 * e), m = Math.hypot(nx, 1, nz); eind.set([-nx / m, 1 / m, -nz / m], i * 3); if (q > 0) k.copy(a0).lerp(a1, zacht(0.02, 0.1, q) * (0.6 + 0.4 * Math.sin(x * 9 + z * 6))); else k.copy(b0).lerp(b1, zacht(0.02, 0.2, -q)); kl.set([k.r, k.g, k.b], i * 3); }
    for (const s of ["eind", "af", "grond", "hoog"]) g.attributes[s].needsUpdate = true;
    const uitw = (i: number): Punt => { const a = l[(i + N - 2) % N], b = l[(i + 2) % N], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / m, -(b[0] - a[0]) / m]; };
    const G = () => { const q = new T.Group(); tuin.add(q); return q; };

    /* Steiger: aan de voorkant, waar het water het diepst ligt */
    const steiger = G(); let si = 0, sb = -9; for (let i = 0; i < N; i++) { const o = uitw(i), w = o[0] * 0.55 + o[1] * 0.8 + Math.max(-0.4, d(l[i][0] - o[0] * 0.2, l[i][1] - o[1] * 0.2) * -1.5) - Math.max(0, Math.hypot(l[i][0], l[i][1]) - 0.68) * 5; if (w > sb) { sb = w; si = i; } }
    const so = uitw(si), hoek = Math.atan2(so[0], so[1]), sp = V(l[si][0] - so[0] * 0.045, 0.03, l[si][1] - so[1] * 0.045), plank = verf(new RoundedBoxGeometry(0.2, 0.012, 0.028, 1, 0.003), (p) => new T.Color("#a07a4e").lerp(new T.Color("#7d5c38"), klem(0.5 + Math.sin(p.x * 140) * 0.3)));
    steiger.position.copy(sp); steiger.rotation.y = hoek; steiger.add(instan(plank, hout, Array.from({ length: 10 }, (_, i) => ({ p: V((rnd() - 0.5) * 0.004, 0, -0.15 + i * 0.0315), q: new T.Euler(0, (rnd() - 0.5) * 0.02, 0), s: V(1, 1, 1), k: new T.Color().setScalar(0.85 + rnd() * 0.3) }))));
    const paal = verf(new T.CylinderGeometry(0.009, 0.009, 0.2, 8), "#6f5233"); steiger.add(instan(paal, hout, [[-0.085, -0.13], [0.085, -0.13], [-0.085, 0.02], [0.085, 0.02]].map(([x, z]) => ({ p: V(x, -0.09, z), q: new T.Euler(), s: V(1, 1, 1) }))));
    const bijSteiger = (x: number, z: number) => { const dx = x - sp.x, dz = z - sp.z, a = dx * so[0] + dz * so[1], b = dx * so[1] - dz * so[0]; return Math.abs(b) < 0.125 && a > -0.2 && a < 0.21; };

    /* Stapelmuur achter de vijver */
    const muur = G(), ms: Parameters<typeof instan>[2] = []; { const kant: number[] = []; for (let i = 0; i < N; i++) { const o = uitw(i); if (o[1] < -0.12 && !bijSteiger(l[i][0] + o[0] * 0.1, l[i][1] + o[1] * 0.1)) kant.push(i); }
      for (let laag = 0; laag < 4; laag++) { let over = laag % 2 ? 0.04 : 0, vorig: Punt | null = null; for (const i of kant) { const o = uitw(i), q: Punt = [l[i][0] + o[0] * 0.085, l[i][1] + o[1] * 0.085]; if (Math.hypot(...q) > 0.9) { vorig = null; continue; } if (vorig) { const st = Math.hypot(q[0] - vorig[0], q[1] - vorig[1]); if (st > 0.12) { vorig = q; continue; } over -= st; } vorig = q; if (over > 0 || d(q[0], q[1]) < 0.05) continue; const br = 0.062 + rnd() * 0.04; over = br * 0.96; if (laag === 3 && rnd() < 0.25) continue; ms.push({ p: V(q[0], 0.022 + laag * 0.034, q[1]), q: new T.Euler((rnd() - 0.5) * 0.07, Math.atan2(o[0], o[1]) + (rnd() - 0.5) * 0.14, (rnd() - 0.5) * 0.07), s: V(br, 0.035 + rnd() * 0.004, 0.066 + rnd() * 0.016), k: kies(STEEN).clone().multiplyScalar(0.8 + rnd() * 0.35) }); } } }
    muur.add(instan(new RoundedBoxGeometry(1, 1, 1, 2, 0.16), steenM, ms));

    /* Boom: op de ruimste plek, het liefst achterin */
    let bp: Punt = [-0.6, -0.55], bs = -9; for (let i = 0; i < 260; i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * 0.8, x = Math.cos(a) * q, z = Math.sin(a) * q, w = Math.min(0.32, d(x, z)) * 3 - z * 0.45 - x * 0.12 - (d(x, z) < 0.15 ? 2 : 0) - (bijSteiger(x, z) ? 2 : 0); if (w > bs) { bs = w; bp = [x, z]; } }
    const boom = G(); boom.position.set(bp[0], 0, bp[1]); const st: T.BufferGeometry[] = [], top: T.Vector3[] = [];
    for (let i = 0; i < 4; i++) { const a = i * 1.7 + rnd(), b = V(Math.cos(a) * 0.02, -0.02, Math.sin(a) * 0.02), m = V(Math.cos(a) * 0.06, 0.2 + rnd() * 0.05, Math.sin(a) * 0.06), e = V(Math.cos(a) * 0.15, 0.4 + rnd() * 0.1, Math.sin(a) * 0.15); st.push(pees(b, m, 0.016, 0.011, "#4a3826"), pees(m, e, 0.011, 0.005, "#4f3d2a")); top.push(e); for (let j = 0; j < 3; j++) { const c = a + (j - 1) * 0.9, t = m.clone().lerp(e, 0.3 + j * 0.25), q = t.clone().add(V(Math.cos(c) * 0.13, 0.08 + rnd() * 0.05, Math.sin(c) * 0.13)); st.push(pees(t, q, 0.006, 0.0025, "#4f3d2a")); top.push(q); } }
    const stam = mergeGeometries(st)!; los.push(stam, ...st); const sM = new T.Mesh(stam, hout); sM.castShadow = true; boom.add(sM);

    /* Beplanting: dezelfde planten als in de grote tuin */
    const punten: { blad: T.Vector3[]; planten: T.Vector3[]; water: T.Vector3[] } = { blad: [], planten: [], water: [] };
    for (let i = 0; i < 260; i++) { const t = kies(top); punten.blad.push(V(t.x + (rnd() - 0.5) * 0.17, t.y + (rnd() - 0.4) * 0.17 * (1 + Math.sin(t.x * 40) * 0.5), t.z + (rnd() - 0.5) * 0.17).divideScalar(M)); }
    for (let i = 0; i < (licht ? 4200 : 5200); i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * 0.965, x = Math.cos(a) * q, z = Math.sin(a) * q, e = d(x, z); if (bijSteiger(x, z)) continue; if (e > 0.012) { if (e > 0.06 || rnd() < 0.8) punten.planten.push(V(x, hoogte(e, x, z), z).divideScalar(M)); } else if (e < -0.01 && e > -0.06) { punten.water.push(V(x, 0, z).divideScalar(M)); if (rnd() < 0.16) punten.planten.push(V(x, -0.05, z).divideScalar(M)); } }
    const ver = { value: V(9, 9, 9) }, pl = maakPlanten(punten, rnd, licht, { tijd: u.tijd, wind: u.wind, hand: { ro: ver, rd: { value: V(0, 1, 0) }, streel: { value: 0 } } }); los.push({ dispose: pl.weg }); const [tak, gras, pol, kruid, varen, paars, wit, riet] = [...pl.groep.children];
    const flora = G(), bloemen = G(), fl = new T.Group(), bl = new T.Group(), kroon = new T.Group(); fl.scale.setScalar(M); bl.scale.setScalar(M); kroon.scale.setScalar(M); fl.add(gras, pol, kruid, varen, riet); bl.add(paars, wit); kroon.add(tak); flora.add(fl); bloemen.add(bl); boom.add(kroon);
    const keiG = new T.IcosahedronGeometry(1, 2); flora.add(instan(keiG, steenM, Array.from({ length: 70 }, () => { const i = Math.floor(rnd() * N), o = uitw(i), e = (rnd() - 0.35) * 0.05, s = 0.008 + Math.pow(rnd(), 2) * 0.026, x = l[i][0] + o[0] * e, z = l[i][1] + o[1] * e; return { p: V(x, bijSteiger(x, z) ? -0.2 : y(x, z) + s * 0.25, z), q: new T.Euler(rnd() * 0.4, rnd() * TAU, 0), s: V(s, s * 0.6, s * 0.8), k: kies(STEEN).clone() }; })));
    const lel: Parameters<typeof instan>[2] = [], doel = Math.round(8 + v.opp * 26); let diep: Punt = l[0], dm = 0; for (let i = 0; i < 1400; i++) { const a = rnd() * TAU, q = Math.sqrt(rnd()) * 0.8, x = Math.cos(a) * q, z = Math.sin(a) * q, e = -d(x, z); if (e > dm) { dm = e; diep = [x, z]; } if (lel.length < doel && e > 0.045 && Math.sin(x * 11 + 2) + Math.cos(z * 12) > 0.5 && !bijSteiger(x, z) && lel.every((w) => Math.hypot(w.p.x - x, w.p.z - z) > 0.05)) lel.push({ p: V(x, WATER + 0.003, z), q: new T.Euler(0, rnd() * TAU, 0), s: V().setScalar(0.024 + rnd() * 0.016), k: new T.Color().setHSL(0.24 + rnd() * 0.05, 0.3, 0.75 + rnd() * 0.2) }); }
    const lg = verf(new T.CircleGeometry(1, 22, 0.2, TAU - 0.4).rotateX(-Math.PI / 2), (p) => new T.Color("#6f9340").lerp(new T.Color("#456427"), klem(Math.hypot(p.x, p.z)))); flora.add(instan(lg, leliM, lel)); eendPlek = diep;

    /* De eend: altijd op schaal met de breedte van de tuin */
    const eend = G(), eg = mergeGeometries([bol(0, 0.1, -0.02, 0.17, 0.12, 0.29, (p) => (p.z < -0.2 ? new T.Color("#1d1a17") : p.z > 0.12 ? new T.Color("#5e3a26") : new T.Color("#b9b3a6")), 18), bol(0.14, 0.13, -0.05, 0.05, 0.075, 0.2, "#8f8677"), bol(-0.14, 0.13, -0.05, 0.05, 0.075, 0.2, "#8f8677"), pees(V(0, 0.15, 0.2), V(0, 0.3, 0.25), 0.065, 0.055, "#1f5a3c"), bol(0, 0.21, 0.222, 0.066, 0.016, 0.062, "#f3efe4"), bol(0, 0.33, 0.265, 0.075, 0.075, 0.09, "#1d5b3b"), bol(0, 0.31, 0.375, 0.04, 0.018, 0.06, "#e0a92e"), bol(0.062, 0.35, 0.3, 0.012, 0.014, 0.014, "#0c0b0a", 8), bol(-0.062, 0.35, 0.3, 0.012, 0.014, 0.014, "#0c0b0a", 8), pees(V(0, 0.14, -0.26), V(0, 0.2, -0.36), 0.05, 0.012, "#ece6d8")])!; los.push(eg); const eM = new T.Mesh(eg, hout); eM.castShadow = true; eend.add(eM);
    delen = { flora: { groep: flora, aan: 0 }, bloemen: { groep: bloemen, aan: 0 }, boom: { groep: boom, aan: 0 }, muur: { groep: muur, aan: 0 }, steiger: { groep: steiger, aan: 0 }, eend: { groep: eend, aan: 0 } };
  };

  let klok = -1, kijk = 0, draai = 0, vaart = 0, t = 0, B = 0, Hh = 0, schaduwen = 0, tel = 0, schaduwHoek = 0;
  const richt = (k: number, aspect: number) => { const h = T.MathUtils.lerp(Math.PI / 2 - 0.002, 0.72, k), ver = (T.MathUtils.lerp(3.55, 3.75, k)) * Math.max(1, 1.02 / aspect); cam.aspect = aspect; cam.position.set(0, Math.sin(h) * ver, Math.cos(h) * ver); cam.up.set(0, 1, 0); cam.lookAt(0, -0.06 * k, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); };
  const maat = () => { const b = canvas.clientWidth, h = canvas.clientHeight; if (!b || (b === B && h === Hh)) return; B = b; Hh = h; r.setPixelRatio(Math.min(devicePixelRatio, licht ? 1.75 : 1.6)); r.setSize(b, h, false); };
  leeg(); voorbeeld(); maat();
  const straal = new T.Raycaster(), vlakte = new T.Plane(V(0, 1, 0), 0), raak = V();
  return {
    maat,
    /** Waar op het papier staat de pen? Coördinaten van -1 tot 1 op het canvas. */
    plek(x: number, y: number): Punt | null { straal.setFromCamera(new T.Vector2(x, y), cam); return straal.ray.intersectPlane(vlakte, raak) && Math.hypot(raak.x, raak.z) < 0.99 ? [raak.x, raak.z] : null; },
    teken(l: Punt[]) { leeg(); potlood(l, false); tex.needsUpdate = true; },
    graaf(v: Vorm) { vorm = v; leeg(); potlood(v.lijn, true); tex.needsUpdate = true; plant(v); klok = 0; draai = vaart = 0; },
    opnieuw() { ruimOp(); vorm = null; klok = -1; leeg(); voorbeeld(); },
    zet(e: ReadonlySet<Extra>, b: number) { extra = e; breedte = b; schaduwen = 1.2; },
    sleep(dx: number) { vaart = dx * 0.006; draai += vaart; },
    stap(dt: number) {
      t += rustig ? 0 : dt; u.tijd.value = t; if (klok >= 0) klok += rustig ? 9 : dt;
      const k = klok < 0 ? 0 : zacht(0.25, 2.3, klok); kijk += (k - kijk) * (1 - Math.exp(-dt * (klok < 0 ? 4 : 30))); richt(kijk, B / Math.max(1, Hh));
      vaart *= Math.exp(-dt * 2.6); if (klok > 3 && !rustig) draai += vaart * dt * 30; if (klok < 0) draai *= Math.exp(-dt * 5); tuin.rotation.y = draai; tuin.position.y = klok < 0 || rustig ? 0 : Math.sin(t * 0.7) * 0.012 * kijk;
      u.golf.value = klok < 0 ? -0.2 : zacht(0.5, 3.6, klok) * 1.75 - 0.05; zij.scale.y = 0.025 + 0.975 * zacht(0.4, 2.2, klok); slag.position.y = -0.03 - 0.62 * zacht(0.4, 2.2, klok); sm.uniforms.s.value = 0.1 + 0.22 * kijk; zij.visible = klok > 0.4;
      water.visible = klok > 1.2; water.position.y = -0.24 + (WATER + 0.24) * zacht(1.3, 3.4, klok);
      if (delen) { for (const naam of Object.keys(delen) as (keyof typeof delen)[]) { const d = delen[naam], wil = klok > (naam === "flora" ? 2.1 : naam === "eend" ? 3.9 : 2.8) && (naam === "flora" || naam === "eend" || extra.has(naam)) ? 1 : 0; if (d.aan !== wil) { d.aan = wil > d.aan ? Math.min(1, d.aan + dt / (rustig ? 0.01 : 1.1)) : Math.max(0, d.aan - dt / 0.35); schaduwen = 0.3; } const s = d.aan, v = s >= 1 ? 1 : 1 - Math.pow(1 - s, 3) * Math.cos(s * 5); d.groep.visible = s > 0.01; if (naam === "eend") { const m = (1 / Math.max(1, breedte / 2)) * Math.max(0.001, v); d.groep.scale.setScalar(m); const a = t * 0.16; d.groep.position.set(eendPlek[0] + Math.cos(a) * 0.05, WATER - 0.035 * m + Math.sin(t * 1.7) * 0.0015, eendPlek[1] + Math.sin(a) * 0.05); d.groep.rotation.y = -a + Math.sin(t * 0.5) * 0.3; } else if (naam === "boom") d.groep.scale.setScalar(Math.max(0.001, v)); else d.groep.scale.y = Math.max(0.001, v); } }
      tel++; if ((schaduwen > 0 || (klok >= 0 && klok < 5.5)) && tel % 3 === 0) { schaduwen -= dt * 3; r.shadowMap.needsUpdate = true; } else if (Math.abs(draai - schaduwHoek) > 0.02) { r.shadowMap.needsUpdate = true; schaduwHoek = draai; }
      r.render(sc, cam);
    },
    /** Een plaat om te versturen: de tuin, de schets en één regel tekst. */
    plaat(regels: string[]) {
      const b = 1200, h = 1500, uit = document.createElement("canvas"); uit.width = b; uit.height = h; const c = uit.getContext("2d")!; c.fillStyle = "#e9e2d5"; c.fillRect(0, 0, b, h);
      const pr = r.getPixelRatio(), was = tuin.rotation.y; tuin.rotation.y = 0; slag.visible = false; r.setPixelRatio(1); r.setSize(1200, 960, false); richt(1, 1.25); r.shadowMap.needsUpdate = true; r.render(sc, cam); c.drawImage(canvas, 0, 130); tuin.rotation.y = was; slag.visible = true; r.setPixelRatio(pr); r.setSize(B, Hh, false); richt(kijk, B / Math.max(1, Hh)); r.shadowMap.needsUpdate = true; r.render(sc, cam);
      const f = '"Familjen Grotesk Variable",sans-serif'; c.fillStyle = "#2b2119"; c.font = `600 54px ${f}`; c.fillText("GRØNN", 60, 104);
      c.save(); c.beginPath(); c.arc(950, 1245, 180, 0, TAU); c.clip(); c.drawImage(vel, 770, 1065, 360, 360); c.restore();
      c.font = `600 62px ${f}`; c.fillText(regels[0], 60, 1190); c.font = `500 34px ${f}`; regels.slice(1).forEach((x, i) => c.fillText(x, 60, 1250 + i * 46)); return uit;
    },
    get klaar() { return klok > 3.6; }, get vorm() { return vorm; },
    weg() { ruimOp(); for (const x of vast) x.dispose(); },
  };
}
export type Ontwerp = ReturnType<typeof maakOntwerp>;
