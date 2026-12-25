import * as T from "three";

/**
 * De tekentafel uit de opening: een foto van tafel, papier en gereedschap, vanuit het standpunt van de fotograaf op een plat vlak geprojecteerd.
 * Daardoor blijft alles op zijn plek liggen als de camera beweegt. Het 3D-model staat op het papier, de letters van GRØNN hangen ertussen.
 */
const BREED = 1500, HOOG = 844, BRAND = 3129.7; // maten waarin de camera op de foto is afgesteld
const DRAAI = 0.1294, NEIG = -0.526;
export const TAFEL_Y = -0.352;
export const FOTO = {
  pos: new T.Vector3(-1.4753, 4.5235, 7.6203),
  kijk: new T.Vector3(Math.sin(DRAAI) * Math.cos(NEIG), Math.sin(NEIG), -Math.cos(DRAAI) * Math.cos(NEIG)),
};
/** Halve beeldhoek (tangens) en verschuiving in delen van het scherm, zodat de foto het scherm vult en de schijf altijd past. */
/** `vol`: de foto vult het hele scherm; de schijf schuift dan iets naar rechts, zodat de rechterrand van de foto net buiten beeld valt. */
export function kader(aspect: number, vol = false) {
  if (aspect >= 1.28) { // de schijf in het midden van het scherm
    const tan = aspect > BREED / HOOG ? 700 / BRAND / aspect : 394 / BRAND;
    const midden = vol ? Math.min(922, BREED - 22 - tan * aspect * BRAND) : 922;
    return { tan, x: (midden - BREED / 2) / BRAND / (tan * aspect) / 2, y: -34 / BRAND / tan / 2, smal: false };
  }
  const tan = 468 / BRAND / aspect; // ruimer dan de schijf, zodat er rondom lucht blijft
  return { tan, x: (922 - BREED / 2) / BRAND / (tan * aspect) / 2, y: (505 - HOOG / 2) / BRAND / tan / 2 - 0.1, smal: true };
}

