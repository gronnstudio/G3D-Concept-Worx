import * as T from "three";

/**
 * De bodem aan het werk: knolletjes met stikstofbindende bacteriën op de wortels, en dood blad dat wordt afgebroken.
 * De schimmeldraden zelf staan in scene.ts; hier regelt `fel` alleen hoe sterk ze oplichten.
 */
export const WERK = ["stikstof", "schimmel", "afbraak"] as const;
export type Werk = (typeof WERK)[number];
type Lijn = { p: T.Vector3[]; r: number; t0: number };
type U = { value: unknown };

export function maakBodem(o: { wortels: Lijn[]; uni: Record<string, U>; px: { value: number }; puls: string; ruis: string; rnd: () => number; licht: boolean }) {
  const { wortels, uni, rnd, licht } = o, groep = new T.Group(), weg: { dispose(): void }[] = [];
  const u = { kSt: { value: 0 }, kAf: { value: 0 } }, bol = () => new T.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();

  // twee plekken om bij te kijken, vlak onder de schijf zodat die in beeld blijft: hoofdwortels die dicht langs het midden lopen
  const midden = wortels.filter((w) => w.t0 === 0).map((w) => w.p.reduce((a, b) => (Math.abs(b.y + 1.12) < Math.abs(a.y + 1.12) ? b : a))).filter((q) => Math.abs(q.y + 1.12) < 0.3).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  const f1 = (midden[0] ?? new T.Vector3(0, -1.12, 0)).clone(), f2 = (midden.find((q) => q.distanceTo(f1) > 0.35) ?? new T.Vector3(0.4, -1.1, 0)).clone();
  const plek: Record<Werk, T.Vector3 | null> = { stikstof: f1, schimmel: new T.Vector3(0, -1.3, 0.1), afbraak: f2 };
  type Punt = { w: Lijn; i: number; q: T.Vector3 };
  const alle: Punt[] = wortels.flatMap((w) => w.p.map((q, i) => ({ w, i, q })).slice(1, -1));
  const omhoog = ({ w, i }: Punt, n: number) => w.p[Math.max(0, i - n)];

  /* Knolletjes, in trosjes op de wortels rond de eerste plek */
  const dichtbij = alle.filter((k) => k.q.distanceTo(f1) < 0.62), knol: { q: T.Vector3; s: number; van: Punt }[] = [];
  const trossen = licht ? 34 : 64;
  for (let n = 0; n < trossen && dichtbij.length; n++) {
    const van = dichtbij[Math.floor(rnd() * dichtbij.length)], kant = bol(), dik = van.w.r * Math.pow(1 - van.i / van.w.p.length, 0.75) + 0.0012;
    for (let k = 0, m = 4 + Math.floor(rnd() * 7); k < m; k++) {
      const s = 0.0042 + Math.pow(rnd(), 1.6) * 0.0072, r = kant.clone().addScaledVector(bol(), 1.1).normalize();
      knol.push({ q: van.q.clone().addScaledVector(r, dik + s * 0.65).addScaledVector(bol(), 0.006), s, van });
    }
  }
  const kg = new T.IcosahedronGeometry(1, licht ? 2 : 3), km = new T.MeshStandardMaterial({ color: "#c98f7e", roughness: 0.55, envMapIntensity: 0.6 }), km2 = new T.Matrix4();
  const knollen = new T.InstancedMesh(kg, km, knol.length), zaad = new Float32Array(knol.length);
  knol.forEach((k, i) => { zaad[i] = rnd(); knollen.setMatrixAt(i, km2.compose(k.q, new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), bol()), new T.Vector3(k.s, k.s * (1 + rnd() * 0.35), k.s))); });
  kg.setAttribute("zd", new T.InstancedBufferAttribute(zaad, 1));
  km.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uni, u);
    s.vertexShader = "attribute float zd;varying float vG,vD;varying vec3 vO;uniform float kSt;" + o.puls + "\n" + s.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      {vec4 mid=projectionMatrix*modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);float slag=.5+.5*sin(tijd*1.5+zd*30.);
      vG=(muis(mid)*.9+kSt*(.42+.5*slag*slag))*smoothstep(.3,1.,wek);vO=position+zd*20.;vD=zd;transformed*=smoothstep(.45,.95,wek)*(1.+.12*vG)*smoothstep(.45,.85,mid.w);}`);
    s.fragmentShader = "varying float vG,vD;varying vec3 vO;" + o.ruis + "\n" + s.fragmentShader
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat kr=ruis(vO*3.)*.55+ruis(vO*9.)*.45;diffuseColor.rgb*=mix(vec3(.5,.42,.34),vec3(1.15,.98,.92),kr)*mix(vec3(.75,.68,.6),vec3(1.),vD);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat rand1=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.6);totalEmissiveRadiance+=vec3(1.,.28,.22)*vG*(.30+.9*rand1)*(.5+kr);");
  };
  knollen.frustumCulled = false; groep.add(knollen); weg.push(kg, km, knollen);

  /* Dood blad dat gaten krijgt en verdwijnt */
  const bn = licht ? 10 : 17, bg = new T.PlaneGeometry(1, 0.52, 12, 6), bp = bg.attributes.position;
  for (let i = 0; i < bp.count; i++) { const x = bp.getX(i), y = bp.getY(i); bp.setZ(i, 0.16 * Math.sin(x * 3) + 0.35 * y * y + 0.05 * Math.sin(y * 14 + x * 5)); }
  bg.computeVertexNormals();
  const bm = new T.MeshStandardMaterial({ color: "#a06a36", roughness: 0.8, side: T.DoubleSide, envMapIntensity: 0.7 }), blad = new T.InstancedMesh(bg, bm, bn), bz = new Float32Array(bn), bladeren: T.Vector3[] = [];
  for (let i = 0; i < bn; i++) {
    const a = (i / bn) * Math.PI * 2 * 1.62, r = 0.09 + rnd() * 0.2, q = f2.clone().add(new T.Vector3(Math.cos(a) * r, (rnd() - 0.5) * 0.46, Math.sin(a) * r)), s = 0.085 + rnd() * 0.055;
    bladeren.push(q); bz[i] = i / bn; blad.setMatrixAt(i, km2.compose(q, new T.Quaternion().setFromEuler(new T.Euler(rnd() * 6, rnd() * 6, rnd() * 6)), new T.Vector3(s, s, s)));
  }
  bg.setAttribute("zd", new T.InstancedBufferAttribute(bz, 1));
  bm.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { tijd: uni.tijd }, u);
    s.vertexShader = "attribute float zd;uniform float tijd,kAf;varying vec2 vB;varying float vF,vZ;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvB=uv;vZ=zd;vF=fract(tijd*.055+zd);transformed*=kAf*smoothstep(0.,.08,vF);transformed.y+=.0;");
    s.fragmentShader = "varying vec2 vB;varying float vF,vZ;" + o.ruis + "\n" + s.fragmentShader
      .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
        float dw=abs(vB.y-.5)*2.,omt=pow(max(0.,sin(3.1416*pow(vB.x,.8))),.75)*(1.-.07*abs(sin(vB.x*42.)));if(dw>omt)discard;
        float nerf=min(1.,min(smoothstep(.0,.07,dw),smoothstep(.0,.16,abs(fract(vB.x*8.-dw*1.4)-.5))));
        float vreet=ruis(vec3(vB*vec2(7.,4.),vZ*40.))*.6+ruis(vec3(vB*vec2(19.,11.),vZ*70.))*.4+(1.-nerf)*.22;float rest=vreet-smoothstep(.12,1.,vF)*1.2+.02;if(rest<0.)discard;`)
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=mix(1.5,.55,vF)*(.6+.7*vreet)*mix(.6,1.,nerf);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.55,.18)*smoothstep(.07,0.,rest)*smoothstep(.12,.2,vF)*.8;");
  };
  blad.frustumCulled = false; groep.add(blad); weg.push(bg, bm, blad);

  /* Deeltjes: eerst naar de wortel toe, daarna als voeding omhoog */
  const va: number[] = [], vb: number[] = [], vc: number[] = [], vd: number[] = [], vs: number[] = [];
  const deel = (start: T.Vector3, bij: T.Vector3, van: Punt, soort: number) => { va.push(...start.toArray()); vb.push(...bij.toArray()); vc.push(...omhoog(van, 3).toArray()); vd.push(...omhoog(van, 8).toArray()); vs.push(rnd(), soort); };
  const per = licht ? 1 : 2;
  for (const k of knol) for (let n = 0; n < per; n++) deel(k.q.clone().addScaledVector(bol(), 0.14 + rnd() * 0.3), k.q, k.van, 0);
  for (const q of bladeren) { const bij = alle.reduce((a, b) => (b.q.distanceToSquared(q) < a.q.distanceToSquared(q) ? b : a)); for (let n = 0; n < (licht ? 14 : 26); n++) deel(q.clone().addScaledVector(bol(), 0.045), bij.q, bij, 1); }
  const dg = new T.BufferGeometry();
  dg.setAttribute("position", new T.Float32BufferAttribute(va, 3)); dg.setAttribute("p1", new T.Float32BufferAttribute(vb, 3)); dg.setAttribute("p2", new T.Float32BufferAttribute(vc, 3)); dg.setAttribute("p3", new T.Float32BufferAttribute(vd, 3)); dg.setAttribute("st", new T.Float32BufferAttribute(vs, 2));
  const dm = new T.ShaderMaterial({
    uniforms: { ...uni, ...u, px: o.px } as Record<string, T.IUniform>, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 p1,p2,p3;attribute vec2 st;uniform float tijd,kSt,kAf,px;varying vec3 vK;
      void main(){float f=fract(tijd*(.09+.05*st.x)+st.x*7.),k=mix(kSt,kAf,st.y),a=smoothstep(0.,.5,f),b=smoothstep(.5,.75,f),c=smoothstep(.75,1.,f);
        vec3 q=mix(position,p1,a*a);q+=.02*(1.-a)*vec3(sin(tijd+st.x*50.),cos(tijd*.8+st.x*80.),sin(tijd*.7+st.x*30.));q=mix(mix(q,p2,b),p3,c);
        vec4 m=modelViewMatrix*vec4(q,1.);float in1=smoothstep(0.,.1,f)*smoothstep(1.,.93,f);
        vK=mix(mix(vec3(.50,.78,1.),vec3(.95,.62,.30),st.y),vec3(1.,.74,.26),smoothstep(.46,.54,f))*k*in1*(.55+1.1*smoothstep(.09,0.,abs(f-.5)))*smoothstep(.2,.5,-m.z);
        gl_PointSize=px*(.011+.007*st.x+.012*smoothstep(.07,0.,abs(f-.5)))/-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: "varying vec3 vK;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vK*(pow(max(0.,1.-d),2.)+.6*smoothstep(.36,.2,d)),1.);}",
  });
  const deeltjes = new T.Points(dg, dm); deeltjes.frustumCulled = false; groep.add(deeltjes); weg.push(dg, dm);

  return {
    groep, plek,
    stap(werk: Werk | null, dt: number) {
      const r = 1 - Math.exp(-dt * 2.4), fel = uni.fel as { value: number };
      u.kSt.value += ((werk === "stikstof" ? 1 : 0) - u.kSt.value) * r; u.kAf.value += ((werk === "afbraak" ? 1 : 0) - u.kAf.value) * r;
      fel.value += ((werk === "schimmel" ? 2.3 : werk ? 0.3 : 1) - fel.value) * r;
      blad.visible = u.kAf.value > 0.01; deeltjes.visible = u.kAf.value + u.kSt.value > 0.01;
    },
    weg() { for (const w of weg) w.dispose(); },
  };
}
