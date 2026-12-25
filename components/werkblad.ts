import * as T from "three";
import { TAFEL_Y } from "./tafel";

/**
 * De opening van bovenaf, naar oryzo.ai: een houten werkbank met een snijmat, en gereedschap dat het beeld in schuift.
 * Bij hen een oranje onderzetter op een groene mat, bij ons een groene tuin op een oranje mat. Alles wordt hier getekend, zonder foto.
 */
export const MAT = "#A9441A";
/** Hoe groot de schijf in beeld staat: deel van de hoogte op een breed scherm, deel van de breedte op een staand scherm. Het laadscherm (app/globals.css, --schijf) gebruikt dezelfde maten. */
export const SCHIJF = { breed: 0.56, staand: 0.74 };
export const VAN_BOVEN = 0.2; // tangens van de halve beeldhoek
export const afstand = (asp: number) => (asp > 1 ? 1 / SCHIJF.breed : 1 / (SCHIJF.staand * asp)) / VAN_BOVEN;
/** Zoveel draait de tuin, zodat het muurtje ligt als de streep in de Ø. */
export const STREEP = 0.48;
const uitVeer = (v: number) => { const t = Math.min(1, Math.max(0, v)); return 1 - Math.pow(1 - t, 4); };

export function maakWerkblad(o: { ruis: string; tijd: { value: number }; licht: boolean }) {
  const groep = new T.Group(), weg: { dispose(): void }[] = [], W = 5.4, D = 5.6; // maat van de mat
  /* De mat: ruitjes, maatstrepen en cijfers. Rood = lijnen */
  const c = document.createElement("canvas"), k = o.licht ? 230 : 340; c.width = Math.round(W * k); c.height = Math.round(D * k);
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 4; weg.push(t);
  const teken = () => {
    const g = c.getContext("2d")!, s = 0.2 * k, m = 0.24 * k; g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.strokeStyle = g.fillStyle = "#fff";
    // hoek linksonder is nul
    const y0 = c.height - m, nx = Math.floor((c.width - 2 * m) / s), ny = Math.floor((c.height - 2 * m) / s);
    for (let i = 0; i <= nx; i++) { g.globalAlpha = i % 5 ? 0.34 : 0.72; g.lineWidth = i % 5 ? 1.1 : 1.9; g.beginPath(); g.moveTo(m + i * s, y0); g.lineTo(m + i * s, y0 - ny * s); g.stroke(); }
    for (let i = 0; i <= ny; i++) { g.globalAlpha = i % 5 ? 0.34 : 0.72; g.lineWidth = i % 5 ? 1.1 : 1.9; g.beginPath(); g.moveTo(m, y0 - i * s); g.lineTo(m + nx * s, y0 - i * s); g.stroke(); }
    g.globalAlpha = 0.72; g.lineWidth = 2; for (let i = 0; i <= nx * 5; i++) { const l = i % 5 ? 5 : 11; g.beginPath(); g.moveTo(m + (i * s) / 5, y0); g.lineTo(m + (i * s) / 5, y0 + l * (k / 340)); g.stroke(); } for (let i = 0; i <= ny * 5; i++) { const l = i % 5 ? 5 : 11; g.beginPath(); g.moveTo(m, y0 - (i * s) / 5); g.lineTo(m - l * (k / 340), y0 - (i * s) / 5); g.stroke(); }
    g.font = `600 ${0.062 * k}px "Montserrat Variable"`; g.textAlign = "center"; g.textBaseline = "top"; for (let i = 0; i <= nx; i++) g.fillText(`${i * 10}`, m + i * s, y0 + 0.05 * k);
    g.textBaseline = "bottom"; for (let i = 1; i <= ny; i++) { g.save(); g.translate(m - 0.05 * k, y0 - i * s); g.rotate(-Math.PI / 2); g.fillText(`${i * 10}`, 0, 0); g.restore(); }
    t.needsUpdate = true;
  };
  teken(); void document.fonts.load('600 20px "Montserrat Variable"').then(teken);

  const meng = { transparent: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, depthWrite: false } as const;
  const u = { t: { value: t }, tijd: o.tijd, a: { value: 1 }, scherm: { value: new T.Vector2(1, 1) }, smal: { value: 0 } };
  const vlak = new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), hout = new T.ShaderMaterial({
    ...meng, uniforms: u, vertexShader: "varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=q.xyz;gl_Position=projectionMatrix*viewMatrix*q;}",
    fragmentShader: `varying vec3 w;uniform sampler2D t;uniform float tijd,a,smal;uniform vec2 scherm;${o.ruis}
      float vak(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
      void main(){vec2 p=w.xz;
        // hout: lange nerven over de breedte, met hier en daar een kwast
        float pl=floor(p.y/1.35+.37),kr=ruis(vec3(p.x*.5+pl*7.,p.y*1.2,pl))*.9;vec2 q=vec2(p.x*.55+pl*3.7,p.y*7.+kr*2.4);
        float n=ruis(vec3(q,1.))*.55+ruis(vec3(q*vec2(2.2,3.6),4.))*.3+ruis(vec3(q*vec2(5.,13.),9.))*.15,ring=.5+.5*sin((p.y*5.+kr*5.)*3.1);
        vec3 k=mix(vec3(.265,.158,.092),vec3(.475,.305,.185),smoothstep(.25,.75,n*.75+ring*.22));k*=.93+.14*ruis(vec3(p*vec2(14.,120.),2.));
        k*=1.-.55*smoothstep(.012,.0,abs(fract(p.y/1.35+.37)-.0));
        // de mat ligt een beetje scheef
        float h=.075;vec2 r=vec2(p.x*cos(h)-p.y*sin(h),p.x*sin(h)+p.y*cos(h)),b=vec2(${(W / 2).toFixed(2)},${(D / 2).toFixed(2)}),m=vec2(mix(-1.62,-1.24,smal)+b.x,1.46-b.y),v=r-m;float d=vak(v,b,.09);
        k*=1.-.5*smoothstep(.16,.0,vak(v-vec2(.05,.035),b,.09))*step(0.,d);
        vec2 uv=vec2(v.x/(2.*b.x)+.5,.5-v.y/(2.*b.y));float lijn=texture2D(t,uv).r,korrel=ruis(vec3(p*95.,3.))*.5+ruis(vec3(p*38.,7.))*.5;
        vec3 mat=vec3(.663,.267,.102)*(.90+.16*korrel)*(.94+.12*ruis(vec3(p*1.7,5.)));mat=mix(mat,vec3(.965,.84,.70),lijn*.62*(.75+.4*korrel));
        k=mix(k,mat,smoothstep(.006,-.006,d));k+=vec3(.10,.05,.03)*smoothstep(.02,.0,abs(d+.012));
        // zonlicht door bladeren, en donkerder waar tekst staat
        vec2 z=p+vec2(sin(tijd*.33),cos(tijd*.27))*.10;float bl=smoothstep(.40,.70,ruis(vec3(vec2(z.x*.8+z.y*.5,z.y*.9-z.x*.4)*vec2(1.1,2.3),tijd*.06))*.65+ruis(vec3(z*3.1,3.+tijd*.09))*.35);
        k*=mix(vec3(1.13,1.07,.98),vec3(.60,.585,.60),bl);
        vec2 s=gl_FragCoord.xy/scherm,e=s-vec2(.5);k*=1.-dot(e,e)*mix(.62,.35,smal);
        k*=1.-.42*(1.-smal)*smoothstep(.44,.02,s.x)*smoothstep(.45,1.,s.y+.1)-.30*(1.-smal)*smoothstep(.34,.0,s.x)*smoothstep(.5,.1,s.y);
        k*=1.-smal*(.66*smoothstep(.60,.86,s.y)+.45*smoothstep(.30,.08,s.y));
        gl_FragColor=vec4(k,a);}`,
  });
  const blad = new T.Mesh(vlak, hout); blad.position.y = TAFEL_Y; blad.renderOrder = -8; blad.frustumCulled = false; groep.add(blad); weg.push(vlak, hout);

  /* Gereedschap: echte vormen, met schaduw */
  const stof = (kleur: string, ruw = 0.6, map?: T.Texture) => { const m = new T.MeshStandardMaterial({ color: kleur, roughness: ruw, map: map ?? null, envMapIntensity: 0.7 }); weg.push(m); return m; };
  const deel = (g: T.BufferGeometry, m: T.Material | T.Material[], in_: T.Group) => { const q = new T.Mesh(g, m); q.castShadow = q.receiveShadow = true; in_.add(q); weg.push(g); return q; };
  const doek = (b: number, h: number, doe: (g: CanvasRenderingContext2D) => void) => { const q = document.createElement("canvas"); q.width = b; q.height = h; doe(q.getContext("2d")!); const x = new T.CanvasTexture(q); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 4; weg.push(x); return x; };

  // timmermanspotlood: plat achtkantig, met een gesneden punt
  const potlood = new T.Group();
  { const vorm = (b: number, h: number) => { const s = new T.Shape(), r = h * 0.42; s.moveTo(-b + r, -h); s.lineTo(b - r, -h); s.lineTo(b, -h + r); s.lineTo(b, h - r); s.lineTo(b - r, h); s.lineTo(-b + r, h); s.lineTo(-b, h - r); s.lineTo(-b, -h + r); s.closePath(); return s; };
    const lijf = new T.ExtrudeGeometry(vorm(0.088, 0.05), { depth: 2.6, bevelEnabled: false }); deel(lijf, stof("#23211f", 0.42), potlood);
    const kegel = (z0: number, z1: number, a: number, b: number, m: T.Material) => { const g = new T.CylinderGeometry(b, a, z1 - z0, o.licht ? 10 : 18, 3).rotateX(-Math.PI / 2).scale(1, 0.58, 1); const q = deel(g, m, potlood); q.position.z = -(z0 + z1) / 2; };
    kegel(0, 0.24, 0.092, 0.03, stof("#d9b27c", 0.8)); kegel(0.24, 0.34, 0.03, 0.006, stof("#2b2b2d", 0.35));
    const band = deel(new T.BoxGeometry(0.182, 0.106, 0.05), stof("#FF5B04", 0.45), potlood); band.position.z = 0.22; }
  // duimstok: vier latjes, zigzag, met maatstrepen
  const stok = new T.Group();
  { const L = 1.12, B = 0.15; const lat = (n: number) => doek(1024, 128, (g) => { g.fillStyle = "#efe6d2"; g.fillRect(0, 0, 1024, 128); g.fillStyle = "#26221e"; for (let i = 0; i <= 200; i++) { const x = 12 + i * 5, h = i % 10 ? (i % 5 ? 16 : 26) : 38; g.fillRect(x, 0, 1.7, h); g.fillRect(x, 128 - h, 1.7, h); } g.font = '700 34px "Montserrat Variable", sans-serif'; g.textAlign = "center"; g.textBaseline = "middle"; for (let i = 1; i < 20; i++) { g.fillStyle = (n * 20 + i) % 10 ? "#26221e" : "#c23f00"; g.fillText(`${n * 20 + i}`, 12 + i * 50, 66); } });
    let x = 0, z = 0; [-0.52, 0.5, -0.46, 0.42].forEach((h, n) => { const zij = stof("#d8c8a4", 0.7), top = stof("#ffffff", 0.55, lat(n)), q = deel(new T.BoxGeometry(L, 0.035, B), [zij, zij, top, zij, zij, zij], stok), dx = Math.cos(h) * (L - B * 0.7), dz = -Math.sin(h) * (L - B * 0.7); q.position.set(x + dx / 2, 0.02 + n * 0.012 + (n % 2) * 0.034, z + dz / 2); q.rotation.y = h; x += dx; z += dz; if (n < 3) { const s = deel(new T.CylinderGeometry(0.036, 0.036, 0.02, 18), stof("#b9b4aa", 0.3), stok); s.position.set(x, 0.1, z); } }); }
  // blaadjes en kiezels
  const los = new T.Group();
  { const s = new T.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(0.14, 0.13, 0.36, 0); s.quadraticCurveTo(0.14, -0.13, 0, 0); const g = new T.ShapeGeometry(s, 14).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.035 + Math.abs(p.getZ(i)) * 0.5 + Math.sin(p.getX(i) * 9) * 0.012); g.computeVertexNormals();
    for (const [x, z, h, kl, m] of [[0, 0, 0.6, "#d9a03a", 1], [0.32, 0.26, -1.2, "#b85a1e", 0.8]] as const) { const st = stof(kl, 0.7); st.side = T.DoubleSide; const q = deel(g, st, los); q.position.set(x, 0, z); q.rotation.y = h; q.scale.setScalar(m); }
    for (const [x, z, m] of [[-0.16, 0.42, 0.07], [0.02, 0.54, 0.045], [0.56, -0.05, 0.05]]) { const q = deel(new T.IcosahedronGeometry(m, 2).scale(1.25, 0.6, 1), stof("#8f877c", 0.85), los); q.position.set(x, m * 0.55, z); q.rotation.y = x * 9; } }
  groep.add(potlood, stok, los); for (const q of [potlood, stok, los]) q.position.y = TAFEL_Y;
  let nu = 0, vorig = -1;
  return {
    groep,
    maat(b: number, h: number, dpr: number) { u.scherm.value.set(b * dpr, h * dpr); u.smal.value = b < h ? 1 : 0; },
    /** p: plek in de scroll; zicht: 1 = opening; aan: het laadscherm is weg. Geeft terug of er iets bewoog (dan moet de schaduw opnieuw). */
    stap(p: number, zicht: number, dt: number, aan: boolean, rustig: boolean, mx: number, my: number) {
      groep.visible = zicht > 0.002; u.a.value = zicht; if (aan) nu += rustig ? 9 : dt;
      const w = Math.min(1, Math.max(0, p / 0.17)), uit = w * w * (3 - 2 * w), smal = u.smal.value > 0.5, een = uitVeer((nu - 2.0) / 1.7) * (1 - uit), twee = uitVeer((nu - 2.35) / 1.8) * (1 - uit), drie = uitVeer((nu - 1.8) / 1.5) * (1 - uit);
      // het potlood zwaait van boven naar binnen, de duimstok schuift van rechtsonder aan
      const px = smal ? 1.02 : 1.72, pz = smal ? -2.35 : -0.52; potlood.position.set(px + (1 - een) * 0.9 + mx * 0.02, TAFEL_Y + 0.055, pz - (1 - een) * 2.6 - my * 0.02); potlood.rotation.y = Math.PI + 0.62 + (1 - een) * 0.8;
      stok.position.set((smal ? 0.62 : 1.42) + (1 - twee) * 2.6 + mx * 0.03, TAFEL_Y, (smal ? 2.02 : 1.16) + (1 - twee) * 1.5 - my * 0.03); stok.rotation.y = smal ? 0.35 : -0.12; stok.scale.setScalar(smal ? 0.72 : 1);
      los.position.set((smal ? -1.22 : -2.62) - (1 - drie) * 1.4, TAFEL_Y, smal ? 1.05 : -0.28); los.scale.setScalar(smal ? 0.7 : 1);
      const som = een + twee * 3 + drie * 7, beweegt = Math.abs(som - vorig) > 0.002; vorig = som; return beweegt;
    },
    weg() { for (const x of weg) x.dispose(); },
  };
}
