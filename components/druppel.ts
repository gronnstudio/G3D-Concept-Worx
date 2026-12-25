import * as T from "three";

/** Andere werelden in beeld: een druppel die groeit tot hij het scherm vult, of een venster in een paneel. */
export function maakDruppel() {
  const randSc = new T.Scene(), randU = { t: { value: null as T.Texture | null }, maat: { value: new T.Vector2(1, 1) }, tijd: { value: 0 }, hart: { value: new T.Vector2() }, R: { value: 1 } }, randM = new T.ShaderMaterial({ uniforms: randU, transparent: true, depthTest: false, depthWrite: false, vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `uniform sampler2D t;uniform vec2 maat,hart;uniform float tijd,R;void main(){vec2 q=(gl_FragCoord.xy-hart)/R;float a=atan(q.y,q.x),w=.92+.018*sin(a*3.+tijd*1.3)+.012*sin(a*5.-tijd*1.9)+.016*sin(a*2.-tijd*.8),d=length(q)/w,e=fwidth(d);
      vec2 s=gl_FragCoord.xy/maat;float buiten=smoothstep(1.-e,1.+e,d);
      vec3 breek=texture2D(t,clamp(s-q*.05*maat.y/maat,.001,.999)).rgb;float r=smoothstep(.86,1.,d);vec3 k=mix(breek,vec3(1.),smoothstep(.95,.99,d)*.7);
      vec3 b=texture2D(t,s).rgb*(1.-.2*exp(-max(d-1.,0.)*20.));gl_FragColor=mix(vec4(k,r*r*.85),vec4(b,1.),buiten);}` });
  const vlak = new T.Mesh(new T.PlaneGeometry(2, 2), randM); vlak.frustumCulled = false; randSc.add(vlak);
  let kopie: T.FramebufferTexture | null = null; const maat = new T.Vector2(), doos = new T.Vector4(), leeg = new T.Camera();
  /** Laat een vierkante scène (alles tussen -1 en 1) elk formaat vullen. */
  const pas = (cam: T.PerspectiveCamera, asp: number) => { cam.aspect = asp; cam.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(T.MathUtils.degToRad(21)) / Math.max(1, asp))); cam.updateProjectionMatrix(); };
  const inVak = (r: T.WebGLRenderer, x: number, y: number, b: number, h: number, doe: () => void) => {
    const auto = r.autoClear, vlakken = r.clippingPlanes, was = r.getScissorTest(); r.getViewport(doos); r.clippingPlanes = []; r.setViewport(x, y, b, h); r.setScissor(x, y, b, h); r.setScissorTest(true); r.autoClear = true;
    doe(); r.autoClear = auto; r.clippingPlanes = vlakken; r.setScissorTest(was); r.setViewport(doos);
  };
  return {
    pas,
    /** Druppel met hart (x, y, van linksonder) en straal R in schermpunten over het beeld dat er al staat. Vult hij alles, dan zonder rand. */
    vul(r: T.WebGLRenderer, sc: T.Scene, cam: T.Camera, tijd: number, x: number, y: number, R: number, B: number, H: number, vol: boolean) {
      if (!vol) { r.getDrawingBufferSize(maat); if (!kopie || kopie.image.width !== maat.x || kopie.image.height !== maat.y) { kopie?.dispose(); kopie = new T.FramebufferTexture(maat.x, maat.y); kopie.minFilter = kopie.magFilter = T.LinearFilter; randU.t.value = kopie; } r.copyFramebufferToTexture(kopie); }
      inVak(r, 0, 0, B, H, () => { r.render(sc, cam); if (vol) return; const k = maat.x / B; randU.maat.value.copy(maat); randU.tijd.value = tijd; randU.hart.value.set(x * k, y * k); randU.R.value = R * k; r.autoClear = false; r.render(randSc, leeg); });
    },
    venster(r: T.WebGLRenderer, sc: T.Scene, cam: T.PerspectiveCamera, x: number, y: number, b: number, h: number) { pas(cam, b / h); inVak(r, x, y, b, h, () => r.render(sc, cam)); },
    weg() { kopie?.dispose(); randM.dispose(); vlak.geometry.dispose(); },
  };
}
