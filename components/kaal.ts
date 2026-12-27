import * as T from "three";

/**
 * Kaal, half en vol: drie standen van dezelfde 3D-schijf. `groei.x` is de kant van de vijver, `groei.y` de kant achter de muur (0 kaal, 1 vol).
 * Wat nog niet mag groeien zakt plat op de grond en krijgt de kleur van aarde. De muur zelf blijft altijd zoals hij is.
 * Maten zijn die van de scène (schijf met straal 1), nagemeten in het model: `l` loopt langs de muur, `o` staat er dwars op. De twee muurstukken liggen niet op één lijn en zijn 0,055 hoog.
 */
export const groei = { value: new T.Vector2(1, 1) };
const GLSL = `uniform vec2 groei;uniform mat4 nT;
vec2 klo(vec2 q){vec2 r=q-vec2(-.163,.1465);return vec2(dot(r,vec2(-.8672,.4979)),dot(r,vec2(.4979,.8672)));}
float kmuur(vec2 q){vec2 k=klo(q);return max(smoothstep(-.03,-.015,k.x)*smoothstep(-.078,-.066,k.y)*smoothstep(.134,.122,k.y),smoothstep(-.4,-.415,k.x)*smoothstep(-.203,-.191,k.y)*smoothstep(-.022,-.034,k.y));}
float kkant(vec3 p){if(p.y>.13)return step(distance(p.xz,vec2(-.25,.64)),min(distance(p.xz,vec2(-.74,-.15)),distance(p.xz,vec2(-.48,-.36))));vec2 k=klo(p.xz);return smoothstep(-.02,.02,k.y-mix(-.11,.025,smoothstep(-.42,.0,k.x))+.018*sin(k.x*40.)*step(-.42,k.x)*step(k.x,.0));}
float kgroei(vec3 p){return mix(groei.y,groei.x,kkant(p));}
float kbult(vec2 q){return .005*sin(q.x*23.+q.y*11.)+.004*sin(q.y*31.-q.x*19.)+.002*sin(q.x*67.+q.y*53.);}\n`;
const MODEL = `vec3 kp=(nT*vec4(transformed,1.)).xyz,ko=kp;float ks=kgroei(kp),km=kmuur(kp.xz),kg=-.02+kbult(kp.xz);
if(kp.y>mix(kg,.062,km)){vec3 kd=kp;float kr=length(kp.xz);if(kp.y>.07)kd.xz*=min(1.,.94/max(kr,.01));kd.y=kg;transformed+=inverse(mat3(nT))*((kd-kp)*(1.-ks));}\n`;
const PLANT = "\n#ifdef USE_INSTANCING\n{vec3 ip=(nT*vec4(instanceMatrix[3].xyz,1.)).xyz;float ks=kgroei(ip);transformed*=ks;transformed+=inverse(mat3(instanceMatrix))*(inverse(mat3(nT))*vec3(0.,(-.03-ip.y)*(1.-ks)*step(-.03,ip.y),0.));}\n#endif\n";
const AARDE = `vec3 aarde(vec3 q){float a=ruis(q*9.),b=ruis(q*34.),c=ruis(q*90.);float d=ruis(q*210.);vec3 k=mix(vec3(.07,.041,.024),vec3(.17,.108,.066),a*.28+b*.24+c*.26+d*.22);return mix(k,vec3(.27,.225,.175)*(.7+.5*d),smoothstep(.88,.93,ruis(q*61.+3.))*.35);}
vec3 kbol(vec3 q){float e=.012,h0=ruis(q*26.);return normalize(vec3((h0-ruis((q+vec3(e,0.,0.))*26.))*.8,1.,(h0-ruis((q+vec3(0.,0.,e))*26.))*.8));}\n`;

