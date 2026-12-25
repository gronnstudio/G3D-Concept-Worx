import * as T from "three";

/** Het schetsboek: een donker vel met krabbels die oplichten waar de lamp van de bezoeker schijnt. De bezoeker kijkt, hij tekent niet. */
export function maakSchets(licht: boolean, rustig: boolean) {
  const c = document.createElement("canvas"), g8 = document.createElement("canvas"), t = new T.CanvasTexture(c), tv = new T.CanvasTexture(g8), N = 12;
  for (const x of [t, tv]) { x.colorSpace = T.NoColorSpace; x.generateMipmaps = false; x.minFilter = T.LinearFilter; }
  const u = { t: { value: t }, tv: { value: tv }, a: { value: 0 }, asp: { value: 1 }, sp: { value: Array.from({ length: N }, () => new T.Vector3(0, 0, 0)) } };
  const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform sampler2D t,tv;uniform float a,asp;uniform vec3 sp[${N}];void main(){vec2 n=v*2.-1.;float L=0.;for(int i=0;i<${N};i++){vec2 e=(n-sp[i].xy)*vec2(asp,1.);L+=sp[i].z*exp(-dot(e,e)*mix(9.,6.,step(1.,asp)));}L=1.-exp(-L*1.15);
      float l=texture2D(t,v).r,w=texture2D(tv,v).r;vec3 k=vec3(.070,.063,.058)+vec3(.24,.10,.03)*L*.42;
      vec3 inkt=mix(vec3(1.,.36,.06),vec3(1.,.95,.82),smoothstep(.2,.85,L));k+=inkt*l*(.075+1.05*L)+vec3(1.,.42,.10)*w*L*.75;vec2 w0=(n-sp[0].xy)*vec2(asp,1.);float h0=length(w0),R=a*(asp+1.6),rand=smoothstep(.5,0.,abs(h0-R))*(1.-smoothstep(.75,1.,a));k+=vec3(1.,.36,.05)*rand*rand*.9;gl_FragColor=vec4(k,a>.995?1.:smoothstep(R,R-.22,h0));}` });
  const sc = new T.Scene(), cam = new T.Camera(), vlak = new T.Mesh(new T.PlaneGeometry(2, 2), m); vlak.frustumCulled = false; sc.add(vlak);
  let bw = 0, bh = 0, tijd = 0, spoor = 0, lx = 9, ly = 9; const pen = new T.Vector2(0, 0);

  const teken = (B: number, H: number) => {
    const k = Math.min(licht ? 1.5 : 1.6, 2400 / Math.max(B, H)); c.width = Math.round(B * k); c.height = Math.round(H * k); const x = c.getContext("2d")!; x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = "#000"; x.fillRect(0, 0, B, H);
    let z = 11; const r = () => ((z = (z * 16807) % 2147483647) / 2147483647), s = () => r() - 0.5, smal = B < H, S = smal ? B / 400 : Math.min(B / 1640, H / 840), cx = smal ? B * 0.5 : B * 0.6, cy = smal ? H * 0.45 : H * 0.52, R = smal ? 132 : 235;
    x.strokeStyle = x.fillStyle = "#fff"; x.lineCap = x.lineJoin = "round"; x.translate(cx, cy); x.scale(S, S);
    const hd = smal ? 1 : 1.35;
    /** Een lijn zoals een hand hem trekt: twee keer, net niet gelijk. */
    const lijn = (p: number[][], dik = 1.5, keer = 2, dicht = false, los = 1.6) => { for (let n = 0; n < keer; n++) { x.lineWidth = dik * (0.7 + r() * 0.5); x.globalAlpha = 0.65 + r() * 0.35; x.beginPath(); const q = p.map(([a, b]) => [a + s() * los, b + s() * los]); if (dicht) q.push(q[0], q[1]); x.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length - 1; i++) x.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); if (!dicht) x.lineTo(q[q.length - 1][0], q[q.length - 1][1]); x.stroke(); } x.globalAlpha = 1; };
    const rond = (a: number, b: number, q: number, dik = 1.5, keer = 2, rek = 1) => { const n = 26; for (let i = 0; i < keer; i++) { const o = r() * 6; lijn(Array.from({ length: n + 3 }, (_, j) => { const h = o + (j / n) * 6.283, w = q * (1 + s() * 0.025); return [a + Math.cos(h) * w, b + Math.sin(h) * w * rek]; }), dik, 1); } };
    const pijl = (p: number[][], dik = 1.6) => { lijn(p, dik, 1); const [a, b] = p[p.length - 1], [e, f] = p[p.length - 2], h = Math.atan2(b - f, a - e); for (const d of [2.55, -2.55]) lijn([[a, b], [a + Math.cos(h + d) * 7, b + Math.sin(h + d) * 7], [a + Math.cos(h + d) * 13 * hd, b + Math.sin(h + d) * 13 * hd]], dik, 1); };
    const zeg = (w: string, a: number, b: number, gr = 21, hoek = -0.05, lijnt = false) => { x.save(); x.translate(a, b); x.rotate(hoek); x.font = `600 ${gr * hd}px Caveat`; w.split("\n").forEach((q, i) => x.fillText(q, 0, i * gr * hd * 0.92)); if (lijnt) { const l = x.measureText(w.split("\n").pop()!).width, y = (w.split("\n").length - 1) * gr * hd * 0.92 + 6; lijn([[0, y], [l / 2, y + 2], [l, y - 1]], 1.6, 2); } x.restore(); };
    const boom = (a: number, b: number, q: number) => { const n = 11; lijn(Array.from({ length: n * 2 }, (_, i) => { const h = (i / (n * 2)) * 6.283, w = q * (i % 2 ? 1.08 : 0.88); return [a + Math.cos(h) * w, b + Math.sin(h) * w]; }), 1.4, 2, true); for (let i = 0; i < 9; i++) { const h = r() * 6.283; lijn([[a, b], [a + Math.cos(h) * q * 0.4, b + Math.sin(h) * q * 0.45], [a + Math.cos(h) * q * 0.8, b + Math.sin(h) * q * 0.8]], 0.8, 1); } };
    const E = R / 235, P = (a: number, b: number) => [a * E, b * E];
    // het plan: schijf, muur, vijver, bomen
    rond(0, 0, R, 2, 3); rond(0, 0, R * 1.035, 1, 1);
    for (const [a, b] of [[-205, 100], [-30, 4], [70, -48], [212, -120]]) void a, b;
    const muur = (a0: number, b0: number, a1: number, b1: number) => { const h = Math.atan2(b1 - b0, a1 - a0), nx = -Math.sin(h) * 13 * E, ny = Math.cos(h) * 13 * E, n = Math.round((Math.hypot(a1 - a0, b1 - b0)) / 24); lijn([P(a0, b0), P((a0 + a1) / 2, (b0 + b1) / 2), P(a1, b1)].map(([a, b]) => [a + nx, b + ny]), 1.8); lijn([P(a0, b0), P((a0 + a1) / 2, (b0 + b1) / 2), P(a1, b1)].map(([a, b]) => [a - nx, b - ny]), 1.8); for (let i = 0; i <= n; i++) { const f = i / n, [a, b] = P(a0 + (a1 - a0) * f, b0 + (b1 - b0) * f); lijn([[a + nx, b + ny], [a, b], [a - nx, b - ny]], 1.2, 1); } };
    muur(-210, 104, -22, 8); muur(62, -36, 212, -112);
    const vijver = [[40, 40], [92, 6], [150, 14], [176, 62], [140, 128], [70, 158], [10, 142], [-6, 96], [18, 70]].map(([a, b]) => P(a, b)); lijn(vijver, 2, 3, true); lijn(vijver.map(([a, b]) => [a * 0.82 + 15 * E, b * 0.82 + 14 * E]), 1, 1, true); lijn(vijver.map(([a, b]) => [a * 0.6 + 33 * E, b * 0.6 + 32 * E]), 1, 1, true);
    for (let i = 0; i < 6; i++) { const [a, b] = P(50 + r() * 90, 40 + r() * 85); lijn([[a - 9, b], [a - 3, b - 3], [a + 3, b + 2], [a + 9, b]], 1, 1); }
    for (const [a, b, q] of [[-96, -96, 58], [-20, -140, 38], [-128, 10, 30], [-70, 128, 34], [98, -150, 26]]) { const [e, f] = P(a, b); boom(e, f, q * E); }
    for (let i = 0; i < 46; i++) { const h = r() * 6.283, q = R * (0.55 + r() * 0.4), a = Math.cos(h) * q, b = Math.sin(h) * q; if (a > 0 && b > 0) continue; lijn([[a, b], [a + s() * 5, b - 6], [a + s() * 9, b - 12]], 0.9, 1); }
    if (!smal) {
      zeg("diep stuk, voor de winter", 268, 208, 22, -0.04); pijl([[262, 204], [190, 176], [116, 104]]);
      zeg("eerst kijken waar\nde zon loopt", -90, -338, 24); rond(-262, -306, 24, 1.8); for (let i = 0; i < 10; i++) { const h = i * 0.628; lijn([[-262 + Math.cos(h) * 32, -306 + Math.sin(h) * 32], [-262 + Math.cos(h) * 39, -306 + Math.sin(h) * 39], [-262 + Math.cos(h) * 46, -306 + Math.sin(h) * 46]], 1.5, 1); } lijn([[-215, -285], [-60, -285], [110, -272], [250, -210], [318, -110]], 1.2, 1); pijl([[250, -210], [300, -150], [322, -92]], 1.4);
      zeg("hier niks doen!", -330, 268, 32, -0.07, true); pijl([[-196, 246], [-150, 205], [-96, 160]]);
      zeg("route van de egel", 262, -196, 23, 0.05); for (let i = 0; i < 12; i++) { const f = i / 12; lijn([[330 - f * 210, -160 + Math.sin(f * 5) * 24 + f * 60], [327 - f * 210, -158 + Math.sin(f * 5) * 24 + f * 60], [321 - f * 210, -155 + Math.sin(f * 5) * 24 + f * 60]], 1.8, 1); }
      zeg("bank? ja, bank", -400, 32, 25, -0.03); pijl([[-262, 34], [-226, 50], [-190, 78]]);
      zeg("water loopt vanzelf\nnaar het laagste punt", 285, 20, 23, -0.03); pijl([[278, 24], [236, 34], [190, 52]]);
      // doorsnede van de vijver
      const o = [30, 298]; lijn([[o[0] - 60, o[1]], [o[0], o[1]], [o[0] + 26, o[1] + 16], [o[0] + 70, o[1] + 20], [o[0] + 96, o[1] + 58], [o[0] + 160, o[1] + 62], [o[0] + 196, o[1] + 8], [o[0] + 250, o[1]]], 2, 2); lijn([[o[0] + 14, o[1] + 6], [o[0] + 100, o[1] + 8], [o[0] + 190, o[1] + 6]], 1, 1); for (let i = 0; i < 5; i++) lijn([[o[0] + 34 + i * 9, o[1] + 18], [o[0] + 33 + i * 9, o[1]], [o[0] + 36 + i * 9 + s() * 6, o[1] - 20 - r() * 14]], 1.3, 1); zeg("ondiep, zodat iedereen eruit kan", o[0] + 262, o[1] + 34, 22, -0.02);
      zeg("tegels", -440, -150, 26); for (let i = 0; i < 4; i++) { lijn([[-440 + i * 26, -132], [-440 + i * 26, -92], [-440 + i * 26, -54]], 1.3, 1); lijn([[-440, -132 + i * 26], [-400, -132 + i * 26], [-362, -132 + i * 26]], 1.3, 1); } lijn([[-456, -44], [-400, -92], [-346, -142]], 3, 3); lijn([[-452, -140], [-400, -92], [-350, -46]], 3, 3);
    } else {
      zeg("eerst kijken waar\nde zon loopt", -52, -208, 21); rond(-128, -196, 14, 1.6); for (let i = 0; i < 9; i++) { const h = i * 0.7; lijn([[-128 + Math.cos(h) * 19, -196 + Math.sin(h) * 19], [-128 + Math.cos(h) * 23, -196 + Math.sin(h) * 23], [-128 + Math.cos(h) * 27, -196 + Math.sin(h) * 27]], 1.4, 1); } pijl([[70, -196], [120, -176], [146, -128]], 1.4);
      zeg("hier niks doen!", -180, 176, 27, -0.07, true); pijl([[-96, 150], [-78, 122], [-52, 88]]);
      zeg("diep stuk,\nvoor de winter", 62, 168, 20, -0.04); pijl([[98, 148], [92, 120], [70, 76]]);
      zeg("bank?\nja, bank", -188, -104, 20, -0.06); pijl([[-160, -76], [-140, -20], [-116, 42]]);
      zeg("egel", 146, -84, 21, 0.05); for (let i = 0; i < 8; i++) { const f = i / 8; lijn([[172 - f * 120, -72 + Math.sin(f * 5) * 14 + f * 40], [169 - f * 120, -71 + Math.sin(f * 5) * 14 + f * 40], [166 - f * 120, -70 + Math.sin(f * 5) * 14 + f * 40]], 1.6, 1); }
    }
    g8.width = Math.max(1, c.width >> 4); g8.height = Math.max(1, c.height >> 4); const y = g8.getContext("2d")!; y.imageSmoothingQuality = "high"; const half = document.createElement("canvas"); half.width = c.width >> 2; half.height = c.height >> 2; half.getContext("2d")!.drawImage(c, 0, 0, half.width, half.height); y.drawImage(half, 0, 0, g8.width, g8.height);
    t.dispose(); tv.dispose(); t.needsUpdate = tv.needsUpdate = true;
  };
  return {
    klaar: document.fonts.load("600 30px Caveat").catch(() => {}),
    maat(B: number, H: number) { if (B === bw && Math.abs(H - bh) < 140) return; bw = B; bh = H; teken(B, H); },
    /** a: hoe ver het vel ervoor ligt; mx, my: de lamp (-1 tot 1); zelf: niemand beweegt, dan dwaalt de lamp. */
    teken(r: T.WebGLRenderer, a: number, dt: number, mx: number, my: number, zelf: boolean, asp: number) {
      tijd += dt; const gx = zelf ? (asp < 1 ? 0 : 0.26) + Math.sin(tijd * 0.5) * (asp < 1 ? 0.62 : 0.5) : mx, gy = zelf ? 0.05 + Math.sin(tijd * 0.83 + 1) * (asp < 1 ? 0.4 : 0.62) : my, f = 1 - Math.exp(-dt * (zelf ? 1.8 : 12)); pen.x += (gx - pen.x) * f; pen.y += (gy - pen.y) * f;
      const l = u.sp.value; for (let i = 1; i < N; i++) l[i].z *= Math.exp(-dt * 0.75); l[0].set(pen.x, pen.y, 1); if (Math.hypot((pen.x - lx) * asp, pen.y - ly) > 0.15) { spoor = (spoor % (N - 1)) + 1; l[spoor].set(pen.x, pen.y, 0.85); lx = pen.x; ly = pen.y; } void rustig;
      u.a.value = a; u.asp.value = asp; const was = r.autoClear, vl = r.clippingPlanes; r.autoClear = false; r.clippingPlanes = []; r.render(sc, cam); r.autoClear = was; r.clippingPlanes = vl;
    },
    weg() { t.dispose(); tv.dispose(); m.dispose(); vlak.geometry.dispose(); },
  };
}
