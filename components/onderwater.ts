import * as T from "three";
import { mergeGeometries, mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import { bol, pees, verf } from "./leven";

/** De vijver van binnen: een eigen scène, met het wateroppervlak op y = 0 en de bodem rond y = -1.7.
    Het water begint groen van de algen. Planten, watervlooien en bacteriën maken het samen helder. */
export const POETSERS = ["planten", "vlooien", "bacterien"] as const;
export type Poetser = (typeof POETSERS)[number];
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), K = (s: string) => new T.Color(s), TAU = Math.PI * 2;
const klem = (v: number) => Math.min(1, Math.max(0, v)), zacht = (a: number, b: number, v: number) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const RUIS = `float hs(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  float rs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+1.),f.x),f.y);}`;
const vloer = (x: number, z: number) => -1.72 + zacht(0.9, 3.4, Math.abs(x)) * 0.95 + zacht(-0.6, -3.2, z) * 0.75 + (Math.sin(x * 2.3 + z) + Math.sin(z * 3.1 - x * 1.4)) * 0.035;

export function maakOnderwater(o: { rnd: () => number; licht: boolean; rustig: boolean; env: T.Texture | null }) {
  const { rnd, licht } = o, sc = new T.Scene(), cam = new T.PerspectiveCamera(42, 1, 0.05, 30), weg: { dispose(): void }[] = [];
  const u = { tijd: { value: 0 }, helder: { value: 0 }, groei: { value: 0.3 }, bac: { value: 0 }, hand: { value: V(9, 9, 9) }, duw: { value: 0 }, px: { value: 1 }, asp: { value: 1 }, dicht: { value: 0.9 }, mist: { value: new T.Vector3() } };
  const mist = new T.FogExp2(0, 0.9); sc.fog = mist; sc.environment = o.env; sc.environmentIntensity = 0.3;
  const boven = new T.DirectionalLight("#f4ffe9", 2.6); boven.position.set(0.8, 4, 1.4); const rond = new T.HemisphereLight("#d5f5e6", "#2b2a17", 1.5); sc.add(boven, rond);
  const doe = <X extends T.Object3D>(q: X) => { q.frustumCulled = false; sc.add(q); return q; };

  /** Lichtvlekken van het water op alles wat eronder ligt; planten deinen en wijken voor je hand. */
  const nat = (m: T.MeshStandardMaterial, soort: "" | "plant" | "zwem" = "", groei = false) => {
    m.onBeforeCompile = (h) => {
      Object.assign(h.uniforms, { tijd: u.tijd, helder: u.helder, hand: u.hand, duw: u.duw, groei: u.groei });
      h.vertexShader = "varying vec3 vP;uniform float tijd,duw,groei;uniform vec3 hand;\n" + h.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        ${soort === "plant" ? `mat3 iM=mat3(instanceMatrix);vec3 wo=instanceMatrix[3].xyz;float hg=position.y;${groei ? "transformed*=groei;transformed.xz*=.7+.3*groei;" : ""}
          vec3 du=vec3(sin(tijd*.7+wo.x*2.1+hg*2.4),0.,cos(tijd*.55+wo.z*2.7+hg*1.9)*.6)*.075*hg*hg;
          vec3 wp=(instanceMatrix*vec4(transformed,1.)).xyz;vec2 dh=wp.xy-hand.xy;du.xy+=normalize(dh+1e-4)*exp(-dot(dh,dh)*14.)*.2*duw*smoothstep(0.,.5,hg);
          transformed+=transpose(iM)*du/dot(iM[1],iM[1]);` : ""}
        ${soort === "zwem" ? `float fz=tijd*7.${"\n#ifdef USE_INSTANCING\n"}+instanceMatrix[3].x*9.+instanceMatrix[3].y*31.${"\n#endif\n"};transformed.x+=sin(position.z*7.+fz)*.11*smoothstep(.28,-.6,position.z);` : ""}
        vP=transformed;${"\n#ifdef USE_INSTANCING\n"}vP=(instanceMatrix*vec4(transformed,1.)).xyz;${"\n#endif\n"}vP=(modelMatrix*vec4(vP,1.)).xyz;`);
      h.fragmentShader = "varying vec3 vP;uniform float tijd,helder;\n" + h.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
        {vec2 q=(vP.xz+vec2(vP.y*.35,0.))*4.6;float kv=0.;for(int i=0;i<3;i++){float f=float(i);q+=vec2(sin(q.y*.9+tijd*.8+f*1.7),cos(q.x*.8-tijd*.65+f*2.3))*.62;kv+=pow(1.-abs(sin(q.x)+sin(q.y))*.5,7.);}
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,1.02,.8)*kv*(.10+.75*helder)*smoothstep(-2.2,-.2,vP.y);}`);
    };
    m.customProgramCacheKey = () => "nat" + soort + groei; weg.push(m); return m;
  };
  const stof = (extra: T.MeshStandardMaterialParameters = {}) => new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, ...extra });

  /* Achtergrond en zonnestralen, in schermmaat */
  const schermV = (z: number) => `varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,${z.toFixed(1)},1.);}`, vlakG = new T.PlaneGeometry(2, 2); weg.push(vlakG);
  const achterM = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: schermV(1),
    fragmentShader: `varying vec2 v;uniform float helder,asp;uniform vec3 mist;${RUIS}void main(){vec3 c=mix(mist*.80,mist*.92,smoothstep(.2,.95,v.y));gl_FragColor=vec4(c+(hs(gl_FragCoord.xy)-.5)/180.,1.);}` });
  const achter = doe(new T.Mesh(vlakG, achterM)); achter.renderOrder = -10;
  const straalM = new T.ShaderMaterial({ depthTest: false, depthWrite: false, transparent: true, blending: T.AdditiveBlending, uniforms: u, vertexShader: schermV(0),
    fragmentShader: `varying vec2 v;uniform float helder,asp,tijd;${RUIS}void main(){vec2 d=(v-vec2(.64,1.42))*vec2(asp,1.);float a=atan(d.x,-d.y),l=length(d);
      float s=rs(vec2(a*9.+tijd*.05,tijd*.10))*rs(vec2(a*23.-tijd*.07,tijd*.16+4.));s=smoothstep(.22,.85,s);gl_FragColor=vec4(mix(vec3(.55,.60,.16),vec3(.62,.92,.74),helder)*s*smoothstep(1.75,.45,l)*(.16+.34*helder),1.);}` });
  const stralen = doe(new T.Mesh(vlakG, straalM)); stralen.renderOrder = 20; weg.push(achterM, straalM);

  /* Het wateroppervlak van onderen: recht omhoog zie je de lucht, schuin weerspiegelt het de vijver */
  const opG = new T.PlaneGeometry(16, 16).rotateX(Math.PI / 2), opM = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: u, vertexShader: "varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}",
    fragmentShader: `varying vec3 w;uniform float tijd,helder,dicht;uniform vec3 mist;${RUIS}
      float g(vec2 p){return rs(p*2.1+vec2(tijd*.22,tijd*.13))+.55*rs(p*4.7-vec2(tijd*.3,-tijd*.2))+.22*rs(p*10.+tijd*.5);}
      void main(){vec3 d=w-cameraPosition;float l=length(d);d/=l;vec2 e=vec2(.03,0.);float a=g(w.xz);vec2 n=vec2(g(w.xz+e.xy)-a,g(w.xz+e.yx)-a)/e.x;
        float c=d.y+dot(d.xz,n)*.17;float venster=smoothstep(.30,.62,c);vec3 lucht=mix(vec3(.62,.78,.70),vec3(.95,1.,.93),smoothstep(.4,.95,c));
        vec3 k=mix(mist*(.62+.5*smoothstep(-.1,.4,c)),lucht,venster);k+=vec3(.85,1.,.8)*pow(max(0.,1.-abs(c-.33)*3.2),6.)*.22;
        float f=1.-exp(-dicht*dicht*l*l*.55);gl_FragColor=vec4(mix(k,mist*.86,f),1.);}` });
  doe(new T.Mesh(opG, opM)); weg.push(opG, opM);

  /* Bodem, grind en keien */
  const bg = new T.PlaneGeometry(11, 7, licht ? 60 : 96, licht ? 36 : 60).rotateX(-Math.PI / 2).translate(0, 0, -0.6); { const p = bg.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, vloer(p.getX(i), p.getZ(i)) + (rnd() - 0.5) * 0.018); bg.computeVertexNormals(); }
  const bodemG = verf(bg, (p) => K("#7d6a48").lerp(K("#40381f"), klem(0.5 + Math.sin(p.x * 3.1 + p.z * 2) * 0.35 + Math.sin(p.x * 13 + Math.sin(p.z * 9) * 2) * 0.14))), bodemM = nat(stof({ roughness: 1 })); doe(new T.Mesh(bodemG, bodemM)); weg.push(bg, bodemG);
  const keiG = (fijn: number, ruw: number) => { const ruwG = new T.IcosahedronGeometry(1, fijn); ruwG.deleteAttribute("uv"); ruwG.deleteAttribute("normal"); const g = mergeVertices(ruwG, 1e-3), p = g.attributes.position, q = V(); for (let i = 0; i < p.count; i++) { q.fromBufferAttribute(p, i); const s = 1 + ruw * (Math.sin(q.x * 3.1 + 1) * Math.sin(q.y * 2.7) + Math.sin(q.z * 4.3 + q.x * 2) * 0.6); p.setXYZ(i, q.x * s, q.y * s, q.z * s); } g.computeVertexNormals(); ruwG.dispose(); weg.push(g); return g; };
  const dm = new T.Object3D(), kl = new T.Color(), STEEN = ["#8f8672", "#6f6a5c", "#a3937a", "#595a52", "#7c6a55"];
  const keien = (n: number, g: T.BufferGeometry, plaats: (i: number) => [number, number, number, number]) => { const m = nat(new T.MeshStandardMaterial({ roughness: 0.75 })), q = doe(new T.InstancedMesh(g, m, n)); for (let i = 0; i < n; i++) { const [x, y, z, s] = plaats(i); dm.position.set(x, y, z); dm.rotation.set(rnd() * 0.5, rnd() * TAU, rnd() * 0.5); dm.scale.set(s, s * (0.5 + rnd() * 0.25), s * (0.75 + rnd() * 0.3)); dm.updateMatrix(); q.setMatrixAt(i, dm.matrix); q.setColorAt(i, kl.set(STEEN[Math.floor(rnd() * 5)]).multiplyScalar(0.75 + rnd() * 0.4)); } weg.push(q); return q; };
  keien(licht ? 190 : 420, keiG(1, 0.08), () => { const x = (rnd() - 0.5) * 6.4, z = 1.6 - rnd() * 3.4, s = 0.022 + Math.pow(rnd(), 3) * 0.09; return [x, vloer(x, z) + s * 0.2, z, s]; });
  const GROOT: [number, number, number][] = [[-1.55, 0.35, 0.34], [-2.05, -0.2, 0.5], [-1.15, -0.5, 0.26], [1.75, 0.1, 0.42], [2.3, -0.5, 0.55], [1.25, -0.75, 0.3], [-0.5, -1.5, 0.36], [0.55, -1.9, 0.42]];
  keien(GROOT.length, keiG(licht ? 3 : 4, 0.1), (i) => [GROOT[i][0], vloer(GROOT[i][0], GROOT[i][1]) + GROOT[i][2] * 0.25, GROOT[i][1], GROOT[i][2]]);

  /* Waterplanten: stengels vol kransjes (hoornblad) en lange linten */
  const krans = (zaad: number) => { const d: T.BufferGeometry[] = [new T.CylinderGeometry(0.004, 0.007, 1, 5).translate(0, 0.5, 0)], N = licht ? 30 : 46, B = licht ? 8 : 11;
    const pos: number[] = [], nor: number[] = []; for (let i = 0; i < N; i++) { const h = 0.04 + (i / N) * 0.95, top = zacht(1, 0.75, h), l = (0.075 + 0.02 * Math.sin(i * 2.1 + zaad)) * (0.35 + 0.65 * top); for (let k = 0; k < B; k++) { const a = (k / B) * TAU + i * 0.7 + (rnd() - 0.5) * 0.4, x = Math.cos(a), z = Math.sin(a), b = 0.0036; pos.push(-z * b, h, x * b, z * b, h, -x * b, x * l, h + l * (0.25 + 0.45 * h + (rnd() - 0.5) * 0.3), z * l); for (let j = 0; j < 3; j++) nor.push(x * 0.4, 0.9, z * 0.4); } }
    const bl = new T.BufferGeometry(); bl.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); bl.setAttribute("normal", new T.Float32BufferAttribute(nor, 3)); d[0] = verf(d[0], "#5d6b2c"); d.push(verf(bl, (p) => K("#2f5a22").lerp(K("#9cc04a"), zacht(0.2, 1, p.y) * 0.75))); const g = mergeGeometries(d)!; weg.push(g); return g; };
  const plantM = nat(stof({ side: T.DoubleSide, roughness: 0.6 }), "plant", true);
  // links en rechts dicht, in het midden open water
  const zijkant = (dichtbij: number) => { const k = rnd() < 0.5 ? -1 : 1, z = 0.9 - rnd() * 2.6, x = k * (dichtbij * (licht ? 0.62 : 1) + Math.pow(rnd(), 1.3) * 1.5 + Math.max(0, -z) * 0.12); return [x, z] as const; };
  for (let s = 0; s < 3; s++) { const n = licht ? 13 : 24, q = doe(new T.InstancedMesh(krans(s * 2), plantM, n)); for (let i = 0; i < n; i++) { const [x, z] = i % 5 === 4 ? [(rnd() - 0.5) * 2, -1.1 - rnd()] : zijkant(0.42), y = vloer(x, z), h = Math.min(-y - 0.12, 0.75 + rnd() * 0.85); dm.position.set(x, y, z); dm.rotation.set(0, rnd() * TAU, 0); dm.scale.setScalar(h); dm.updateMatrix(); q.setMatrixAt(i, dm.matrix); } weg.push(q); }
  const lintG = new T.PlaneGeometry(0.02, 1, 1, 14).translate(0, 0.5, 0); { const p = lintG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) * (1 - Math.pow(y, 4)) + Math.sin(y * 2.4) * 0.05); p.setZ(i, y * y * 0.12); } lintG.computeVertexNormals(); }
  const lint = verf(lintG, (p) => K("#3a5c1f").lerp(K("#a9b84c"), p.y * 0.7)), lintM = nat(stof({ side: T.DoubleSide, roughness: 0.5 }), "plant"), linten = doe(new T.InstancedMesh(lint, lintM, licht ? 60 : 120)); weg.push(lintG, lint, linten);
  for (let i = 0, cx = 0, cz = 0; i < linten.count; i++) { if (i % 12 === 0) [cx, cz] = zijkant(0.75); const x = cx + (rnd() - 0.5) * 0.24, z = cz + (rnd() - 0.5) * 0.24, y = vloer(x, z); dm.position.set(x, y - 0.02, z); dm.rotation.set((rnd() - 0.5) * 0.3, rnd() * TAU, (rnd() - 0.5) * 0.3); dm.scale.set(1.2, Math.min(-y, 0.6 + rnd() * 1), 1.2); dm.updateMatrix(); linten.setMatrixAt(i, dm.matrix); }

  /* Lelies: het blad van onderen, met licht erdoorheen */
  const padG = (() => { const N = 56, M = 5, pos: number[] = [], c: number[] = [], ix: number[] = []; for (let r = 0; r <= M; r++) for (let k = 0; k <= N; k++) { const a = 0.16 + (k / N) * (TAU - 0.32), q = r / M, nerf = Math.pow(Math.abs(Math.cos(a * 9)), 12) * (1 - q * 0.6); pos.push(Math.cos(a) * q, Math.sin(a * 5) * 0.012 * q * q, Math.sin(a) * q); kl.setRGB(0.05, 0.11, 0.02).lerp(new T.Color(0.12, 0.22, 0.035), 1 - nerf).lerp(new T.Color(0.2, 0.07, 0.04), q > 0.9 ? 0.55 : 0); c.push(kl.r, kl.g, kl.b); if (r < M && k < N) { const b = r * (N + 1) + k; ix.push(b, b + 1, b + N + 1, b + 1, b + N + 2, b + N + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); weg.push(g); return g; })();
  const padM = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }), stelM = nat(stof({ roughness: 0.5 })), pads: T.Mesh[] = []; weg.push(padM);
  ([[-0.75, -0.2, 0.33], [-1.3, -0.75, 0.4], [-0.3, -1.05, 0.3], [0.95, -0.35, 0.36], [1.55, -0.95, 0.44], [0.4, -1.7, 0.36], [-1.9, 0.1, 0.36], [2.05, 0.15, 0.34]] as [number, number, number][]).forEach(([x, z, s], i) => {
    const p = doe(new T.Mesh(padG, padM)); p.position.set(x, -0.012, z); p.rotation.y = i * 2.2; p.scale.setScalar(s); pads.push(p);
    const vx = x * 0.8 + (i % 2 ? 0.12 : -0.1), vz = z - 0.25, tg = new T.TubeGeometry(new T.CatmullRomCurve3([V(vx, vloer(vx, vz) - 0.02, vz), V(vx + (x - vx) * 0.15, -1.05, vz + 0.05), V(x + (i % 2 ? 0.08 : -0.08), -0.45, z), V(x, -0.012, z)]), 20, 0.0085, 6), g = verf(tg, "#6f7a35"); weg.push(tg, g); doe(new T.Mesh(g, stelM));
  });

  /* Zwevend spul: algen, bacteriën en zuurstofbelletjes */
  const punten = (n: number, plaats: (i: number) => [number, number, number], vs: string, fs: string, op: T.Blending = T.NormalBlending) => { const p: number[] = [], s: number[] = []; for (let i = 0; i < n; i++) { p.push(...plaats(i)); s.push(rnd(), rnd(), rnd()); } const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(p, 3)); g.setAttribute("st", new T.Float32BufferAttribute(s, 3));
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: op, uniforms: u, vertexShader: `attribute vec3 st;uniform float tijd,helder,groei,bac,px,dicht;varying float vA;varying vec3 vK;void main(){vec3 p=position;float gr=.02;vA=1.;vK=vec3(1.);${vs}vec4 m=viewMatrix*vec4(p,1.);vA*=exp(-dicht*dicht*m.z*m.z*.8)*smoothstep(.12,.5,-m.z);gl_PointSize=px*gr/-m.z;gl_Position=projectionMatrix*m;}`, fragmentShader: `varying float vA;varying vec3 vK;void main(){float d=length(gl_PointCoord-.5)*2.;${fs}}` });
    weg.push(g, m); return doe(new T.Points(g, m)); };
  punten(licht ? 700 : 1500, () => [(rnd() - 0.5) * 4.6, -rnd() * 1.8, 2.2 - rnd() * 3], "p+=vec3(sin(tijd*.21+st.x*40.),sin(tijd*.17+st.y*40.),cos(tijd*.19+st.z*40.))*.09;gr=.006+.017*st.x*st.x;float w=step(.12,st.y);vA=mix(.55,smoothstep(st.z*.8+.2,st.z*.8,helder),w)*.85;vK=mix(vec3(.93,1.,.82),mix(vec3(.58,.72,.16),vec3(.80,.86,.30),st.z),w);", "gl_FragColor=vec4(vK,vA*smoothstep(1.,.2,d));").renderOrder = 5;
  punten(licht ? 420 : 950, (i) => { const x = (rnd() - 0.5) * 4.4 + Math.sin(i) * 0.1, z = 1.3 - rnd() * 2.6; return [x, vloer(x, z) + 0.02 + Math.pow(rnd(), 3) * 0.35, z]; }, "p.y+=sin(tijd*.6+st.x*30.)*.012;gr=.022+.034*st.y;vA=smoothstep(st.x*.7,st.x*.7+.3,bac)*(.4+.6*sin(tijd*(1.+st.z*2.)+st.y*40.)*.5+.3);vK=mix(vec3(1.,.70,.28),vec3(.55,.95,.80),step(.55,st.z));", "gl_FragColor=vec4(vK*vA*(pow(max(0.,1.-d),2.2)+.7*smoothstep(.34,.2,d)),1.);", T.AdditiveBlending).renderOrder = 6;
  punten(licht ? 60 : 130, () => { const [x, z] = zijkant(0.45); return [x, 0, z]; }, "float f=fract(tijd*(.06+.05*st.x)+st.y);p.y=mix(-1.15,-.02,f);p.x+=sin(f*22.+st.z*9.)*.018;gr=.012+.018*st.z;vA=smoothstep(.5,1.,groei)*smoothstep(0.,.05,f)*smoothstep(1.,.97,f);", "gl_FragColor=vec4(vec3(.88,1.,.94),vA*(smoothstep(.62,.9,d)*smoothstep(1.,.92,d)*.75+smoothstep(.34,.1,length(gl_PointCoord-vec2(.36,.34))*2.)*.9+.07*step(d,.95)));").renderOrder = 7;

  /* Watervlooien: hupsen door het water, met een buikje vol groene algen */
  const vlooG = mergeGeometries([bol(0, 0, 0, 0.34, 0.5, 0.42, (p) => K("#f3e3c0").lerp(K("#d99a63"), klem(p.y + 0.3)), 12), bol(0, -0.02, 0.09, 0.36, 0.3, 0.2, "#7f9c35", 8), bol(0, 0.42, 0.2, 0.22, 0.2, 0.22, "#efd9b4", 8), bol(0, 0.45, 0.36, 0.1, 0.1, 0.08, "#14100d", 8), pees(V(0.14, 0.38, 0.12), V(0.62, 0.72, 0.1), 0.035, 0.02, "#e3c79a"), pees(V(-0.14, 0.38, 0.12), V(-0.62, 0.72, 0.1), 0.035, 0.02, "#e3c79a"), pees(V(0.62, 0.72, 0.1), V(0.95, 0.6, 0.02), 0.02, 0.008, "#e3c79a"), pees(V(-0.62, 0.72, 0.1), V(-0.95, 0.6, 0.02), 0.02, 0.008, "#e3c79a"), pees(V(0, -0.45, -0.1), V(0, -0.85, -0.28), 0.035, 0.008, "#d8b98a")])!;
  const NV = licht ? 34 : 64, vlooM = nat(stof({ roughness: 0.4, emissive: "#6b5a3a", emissiveIntensity: 0.35 })), vlooien = doe(new T.InstancedMesh(vlooG, vlooM, NV)), vl = Array.from({ length: NV }, () => ({ x: rnd() - 0.5, y: rnd(), z: rnd(), f: rnd() * 9, s: 0.7 + rnd() * 0.6 })); weg.push(vlooG, vlooien);
  let zwerm = 0;

  /* Kikkervisjes: schieten weg voor je hand */
  const visG = mergeGeometries([bol(0, 0, 0.16, 0.15, 0.13, 0.2, (p, n) => K("#2a2318").lerp(K("#8d7a4e"), zacht(0, -0.8, n.y)), 14), bol(0.1, 0.05, 0.27, 0.03, 0.03, 0.03, "#d8b45a", 6), bol(-0.1, 0.05, 0.27, 0.03, 0.03, 0.03, "#d8b45a", 6), bol(0, 0, -0.26, 0.022, 0.1, 0.36, "#4a3d27", 12)])!, NK = licht ? 9 : 15;
  const visM = nat(stof({ roughness: 0.35 }), "zwem"), visjes = doe(new T.InstancedMesh(visG, visM, NK)), vis = Array.from({ length: NK }, () => ({ p: V((rnd() - 0.5) * 1.9, -0.45 - rnd() * 0.95, 0.9 - rnd() * 1.3), r: rnd() * TAU, v: 0.08, w: rnd() * 9 })); weg.push(visG, visjes);

  /* De alpenwatersalamander komt pas als het water helder is */
  const sg = (() => { const N = 64, S = 22, pos: number[] = [], ix: number[] = [], c: number[] = []; for (let i = 0; i <= N; i++) { const w = i / N, z = 0.4 - w * 1.02, d = (w < 0.13 ? 0.055 * Math.sqrt(klem(w / 0.05)) : w < 0.19 ? 0.05 : w < 0.5 ? 0.05 + 0.016 * Math.sin(((w - 0.19) / 0.31) * Math.PI) : 0.046 * Math.pow(1 - (w - 0.5) / 0.5, 0.75)) + 0.001, st = w > 0.5 ? 1 + 1.5 * Math.sin(((w - 0.5) / 0.5) * Math.PI) : w > 0.19 ? 1.02 : 0.72, pl = w > 0.5 ? 0.5 : 1;
      for (let k = 0; k < S; k++) { const a = (k / S) * TAU, y = Math.sin(a), vlek = Math.sin(i * 0.83 + Math.sin(k * 1.9) * 2.4) * Math.sin(k * 1.55 + Math.sin(i * 0.61) * 2) + (rnd() - 0.5) * 0.25; pos.push(Math.cos(a) * d * pl, y * d * st + 0.02, z); kl.copy(y < -0.45 ? K("#e8631a") : y < 0.02 ? K("#a9b6ab").lerp(K("#1c2428"), vlek > 0.05 ? 0.9 : 0) : K("#46728c").lerp(K("#1b2b36"), vlek > 0.25 ? 0.7 : 0.1)); c.push(kl.r, kl.g, kl.b); if (i < N) { const b = i * S + k, e = i * S + ((k + 1) % S); ix.push(b, b + S, e, e, b + S, e + S); } } }
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("color", new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); const los = g.toNonIndexed(), P = "#34505f", poot = (x: number, z: number, na: number) => [pees(V(x * 0.035, 0, z), V(x * 0.12, -0.05, z + na), 0.014, 0.011, P), pees(V(x * 0.12, -0.05, z + na), V(x * 0.15, -0.11, z + na * 0.3), 0.01, 0.006, P)];
    const m = mergeGeometries([los, bol(0.036, 0.045, 0.35, 0.013, 0.013, 0.013, "#c9a437", 8), bol(-0.036, 0.045, 0.35, 0.013, 0.013, 0.013, "#c9a437", 8), bol(0.043, 0.046, 0.355, 0.0075, 0.0085, 0.0085, "#0b0a09", 8), bol(-0.043, 0.046, 0.355, 0.0075, 0.0085, 0.0085, "#0b0a09", 8), ...poot(1, 0.19, 0.05), ...poot(-1, 0.19, 0.05), ...poot(1, -0.08, -0.06), ...poot(-1, -0.08, -0.06)])!; g.dispose(); los.dispose(); weg.push(m); return m; })();
  const sal = doe(new T.Mesh(sg, nat(stof({ roughness: 0.42 }), "zwem"))); sal.rotation.order = "YXZ"; let komt = 0, sKant = Math.PI / 2;

  /* De druppel: buiten de rand staat het beeld van de tuin, binnen de rand de onderwaterwereld */
  const randSc = new T.Scene(), randU = { t: { value: null as T.Texture | null }, maat: { value: new T.Vector2(1, 1) }, tijd: u.tijd }, randM = new T.ShaderMaterial({ uniforms: randU, transparent: true, depthTest: false, depthWrite: false, vertexShader: schermV(0),
    fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 maat;uniform float tijd;void main(){vec2 q=(v-.5)*2.;float a=atan(q.y,q.x),w=.92+.018*sin(a*3.+tijd*1.3)+.012*sin(a*5.-tijd*1.9)+.016*sin(a*2.-tijd*.8),d=length(q)/w,e=fwidth(d);
      vec2 s=gl_FragCoord.xy/maat;float buiten=smoothstep(1.-e,1.+e,d);
      // vlak binnen de rand breekt het licht: daar zie je de tuin vervormd terug
      vec3 breek=texture2D(t,s-q*.05*maat.y/maat).rgb;float r=smoothstep(.80,1.,d);vec3 k=mix(breek*vec3(.62,.86,.82),vec3(.93,1.,.98),smoothstep(.93,.99,d)*.75);
      float glans=smoothstep(.16,.0,abs(length(q-vec2(.10,-.12))-.86))*smoothstep(.35,.9,dot(normalize(q),normalize(vec2(-.7,.75))))*(1.-r);
      vec3 b=texture2D(t,s).rgb*(1.-.16*exp(-max(d-1.,0.)*26.)*smoothstep(1.,.95,max(abs(q.x),abs(q.y))));
      gl_FragColor=mix(vec4(mix(k,vec3(1.),glans*(1.-r)),max(r*r*.85,glans*.5)),vec4(b,1.),buiten);}` });
  const randQ = new T.Mesh(vlakG, randM); randQ.frustumCulled = false; randSc.add(randQ); weg.push(randM); let kopie: T.FramebufferTexture | null = null; const maat = new T.Vector2(), doos = new T.Vector4();

  let actief: ReadonlySet<Poetser> = new Set(), hx = 0, hy = 0, t = 0; const straal = new T.Raycaster(), m2 = new T.Vector2(), tv = V();
  const naar = (nu: number, doel: number, dt: number, snel: number) => nu + (doel - nu) * (1 - Math.exp(-dt * snel));
  return {
    sc, cam,
    zet(w: ReadonlySet<Poetser>) { actief = w; },
    /** onder: 0 = net aan het oppervlak, 1 = beneden. mx/my: waar de hand is (-1 tot 1). */
    stap(onder: number, dt: number, mx: number, my: number, streel: number, aspect: number, hoogtePx: number) {
      t += o.rustig ? 0 : dt; u.tijd.value = t; u.helder.value = naar(u.helder.value, actief.size / 3, dt, 0.75); u.groei.value = naar(u.groei.value, actief.has("planten") ? 1 : 0.3, dt, 0.9); u.bac.value = naar(u.bac.value, actief.has("bacterien") ? 1 : 0, dt, 0.9); zwerm = naar(zwerm, actief.has("vlooien") ? 1 : 0, dt, 0.8);
      const h = u.helder.value, s = zacht(0, 1, h), smal = aspect < 1.2;
      u.mist.value.set(0.40 + (0.13 - 0.40) * s, 0.46 + (0.39 - 0.46) * s, 0.11 + (0.35 - 0.11) * s); mist.color.setRGB(u.mist.value.x * 0.85, u.mist.value.y * 0.85, u.mist.value.z * 0.85, T.SRGBColorSpace); mist.density = u.dicht.value = 0.62 - 0.45 * s;
      boven.intensity = 1.7 + 1.6 * s; rond.intensity = 1.1 + 0.7 * s;
      hx = naar(hx, mx, dt, 2.5); hy = naar(hy, my, dt, 2.5);
      if (cam.aspect !== aspect || !u.px.value) { cam.aspect = aspect; } cam.fov = smal ? 52 : 42; cam.updateProjectionMatrix(); u.asp.value = aspect; u.px.value = hoogtePx / (2 * Math.tan(T.MathUtils.degToRad(cam.fov / 2)));
      const d = zacht(0, 1, onder), w = o.rustig ? 0 : 1; cam.position.set(hx * 0.16 * w + Math.sin(t * 0.23) * 0.05, -0.1 - d * 0.8 + hy * 0.07 * w + Math.sin(t * 0.5) * 0.015, 2.75 - d * 0.25); cam.lookAt(hx * 0.05, -0.2 - d * (smal ? 0.86 : 0.62) + hy * 0.12, 0); cam.updateMatrixWorld();
      straal.setFromCamera(m2.set(mx, my), cam); const q = straal.ray, k = (0.1 - q.origin.z) / Math.min(-0.05, q.direction.z); u.hand.value.copy(q.origin).addScaledVector(q.direction, k); u.duw.value = naar(u.duw.value, Math.min(1, streel * 1.4), dt, 4);
      pads.forEach((p, i) => { p.position.y = -0.012 + Math.sin(t * 0.9 + i) * 0.005; p.rotation.z = Math.sin(t * 0.6 + i * 2) * 0.02; });
      const br = smal ? 0.95 : 1.9; vlooien.visible = zwerm > 0.02;
      if (vlooien.visible) { vl.forEach((v, i) => { const f = t * 1.5 * v.s + v.f, hup = f - Math.floor(f), sp = hup < 0.25 ? zacht(0, 0.25, hup) : 1 - (hup - 0.25) / 0.75; dm.position.set(v.x * br + Math.sin(f * 0.37 + v.f) * 0.2, -0.35 - v.y * 1.0 + sp * 0.055 + Math.sin(t * 0.2 + v.f) * 0.1, 1.25 - v.z * 1.5); dm.rotation.set(0.25, Math.sin(f * 0.23) * 2.4, Math.sin(f * 0.6) * 0.3); dm.scale.setScalar(0.026 * v.s * zacht(v.y * 0.6, v.y * 0.6 + 0.4, zwerm) + 1e-5); dm.updateMatrix(); vlooien.setMatrixAt(i, dm.matrix); }); vlooien.instanceMatrix.needsUpdate = true; }
      vis.forEach((v, i) => { tv.copy(v.p).sub(u.hand.value).setZ(0); const bang = u.duw.value * Math.exp(-tv.lengthSq() * 9); v.v = naar(v.v, 0.05 + 0.07 * Math.max(0, Math.sin(t * 0.7 + v.w)) + bang * 0.9, dt, bang > 0.2 ? 6 : 1.2);
        const mid = Math.atan2(-v.p.x, 0.2 - v.p.z), ver = zacht(br * 0.4, br * 0.62, Math.hypot(v.p.x, v.p.z - 0.2)); let doel = bang > 0.15 ? Math.atan2(tv.x, 0.12) : v.r + Math.sin(t * 0.4 + v.w) * 0.7; if (ver > 0.05) doel = mid; let e = (doel - v.r) % TAU; if (e > Math.PI) e -= TAU; if (e < -Math.PI) e += TAU; v.r += e * (1 - Math.exp(-dt * (bang > 0.15 ? 5 : 0.9)));
        const op = Math.sin(t * 0.33 + v.w) * 0.35; v.p.x += Math.sin(v.r) * v.v * dt; v.p.z += Math.cos(v.r) * v.v * dt; v.p.y = Math.min(-0.3, Math.max(-1.5, v.p.y + op * v.v * dt)); v.p.z = Math.min(1.15, Math.max(-0.9, v.p.z)); dm.position.copy(v.p); dm.rotation.set(-op * 0.6, v.r, 0); dm.scale.setScalar(0.14 + (i % 3) * 0.02); dm.updateMatrix(); visjes.setMatrixAt(i, dm.matrix); }); visjes.instanceMatrix.needsUpdate = true;
      komt = h > 0.8 ? Math.min(1, komt + dt / 2.5) : Math.max(0, komt - dt / 2); sal.visible = komt > 0.01;
      { const a = t * 0.17, x = Math.sin(a) * br * 0.27, z = 0.35 + Math.cos(a * 2) * 0.22, dx = Math.cos(a) * br * 0.27, dz = -Math.sin(a * 2) * 0.44, doel = Math.atan2(dx, dz); let e = (doel - sKant) % TAU; if (e > Math.PI) e -= TAU; if (e < -Math.PI) e += TAU; sKant += e * (1 - Math.exp(-dt * 2)); sal.position.set(x, -0.98 + Math.sin(a * 3) * 0.13 - (1 - zacht(0, 1, komt)) * 0.7, z); sal.rotation.set(-Math.cos(a * 3) * 0.16 - (1 - komt) * 0.5, sKant, 0); sal.scale.setScalar(smal ? 0.46 : 0.62); }
    },
    /** Tekent de vijver in een druppel over het beeld dat net is gemaakt. x, y (linksonder) en z in schermpunten. */
    druppel(r: T.WebGLRenderer, x: number, y: number, z: number) {
      r.getDrawingBufferSize(maat); if (!kopie || kopie.image.width !== maat.x || kopie.image.height !== maat.y) { kopie?.dispose(); kopie = new T.FramebufferTexture(maat.x, maat.y); kopie.minFilter = kopie.magFilter = T.LinearFilter; randU.t.value = kopie; }
      r.copyFramebufferToTexture(kopie); randU.maat.value.copy(maat);
      const auto = r.autoClear, vlakken = r.clippingPlanes, was = r.getScissorTest(); r.getViewport(doos); r.clippingPlanes = []; r.setViewport(x, y, z, z); r.setScissor(x, y, z, z); r.setScissorTest(true);
      r.autoClear = true; r.render(sc, cam); r.autoClear = false; r.render(randSc, cam);
      r.autoClear = auto; r.clippingPlanes = vlakken; r.setScissorTest(was); r.setViewport(doos);
    },
    weg() { kopie?.dispose(); for (const w of weg) w.dispose(); },
  };
}