export function maakTafel(o: { ruis: string; tijd: { value: number }; letters: HTMLElement; klaar: () => void; boven?: boolean; vol?: boolean }) {
  const groep = new T.Group(), weg: { dispose(): void }[] = [];
  const meng = { transparent: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, depthWrite: false } as const; // 'ondoorzichtig', zodat dit vóór de tuin getekend wordt
  const u = { foto: { value: null as T.Texture | null }, tijd: o.tijd, a: { value: 1 }, smal: { value: 0 }, maat: { value: new T.Vector2(1, 1) }, donker: { value: 1 }, dag: { value: 0 }, vol: { value: o.vol ? 1 : 0 } };
  // staand scherm: dezelfde foto, rondom doorgetrokken (tafel-staand.jpg). Alleen laden wat nodig is.
  const platen: { [k: string]: T.Texture | null | undefined } = {}; let begonnen = false;
  const haal = (staand: boolean) => {
    if (o.boven) { if (!begonnen) { begonnen = true; setTimeout(o.klaar, 0); } return; } // de opening van bovenaf heeft geen foto nodig, zie werkblad.ts
    const f = staand ? "/tafel-staand.jpg" : "/tafel.jpg", eerst = !begonnen; begonnen = true;
    if (platen[f]) { u.foto.value = platen[f]!; u.dag.value = staand ? 1 : 0; u.donker.value = staand ? 0 : 1; return; }
    if (f in platen) return; platen[f] = null;
    new T.TextureLoader().load(f, (t) => { t.colorSpace = T.NoColorSpace; t.anisotropy = 4; platen[f] = t; weg.push(t); if (nuStaand === staand) haal(staand); if (eerst) o.klaar(); }, undefined, () => { if (eerst) o.klaar(); });
  };
  let nuStaand = innerHeight >= innerWidth;

  const rechts = new T.Vector3().crossVectors(FOTO.kijk, new T.Vector3(0, 1, 0)).normalize(), op = new T.Vector3().crossVectors(rechts, FOTO.kijk);
  const vlak = new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), hout = new T.ShaderMaterial({
    ...meng, uniforms: { ...u, o: { value: FOTO.pos }, k: { value: FOTO.kijk }, r: { value: rechts }, h: { value: op } },
    vertexShader: "varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: `varying vec3 vW;uniform sampler2D foto;uniform vec3 o,k,r,h;uniform float tijd,a,smal,donker,dag,vol;uniform vec2 maat;${o.ruis}
      void main(){vec3 d=vW-o;float z=dot(d,k);vec2 uv=vec2(dot(d,r),dot(d,h))/z*${BRAND.toFixed(1)}/vec2(${BREED}.,${HOOG}.)+.5;
        vec2 ust=vec2((uv.x*2240.-580.)/1540.,1.-((1.-uv.y)*1260.+850.)/2782.);vec3 c=texture2D(foto,clamp(mix(uv,ust,dag),.002,.998)).rgb,ruw=c;c=mix(mix(vec3(.10,.096,.092),c,smoothstep(.985,.80,uv.x)*smoothstep(1.02,.88,uv.y)),c,smal);vec2 e=min(uv,1.-uv);float in1=smoothstep(-.01,.16,min(e.x+.12*(1.-smal),e.y+.12*(1.-smal)));
        c=mix(vec3(.235,.185,.14),c,mix(1.,in1,smal*(1.-dag)));
        float blad=smoothstep(.44,.72,ruis(vec3(vW.xz*vec2(1.5,2.1)+vec2(sin(tijd*.35),cos(tijd*.28))*.13,tijd*.07))*.65+ruis(vec3(vW.xz*4.6+vec2(sin(tijd*.6),cos(tijd*.5))*.12,3.+tijd*.1))*.35);
        c*=mix(vec3(1.),vec3(.74,.72,.72),blad*.55);
        vec2 s=gl_FragCoord.xy/maat;float l=s.x*.93+(1.-s.y)*.16;
        float g1=mix(mix(.9,.6,smoothstep(0.,.38,l)),0.,smoothstep(.34,.68,l))*(1.-smal),g2=mix(.75,.42,smal)*smoothstep(.64,1.,s.y),g3=smal*.45*smoothstep(.3,0.,s.y);
        c*=mix(vec3(1.),vec3(.25,.235,.22),clamp(g1,0.,1.)*donker)*mix(vec3(1.),vec3(.24,.225,.21),clamp(g2,0.,1.)*donker)*mix(vec3(1.),vec3(.24,.225,.21),g3*donker);
        // op een telefoon komt er een zacht licht over de tafel achter de tekst, bovenaan en onderaan
        c=mix(c,vec3(.945,.925,.895),dag*(.60*smoothstep(.56,.80,s.y)+.62*smoothstep(.24,.08,s.y)));
        if(vol>.5){ // zoals oryzo: het hele blad in warm laat licht, donkerder waar letters staan, nergens zwart
          c=pow(ruw,vec3(1.18))*vec3(1.,.915,.80);c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.14);c*=mix(vec3(1.05,1.02,.97),vec3(.63,.60,.59),blad*mix(.8,.6,smal));
          vec2 q=s-vec2(.58,.46);c*=1.-dot(q,q)*mix(.55,.25,smal);
          c*=mix(vec3(1.),vec3(.40,.345,.30),(1.-smal)*max(smoothstep(.52,.04,s.x)*.92,smoothstep(.70,1.,s.y)*.55));
          c*=mix(vec3(1.),vec3(.27,.225,.19),smal*max(smoothstep(.60,.80,s.y),smoothstep(.30,.12,s.y)*.8));
        }
        gl_FragColor=vec4(c,a*mix(mix(smoothstep(0.,.14,min(e.x,e.y)),smoothstep(0.,.10,min(min(ust.x,1.-ust.x)+.03,min(ust.y,1.-ust.y))),dag),1.,smoothstep(.8,1.,a)));}`,
  });
  const tafel = new T.Mesh(vlak, hout); tafel.position.y = TAFEL_Y; tafel.renderOrder = -8; tafel.visible = !o.boven; tafel.frustumCulled = false; groep.add(tafel); weg.push(vlak, hout);

  const schaduwStof = new T.ShadowMaterial({ color: "#2c1f14", opacity: 0.5 }); Object.assign(schaduwStof, meng);
  const vang = new T.Mesh(vlak, schaduwStof); vang.position.y = TAFEL_Y + 0.0005; vang.renderOrder = -7; vang.receiveShadow = true; groep.add(vang); weg.push(schaduwStof);

  // het woordmerk (public/brand, nooit natekenen): over de tafel, achter de bomen. Wit op de foto, antraciet op de lichte telefoonversie.
  const c = document.createElement("canvas"), t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter; t.premultiplyAlpha = false;
  const lm = new T.ShaderMaterial({
    ...meng, depthTest: false, uniforms: { t: { value: t }, a: { value: 1 }, y: { value: 0 }, v: { value: new T.Vector4(0, 0, 1, 1) } },
    vertexShader: "varying vec2 u;uniform vec4 v;uniform float y;void main(){u=uv;vec2 q=v.xy+vec2(uv.x,1.-uv.y)*v.zw;gl_Position=vec4(q.x*2.-1.,1.-(q.y+y)*2.,0.,1.);}",
    fragmentShader: "varying vec2 u;uniform sampler2D t;uniform float a;void main(){vec4 k=texture2D(t,u);gl_FragColor=vec4(k.rgb,k.a*a);}",
  });
  const letters = new T.Mesh(new T.PlaneGeometry(1, 1), lm); letters.frustumCulled = false; letters.renderOrder = -6; groep.add(letters); weg.push(t, lm, letters.geometry);
  const merk = { wit: new Image(), antraciet: new Image() }; merk.wit.src = "/brand/woordmerk-primair.svg"; merk.antraciet.src = "/brand/woordmerk-primair-antraciet.svg";
  const schrijf = () => {
    const g = c.getContext("2d"), m = nuStaand && !o.boven && !o.vol ? merk.antraciet : merk.wit; if (!g || !m.complete || !m.naturalWidth) return;
    const k = o.letters.closest(".raam")!.getBoundingClientRect(), b = o.letters.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1); if (!b.width) return;
    c.width = Math.ceil(b.width * d); c.height = Math.ceil(b.height * d); g.clearRect(0, 0, c.width, c.height); g.drawImage(m, 0, 0, c.width, c.height);
    t.dispose(); t.needsUpdate = true; lm.uniforms.v.value.set((b.left - k.left) / k.width, (b.top - k.top) / k.height, b.width / k.width, b.height / k.height);
  };
  merk.wit.onload = merk.antraciet.onload = schrijf;
  schrijf();

  return {
    groep,
    maat(b: number, h: number, dpr: number, smal: boolean) { u.maat.value.set(b * dpr, h * dpr); u.smal.value = smal ? 1 : 0; nuStaand = b <= h; haal(nuStaand); schrijf(); },
    /** p: plek in de scroll. */
    stap(p: number, zicht: number, in_ = 1) {
      groep.visible = zicht > 0.002; u.a.value = zicht; schaduwStof.opacity = 0.52 * zicht; const l = Math.min(1, Math.max(0, p / 0.11));
      letters.visible = l < 1; lm.uniforms.a.value = (1 - l) * in_; lm.uniforms.y.value = -0.09 * l;
    },
    weg() { for (const w of weg) w.dispose(); },
  };
}