const diepte = (nT: T.Matrix4, stuk: string, naam: string) => { const m = new T.MeshDepthMaterial(); m.onBeforeCompile = (h) => { h.uniforms.groei = groei; h.uniforms.nT = { value: nT }; h.vertexShader = GLSL + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + stuk); }; m.customProgramCacheKey = () => `kaal-${naam}`; return m; };
/** Het model van de tuin. `ruis` is de ruisfunctie uit scene.ts; roep dit aan nadat het eigen materiaal zijn onBeforeCompile heeft. */
export function kaalModel(o: T.Mesh, naar: T.Matrix4, ruis: string) {
  const m = o.material as T.MeshStandardMaterial, was = m.onBeforeCompile, nT = naar.clone();
  m.onBeforeCompile = (h, r) => {
    was.call(m, h, r); h.uniforms.groei = groei; h.uniforms.nT = { value: nT };
    h.vertexShader = GLSL + "varying vec3 vKo,vKp;varying float vKs;\n" + h.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n${MODEL}vKo=ko;vKs=ks;vKp=(nT*vec4(transformed,1.)).xyz;`);
    h.fragmentShader = "varying vec3 vKo,vKp;varying float vKs;\n" + GLSL + ruis + AARDE + h.fragmentShader
      .replace("#include <roughnessmap_fragment>", `float kw=kmuur(vKo.xz)*max(smoothstep(.042,.048,vKp.y+.004*(ruis(vKp*40.)-.5)),smoothstep(.955,.985,length(vKo.xz)));float kb=(1.-vKs)*(1.-kw)*smoothstep(-.1,-.065,vKo.y);diffuseColor.rgb=mix(diffuseColor.rgb,aarde(vKp),kb);nat*=1.-kb;\n#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,kb);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\nnormal=normalize(mix(normal,normalize((viewMatrix*vec4(kbol(vKp),0.)).xyz),kb*step(-.06,vKo.y)));`);
  };
  o.customDepthMaterial = diepte(nT, MODEL, "model"); return o.customDepthMaterial;
}
/** Losse planten en blaadjes: groeien uit de grond omhoog zodra hun kant aan de beurt is. */
export function kaalPlanten(groep: T.Object3D, naar: T.Matrix4) {
  const nT = naar.clone(), d = diepte(nT, PLANT, "plant"), gehad = new Set<T.Material>();
  groep.traverse((q) => {
    const o = q as T.InstancedMesh; if (!o.isInstancedMesh) return; o.customDepthMaterial = d; const m = o.material as T.Material; if (gehad.has(m)) return; gehad.add(m); const was = m.onBeforeCompile;
    m.onBeforeCompile = (h, r) => { was.call(m, h, r); h.uniforms.groei = groei; h.uniforms.nT = { value: nT }; h.vertexShader = GLSL + h.vertexShader.replace("#include <project_vertex>", PLANT + "#include <project_vertex>"); };
  });
  return d;
}
/** Het aangevulde water aan de rand: zonder vijver is dat gewoon grond, met dezelfde lagen als de rest van de schijf. */
export function kaalWater(vlak: T.MeshStandardMaterial, zij: T.MeshStandardMaterial, ruis: string) {
  for (const [m, isZij] of [[vlak, false], [zij, true]] as const) {
    const was = m.onBeforeCompile;
    m.onBeforeCompile = (h, r) => {
      was.call(m, h, r); h.uniforms.groei = groei;
      h.vertexShader = "uniform vec2 groei;varying vec3 vKp;\n" + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntransformed.y+=.024*(1.-groei.x)*step(-.055,position.y);vKp=transformed;");
      h.fragmentShader = "uniform vec2 groei;varying vec3 vKp;\n" + ruis + AARDE + h.fragmentShader
        .replace("#include <roughnessmap_fragment>", `float ka=smoothstep(.15,.75,groei.x);${isZij ? "float kl=vKp.y+.022*ruis(vKp*14.);vec3 kk=mix(vec3(.115,.09,.07)*(.6+.8*ruis(vKp*vec3(30.,60.,30.))),mix(vec3(.12,.07,.04),aarde(vKp)*.55,smoothstep(-.075,-.05,kl)),smoothstep(-.135,-.115,kl));kk*=.8+.35*sin(vKp.y*150.+7.*ruis(vKp*9.));kk=mix(kk,vec3(.15,.125,.1)*(.5+ruis(vKp*vec3(38.,70.,38.))),smoothstep(-.105,-.14,vKp.y)*.7);diffuseColor=mix(vec4(kk,1.),diffuseColor,ka);" : "diffuseColor.rgb=mix(aarde(vKp),diffuseColor.rgb,ka);nat=ka;"}\n#include <roughnessmap_fragment>\nroughnessFactor=mix(.95,roughnessFactor,ka);`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${isZij ? "" : "normal=normalize(mix(normalize((viewMatrix*vec4(kbol(vKp),0.)).xyz),normal,ka));"}`);
    };
  }
}
const zacht = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
/** Het verloop in de scroll: vol, kaal, half, vol. */
export const zetGroei = (v: number) => { const weg = 1 - zacht((v - 0.06) / 0.14); groei.value.set(Math.max(weg, zacht((v - 0.4) / 0.16)), Math.max(weg, zacht((v - 0.7) / 0.16))); };
