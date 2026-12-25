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
export function kader(aspect: number) {
  if (aspect >= 1.28) { // de schijf in het midden van het scherm
    const tan = aspect > BREED / HOOG ? 700 / BRAND / aspect : 394 / BRAND;
    return { tan, x: (922 - BREED / 2) / BRAND / (tan * aspect) / 2, y: -34 / BRAND / tan / 2, smal: false };
  }
  const tan = 402 / BRAND / aspect;
  return { tan, x: (922 - BREED / 2) / BRAND / (tan * aspect) / 2, y: (505 - HOOG / 2) / BRAND / tan / 2 - 0.1, smal: true };
}

export function maakTafel(o: { ruis: string; tijd: { value: number }; letters: HTMLElement; klaar: () => void }) {
  const groep = new T.Group(), weg: { dispose(): void }[] = [];
  const meng = { transparent: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, depthWrite: false } as const; // 'ondoorzichtig', zodat dit vóór de tuin getekend wordt
  const u = { foto: { value: null as T.Texture | null }, tijd: o.tijd, a: { value: 1 }, smal: { value: 0 }, maat: { value: new T.Vector2(1, 1) }, donker: { value: 1 }, dag: { value: 0 } };
  new T.TextureLoader().load("/tafel.jpg", (t) => { t.colorSpace = T.NoColorSpace; t.anisotropy = 4; u.foto.value = t; weg.push(t); o.klaar(); }, undefined, o.klaar);

  const rechts = new T.Vector3().crossVectors(FOTO.kijk, new T.Vector3(0, 1, 0)).normalize(), op = new T.Vector3().crossVectors(rechts, FOTO.kijk);
  const vlak = new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), hout = new T.ShaderMaterial({
    ...meng, uniforms: { ...u, o: { value: FOTO.pos }, k: { value: FOTO.kijk }, r: { value: rechts }, h: { value: op } },
    vertexShader: "varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}",
    fragmentShader: `varying vec3 vW;uniform sampler2D foto;uniform vec3 o,k,r,h;uniform float tijd,a,smal,donker,dag;uniform vec2 maat;${o.ruis}
      void main(){vec3 d=vW-o;float z=dot(d,k);vec2 uv=vec2(dot(d,r),dot(d,h))/z*${BRAND.toFixed(1)}/vec2(${BREED}.,${HOOG}.)+.5;
        vec3 c=texture2D(foto,clamp(uv,.002,.998)).rgb;c=mix(mix(vec3(.105,.078,.058),c,smoothstep(.985,.80,uv.x)*smoothstep(1.02,.88,uv.y)),c,smal);vec2 e=min(uv,1.-uv);float in1=smoothstep(-.01,.16,min(e.x+.12*(1.-smal),e.y+.12*(1.-smal)));
        c=mix(vec3(.235,.185,.14),c,mix(1.,in1,smal*(1.-dag)));
        float blad=smoothstep(.44,.72,ruis(vec3(vW.xz*vec2(1.5,2.1)+vec2(sin(tijd*.35),cos(tijd*.28))*.13,tijd*.07))*.65+ruis(vec3(vW.xz*4.6+vec2(sin(tijd*.6),cos(tijd*.5))*.12,3.+tijd*.1))*.35);
        c*=mix(vec3(1.),vec3(.74,.72,.72),blad*.55);
        vec2 s=gl_FragCoord.xy/maat;float l=s.x*.93+(1.-s.y)*.16;
        float g1=mix(mix(.9,.6,smoothstep(0.,.38,l)),0.,smoothstep(.34,.68,l))*(1.-smal),g2=mix(.75,.42,smal)*smoothstep(.64,1.,s.y),g3=smal*.45*smoothstep(.3,0.,s.y);
        c*=mix(vec3(1.),vec3(.29,.22,.16),clamp(g1,0.,1.)*donker)*mix(vec3(1.),vec3(.27,.21,.157),clamp(g2,0.,1.)*donker)*mix(vec3(1.),vec3(.27,.21,.157),g3*donker);
        // op een telefoon loopt de tafel over in het licht van de rest van de pagina, in plaats van in het donker
        float rand=smoothstep(1.,.72,uv.y)*smoothstep(0.,.13,uv.y)*smoothstep(-.01,.05,uv.x)*smoothstep(1.01,.95,uv.x);
        gl_FragColor=vec4(c,mix(1.,rand*rand*(3.-2.*rand),dag)*a*mix(smoothstep(0.,.14,min(e.x,e.y)),1.,smoothstep(.8,1.,a)));}`,
  });
  const tafel = new T.Mesh(vlak, hout); tafel.position.y = TAFEL_Y; tafel.renderOrder = -8; tafel.frustumCulled = false; groep.add(tafel); weg.push(vlak, hout);

  const schaduwStof = new T.ShadowMaterial({ color: "#2c1f14", opacity: 0.5 }); Object.assign(schaduwStof, meng);
  const vang = new T.Mesh(vlak, schaduwStof); vang.position.y = TAFEL_Y + 0.0005; vang.renderOrder = -7; vang.receiveShadow = true; groep.add(vang); weg.push(schaduwStof);

  // de letters: over de tafel, achter de bomen
  const c = document.createElement("canvas"), t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = false; t.minFilter = T.LinearFilter;
  const lm = new T.ShaderMaterial({
    ...meng, depthTest: false, uniforms: { t: { value: t }, dag: u.dag, a: { value: 1 }, y: { value: 0 }, v: { value: new T.Vector4(0, 0, 1, 1) } },
    vertexShader: "varying vec2 u;uniform vec4 v;uniform float y;void main(){u=uv;vec2 q=v.xy+vec2(uv.x,1.-uv.y)*v.zw;gl_Position=vec4(q.x*2.-1.,1.-(q.y+y)*2.,0.,1.);}",
    fragmentShader: "varying vec2 u;uniform sampler2D t;uniform float a,dag;void main(){gl_FragColor=vec4(mix(vec3(.985,.95,.88),vec3(.169,.129,.098),dag),texture2D(t,u).a*a);}",
  });
  const letters = new T.Mesh(new T.PlaneGeometry(1, 1), lm); letters.frustumCulled = false; letters.renderOrder = -6; groep.add(letters); weg.push(t, lm, letters.geometry);
  const schrijf = () => {
    const n = o.letters.firstChild as Text | null, g = c.getContext("2d"); if (!n || !g) return;
    const k = o.letters.closest(".raam")!.getBoundingClientRect(), b = o.letters.getBoundingClientRect(), st = getComputedStyle(o.letters), em = parseFloat(st.fontSize), d = Math.min(2, devicePixelRatio || 1), m = em * 0.2;
    if (!b.width) return;
    c.width = Math.ceil((b.width + m * 2) * d); c.height = Math.ceil((b.height + m * 2) * d); g.scale(d, d); g.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; g.fillStyle = "#fff";
    const r = document.createRange(), hoog = g.measureText("Hg").fontBoundingBoxAscent;
    for (let i = 0; i < n.length; i++) { r.setStart(n, i); r.setEnd(n, i + 1); const q = r.getBoundingClientRect(); g.fillText(n.data[i], q.left - b.left + m, q.top - b.top + m + hoog); }
    t.dispose(); t.needsUpdate = true; lm.uniforms.v.value.set((b.left - k.left - m) / k.width, (b.top - k.top - m) / k.height, (b.width + m * 2) / k.width, (b.height + m * 2) / k.height);
  };
  document.fonts.ready.then(schrijf);

  return {
    groep,
    maat(b: number, h: number, dpr: number, smal: boolean) { u.maat.value.set(b * dpr, h * dpr); u.smal.value = smal ? 1 : 0; u.dag.value = b <= h ? 1 : 0; u.donker.value = 1 - u.dag.value; schrijf(); },
    /** p: plek in de scroll. */
    stap(p: number, zicht: number) {
      groep.visible = zicht > 0.002; u.a.value = zicht; schaduwStof.opacity = 0.52 * zicht; const l = Math.min(1, Math.max(0, p / 0.11));
      letters.visible = l < 1; lm.uniforms.a.value = 1 - l; lm.uniforms.y.value = -0.09 * l;
    },
    weg() { for (const w of weg) w.dispose(); },
  };
}
