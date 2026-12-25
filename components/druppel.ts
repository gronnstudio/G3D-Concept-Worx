import * as T from "three";

/** Een druppel die als vergrootglas boven de schijf hangt. */
export function maakDruppel() {
  /* De druppel: buiten de rand staat het beeld van de tuin, binnen de rand de onderwaterwereld */
  const randSc = new T.Scene(), randU = { t: { value: null as T.Texture | null }, maat: { value: new T.Vector2(1, 1) }, tijd: { value: 0 } }, randM = new T.ShaderMaterial({ uniforms: randU, transparent: true, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 maat;uniform float tijd;void main(){vec2 q=(v-.5)*2.;float a=atan(q.y,q.x),w=.92+.018*sin(a*3.+tijd*1.3)+.012*sin(a*5.-tijd*1.9)+.016*sin(a*2.-tijd*.8),d=length(q)/w,e=fwidth(d);
      vec2 s=gl_FragCoord.xy/maat;float buiten=smoothstep(1.-e,1.+e,d);
      // vlak binnen de rand breekt het licht: daar zie je de tuin vervormd terug
      vec3 breek=texture2D(t,s-q*.05*maat.y/maat).rgb;float r=smoothstep(.80,1.,d);vec3 k=mix(breek*vec3(.62,.86,.82),vec3(.93,1.,.98),smoothstep(.93,.99,d)*.75);
      float glans=smoothstep(.16,.0,abs(length(q-vec2(.10,-.12))-.86))*smoothstep(.35,.9,dot(normalize(q),normalize(vec2(-.7,.75))))*(1.-r);
      vec3 b=texture2D(t,s).rgb*(1.-.16*exp(-max(d-1.,0.)*26.)*smoothstep(1.,.95,max(abs(q.x),abs(q.y))));
      gl_FragColor=mix(vec4(mix(k,vec3(1.),glans*(1.-r)),max(r*r*.85,glans*.5)),vec4(b,1.),buiten);}` });
  const randQ = new T.Mesh(new T.PlaneGeometry(2, 2), randM); randQ.frustumCulled = false; randSc.add(randQ); let kopie: T.FramebufferTexture | null = null; const maat = new T.Vector2(), doos = new T.Vector4();

  /* De tuin wordt zacht terwijl de druppel ervoor hangt: twee keer vegen op een kwart van de grootte, dat kost een telefoon weinig */
  const vaagU = { t: { value: null as T.Texture | null }, stap: { value: new T.Vector2() }, a: { value: 1 } }, vaagM = new T.ShaderMaterial({ uniforms: vaagU, transparent: true, depthTest: false, depthWrite: false, vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: "varying vec2 v;uniform sampler2D t;uniform vec2 stap;uniform float a;void main(){vec3 c=texture2D(t,v).rgb*.1964;c+=(texture2D(t,v+stap*1.41).rgb+texture2D(t,v-stap*1.41).rgb)*.2969;c+=(texture2D(t,v+stap*3.29).rgb+texture2D(t,v-stap*3.29).rgb)*.0945;c+=(texture2D(t,v+stap*5.18).rgb+texture2D(t,v-stap*5.18).rgb)*.0104;gl_FragColor=vec4(c,a);}" });
  const vaagSc = new T.Scene(), vaagQ = new T.Mesh(randQ.geometry, vaagM), vaagCam = new T.Camera(), doek = [0, 1].map(() => new T.WebGLRenderTarget(4, 4, { depthBuffer: false })); vaagQ.frustumCulled = false; vaagSc.add(vaagQ);
  const kopieer = (r: T.WebGLRenderer) => { r.getDrawingBufferSize(maat); if (!kopie || kopie.image.width !== maat.x || kopie.image.height !== maat.y) { kopie?.dispose(); kopie = new T.FramebufferTexture(maat.x, maat.y); kopie.minFilter = kopie.magFilter = T.LinearFilter; randU.t.value = kopie; } r.copyFramebufferToTexture(kopie); };

  return {
    /** Tekent een andere scène in een druppel over het beeld dat net is gemaakt. x, y (linksonder) en z in schermpunten. */
    teken(r: T.WebGLRenderer, sc: T.Scene, cam: T.Camera, tijd: number, x: number, y: number, z: number) {
      kopieer(r); randU.maat.value.copy(maat); randU.tijd.value = tijd;
      const auto = r.autoClear, vlakken = r.clippingPlanes, was = r.getScissorTest(); r.getViewport(doos); r.clippingPlanes = []; r.setViewport(x, y, z, z); r.setScissor(x, y, z, z); r.setScissorTest(true);
      r.autoClear = true; r.render(sc, cam); r.autoClear = false; r.render(randSc, cam);
      r.autoClear = auto; r.clippingPlanes = vlakken; r.setScissorTest(was); r.setViewport(doos);
    },
    /** Maakt het beeld dat net is getekend zacht; hoeveel loopt van 0 tot 1. */
    vervaag(r: T.WebGLRenderer, hoeveel: number) {
      kopieer(r); const b = Math.max(1, maat.x >> 2), h = Math.max(1, maat.y >> 2), auto = r.autoClear, vlakken = r.clippingPlanes; for (const d of doek) if (d.width !== b || d.height !== h) d.setSize(b, h); r.clippingPlanes = []; r.autoClear = false; vaagU.a.value = 1;
      const veeg = (bron: T.Texture, doel: T.WebGLRenderTarget | null, x: number, y: number) => { vaagU.t.value = bron; vaagU.stap.value.set(x / b, y / h); r.setRenderTarget(doel); r.render(vaagSc, vaagCam); };
      for (let n = 0; n < 2; n++) { const w = 0.35 + 0.75 * hoeveel; veeg(n ? doek[1].texture : kopie!, doek[0], w, 0); veeg(doek[0].texture, doek[1], 0, w); }
      vaagU.a.value = Math.min(1, hoeveel * 2.2); veeg(doek[1].texture, null, 0, 0); r.autoClear = auto; r.clippingPlanes = vlakken;
    },
    weg() { for (const d of doek) d.dispose(); vaagM.dispose(); kopie?.dispose(); randM.dispose(); randQ.geometry.dispose(); },
  };
}
