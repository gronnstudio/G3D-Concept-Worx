import * as T from "three";

/** Een kijkglas dat de tuin toont zoals een warmtecamera: steen warm, blad en water koel. Een verbeelding, geen meting. */
export function maakWarmte() {
  const sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const u = { t: { value: null as T.Texture | null }, m: { value: new T.Vector2(0.65, 0.5) }, r: { value: 0 }, asp: { value: 1 }, egel: { value: new T.Vector3(9, 9, 0) }, tijd: { value: 0 } };
  const mat = new T.ShaderMaterial({
    uniforms: u, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform sampler2D t;uniform vec2 m;uniform vec3 egel;uniform float r,asp,tijd;
      vec3 ijzer(float x){return x<.25?mix(vec3(.02,.01,.13),vec3(.30,.03,.52),x*4.):x<.5?mix(vec3(.30,.03,.52),vec3(.86,.13,.36),(x-.25)*4.):x<.75?mix(vec3(.86,.13,.36),vec3(1.,.56,.10),(x-.5)*4.):mix(vec3(1.,.56,.10),vec3(1.,.98,.80),(x-.75)*4.);}
      float warm(vec3 c){float l=dot(c,vec3(.3,.6,.1)),hi=max(c.r,max(c.g,c.b)),s=(hi-min(c.r,min(c.g,c.b)))/max(hi,.01);
        float groen=smoothstep(.05,.13,c.g-c.b)*smoothstep(-.055,.0,c.g-c.r),water=smoothstep(.0,.05,c.b-c.r)*(1.-smoothstep(.62,.76,l)),lucht=smoothstep(.72,.82,l)*smoothstep(.22,.10,s);
        float w=.50+l*.72;w=mix(w,.15+l*.30,groen);w=mix(w,.04+l*.16,water);return mix(w,.33+.05*sin(v.y*5.+tijd*.2),lucht);}
      void main(){vec2 d=(v-m)*vec2(asp,1.);float a=length(d);if(a>r+.004)discard;
        vec2 e=vec2(.0016/asp,.0016);float w=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)w+=warm(texture2D(t,v+vec2(i,j)*e*1.6).rgb);w/=9.;
        vec2 g=(v-egel.xy)*vec2(asp,1.);w=mix(w,1.,exp(-dot(g,g)/(egel.z*egel.z+1e-5))*step(.001,egel.z));
        vec3 c=ijzer(clamp(w,0.,1.));c*=.95+.05*sin(gl_FragCoord.y*1.6);
        float rand=smoothstep(r-.005,r-.002,a),kr=step(abs(d.x),.0011)*step(abs(d.y),.018)+step(abs(d.y),.0011)*step(abs(d.x),.018);
        c=mix(c,vec3(1.,.97,.9),clamp(rand+kr*.8,0.,1.));gl_FragColor=vec4(c,smoothstep(r+.004,r+.001,a));}`,
  });
  const vlak = new T.Mesh(new T.PlaneGeometry(2, 2), mat); vlak.frustumCulled = false; sc.add(vlak);
  let kopie: T.FramebufferTexture | null = null; const maat = new T.Vector2();
  return {
    /** Tekent het glas over het beeld dat net is gemaakt. */
    teken(r: T.WebGLRenderer, straal: number, x: number, y: number, egel: T.Vector3 | null, tijd: number, aspect: number) {
      r.getDrawingBufferSize(maat);
      if (!kopie || kopie.image.width !== maat.x || kopie.image.height !== maat.y) { kopie?.dispose(); kopie = new T.FramebufferTexture(maat.x, maat.y); kopie.minFilter = kopie.magFilter = T.LinearFilter; u.t.value = kopie; }
      r.copyFramebufferToTexture(kopie);
      u.m.value.set(x, y); u.r.value = straal; u.asp.value = aspect; u.tijd.value = tijd; if (egel) u.egel.value.copy(egel); else u.egel.value.z = 0;
      const was = r.autoClear; r.autoClear = false; r.render(sc, cam); r.autoClear = was;
    },
    weg() { kopie?.dispose(); mat.dispose(); vlak.geometry.dispose(); },
  };
}
