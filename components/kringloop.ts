import * as T from "three";

/**
 * Niets is afval: op de rand van de schijf valt een blad, het zakt de aarde in, schimmels en bodemleven breken het af,
 * de wortel neemt op wat vrijkomt en bovenin vouwt een nieuw blad open. `v` is de plek in het rondje, van 0 tot 1.
 */
type Rand = (hoek: number, y: number) => number;
export const HOEK = -0.35; // plek op de rand, recht voor de camera
const klem = (v: number) => Math.min(1, Math.max(0, v)), vlak = (a: number, b: number, v: number) => { const t = klem((v - a) / (b - a)); return t * t * (3 - 2 * t); };
type P3 = [number, number, number]; // opzij, hoogte, naar buiten

export function maakKringloop(o: { rand: Rand; rnd: () => number; licht: boolean; ruis: string; px: { value: number } }) {
  const { rnd, licht } = o, groep = new T.Group(), boom = new T.Group(), weg: { dispose(): void }[] = [];
  const plek = ([s, y, uit]: P3) => { const h = HOEK + s, q = o.rand(h, Math.min(-0.03, Math.max(-0.31, y))) + uit; return new T.Vector3(Math.sin(h) * q, y, Math.cos(h) * q); };
  const lijn = (l: P3[]) => new T.CatmullRomCurve3(l.map(plek), false, "centripetal");
  const uit = new T.Vector3(Math.sin(HOEK), 0, Math.cos(HOEK)), opzij = new T.Vector3(Math.cos(HOEK), 0, -Math.sin(HOEK)), op = new T.Vector3(0, 1, 0);
  const vlakOpRand = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(opzij, op, uit));
  const draai = (x: number, y: number, z: number) => vlakOpRand.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(x, y, z)));

  /* Takken en wortels: dunne buizen die spits toelopen */
  const buis = (c: T.Curve<T.Vector3>, r0: number, r1: number, n: number, mat: T.Material, in_: T.Group) => {
    const g = new T.TubeGeometry(c, n, 1, licht ? 6 : 8), p = g.attributes.position, nn = g.attributes.normal, per = (licht ? 6 : 8) + 1, m = new T.Vector3();
    const u = new Float32Array(p.count);
    for (let i = 0; i < p.count; i++) { const k = Math.floor(i / per) / n; c.getPointAt(k, m); const r = (r0 + (r1 - r0) * Math.pow(k, 0.8)) * (1 + 0.12 * Math.sin(i * 1.9)); p.setXYZ(i, m.x + nn.getX(i) * r, m.y + nn.getY(i) * r, m.z + nn.getZ(i) * r); u[i] = k; }
    g.setAttribute("uu", new T.BufferAttribute(u, 1)); const q = new T.Mesh(g, mat); q.receiveShadow = true; in_.add(q); weg.push(g); return q;
  };
  const u = { tijd: { value: 0 }, wortel: { value: 0 }, draad: { value: 0 }, voed: { value: 0 }, grens: { value: 0 } };
  const bast = new T.MeshStandardMaterial({ color: "#7a624a", roughness: 0.85, envMapIntensity: 0.8 }), wm = new T.MeshStandardMaterial({ color: "#c9a987", roughness: 0.8, envMapIntensity: 0.8 });
  wm.onBeforeCompile = (s) => {
    s.uniforms.wortel = u.wortel; s.vertexShader = "attribute float uu;varying float vU;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvU=uu;");
    s.fragmentShader = "varying float vU;uniform float wortel;\n" + s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif(vU>wortel)discard;");
  };
  weg.push(bast, wm);
  const stam = lijn([[0.1, -0.03, -0.012], [0.112, 0.1, -0.02], [0.088, 0.22, -0.01], [0.104, 0.33, -0.02], [0.098, 0.43, -0.015]]);
  const oud = lijn([[0.09, 0.225, -0.012], [0.03, 0.29, 0.0], [-0.035, 0.32, 0.02]]), jong = lijn([[0.104, 0.33, -0.02], [0.15, 0.385, 0.0], [0.2, 0.41, 0.03]]), zij = lijn([[0.095, 0.17, -0.015], [0.16, 0.225, 0.0], [0.215, 0.235, 0.01]]), top = lijn([[0.1, 0.38, -0.018], [0.055, 0.435, -0.01], [0.015, 0.45, 0]]);
  buis(stam, 0.0105, 0.004, 28, bast, boom); for (const c of [oud, jong, zij, top]) buis(c, 0.0052, 0.0018, 12, bast, boom);
  const hoofd = lijn([[0.1, -0.012, -0.002], [0.09, -0.09, 0.004], [0.112, -0.18, 0.004], [0.085, -0.29, 0.002]]);
  const zijW = [lijn([[0.092, -0.075, 0.004], [0.045, -0.105, 0.006], [-0.005, -0.112, 0.006], [-0.045, -0.15, 0.004]]), lijn([[0.105, -0.155, 0.004], [0.05, -0.185, 0.006], [-0.01, -0.2, 0.006], [-0.06, -0.245, 0.003]]), lijn([[0.096, -0.11, 0.004], [0.15, -0.15, 0.005], [0.215, -0.15, 0.005], [0.28, -0.19, 0.003]]), lijn([[0.108, -0.2, 0.004], [0.16, -0.24, 0.005], [0.21, -0.275, 0.002]])];
  buis(hoofd, 0.0105, 0.003, 26, wm, groep); zijW.forEach((c) => buis(c, 0.0056, 0.0014, 20, wm, groep));

  /* Blad: dezelfde vorm voor alle bladeren; gaten, kleur en krul per blad */
  const bg = new T.PlaneGeometry(1, 0.56, 16, 8).translate(0.5, 0, 0); weg.push(bg);
  const blad = (kleur: string, maat: number) => {
    const w = { vreet: { value: 0 }, krul: { value: 0 } }, m = new T.MeshStandardMaterial({ color: kleur, roughness: 0.62, side: T.DoubleSide, envMapIntensity: 0.9 });
    m.customProgramCacheKey = () => "kringblad";
    m.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, w);
      s.vertexShader = "uniform float krul;varying vec2 vB;\n" + s.vertexShader
        .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\n{float a=position.x*krul*3.2;objectNormal=normalize(vec3(-sin(a),-position.y*1.4,cos(a)));}")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvB=uv;{float k=max(.001,krul*3.2),a=position.x*k;transformed.x=sin(a)/k;transformed.z=(1.-cos(a))/k+.55*position.y*position.y*(1.+krul*3.)+.012*sin(position.y*34.+position.x*9.);transformed.y*=1.-.55*krul;}");
      s.fragmentShader = "varying vec2 vB;uniform float vreet;" + o.ruis + "\n" + s.fragmentShader
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>
          float dw=abs(vB.y-.5)*2.,omt=pow(max(0.,sin(3.1416*pow(vB.x,.82))),.72)*(1.-.06*abs(sin(vB.x*46.)));if(dw>max(omt,.035*step(vB.x,.12)))discard;
          float nerf=min(1.,min(smoothstep(.0,.07,dw),smoothstep(.0,.14,abs(fract(vB.x*7.-dw*1.5)-.5))));
          float hap=ruis(vec3(vB*vec2(7.,4.),3.))*.6+ruis(vec3(vB*vec2(19.,11.),7.))*.4+(1.-nerf)*.25;float rest=hap-vreet*1.3+.04;if(vreet>.001&&rest<0.)discard;`)
        .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=mix(1.28,1.,nerf)*(.82+.36*hap);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*.10+vec3(1.,.36,.05)*smoothstep(.08,0.,rest)*smoothstep(.02,.2,vreet)*.9;");
    };
    const q = new T.Mesh(bg, m); q.scale.setScalar(maat); q.frustumCulled = false; weg.push(m); return { q, m, w };
  };
  const groenen = ["#7f9a47", "#6f8c3e", "#8fa652", "#78913f"], vast: { q: T.Mesh; r: T.Quaternion; f: number }[] = [];
  const zet = (c: T.Curve<T.Vector3>, k: number, x: number, y: number, z: number, maat: number) => { const b = blad(groenen[vast.length % 4], maat); b.w.krul.value = 0.12 + rnd() * 0.16; b.q.position.copy(c.getPointAt(k)); const r = draai(x, y, z); b.q.quaternion.copy(r); boom.add(b.q); vast.push({ q: b.q, r, f: rnd() * 6 }); };
  zet(stam, 1, 0.2, -0.3, 1.1, 0.1); zet(stam, 0.97, -0.3, 0.3, 0.1, 0.09); zet(top, 1, 0.3, 0.2, 2.7, 0.1); zet(top, 0.6, -0.5, -0.4, 1.9, 0.08); zet(zij, 1, -0.2, -0.2, 0.05, 0.105); zet(zij, 0.6, 0.6, 0.5, -0.8, 0.085); zet(jong, 0.5, 0.4, -0.3, 1.2, 0.08); zet(oud, 0.5, 0.3, -0.4, 1.9, 0.085); zet(stam, 0.62, -0.4, 0.5, -0.4, 0.075);

  const vallend = blad("#c98a2c", 0.13), nieuw = blad("#b4cc5e", 0.125); groep.add(vallend.q); boom.add(nieuw.q);
  const van = plek([-0.035, 0.32, 0.02]), zweef = plek([-0.09, 0.15, 0.11]), land = plek([-0.15, 0.012, 0.03]), diep = plek([-0.165, -0.088, 0.012]);
  const val = new T.CatmullRomCurve3([van, plek([-0.01, 0.25, 0.07]), zweef, plek([-0.17, 0.07, 0.09]), land]), qVan = draai(0.3, 0.2, -2.0), qLand = draai(-1.1, 0.1, 0.12), qDiep = draai(0, 0, -0.1);
  const geel = new T.Color("#d08e28"), bruin = new T.Color("#7a4a24"), vers = new T.Color("#c3d96a"), rijp = new T.Color("#8fa94c"), q1 = new T.Quaternion();
  nieuw.q.position.copy(jong.getPointAt(1));

  /* Schimmeldraden, plat op de doorgesneden aarde */
  const lp: number[] = [], lr: number[] = [], ls: number[] = [], li: number[] = [], m = new T.Vector3(), n = new T.Vector3();
  const lint = (l: P3[], t0: number, dik: number) => {
    const q = l.map(plek), b = lp.length / 3; let len = 0;
    q.forEach((a, i) => { if (i) len += a.distanceTo(q[i - 1]); m.copy(q[Math.min(q.length - 1, i + 1)]).sub(q[Math.max(0, i - 1)]).normalize(); n.crossVectors(m, uit).normalize(); for (const k of [-1, 1]) { lp.push(a.x, a.y, a.z); lr.push(n.x * k, n.y * k, n.z * k); ls.push(t0 + len, k, dik * (1 - (i / q.length) * 0.7)); } if (i) { const j = b + i * 2; li.push(j - 2, j - 1, j, j - 1, j + 1, j); } });
    return len;
  };
  const kruip = (s: number, y: number, h: number, stukken: number, t0: number, dik: number, trap: number) => {
    const l: P3[] = [[s, y, 0.008]]; let t = t0;
    for (let i = 0; i < stukken; i++) { h += (rnd() - 0.5) * 1.05; s += Math.cos(h) * 0.013; y += Math.sin(h) * 0.013; if (y > -0.035) { y = -0.035; h = -Math.abs(h); } if (y < -0.3) break; if (s > 0.33 || s < -0.45) break; l.push([s, y, 0.008]); t += 0.013; if (trap < 3 && rnd() < 0.2) kruip(s, y, h + (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 0.7), Math.round((stukken - i) * 0.75), t, dik * 0.72, trap + 1); }
    if (l.length > 2) lint(l, t0, dik);
  };
  const banen: P3[][] = [[[-0.11, -0.09, 0.008], [-0.09, -0.115, 0.009], [-0.065, -0.128, 0.009], [-0.045, -0.15, 0.008]], [[-0.13, -0.1, 0.008], [-0.12, -0.15, 0.009], [-0.085, -0.19, 0.009], [-0.06, -0.245, 0.008]], [[-0.09, -0.08, 0.008], [-0.06, -0.09, 0.009], [-0.03, -0.1, 0.009], [-0.005, -0.112, 0.008]]];
  const glad = banen.map((b) => { const c = new T.CatmullRomCurve3(b.map((q) => new T.Vector3(...q))); return c.getPoints(12).map((q, i) => [q.x + Math.sin(i * 1.7) * 0.0025, q.y + Math.cos(i * 2.1) * 0.0025, q.z] as P3); });
  glad.forEach((l) => lint(l, 0, 1.5));
  for (let i = 0; i < (licht ? 14 : 22); i++) kruip(-0.165 + 0.055 + (rnd() - 0.5) * 0.1, -0.09 + (rnd() - 0.5) * 0.05, rnd() * 6.283, 14 + Math.floor(rnd() * 14), rnd() * 0.04, 0.95, 0);
  for (const c of [...zijW, hoofd]) for (let i = 0; i < (licht ? 3 : 5); i++) { const q = c.getPointAt(0.25 + rnd() * 0.7); kruip(Math.atan2(q.x, q.z) - HOEK, q.y, rnd() * 6.283, 8 + Math.floor(rnd() * 9), 0.2 + rnd() * 0.12, 0.7, 1); }
  const lg = new T.BufferGeometry(); lg.setAttribute("position", new T.Float32BufferAttribute(lp, 3)); lg.setAttribute("ri", new T.Float32BufferAttribute(lr, 3)); lg.setAttribute("st", new T.Float32BufferAttribute(ls, 3)); lg.setIndex(li);
  const lm = new T.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide,
    vertexShader: `attribute vec3 ri,st;uniform float draad,tijd,voed;varying float vS,vA,vP;void main(){vS=st.y;vA=smoothstep(st.x,st.x+.05,draad*.5);float f=fract(st.x*3.2-tijd*.28);vP=smoothstep(.8,.95,f)*smoothstep(1.,.96,f)*voed;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+ri*(${licht ? ".0027+.0016" : ".0016+.0012"}*vP)*st.z,1.);}`,
    fragmentShader: "varying float vS,vA,vP;void main(){float k=1.-abs(vS);gl_FragColor=vec4(mix(vec3(.95,.88,.76),vec3(1.,.62,.24),vP),vA*smoothstep(0.,.55,k)*(.72+.28*vP));\n#include <colorspace_fragment>\n}",
  });
  const net = new T.Mesh(lg, lm); net.frustumCulled = false; net.renderOrder = 1; groep.add(net); weg.push(lg, lm);

  /* Voeding: korreltjes van blad naar draad, wortel, stam en nieuw blad */
  const NL = 90, banenVol = [[glad[0], zijW[0], 1, hoofd, 0.27], [glad[1], zijW[1], 1, hoofd, 0.53], [glad[2], zijW[0], 0.62, hoofd, 0.27]].map(([g, z, tot, h, bij]) => {
    const l = (g as P3[]).map((q) => plek([q[0], q[1], q[2] + 0.006])), dik = (q: T.Vector3) => q.addScaledVector(uit, 0.012);
    const c1 = z as T.Curve<T.Vector3>, h1 = h as T.Curve<T.Vector3>;
    for (let i = 0; i <= 16; i++) l.push(dik(c1.getPointAt((tot as number) * (1 - i / 16)))); for (let i = 1; i <= 12; i++) l.push(dik(h1.getPointAt((bij as number) * (1 - i / 12))));
    const wissel = l.length; for (let i = 1; i <= 16; i++) l.push(dik(stam.getPointAt((i / 16) * 0.75))); for (let i = 1; i <= 8; i++) l.push(dik(jong.getPointAt(i / 8)));
    const c = new T.CatmullRomCurve3(l, false, "centripetal"); c.arcLengthDivisions = 300; void wissel; return c.getSpacedPoints(NL);
  });
  const nd = licht ? 54 : 90, dp = new Float32Array(nd * 3), da = new Float32Array(nd), korrel = Array.from({ length: nd }, (_, i) => ({ b: i % 3, f: rnd(), s: 0.8 + rnd() * 0.5, x: (rnd() - 0.5) * 0.007, y: (rnd() - 0.5) * 0.007 }));
  const dg = new T.BufferGeometry(); dg.setAttribute("position", new T.BufferAttribute(dp, 3)); dg.setAttribute("a", new T.BufferAttribute(da, 1));
  const dm = new T.ShaderMaterial({ uniforms: { px: o.px }, transparent: true, depthWrite: false, vertexShader: "attribute float a;uniform float px;varying float vA;void main(){vA=a;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=px*.019*(.5+.5*a)/-m.z;gl_Position=projectionMatrix*m;}", fragmentShader: "varying float vA;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(mix(vec3(1.,.36,.016),vec3(1.,.80,.42),smoothstep(.5,.1,d)),vA*(smoothstep(.5,.36,d)+.35*smoothstep(1.,.2,d)));}" });
  const korrels = new T.Points(dg, dm); korrels.frustumCulled = false; korrels.renderOrder = 3; groep.add(korrels); weg.push(dg, dm);

  // de boom groeit uit zijn voet omhoog
  const voet = stam.getPointAt(0); boom.children.forEach((c) => c.position.sub(voet)); boom.position.copy(voet); groep.add(boom); groep.visible = false;
  return {
    groep, voet,
    /** v: plek in het rondje (0 tot 1), er: hoe ver het tafereel er staat (0 tot 1). */
    stap(v: number, er: number, dt: number, stil: boolean) {
      groep.visible = er > 0.002; if (!groep.visible) return;
      if (!stil) u.tijd.value += dt; const t = u.tijd.value;
      boom.scale.setScalar(Math.max(0.001, er)); boom.rotation.z = Math.sin(t * 0.9) * 0.012;
      for (const b of vast) { b.q.quaternion.copy(b.r).multiply(q1.setFromAxisAngle(opzij, Math.sin(t * 1.3 + b.f) * 0.07)); }
      u.wortel.value = er * 1.02;
      // vallen, landen, wegzakken
      const los = klem((v - 0.02) / 0.24), k = vlak(0, 1, los) * 0.35 + los * 0.65, zak = vlak(0.25, 0.36, v), lucht = Math.sin(Math.PI * klem(los * 1.02));
      val.getPoint(k, m); m.addScaledVector(opzij, Math.sin(t * 1.5 + v * 26) * 0.03 * lucht).addScaledVector(op, Math.cos(t * 3 + v * 52) * 0.006 * lucht); m.lerp(diep, zak); vallend.q.position.copy(m);
      q1.setFromAxisAngle(uit, Math.sin(t * 1.5 + v * 26 + 0.9) * 0.55 * lucht); vallend.q.quaternion.copy(qVan).slerp(qLand, vlak(0.1, 1, los)).premultiply(q1).slerp(qDiep, zak);
      vallend.w.krul.value = 0.18 + 0.3 * lucht - 0.16 * zak; vallend.w.vreet.value = vlak(0.28, 0.66, v); vallend.m.color.copy(geel).lerp(bruin, vlak(0.24, 0.5, v)); vallend.q.visible = v < 0.69; vallend.q.scale.setScalar(0.13 * er);
      u.draad.value = vlak(0.26, 0.56, v) * er; u.voed.value = vlak(0.36, 0.5, v) * er;
      // de voeding komt per deel verder
      u.grens.value = 0.3 * vlak(0.34, 0.44, v) + 0.5 * vlak(0.46, 0.68, v) + 0.24 * vlak(0.7, 0.86, v);
      korrel.forEach((d, i) => { const f = (d.f + t * 0.075 * d.s) % 1, l = banenVol[d.b], j = f * NL, a = l[Math.floor(j)], b = l[Math.min(NL, Math.floor(j) + 1)]; m.copy(a).lerp(b, j % 1); dp[i * 3] = m.x + d.x; dp[i * 3 + 1] = m.y + d.y; dp[i * 3 + 2] = m.z; da[i] = klem((u.grens.value - f) / 0.05) * klem(f / 0.03) * klem((1 - f) / 0.03) * vlak(0.5, 1, er); });
      dg.attributes.position.needsUpdate = dg.attributes.a.needsUpdate = true;
      // het nieuwe blad vouwt open
      const nw = vlak(0.72, 0.97, v); nieuw.q.scale.setScalar(Math.max(0.001, 0.02 + 0.115 * nw)); nieuw.w.krul.value = 0.95 * (1 - nw) + 0.1; nieuw.m.color.copy(vers).lerp(rijp, 0.25 * nw);
      nieuw.q.quaternion.copy(draai(0.25, -0.35, 1.25 - 0.95 * nw)).multiply(q1.setFromAxisAngle(opzij, Math.sin(t * 1.2) * 0.06));
    },
    weg() { for (const w of weg) w.dispose(); },
  };
}
