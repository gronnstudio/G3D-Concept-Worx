import * as T from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { maakKar } from "./kar";
import { rechtModel, rechtMuur } from "./muur";
import { maakPlanten } from "./planten";

/** Tot hier komt alles van een schijf; de muur wordt hier ingekort, zodat hij gelijk eindigt met de rand en de schijven op elkaar passen. */
const RAND = 0.962, DUN = [0.5, 0.36, 1];
const klem = (v: number) => Math.min(1, Math.max(0, v)), zacht = (v: number) => { const k = klem(v); return k * k * (3 - 2 * k); };
function kortIn(g: T.BufferGeometry, naar: T.Matrix4, plat: number | null) {
  const a = g.attributes.position, terug = naar.clone().invert(), p = new T.Vector3();
  for (let i = 0; i < a.count; i++) {
    p.fromBufferAttribute(a, i).applyMatrix4(naar); const r = Math.hypot(p.x, p.z);
    if (r > RAND) { const k = (RAND + (r - RAND) * 0.03) / r; p.x *= k; p.z *= k; } // een fractie laten staan: dan blijft het uiteinde van de muur vooraan
    if (plat !== null && p.y > plat) p.y = plat + (p.y - plat) * 0.001;
    p.applyMatrix4(terug); a.setXYZ(i, p.x, p.y, p.z);
  }
  a.needsUpdate = true; g.computeBoundingSphere(); g.computeBoundingBox();
}
/** Een dunne plak aarde zonder muur en vijver: het schone stuk rand tussen de twee uiteinden van de muur, gespiegeld tot een hele cirkel. De naden sluiten daardoor vanzelf. */
function plak(g: T.BufferGeometry, van: number, tot: number, dun: number) {
  const s = g.index ? g.toNonIndexed() : g, P = s.attributes.position, N = s.attributes.normal, U = s.attributes.uv, p: number[] = [], n: number[] = [], u: number[] = [], TAU = Math.PI * 2, breed = tot - van, h = [0, 0, 0], r = [0, 0, 0];
  for (let i = 0; i < P.count; i += 3) {
    let raakt = false; for (let k = 0; k < 3; k++) { r[k] = Math.hypot(P.getX(i + k), P.getZ(i + k)); let a = Math.atan2(P.getX(i + k), P.getZ(i + k)) - van; a = ((a % TAU) + TAU) % TAU; if (a > breed + (TAU - breed) / 2) a -= TAU; h[k] = a; if (a > 0 && a < breed) raakt = true; }
    if (!raakt || Math.max(...h) - Math.min(...h) > 1.5) continue;
    for (const om of [1, -1]) for (const k of om > 0 ? [0, 1, 2] : [0, 2, 1]) {
      const a = Math.min(breed, Math.max(0, h[k])), nieuw = (om * a * Math.PI) / breed, d = nieuw - om * (h[k] + van); p.push(Math.sin(nieuw) * r[k], P.getY(i + k) * dun, Math.cos(nieuw) * r[k]);
      const nx = N.getX(i + k) * om, nz = N.getZ(i + k), c = Math.cos(d), q = Math.sin(d); n.push(nx * c + nz * q, N.getY(i + k), nz * c - nx * q); if (U) u.push(U.getX(i + k), U.getY(i + k));
    }
  }
  const uit = new T.BufferGeometry(); uit.setAttribute("position", new T.Float32BufferAttribute(p, 3)); uit.setAttribute("normal", new T.Float32BufferAttribute(n, 3)); if (U) uit.setAttribute("uv", new T.Float32BufferAttribute(u, 2)); return uit;
}
/** De tuin door het jaar: kleur waarmee al het groen wordt vermenigvuldigd. */
const JAAR = [[1.25, 1.15, 0.8], [1, 1, 1], [3.1, 0.95, 0.42], [2.3, 1.45, 3.4]].map((k) => new T.Color(...(k as [number, number, number])));

