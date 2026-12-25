import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { bol, pees, verf } from "./leven";

/** Twee andere schijven, even groot als de tuin: tegels en kunstgras. */
export function maakVergelijk(rnd: () => number, licht: boolean) {
  const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), weg: { dispose(): void }[] = [], dm = new T.Object3D(), k = new T.Color(), TAU = Math.PI * 2;
  const kl = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: T.DoubleSide }), plastic = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }); weg.push(kl, plastic);
  const zijkant = (boven: string, onder: string) => {
    const A = 120, L = 10, p: number[] = [], c: number[] = [], ix: number[] = [];
    for (let i = 0; i <= L; i++) for (let j = 0; j <= A; j++) { const v = i / L, a = (j / A) * TAU, q = i === L ? 0 : 0.985 - Math.pow(v, 3) * 0.3; p.push(Math.cos(a) * q, -0.03 - 0.3 * v, Math.sin(a) * q); k.set(boven).lerp(new T.Color(onder), Math.min(1, v * 1.4)).multiplyScalar(0.88 + rnd() * 0.2); c.push(k.r, k.g, k.b); if (i < L && j < A) { const b = i * (A + 1) + j; ix.push(b, b + A + 1, b + 1, b + 1, b + A + 1, b + A + 2); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); weg.push(g); const m = new T.Mesh(g, kl); m.receiveShadow = true; return m;
  };
  const rond = (m: T.MeshStandardMaterial) => { m.onBeforeCompile = (h) => { h.vertexShader = "varying vec3 vR;\n" + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvR=(instanceMatrix*vec4(position,1.)).xyz;"); h.fragmentShader = "varying vec3 vR;\n" + h.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif(length(vR.xz)>.985)discard;"); }; weg.push(m); return m; };

  /* Tegels: strak in het gelid, met één stoel en één paardenbloem */
  const tegels = new T.Group(); {
    const S = 0.196, g = new RoundedBoxGeometry(S - 0.006, 0.05, S - 0.006, 1, 0.004), m = rond(new T.MeshStandardMaterial({ roughness: 0.9 })), l: [number, number][] = []; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) if (Math.hypot((Math.abs(i) - 0.5) * S, (Math.abs(j) - 0.5) * S) < 0.99) l.push([i * S, j * S]);
    const q = new T.InstancedMesh(g, m, l.length); l.forEach(([x, z], i) => { dm.position.set(x, -0.025 + (rnd() - 0.5) * 0.002, z); dm.rotation.set(0, 0, 0); dm.scale.setScalar(1); dm.updateMatrix(); q.setMatrixAt(i, dm.matrix); q.setColorAt(i, k.set("#8f9190").multiplyScalar(0.9 + rnd() * 0.16)); }); q.receiveShadow = true; q.frustumCulled = false; weg.push(g, q);
    const vg = new T.CircleGeometry(0.985, 64).rotateX(-Math.PI / 2), vm = new T.MeshStandardMaterial({ color: "#4b4a46", roughness: 1 }), v = new T.Mesh(vg, vm); v.position.y = -0.034; weg.push(vg, vm);
    const w = "#f1f1ee", d = (x: number, y: number, z: number, a: number, b: number, c: number, rx = 0) => verf(new T.BoxGeometry(a, b, c).rotateX(rx).translate(x, y, z), w), st = [d(0, 0.17, 0, 0.2, 0.012, 0.19), d(0, 0.38, -0.115, 0.2, 0.02, 0.012, -0.14), ...[-2, -1, 0, 1, 2].map((i) => d(i * 0.036, 0.275, -0.1, 0.018, 0.2, 0.008, -0.14)), ...[-1, 1].flatMap((s) => [d(s * 0.108, 0.255, -0.005, 0.022, 0.012, 0.2), pees(V(s * 0.095, 0.17, 0.085), V(s * 0.115, 0, 0.1), 0.011, 0.009, w), pees(V(s * 0.095, 0.17, -0.085), V(s * 0.11, 0, -0.12), 0.011, 0.009, w), pees(V(s * 0.108, 0.255, 0.085), V(s * 0.1, 0.17, 0.085), 0.01, 0.01, w), pees(V(s * 0.1, 0.17, -0.09), V(s * 0.098, 0.39, -0.12), 0.01, 0.009, w)])];
    const sg = mergeGeometries(st)!, stoel = new T.Mesh(sg, plastic); stoel.position.set(0.2, 0, -0.12); stoel.rotation.y = -0.5; stoel.scale.setScalar(1.35); stoel.castShadow = true; weg.push(sg, ...st);
    const bl = mergeGeometries([...[0, 1, 2, 3, 4].map((i) => pees(V(0, 0, 0), V(Math.cos(i * 1.26) * 0.04, 0.012, Math.sin(i * 1.26) * 0.04), 0.006, 0.002, "#4e7a2a")), pees(V(0, 0, 0), V(0.004, 0.06, 0), 0.0025, 0.002, "#7d9a4a"), bol(0.004, 0.064, 0, 0.016, 0.009, 0.016, "#f0c419", 10)])!, bm = new T.Mesh(bl, kl); bm.position.set(-0.294, 0, 0.49); bm.scale.setScalar(1.5); bm.castShadow = true; weg.push(bl);
    tegels.add(q, v, zijkant("#b9ae98", "#8d8676"), stoel, bm);
  }

  /* Kunstgras: overal even lang, even groen, met een naad */
  const mat = new T.Group(); {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute([-0.0045, 0, 0, 0.0045, 0, 0, 0.002, 0.036, 0.007, 0, 0, -0.0045, 0, 0, 0.0045, -0.006, 0.033, 0.002], 3)); g.setAttribute("normal", new T.Float32BufferAttribute(Array.from({ length: 6 }, () => [0, 1, 0.25]).flat(), 3));
    const m = new T.MeshStandardMaterial({ roughness: 0.38, side: T.DoubleSide }), N = licht ? 9000 : 18000, q = new T.InstancedMesh(g, m, N); for (let i = 0; i < N; i++) { const a = i * 2.39996, r = Math.sqrt(i / N) * 0.978, x = Math.cos(a) * r, z = Math.sin(a) * r; dm.position.set(x, 0, z); dm.rotation.set(0.1, rnd() * TAU, 0); dm.scale.setScalar(Math.abs(x * 0.98 + z * 0.2 - 0.24) < 0.008 ? 0.01 : 0.92 + rnd() * 0.16); dm.updateMatrix(); q.setMatrixAt(i, dm.matrix); q.setColorAt(i, k.set(i % 9 ? "#2c9c3c" : "#5fb24a").multiplyScalar(0.85 + rnd() * 0.25)); } q.receiveShadow = true; q.frustumCulled = false; weg.push(g, m, q);
    const vg = new T.CircleGeometry(0.985, 64).rotateX(-Math.PI / 2), vm = new T.MeshStandardMaterial({ color: "#14471d", roughness: 1 }), v = new T.Mesh(vg, vm); v.position.y = -0.003; weg.push(vg, vm);
    const kg = mergeGeometries([bol(0, 0.012, 0, 0.014, 0.01, 0.02, "#17181c", 12), bol(0, 0.012, 0.02, 0.008, 0.007, 0.008, "#0e0f12", 8), ...[-1, 0, 1].flatMap((i) => [-1, 1].map((s) => pees(V(s * 0.01, 0.01, i * 0.01), V(s * 0.026, 0, i * 0.017), 0.0016, 0.001, "#0e0f12")))])!, kever = new T.Mesh(kg, plastic); kever.position.set(0.2, 0.034, 0.5); kever.rotation.y = 2.2; kever.scale.setScalar(1.9); kever.castShadow = true; weg.push(kg);
    mat.add(q, v, zijkant("#a9a08d", "#7f796c"), kever);
  }
  return { tegels, mat, weg() { for (const w of weg) w.dispose(); } };
}
