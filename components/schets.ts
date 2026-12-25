import * as T from "three";

/**
 * Het schetsboek: een donker vel vol krabbels. Waar de lamp van de bezoeker komt, lichten ze op en blijven ze nagloeien.
 * Wie een rondje draait met zijn hand, zet het hele vel aan. De bezoeker kijkt, hij tekent niet.
 * De schetsen leven: elk staat er drie keer in, net iets anders getekend (rood, groen en blauw), en die beeldjes wisselen elkaar af.
 * `orde` onthoudt wanneer elke streek aan de beurt is, zodat de scroll ze één voor één tekent. Hulplijnen en ankerpunten maakt de shader.
 */
export function maakSchets(licht: boolean, stil = false) {
  const c = document.createElement("canvas"), klein = document.createElement("canvas"), oc = document.createElement("canvas"), to = new T.CanvasTexture(oc), t = new T.CanvasTexture(c), tv = new T.CanvasTexture(klein), GX = 96, GY = 60;
  for (const x of [t, tv, to]) { x.colorSpace = T.NoColorSpace; x.generateMipmaps = false; x.minFilter = T.LinearFilter; }
  const warm = new Float32Array(GX * GY), px8 = new Uint8Array(GX * GY * 4), tw = new T.DataTexture(px8, GX, GY); tw.minFilter = tw.magFilter = T.LinearFilter;
  const u = { t: { value: t }, tv: { value: tv }, tw: { value: tw }, to: { value: to }, pr: { value: 0 }, nu: { value: 0 }, beeldje: { value: new T.Vector3(0, 1, 0) }, a: { value: 0 }, asp: { value: 1 }, pen: { value: new T.Vector2() }, f: { value: 0 }, inktA: { value: 0 }, merkA: { value: 0 }, merk: { value: new T.Texture() }, vak: { value: new T.Vector4() }, maat: { value: new T.Vector2(1, 1) }, ring: { value: new T.Vector4() }, schuin: { value: 0 }, px: { value: new T.Vector2(1, 1) } };
  const m = new T.ShaderMaterial({ uniforms: u, transparent: true, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform sampler2D t,tv,tw,to;uniform sampler2D merk;uniform vec3 beeldje;uniform float pr,nu,a,asp,f,inktA,merkA,schuin;uniform vec2 pen,px,maat;uniform vec4 vak,ring;
      float stip(float s){return step(fract(s/10.),.55);}float lijnA(float d){return smoothstep(1.1,.35,abs(d));}
      /* stippelcirkels met hulplijnen en ankerpunten; ring = hart, straal en binnenstraal */
      vec3 bouw(vec2 p,vec4 g){vec2 q=p-g.xy;float l=length(q),h=atan(q.y,q.x),wit=0.,or=0.;for(int i=0;i<2;i++){float R=i==0?g.z:g.w,n=i==0?5.:3.5,b=R*(.55+.1*sin(nu*.9+float(i)*1.7)*f);wit+=lijnA(l-R)*stip(h*R+nu*5.*f);
        vec2 m=abs(q);wit+=.32*(lijnA(m.x-R)*stip(q.y)*smoothstep(R*2.7,R*1.6,m.y)+lijnA(m.y-R)*stip(q.x)*smoothstep(R*3.6,R*1.8,m.x));
        or+=lijnA(m.x-R)*step(m.y,b)*stip(q.y)+lijnA(m.y-R)*step(m.x,b)*stip(q.x);or+=step(abs(m.x-R),n)*step(m.y,n)+step(abs(m.y-R),n)*step(m.x,n);or+=smoothstep(n,n-1.,length(m-vec2(R,b)))+smoothstep(n,n-1.,length(m-vec2(b,R)));}
        vec2 d=vec2(cos(schuin),sin(schuin));float la=dot(q,d),op1=dot(q,vec2(-d.y,d.x)),L2=g.z*1.28;wit+=(lijnA(op1-g.z*.145)+lijnA(op1+g.z*.145))*stip(la)*step(abs(la),L2)*(1.-smoothstep(.85,1.,f));or+=(step(abs(abs(la)-L2),4.)*step(abs(op1),4.))*(1.-smoothstep(.85,1.,f));return vec3(min(wit,1.),min(or,1.),0.);}
      void main(){float L=texture2D(tw,v).r;vec2 n=v*2.-1.,w0=(n-pen)*vec2(asp,1.);float h0=length(w0),dicht=exp(-h0*h0*7.);
      float od=pr*1.07-texture2D(to,v).r,zien=smoothstep(0.,.03,od),punt=zien*exp(-max(od,0.)*11.)*(1.-smoothstep(.9,1.,pr));L=max(L,punt);
      float lr=dot(texture2D(t,v).rgb,beeldje)*zien,w=dot(texture2D(tv,v).rgb,beeldje)*zien;
      // hoe warmer, hoe lichter: van gloeiend rood via oranje en goud naar bijna wit; de randen van de lijn lopen iets uiteen
      float l2=dot(texture2D(t,v+px*1.6).rgb,beeldje)*zien,l3=dot(texture2D(t,v-px*1.6).rgb,beeldje)*zien;
      vec3 k=vec3(.066,.060,.055)+vec3(.22,.085,.02)*L*.34+vec3(.20,.09,.03)*dicht*.35;
      vec3 inkt=mix(vec3(.95,.22,.03),vec3(1.,.52,.08),smoothstep(.08,.45,L));inkt=mix(inkt,vec3(1.,.90,.62),smoothstep(.45,.95,L));
      k+=inktA*(inkt*lr*(.10+1.05*L)+vec3(1.,.30,.02)*l2*L*.35+vec3(1.,.80,.25)*l3*L*.35+mix(vec3(1.,.30,.03),vec3(1.,.62,.16),L)*w*L*.95);
      vec2 p=v*maat;vec3 g=bouw(p,ring);k+=(vec3(.86,.83,.77)*g.x*mix(.8,.34,f)+vec3(1.,.42,.10)*g.y)*smoothstep(.0,.25,merkA+f);
      if(merkA>.001){vec2 mv=(p-vak.xy)/vak.zw;if(mv.x>0.&&mv.x<1.&&mv.y>0.&&mv.y<1.){vec4 b=texture2D(merk,mv);k+=b.rgb*b.a*merkA*(.055+.75*L);}}
      float R=a*(asp+1.6),rand=smoothstep(.5,0.,abs(h0-R))*(1.-smoothstep(.75,1.,a));k+=vec3(1.,.36,.05)*rand*rand*.9;gl_FragColor=vec4(k,a>.995?1.:smoothstep(R,R-.22,h0));}` });
  const sc = new T.Scene(), cam = new T.Camera(), vlak = new T.Mesh(new T.PlaneGeometry(2, 2), m); vlak.frustumCulled = false; sc.add(vlak);
  // het originele woordmerk, vaag op de achtergrond; de lamp laat het oplichten
  const beeld = new Image(), md = document.createElement("canvas"); beeld.src = "/brand/woordmerk-primair.svg"; beeld.decode().then(() => { md.width = 1568; md.height = 334; md.getContext("2d")!.drawImage(beeld, 0, 0, 1568, 334); const q = new T.CanvasTexture(md); q.colorSpace = T.NoColorSpace; q.premultiplyAlpha = false; u.merk.value = q; }).catch(() => {});
  const eind = { x: 0, y: 0, R: 1 };
  let bw = 0, bh = 0, tijd = 0, lx = 0, ly = 0, draai = 0, hoek = 9, golf = -1, gx0 = 0, gy0 = 0; const pen = new T.Vector2(0, 0), mid = new T.Vector2();

  const teken = (B: number, H: number) => {
    const k = Math.min(1.6, 2500 / Math.max(B, H)); c.width = Math.round(B * k); c.height = Math.round(H * k); const x = c.getContext("2d")!; x.setTransform(k, 0, 0, k, 0, 0); x.globalCompositeOperation = "source-over"; x.fillStyle = "#000"; x.fillRect(0, 0, B, H); x.globalCompositeOperation = "lighter";
    oc.width = Math.ceil(c.width / 3); oc.height = Math.ceil(c.height / 3); const o = oc.getContext("2d")!; o.fillStyle = "#fff"; o.fillRect(0, 0, oc.width, oc.height); o.globalCompositeOperation = "darken"; o.lineCap = o.lineJoin = "round";
    for (let F = 0; F < 3; F++) { const pz = F - 1; x.save(); // w: de stand van dit beeldje, -1, 0 of 1
    let z = 11, zz = 71 + F * 977; const r = () => ((z = (z * 16807) % 2147483647) / 2147483647), s = () => (zz = (zz * 16807) % 2147483647) / 2147483647 - 0.5, smal = B < H, S = smal ? Math.min(B / 400, H / 700) : Math.min(B / 1500, H / 820);
    x.lineCap = x.lineJoin = "round"; const inkt = () => { x.strokeStyle = x.fillStyle = ["#f00", "#0f0", "#00f"][F]; }; inkt();
    const TAU = 6.2832;
    // de volgorde van tekenen: elke schets begint op `van` en duurt `duur`, elke streek is een deel daarvan
    let telt = false, nr = 0, tot = 1, van = 0, stuk = 0; const duur = 0.5, grijs = (f: number) => { const n = Math.round(255 * (van + duur * Math.min(1, f))); return `rgb(${n},${n},${n})`; }, spoor = () => { const M = x.getTransform(); o.setTransform(M.a / 3, M.b / 3, M.c / 3, M.d / 3, M.e / 3, M.f / 3); return Math.hypot(M.a, M.b) / k; };
    const merkOp = (p: number[][]) => { if (F !== 1) return; o.lineWidth = 15 / spoor(); const st = p.length > 6 ? 3 : p.length; for (let i = 0; i < p.length - 1; i += st) { o.strokeStyle = grijs((nr + i / p.length) / tot); o.beginPath(); o.moveTo(p[i][0], p[i][1]); for (let j = i + 1; j <= Math.min(i + st, p.length - 1); j++) o.lineTo(p[j][0], p[j][1]); o.stroke(); } };
    /** Een lijn zoals een hand hem trekt: vaker, net niet gelijk. */
    const lijn = (p: number[][], dik = 1.3, keer = 2, dicht = false, los = 1.7) => { if (telt) { nr++; return; } merkOp(dicht ? [...p, p[0]] : p); nr++; for (let n = 0; n < keer; n++) { x.lineWidth = dik * (0.6 + r() * 0.6); x.globalAlpha = 0.5 + r() * 0.5; x.beginPath(); const q = p.map(([a, b]) => [a + s() * los, b + s() * los]); if (dicht) q.push(q[0], q[1]); x.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length - 1; i++) x.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2); if (!dicht) x.lineTo(q[q.length - 1][0], q[q.length - 1][1]); x.stroke(); } x.globalAlpha = 1; };
    const boog = (a: number, b: number, q: number, rek = 1, van = 0, tot = TAU, dik = 1.3, keer = 2, kant = 0) => { for (let i = 0; i < keer; i++) { const n = Math.max(5, Math.round((22 * (tot - van)) / TAU)), w = q * (1 + s() * 0.02); lijn(Array.from({ length: n + 1 }, (_, j) => { const h = van + ((tot - van) * j) / n, cx = Math.cos(h) * w, cy = Math.sin(h) * w * rek; return [a + cx * Math.cos(kant) - cy * Math.sin(kant), b + cx * Math.sin(kant) + cy * Math.cos(kant)]; }), dik, 1); } };
    /** Arcering: veel dunne streken naast elkaar. */
    const arceer = (a: number, b: number, q: number, rek: number, van: number, tot: number, diep: number, n: number, kant = 0) => { for (let i = 0; i < n; i++) { const f = r() * r(), l = (tot - van) * (0.25 + r() * 0.45), st = van + r() * (tot - van - l); boog(a, b, q * (1 - f * diep), rek, st, st + l, 0.7, 1, kant); } };
    const pijl = (p: number[][], dik = 1.3) => { lijn(p, dik, 1); const [a, b] = p[p.length - 1], [e, f] = p[p.length - 2], h = Math.atan2(b - f, a - e); for (const d of [2.6, -2.6]) lijn([[a, b], [a + Math.cos(h + d) * 6, b + Math.sin(h + d) * 6], [a + Math.cos(h + d) * 12, b + Math.sin(h + d) * 12]], dik, 1); };
    const zeg = (w: string, a: number, b: number, gr = 25, kant = -0.06, streep = 0) => { x.save(); x.translate(a, b); x.rotate(kant + pz * 0.008); x.font = `600 ${gr}px Caveat`; const l = w.split("\n"); l.forEach((q, i) => x.fillText(q, 0, i * gr * 0.92)); if (F === 1) { spoor(); const lang = Math.max(...l.map((q) => x.measureText(q).width)), v = o.createLinearGradient(0, 0, lang, 0); v.addColorStop(0, grijs(0.75)); v.addColorStop(1, grijs(1)); o.fillStyle = v; o.fillRect(-4, -gr, lang + 8, l.length * gr + 8); } const br = x.measureText(l[l.length - 1]).width, y = (l.length - 1) * gr * 0.92 + 6; for (let i = 0; i < streep; i++) lijn([[0, y + i * 5], [br / 2, y + 1 + i * 5], [br, y - 1 + i * 5]], 1.2, 1); x.restore(); };
    const boom = (a: number, b: number, q: number) => { lijn(Array.from({ length: 24 }, (_, i) => { const h = (i / 24) * TAU, w = q * (i % 2 ? 1.08 : 0.88); return [a + Math.cos(h) * w, b + Math.sin(h) * w]; }), 1.3, 2, true); arceer(a, b, q * 0.86, 1, -0.4, 1.9, 0.5, 14); for (let i = 0; i < 8; i++) { const h = r() * TAU; lijn([[a, b], [a + Math.cos(h) * q * 0.4, b + Math.sin(h) * q * 0.45], [a + Math.cos(h) * q * 0.8, b + Math.sin(h) * q * 0.8]], 0.7, 1); } };
    const op = (a: number, b: number, q: number, doe: () => void) => { x.save(); x.translate(a, b); x.scale(q, q); van = Math.min(0.45, stuk++ * 0.045); nr = 0; tot = 1; if (F === 1) { const z0 = z; x.save(); telt = true; doe(); telt = false; x.restore(); z = z0; tot = Math.max(1, nr); nr = 0; } doe(); nr = tot; x.restore(); };

    /** Het plan van boven. */
    const plan = (R: number) => {
      const E = R / 235, P = (a: number, b: number) => [a * E, b * E], muur = (a0: number, b0: number, a1: number, b1: number) => { const h = Math.atan2(b1 - b0, a1 - a0), nx = -Math.sin(h) * 14 * E, ny = Math.cos(h) * 14 * E, n = Math.round(Math.hypot(a1 - a0, b1 - b0) / 26); for (const d of [1, -1]) lijn([P(a0, b0), P((a0 + a1) / 2, (b0 + b1) / 2), P(a1, b1)].map(([a, b]) => [a + nx * d, b + ny * d]), 1.5); for (let i = 0; i <= n; i++) { const f = i / n, [a, b] = P(a0 + (a1 - a0) * f, b0 + (b1 - b0) * f); lijn([[a + nx, b + ny], [a, b], [a - nx, b - ny]], 1, 1); } };
      muur(-190, 95, -22, 8); muur(62, -36, 190, -102);
      const vijver = [[40, 40], [92, 6], [150, 14], [176, 62], [140, 128], [70, 158], [10, 142], [-6, 96], [18, 70]].map(([a, b]) => P(a, b)); for (const [f, d, n] of [[1, 1.7, 3], [0.82 + pz * 0.05, 0.9, 1], [0.62 + pz * 0.06, 0.9, 1], [0.42 + pz * 0.07, 0.8, 1]]) lijn(vijver.map(([a, b]) => [a * f + (1 - f) * 84 * E, b * f + (1 - f) * 80 * E]), d, n, true); for (let i = 0; i < 7; i++) { const [a, b] = P(45 + r() * 95, 40 + r() * 85); lijn([[a - 8, b], [a - 3, b - 3], [a + 3, b + 2], [a + 8, b]], 0.9, 1); }
      for (const [a, b, q] of [[-96, -96, 56], [-14, -146, 36], [-126, 8, 28], [-64, 130, 34], [96, -148, 26]]) { const [e, f] = P(a, b); boom(e, f, q * E); }
      for (let i = 0; i < 40; i++) { const h = r() * TAU, q = R * (0.4 + r() * 0.42), a = Math.cos(h) * q, b = Math.sin(h) * q; if (a > 0 && b > 0) continue; lijn([[a, b], [a + s() * 4, b - 5], [a + s() * 8, b - 10]], 0.8, 1); }
    };
    /** De schijf schuin van opzij, met bomen en aardlagen. */
    const schijf = (q: number, rek: number, kant: number, bomen: boolean) => { x.save(); x.translate(0, pz * 3); x.rotate(kant + pz * (bomen ? 0.02 : 0.07)); const d = q * 0.36; boog(0, 0, q, rek, 0, TAU, 1.5, 3); boog(0, 0, q * 0.9, rek, 0, TAU, 0.8, 1); boog(0, d, q, rek, 0, Math.PI, 1.6, 3); lijn([[-q, 0], [-q, d / 2], [-q, d]], 1.5); lijn([[q, 0], [q, d / 2], [q, d]], 1.5); for (const f of [0.3, 0.62]) boog(0, d * f, q, rek, 0.05, Math.PI - 0.05, 0.9, 1); for (let i = 0; i < 40; i++) { const h = 0.12 + r() * 1.4, a = Math.cos(h) * q, b = Math.sin(h) * q * rek; lijn([[a, b + 2], [a, b + d * 0.5], [a + s() * 2, b + d * (0.6 + r() * 0.4)]], 0.6, 1); } if (bomen) for (const [a, b, w] of [[-0.35, -0.15, 0.36], [0.2, -0.3, 0.26], [0.45, 0.2, 0.2]]) { const g = b * q * rek * 2; lijn([[a * q, g], [a * q + 2, g - w * q * 0.7], [a * q, g - w * q * 1.2]], 1.4); boom(a * q, g - w * q * 1.7, w * q * 0.75); } x.restore(); };
    /** Alles los boven elkaar: groen, aarde, nog meer aarde, grind. */
    const lagen = (woorden: boolean) => { x.save(); x.setLineDash([7, 6]); x.lineWidth = 1.3; x.beginPath(); x.moveTo(0, -120); x.lineTo(0, 150); x.stroke(); x.restore(); [[-88, 0, "groen"], [-20, 20, "goede aarde"], [48, 20, "nog meer\ngoede aarde"], [112, 8, "en ja hoor:\naarde"]].forEach(([y, d, w], i) => { const Y = (y as number) + (i - 1.5) * pz * 4, D = d as number; boog(0, Y, 74, 0.26, 0, TAU, 1.4, 2); if (D) { boog(0, Y + D, 74, 0.26, 0, Math.PI, 1.4, 2); lijn([[-74, Y], [-74, Y + D]], 1.3, 1); lijn([[74, Y], [74, Y + D]], 1.3, 1); arceer(0, Y + D * 0.6, 72, 0.26, 0.1, 1.6, 0.05, 16); } if (!i) for (let j = 0; j < 34; j++) { const h = r() * TAU, q = 68 * Math.sqrt(r()), a = Math.cos(h) * q, b = Y + Math.sin(h) * q * 0.26; lijn([[a, b], [a + s() * 5, b - 8], [a + s() * 11, b - 13 - r() * 10]], 0.9, 1); } else for (let j = 0; j < 14; j++) { const h = r() * TAU, q = 60 * Math.sqrt(r()); boog(Math.cos(h) * q, Y + Math.sin(h) * q * 0.26, 1.5 + r() * 3, 0.7, 0, TAU, 0.8, 1); } if (woorden) { zeg(w as string, 104, Y + 6, 24, -0.05); lijn([[98, Y], [90, Y - 2], [80, Y]], 1, 1); } }); };
    /** Een kikker met gestrekte armen in een cirkel en een vierkant. */
    const kikker = () => { boog(0, 4, 100, 1, 0, TAU, 1.5, 3); lijn([[-88, -84], [0, -85], [88, -84], [89, 0], [88, 92], [0, 93], [-88, 92], [-89, 0]], 0, 0, true); x.lineWidth = 1.1; x.strokeRect(-86, -84, 172, 178); lijn([[-26, -30], [-34, 0], [-30, 34], [0, 44], [30, 34], [34, 0], [26, -30], [0, -42]], 1.5, 3, true); lijn([[-36, -46], [-20, -64], [0, -58], [20, -64], [36, -46], [30, -32], [0, -26], [-30, -32]], 1.5, 2, true); for (const d of [-1, 1]) { boog(d * 21, -60, 9, 1, 0, TAU, 1.4, 2); boog(d * 21 + pz * 3.5, -60, 3.5, 1, 0, TAU, 1.6, 2); for (const [e, f] of [[-34, -78], [-6, -92]]) { lijn([[d * 28, -18], [d * 56, e / 2], [d * 80, e / 2 + f / 9 + pz * d * 11]], 1.3, 2); for (const v of [-6, 0, 6]) lijn([[d * 80, e / 2 + f / 9 + pz * d * 11], [d * 88, e / 2 + f / 9 + pz * d * 11 + v], [d * 94, e / 2 + f / 9 + pz * d * 11 + v * 1.5]], 1, 1); } for (const [e, f] of [[62, 60], [30, 90]]) { lijn([[d * 24, 32], [d * (e - 4), 38], [d * (e - 22), 64], [d * e, f]], 1.4, 2); for (const v of [-7, 0, 7]) lijn([[d * e, f], [d * (e + 6), f + 4 + Math.abs(v) * -0.4], [d * (e + 12) + v * 0.4, f + 7 + v]], 1, 1); } } lijn([[-24, -40], [0, -34], [24, -40]], 1.2, 2); arceer(0, 4, 34, 1.15, -0.9, 1.9, 0.6, 26); };
    const egel = () => { lijn([[-70, 26], [-66, -8], [-36, -38], [6, -44], [42, -26], [62, 4], [88, 16], [74, 26], [40, 30], [-30, 30]], 1.5, 3, true); for (let i = 0; i < 130; i++) { const h = Math.PI + r() * Math.PI * 0.92, q = 0.45 + r() * 0.6, a = -8 + Math.cos(h) * 58 * q, b = 22 + Math.sin(h) * 60 * q; lijn([[a, b], [a - 5, b - 5], [a - 11 + s() * 3, b - 9 + s() * 3]], 0.8, 1); } boog(60, 8, 2.6, 1, 0, TAU, 1.8, 3); boog(89, 15, 3.6, 1, 0, TAU, 1.8, 3); for (const a of [-40, -14, 22, 42]) lijn([[a, 30], [a + 2 + pz * (a === -40 || a === 22 ? 5 : -5), 37], [a + 9 + pz * (a === -40 || a === 22 ? 8 : -8), 40]], 1.5, 2); };
    const blad = () => { x.rotate(pz * 0.05); const L = 118; for (const d of [-1, 1]) lijn([[0, 0], [20, d * 28], [56, d * 38], [92, d * 22], [L, 0]], 1.5, 3); lijn([[-34, 6], [0, 0], [60, -2], [L, 0]], 1.5, 2); for (let i = 1; i < 8; i++) for (const d of [-1, 1]) { const a = i * 13, w = Math.sin((a / L) * 3.1) * 33; lijn([[a, -1], [a + 9, d * w * 0.55], [a + 16, d * w * 0.94]], 0.9, 1); for (let j = 0; j < 4; j++) lijn([[a + 3 + j * 4, d * w * (0.2 + j * 0.17)], [a + 9 + j * 3, d * w * (0.18 + j * 0.15)], [a + 13 + j * 2, d * w * (0.2 + j * 0.14)]], 0.5, 1); } };
    const snede = () => { lijn([[-130, 0], [-70, 0], [-46, 16], [-6, 20], [18, 58], [78, 62], [112, 8], [170, 0]], 1.7, 3); lijn([[-60, 5], [30, 7], [108, 5]], 0.9, 2); for (let i = 0; i < 9; i++) lijn([[-44 + i * 5, 18], [-45 + i * 5, 0], [-42 + i * 5 + s() * 8, -20 - r() * 20]], 1, 1); for (let i = 0; i < 46; i++) { const a = -125 + r() * 290, b = 20 + r() * 58; if (a > -70 && a < 120 && b < 70) continue; lijn([[a, b], [a + 5, b - 4], [a + 11, b - 8]], 0.6, 1); } x.translate(pz * 7, pz * -2); lijn([[34, 34], [44, 29], [56, 34], [44, 39]], 1.1, 2, true); lijn([[56, 34], [63, 29], [63, 39], [56, 34]], 1, 1); };
    const tegels = () => { for (let i = 0; i < 4; i++) { lijn([[i * 26, 0], [i * 26, 40], [i * 26, 78]], 1.2, 1); lijn([[0, i * 26], [40, i * 26], [78, i * 26]], 1.2, 1); } lijn([[-14, 90], [39, 39], [92, -12]], 2.4, 3); lijn([[-12, -10], [39, 39], [90, 88]], 2.4, 3); };
    const zon = (q: number) => { boog(0, 0, q, 1, 0, TAU, 1.5, 3); arceer(0, 0, q, 1, 0, 2, 0.6, 12); for (let i = 0; i < 12; i++) { const h = i * 0.5236 + pz * 0.1; lijn([[Math.cos(h) * q * 1.35, Math.sin(h) * q * 1.35], [Math.cos(h) * q * 1.6, Math.sin(h) * q * 1.6], [Math.cos(h) * q * (1.8 + (i % 2) * 0.3), Math.sin(h) * q * (1.8 + (i % 2) * 0.3)]], 1.3, 1); } };

    if (!smal) {
      x.translate(B * 0.615, H * 0.5); x.scale(S, S); Object.assign(eind, { x: B * 0.615, y: H * 0.5 + 6 * S, R: 128 * S });
      op(0, 6, 1, () => plan(128));
      op(-395, -262, 1, () => schijf(78, 0.42, 0, true)); op(-212, -286, 1, () => schijf(64, 0.62, -0.42, false)); op(-78, -290, 1, () => schijf(58, 0.22, 1.32, false)); zeg("niet omkeren!", -300, -168, 28, -0.05, 2); pijl([[-176, -186], [-150, -196], [-134, -222]]);
      op(140, -318, 1, () => zon(22)); lijn([[172, -330], [230, -346], [300, -338], [352, -300]], 1, 1); pijl([[300, -338], [340, -312], [360, -284]], 1.1); zeg("eerst kijken waar\nde zon loopt", 186, -300, 23, -0.04);
      op(296, -92, 0.95, () => lagen(true));
      op(-380, 18, 1, () => kikker()); zeg("wetenschappelijk\nverantwoord", -262, 8, 24, -0.08, 1);
      op(-372, 268, 1, () => snede()); zeg("ondiep, zodat iedereen\ner weer uit kan", -452, 212, 23, -0.05);
      op(-62, 284, 1, () => egel()); zeg("opzichter, nachtdienst", -130, 352, 24, -0.03); for (let i = 0; i < 9; i++) lijn([[44 + i * 15, 306 - Math.sin(i * 0.5) * 16], [49 + i * 15, 305 - Math.sin(i * 0.5) * 16], [53 + i * 15, 303 - Math.sin(i * 0.5) * 16]], 1.6, 1);
      op(196, 214, 1.05, () => { x.rotate(-0.35); blad(); }); zeg("zonnepaneel, groeit\nvanzelf weer aan", 206, 282, 24, -0.05); 
      op(372, 176, 0.9, () => tegels()); zeg("nee", 396, 162, 30, -0.1, 2);
    } else {
      x.translate(B * 0.48, H * 0.44); x.scale(S, S); Object.assign(eind, { x: B * 0.48, y: H * 0.44 + 8 * S, R: 66 * S });
      op(0, 8, 1, () => plan(66));
      op(-122, -98, 0.55, () => kikker()); zeg("wetenschappelijk\nverantwoord", -64, -108, 16, -0.08);
      op(103, -78, 0.54, () => lagen(false)); zeg("aarde", 147, -88, 15); zeg("nog meer\naarde", 146, -48, 14);
      op(-128, 34, 0.55, () => schijf(66, 0.42, 0, true)); zeg("niet omkeren!", -182, 88, 18, -0.05, 1);
      op(-112, 134, 0.62, () => egel()); zeg("opzichter, nachtdienst", -172, 176, 17, -0.03);
      op(70, 118, 0.72, () => { x.rotate(-0.3); blad(); }); zeg("zonnepaneel, groeit\nvanzelf weer aan", 56, 156, 17, -0.05);
      op(128, 44, 0.42, () => tegels()); zeg("nee", 140, 36, 19, -0.1, 1);
    }
    x.restore(); }
    klein.width = Math.max(1, c.width >> 4); klein.height = Math.max(1, c.height >> 4); const half = document.createElement("canvas"); half.width = c.width >> 2; half.height = c.height >> 2; half.getContext("2d")!.drawImage(c, 0, 0, half.width, half.height); const y = klein.getContext("2d")!; y.imageSmoothingQuality = "high"; y.drawImage(half, 0, 0, klein.width, klein.height);
    u.px.value.set(1 / c.width, 1 / c.height); for (const q of [t, tv, to]) { q.dispose(); q.needsUpdate = true; }
  };
  return {
    klaar: document.fonts.load("600 30px Caveat").catch(() => {}),
    maat(B: number, H: number) { if (B === bw && Math.abs(H - bh) < 140) return; bw = B; bh = H; teken(B, H); },
    /** deel: 0 = beeldmerk, daarna schuift de cirkel uit de Ø naar het plan, 1 = alle schetsen. a: hoe ver het vel ervoor ligt; mx, my: de lamp (-1 tot 1); zelf: niemand beweegt, dan dwaalt de lamp. */
    teken(r: T.WebGLRenderer, a: number, dt: number, mx: number, my: number, zelf: boolean, asp: number, deel: number) {
      { // de cirkel ligt precies op de Ø van het woordmerk (gemeten in het originele bestand) en schuift naar zijn plek in het plan
        const z = (p: number, q: number) => { const w = Math.min(1, Math.max(0, (deel - p) / (q - p))); return w * w * (3 - 2 * w); }, f = z(0.2, 0.5), w = asp < 1 ? bw * 0.88 : bw * 0.96 - 110, h = (w * 334) / 1568, x0 = asp < 1 ? bw * 0.05 : bw * 0.04 - 10, y0 = (bh - h) / 2, mix = (p: number, q: number) => p + (q - p) * f;
        u.f.value = f; u.inktA.value = z(0.44, 0.5); u.pr.value = Math.min(1, Math.max(0, (deel - 0.45) / 0.37)); u.merkA.value = 1 - z(0.36, 0.52); u.maat.value.set(bw, bh); u.vak.value.set(x0, y0, w, h); u.ring.value.set(mix(x0 + 0.4943 * w, eind.x), mix(bh - y0 - 0.503 * h, bh - eind.y), mix(0.0969 * w, eind.R), mix(0.0545 * w, eind.R * (0.88 + 0.025 * Math.sin(tijd * 0.8)))); u.schuin.value = mix(0.96, 0.478);
      }
      tijd += dt; u.nu.value = stil ? 0 : tijd; const fr = stil ? 1 : [0, 1, 2, 1][Math.floor(tijd * 4.5) % 4]; u.beeldje.value.set(+(fr === 0), +(fr === 1), +(fr === 2)); const smal = asp < 1, gx = zelf ? (smal ? -0.04 : 0.23) + Math.cos(tijd * 0.62) * (smal ? 0.7 : 0.56) * (0.62 + 0.38 * Math.sin(tijd * 0.21)) : mx, gy = zelf ? (smal ? 0.12 : 0) + Math.sin(tijd * 0.62) * (smal ? 0.42 : 0.68) * (0.62 + 0.38 * Math.sin(tijd * 0.21)) : my, f = 1 - Math.exp(-dt * (zelf ? 2 : 14)); pen.x += (gx - pen.x) * f; pen.y += (gy - pen.y) * f;
      // draait de hand een rondje? Dan gaat er een golf over het hele vel
      mid.x += (pen.x - mid.x) * (1 - Math.exp(-dt * 1.3)); mid.y += (pen.y - mid.y) * (1 - Math.exp(-dt * 1.3)); const dx = (pen.x - mid.x) * asp, dy = pen.y - mid.y;
      if (!zelf && Math.hypot(dx, dy) > 0.07) { const h = Math.atan2(dy, dx); if (hoek < 8) { let d = h - hoek; if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; draai += d; } hoek = h; } else hoek = 9; draai *= Math.exp(-dt * 0.12);
      if (Math.abs(draai) > 6 && golf < 0) { golf = 0; gx0 = pen.x; gy0 = pen.y; draai = 0; } if (golf >= 0) { golf += dt * 1.9; if (golf > 6) golf = -1; }
      // warmte: blijft hangen waar de lamp geweest is en zakt langzaam weg
      const af = Math.exp(-dt * (licht ? 0.16 : 0.2)), brush = smal ? 0.3 : 0.24, ax = pen.x - lx, ay = pen.y - ly, len = (ax * asp) ** 2 + ay * ay;
      for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) {
        const n = j * GX + i, X = ((i + 0.5) / GX) * 2 - 1, Y = ((j + 0.5) / GY) * 2 - 1, k = len > 1e-6 ? Math.min(1, Math.max(0, ((X - lx) * asp * ax * asp + (Y - ly) * ay) / len)) : 1, ex = (X - lx - ax * k) * asp, ey = Y - ly - ay * k, d2 = (ex * ex + ey * ey) / (brush * brush);
        let w = warm[n] * af; if (d2 < 5) { const b = Math.exp(-d2 * 1.1); if (b > w) w += (b - w) * Math.min(1, dt * 9); } if (golf >= 0) { const q = Math.hypot((X - gx0) * asp, Y - gy0); if (q < golf && q > golf - 0.7) w += (1 - w) * Math.min(1, dt * 7); } warm[n] = w; px8[n * 4] = w * 255;
      }
      tw.needsUpdate = true; lx = pen.x; ly = pen.y; u.pen.value.copy(pen); u.a.value = a; u.asp.value = asp;
      const was = r.autoClear, vl = r.clippingPlanes; r.autoClear = false; r.clippingPlanes = []; r.render(sc, cam); r.autoClear = was; r.clippingPlanes = vl;
    },
    weg() { to.dispose(); t.dispose(); tv.dispose(); tw.dispose(); m.dispose(); vlak.geometry.dispose(); },
  };
}