export type Stapel = { kies(hoog: number, jaar: boolean): void; weg(): void };
/** De stapel op de prijspagina: tot drie schijven, met bovenop de echte tuin uit het model. */
export function maakStapel(cv: HTMLCanvasElement, o: { licht: boolean; rustig: boolean; klaar: () => void; fout: () => void }): Stapel {
  const { licht, rustig } = o, r = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: "high-performance" }), sc = new T.Scene(), cam = new T.PerspectiveCamera(24, 1, 0.1, 30), alles: { dispose(): void }[] = [r];
  r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
  { // zacht licht van alle kanten, warm van boven
    const pm = new T.PMREMGenerator(r), h = new T.Scene(), g = new T.SphereGeometry(10, 24, 16), m = new T.ShaderMaterial({ side: T.BackSide, vertexShader: "varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 v;void main(){vec3 d=normalize(v);vec3 c=mix(vec3(.22,.15,.10),vec3(.60,.62,.66),smoothstep(-.2,.7,d.y));c+=vec3(1.,.82,.6)*pow(max(0.,dot(d,normalize(vec3(-2.2,3.4,2.)))),12.)*3.;gl_FragColor=vec4(c,1.);}" });
    h.add(new T.Mesh(g, m)); const env = pm.fromScene(h, 0.02).texture; sc.environment = env; sc.environmentIntensity = 0.75; g.dispose(); m.dispose(); pm.dispose(); alles.push(env);
  }
  const zon = new T.DirectionalLight("#ffe9cc", 2.9); zon.position.set(-2.6, 4.2, 2.2); zon.castShadow = true; zon.shadow.mapSize.setScalar(licht ? 1024 : 2048); zon.shadow.radius = 3; zon.shadow.bias = -0.0006; zon.shadow.normalBias = 0.007; Object.assign(zon.shadow.camera, { left: -1.7, right: 1.7, top: 1.9, bottom: -1.9, near: 1, far: 10 }); sc.add(zon);
  const tegen = new T.DirectionalLight("#ff8a4a", 1.5); tegen.position.set(2.6, 1.4, -2.6); sc.add(tegen);
  const tol = new T.Group(); sc.add(tol);
  const sg = new T.CircleGeometry(1.7, 48).rotateX(-Math.PI / 2), sm = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { s: { value: 0 } }, vertexShader: "varying vec2 v;void main(){v=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec2 v;uniform float s;void main(){gl_FragColor=vec4(.02,.012,.008,smoothstep(1.6,.75,length(v))*.8*s);}" }), grondvlak = new T.Mesh(sg, sm); sc.add(grondvlak); alles.push(sg, sm);

  const uni = { tijd: { value: 0 }, wind: { value: rustig ? 0 : 1 }, hand: { ro: { value: new T.Vector3(0, 9, 0) }, rd: { value: new T.Vector3(0, 1, 0) }, streel: { value: 0 } } };
  const schijven: T.Group[] = [], groen: { m: T.MeshStandardMaterial; k: T.Color }[] = []; let dik = 0.34, klaar = false, weg = false, hoog = 3, jaar = false, sinds = 0, maatNu = 1, kleurT = 0; const bas = new T.Color();
  let zaad = 7; const rnd = () => (zaad = (zaad * 16807) % 2147483647) / 2147483647;
  new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).load(licht ? "/model/tuin-licht.glb" : "/model/tuin.glb", (g) => {
    if (weg) return;
    const punten: Record<string, T.Vector3[]> = { blad: [], planten: [], water: [] }, wereld = new T.Matrix4().compose(new T.Vector3(0, 0.2, 0), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -Math.PI / 2), new T.Vector3().setScalar(2.175)), terug = wereld.clone().invert(), vast: T.Mesh[] = [], los: T.Object3D[] = [];
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((x) => {
      const naam = x.name in punten ? x.name : (x.parent?.name ?? ""), q = x as T.Mesh;
      if ((x as T.Points).isPoints) { const a = q.geometry.attributes.position; for (let k = 0; k < a.count; k++) { const v = rechtMuur(new T.Vector3().fromBufferAttribute(a, k).applyMatrix4(x.matrixWorld).applyMatrix4(wereld)), d = Math.hypot(v.x, v.z); if (d < RAND + 0.03) punten[naam]?.push(v.applyMatrix4(terug)); } los.push(x); return; }
      if (q.isMesh) vast.push(q);
    });
    los.forEach((x) => { (x as T.Mesh).geometry.dispose(); x.removeFromParent(); });
    const diep: number[] = [], v = new T.Vector3();
    for (const q of vast) { const naar = new T.Matrix4().multiplyMatrices(wereld, q.matrixWorld); rechtModel(q.geometry, naar); const a = q.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) { v.fromBufferAttribute(a, i).applyMatrix4(naar); if (Math.hypot(v.x, v.z) < 0.9) diep.push(v.y); } }
    diep.sort((a, b) => a - b); const laag = diep[Math.floor(diep.length * 0.004)]; dik = -laag + 0.004;
    // de kale schijven eronder: dezelfde aardlagen, bovenkant vlak
    const aarde = new T.MeshStandardMaterial({ color: "#3d2b1e", roughness: 1 }), dek = new T.CircleGeometry(RAND * 0.8, 72).rotateX(-Math.PI / 2); alles.push(aarde, dek);
    const eind: number[][] = [[], []]; let ax = 0, az = 0; // waar steekt de muur uit? Die twee stukken rand slaan de plakken over
    { const w = new T.Vector3(), l: number[] = []; for (const q of vast) { const naar = new T.Matrix4().multiplyMatrices(wereld, q.matrixWorld), a = q.geometry.attributes.position; for (let i = 0; i < a.count; i++) { w.fromBufferAttribute(a, i).applyMatrix4(naar); if (Math.hypot(w.x, w.z) > 1.03) { const h = Math.atan2(w.x, w.z); l.push(h); ax += Math.cos(h * 2); az += Math.sin(h * 2); } } }
      const as = Math.atan2(az, ax) / 2; for (const h of l) { const d = Math.atan2(Math.sin(h - as), Math.cos(h - as)); if (Math.abs(d) < 0.45) eind[0].push(as + d); else if (Math.abs(d) > Math.PI - 0.45) eind[1].push(as + (d < 0 ? d + Math.PI * 2 : d)); }
      for (const e of eind) { e.sort((a, b) => a - b); e.splice(0, e.length, e[Math.floor(e.length * 0.02)] ?? 0, e[Math.floor(e.length * 0.98)] ?? 0); } }
    const inVijver = (van: number, tot: number) => { const h = (((0.46 - van) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return h < tot - van; };
    let van = eind[0][1] + 0.05, tot = eind[1][0] - 0.05; if (inVijver(van, tot)) { van = eind[1][1] + 0.05; tot = eind[0][0] + Math.PI * 2 - 0.05; }
    const maakPlak = (dun: number, toon: number) => { const plakG = new T.Group(); for (const q of vast) { const naar = new T.Matrix4().multiplyMatrices(wereld, q.matrixWorld), c = q.geometry.clone(); kortIn(c, naar, -0.022); c.applyMatrix4(naar); const cp = plak(c, van, tot, dun); c.dispose(); const m = (q.material as T.MeshStandardMaterial).clone(); m.envMapIntensity = 0.7; m.color.multiplyScalar(toon); const s = new T.Mesh(cp, m); s.castShadow = s.receiveShadow = true; plakG.add(s); alles.push(cp, m); }
    const d0 = new T.Mesh(dek, aarde); d0.position.y = -0.022 * dun + 0.002; d0.receiveShadow = true; plakG.add(d0); return plakG; };
    const kaal = maakPlak(DUN[0], 0.8), tweede = maakPlak(DUN[1], 0.95), werf = maakPlak(0.62, 0.95), kar = maakKar(rnd); kar.groep.position.y = -0.018; kar.groep.scale.setScalar(0.92); werf.add(kar.groep); alles.push({ dispose: kar.weg });
    // bovenop: de tuin zelf, met planten en water
    const tuin = new T.Group(), model = new T.Group(); model.applyMatrix4(wereld);
    for (const q of vast) {
      kortIn(q.geometry, new T.Matrix4().multiplyMatrices(wereld, q.matrixWorld), null); const m = q.material as T.MeshStandardMaterial; m.envMapIntensity = 0.9; q.castShadow = q.receiveShadow = true; alles.push(q.geometry, m); if (m.map) { m.map.anisotropy = 8; alles.push(m.map); } if (m.normalMap) alles.push(m.normalMap);
      m.onBeforeCompile = (h) => { h.vertexShader = "varying vec3 vN2;\n" + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvN2=normalize(mat3(modelMatrix)*objectNormal);"); h.fragmentShader = "varying vec3 vN2;float nat;\n" + h.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\nnat=smoothstep(.012,.05,diffuseColor.b-diffuseColor.r)*smoothstep(.75,.95,vN2.y);diffuseColor.rgb=mix(diffuseColor.rgb*1.06,vec3(.018,.040,.034)+diffuseColor.rgb*.10,nat);").replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.08,nat);"); };
    }
    const pl = maakPlanten(punten as Parameters<typeof maakPlanten>[0], rnd, licht, uni as Parameters<typeof maakPlanten>[3]); alles.push({ dispose: pl.weg });
    pl.groep.traverse((x) => { const m = (x as T.Mesh).material as T.MeshStandardMaterial | undefined; if (m?.color && !groen.some((y) => y.m === m)) groen.push({ m, k: m.color.clone() }); });
    model.add(g.scene, pl.groep); tuin.add(model);
    { // het water loopt door tot de ronde rand
      const bodem = [[0.06, 0.052], [0.1, 0.075], [0.15, 0.13], [0.2, 0.19], [0.26, 0.222], [0.64, 0.222], [0.7, 0.2], [0.75, 0.145], [0.8, 0.1], [0.86, 0.052]], op = (h: number) => { let i = 0; while (i < bodem.length - 2 && h > bodem[i + 1][0]) i++; const [a, b] = [bodem[i], bodem[i + 1]]; return -(a[1] + (b[1] - a[1]) * klem((h - a[0]) / (b[0] - a[0]))); };
      const vl: number[] = [], zij: number[] = [], ix: number[] = [], N = 48, W = -0.0512, R = RAND + 0.002; for (let k = 0; k <= N; k++) { const h = 0.06 + (0.8 * k) / N, sx = Math.sin(h), cz = Math.cos(h), b = k * 2; vl.push(sx * 0.86, W, cz * 0.86, sx * R, W, cz * R); zij.push(sx * R, W, cz * R, sx * R, op(h), cz * R); if (k < N) ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
      const maak = (p: number[], m: T.Material) => { const q = new T.BufferGeometry(); q.setAttribute("position", new T.Float32BufferAttribute(p, 3)); q.setIndex(ix); q.computeVertexNormals(); alles.push(q, m); const s = new T.Mesh(q, m); tuin.add(s); return s; };
      maak(vl, new T.MeshStandardMaterial({ color: new T.Color(0.026, 0.052, 0.05), roughness: 0.07 })).receiveShadow = true; maak(zij, new T.MeshStandardMaterial({ color: "#3c5a4c", transparent: true, opacity: 0.32, roughness: 0.06, depthWrite: false, side: T.DoubleSide })).renderOrder = 2;
    }
    [kaal, tweede, tuin, werf].forEach((x) => { const h = new T.Group(); h.add(x); tol.add(h); schijven.push(h); });
    klaar = true; sinds = 0; maat(); o.klaar(); start();
  }, undefined, () => { if (!weg) o.fout(); });

  let B = 1, H = 1, raf = 0, vorig = 0, spin = 0.5, vaart = 0, x = 0, y = 0, dx = 0, dy = 0, greep = -1, lx = 0, midden = 0, schaduwHoek = 9;
  const maat = () => { B = cv.clientWidth || 1; H = cv.clientHeight || 1; r.setPixelRatio(Math.min(devicePixelRatio || 1, licht ? 1.75 : 2)); r.setSize(B, H, false); cam.aspect = B / H; cam.updateProjectionMatrix(); };
  // elke keuze stapelt net anders: verschoven, gedraaid en een tikje scheef
  type Lig = { x: number; z: number; d: number; kx: number; kz: number; s: number }; let lig: Lig[] = [];
  const schud = () => { const h0 = Math.random() * 6.283; lig = [0, 1, 2, 3].map((i) => { const h = h0 + i * 2.4 + (Math.random() - 0.5), ver = i > 1 ? 0.03 : 0.085 + Math.random() * 0.05; return { x: Math.sin(h) * ver, z: Math.cos(h) * ver, d: i > 1 ? 0 : Math.random() * 6.283, kx: i > 1 ? 0 : (Math.random() - 0.5) * 0.045, kz: i > 1 ? 0 : (Math.random() - 0.5) * 0.045, s: [1.05, 0.97, 1, 1][i] }; }); }; schud();
  // vallen: elke schijf komt van boven, veert kort en ligt stil
  const val = (t: number) => { if (rustig) return 0; const k = klem(t / 0.55); if (k < 1) return (1 - k * k) * 2.2; const n = t - 0.55; return n < 0.5 ? 0.055 * Math.exp(-n * 7) * Math.abs(Math.sin(n * 11)) : 0; };
  const teken = (nu: number) => {
    raf = 0; if (weg) return; const dt = Math.min(0.05, (nu - vorig) / 1000 || 0.016); vorig = nu; sinds += dt; uni.tijd.value += rustig ? 0 : dt;
    x += (dx - x) * (1 - Math.exp(-dt * 4)); y += (dy - y) * (1 - Math.exp(-dt * 4)); if (greep < 0) { spin += (vaart + (rustig ? 0 : 0.11)) * dt; vaart *= Math.exp(-dt * 1.8); }
    schijven.forEach((s, i) => { if (i === 3 || jaar) { s.visible = i === 3 && jaar; if (!s.visible) return; const t = sinds; s.position.set(0, dik * 0.62 - dik + val(t), 0); s.rotation.set(0, rustig ? 0 : (1 - zacht(t / 0.75)) * -1.6, rustig ? 0 : (1 - klem(t / 0.55)) * -0.3); return; } const n = i < 2 ? i - (2 - (hoog - 1)) : hoog - 1, aan = i === 2 || i >= 2 - (hoog - 1); s.visible = aan; if (!aan) return; const t = sinds - n * 0.2; s.visible = t > 0 || rustig; const g = lig[i]; let onder = 0; for (let j = 3 - hoog; j < i; j++) onder += dik * DUN[j] - 0.004; s.scale.set(g.s, 1, g.s); s.position.set(g.x, onder + dik * DUN[i] - dik + val(t), g.z); s.rotation.set(g.kx, g.d + (rustig ? 0 : (1 - zacht(t / 0.75)) * -1.6), g.kz + (rustig ? 0 : (1 - klem(t / 0.55)) * (i % 2 ? 0.5 : -0.4))); });
    maatNu += ((jaar ? 0.8 : 1) - maatNu) * (rustig ? 1 : 1 - Math.exp(-dt * 6)); tol.scale.setScalar(maatNu); tol.position.y = -dik * (1 - maatNu); grondvlak.scale.setScalar(maatNu);
    const op = [0, 0.36, 0.86][hoog - 1] * dik; midden += (op * 0.62 - midden) * (rustig ? 1 : 1 - Math.exp(-dt * 5)); sm.uniforms.s.value += ((klaar ? 1 : 0) - sm.uniforms.s.value) * (1 - Math.exp(-dt * 3)); grondvlak.position.y = -dik - 0.005;
    kleurT += jaar && !rustig ? dt / 3.4 : 0; const f = kleurT % 4, a = Math.floor(f), b = zacht((f - a - 0.35) / 0.65); if (jaar) bas.copy(JAAR[(a + 1) % 4]).lerp(JAAR[(a + 2) % 4], b); else bas.lerp(JAAR[1], 1 - Math.exp(-dt * 4)); for (const q of groen) q.m.color.copy(q.k).multiply(bas);
    tol.rotation.set(0, spin + x * 0.25, 0); const e = 0.47 - y * 0.16, af = (B / H < 1.15 ? 6.6 * (1.15 / (B / H)) : 6.6), mik = midden + 0.05; cam.position.set(Math.sin(x * 0.12) * af * Math.cos(e), mik + Math.sin(e) * af, Math.cos(x * 0.12) * af * Math.cos(e)); cam.lookAt(0, mik, 0);
    if (klaar) { const h = tol.rotation.y; if (sinds < 1.6 || Math.abs(h - schaduwHoek) > (licht ? 0.05 : 0.025)) { r.shadowMap.needsUpdate = true; schaduwHoek = h; } r.render(sc, cam); }
    if (!document.hidden && scrollY < innerHeight * 1.1) raf = requestAnimationFrame(teken);
  };
  const start = () => { if (!raf && !weg) { vorig = performance.now(); raf = requestAnimationFrame(teken); } };
  const wijs = (p: PointerEvent) => { if (p.pointerType === "mouse") { dx = (p.clientX / innerWidth) * 2 - 1; dy = (p.clientY / innerHeight) * 2 - 1; } if (greep === p.pointerId) { spin += (p.clientX - lx) * 0.008; vaart = (p.clientX - lx) * 0.32; lx = p.clientX; } }, pak = (p: PointerEvent) => { greep = p.pointerId; lx = p.clientX; cv.setPointerCapture(p.pointerId); }, los = () => { greep = -1; };
  addEventListener("resize", maat); addEventListener("scroll", start, { passive: true }); document.addEventListener("visibilitychange", start); addEventListener("pointermove", wijs, { passive: true }); cv.addEventListener("pointerdown", pak); addEventListener("pointerup", los); addEventListener("pointercancel", los); maat(); start();
  return {
    kies(n, j) { if (n !== hoog || j !== jaar) { sinds = 0; schud(); } hoog = n; jaar = j; if (j) kleurT = 0; start(); },
    weg() { weg = true; cancelAnimationFrame(raf); removeEventListener("resize", maat); removeEventListener("scroll", start); document.removeEventListener("visibilitychange", start); removeEventListener("pointermove", wijs); cv.removeEventListener("pointerdown", pak); removeEventListener("pointerup", los); removeEventListener("pointercancel", los); for (const d of alles) d.dispose(); },
  };
}
