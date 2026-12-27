import * as T from "three";

/**
 * Van kale grond naar tuin, op de 3D-schijf zelf. `front` is hoe ver de tuin vanuit de vijver is teruggegroeid: -0,35 is overal kale grond, 1,95 is alles vol.
 * Wat nog niet aan de beurt is, zakt plat tot op de grond en krijgt de kleur van droge aarde; de muur blijft staan. Alles in de maten van de scène (schijf met straal 1).
 */
export const VOL = 1.95, front = { value: VOL };
const GLSL = `uniform float front;uniform mat4 nT;
float kf(vec2 q){float d=length(q-vec2(.3,.45))+.06*sin(q.x*9.+q.y*5.)+.045*sin(q.y*17.-q.x*11.);return smoothstep(0.,.27,front-d);}
float kmuur(vec2 q){vec2 r=q-vec2(-.163,.1465);float l=dot(r,vec2(-.8672,.4979)),o=abs(r.x*.4979+r.y*.8672);return (1.-smoothstep(.066,.086,o))*max(smoothstep(-.05,.0,l),smoothstep(-.36,-.42,l));}
float kbult(vec2 q){return .006*sin(q.x*23.+q.y*11.)+.005*sin(q.y*31.-q.x*19.)+.003*sin(q.x*67.+q.y*53.);}\n`;
const MODEL = "vec3 kp=(nT*vec4(transformed,1.)).xyz;float ks=kf(kp.xz),km=kmuur(kp.xz),kg=mix(-.022+kbult(kp.xz),.15,km),ky=kp.y;if(ky>kg)transformed+=(inverse(mat3(nT))*vec3(0.,1.,0.))*(kg-ky)*(1.-ks);\n";
const PLANT = "\n#ifdef USE_INSTANCING\n{vec3 ip=(nT*vec4(instanceMatrix[3].xyz,1.)).xyz;float ks=kf(ip.xz);transformed*=ks;transformed+=inverse(mat3(instanceMatrix))*(inverse(mat3(nT))*vec3(0.,(-.03-ip.y)*(1.-ks)*step(-.03,ip.y),0.));}\n#endif\n";
const AARDE = `vec3 aarde(vec3 q){float a=ruis(q*9.),b=ruis(q*34.),c=ruis(q*vec3(15.,1.,15.)+7.);vec3 k=mix(vec3(.085,.05,.029),vec3(.185,.118,.07),a*.55+b*.45);return k*(1.-.55*smoothstep(.02,.0,abs(c-.5))*smoothstep(.4,.6,a));}\n`;

const diepte = (nT: T.Matrix4, stuk: string) => { const m = new T.MeshDepthMaterial(); m.onBeforeCompile = (h) => { h.uniforms.front = front; h.uniforms.nT = { value: nT }; h.vertexShader = GLSL + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n" + stuk); }; m.customProgramCacheKey = () => `kaal${stuk.length}`; return m; };
/** Het model van de tuin. `ruis` is de ruisfunctie uit scene.ts; roep dit aan nadat het eigen materiaal zijn onBeforeCompile heeft. */
export function kaalModel(o: T.Mesh, naar: T.Matrix4, ruis: string) {
  const m = o.material as T.MeshStandardMaterial, was = m.onBeforeCompile, nT = naar.clone();
  m.onBeforeCompile = (h, r) => {
    was.call(m, h, r); h.uniforms.front = front; h.uniforms.nT = { value: nT };
    h.vertexShader = GLSL + "varying vec4 vK;varying vec3 vKp;\n" + h.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n${MODEL}vK=vec4(ks,km,ky,1.);vKp=vec3(kp.x,min(kp.y,kg),kp.z);`);
    h.fragmentShader = "varying vec4 vK;varying vec3 vKp;\n" + ruis + AARDE + h.fragmentShader
      .replace("#include <roughnessmap_fragment>", `float kb=(1.-vK.x)*smoothstep(-.115,-.07,vK.z);vec3 kk=aarde(vKp);float kl=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(diffuseColor.rgb,mix(kk,mix(diffuseColor.rgb,vec3(.40,.35,.29)*(.3+kl*1.15),.7),vK.y),kb);nat*=1.-kb;\n#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,kb);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n{float e=.012;float h0=ruis(vKp*26.),hx=ruis((vKp+vec3(e,0.,0.))*26.),hz=ruis((vKp+vec3(0.,0.,e))*26.);vec3 kn=normalize(vec3((h0-hx)*.9,1.,(h0-hz)*.9));normal=normalize(mix(normal,normalize((viewMatrix*vec4(kn,0.)).xyz),kb*(1.-vK.y)*step(-.06,vK.z)));}`);
  };
  o.customDepthMaterial = diepte(nT, MODEL); return o.customDepthMaterial;
}
/** Losse planten en blaadjes: groeien uit de grond omhoog zodra ze aan de beurt zijn. */
export function kaalPlanten(groep: T.Object3D, naar: T.Matrix4) {
  const nT = naar.clone(), d = diepte(nT, PLANT), gehad = new Set<T.Material>();
  groep.traverse((q) => {
    const o = q as T.InstancedMesh; if (!o.isInstancedMesh) return; o.customDepthMaterial = d; const m = o.material as T.Material; if (gehad.has(m)) return; gehad.add(m); const was = m.onBeforeCompile;
    m.onBeforeCompile = (h, r) => { was.call(m, h, r); h.uniforms.front = front; h.uniforms.nT = { value: nT }; h.vertexShader = GLSL + h.vertexShader.replace("#include <project_vertex>", PLANT + "#include <project_vertex>"); };
  });
  return d;
}
const zacht = (v: number) => { const t = Math.min(1, Math.max(0, v)); return t * t * (3 - 2 * t); };
/** Het verloop: vol, terug naar kaal, water, rand, lagen en weer vol. */
const LOOP: [number, number][] = [[0.2, VOL], [0.36, -0.35], [0.44, -0.35], [0.55, 0.52], [0.6, 0.52], [0.68, 0.86], [0.73, 0.86], [0.81, 1.25], [0.86, 1.25], [0.96, VOL]];
export const frontBij = (v: number) => { if (v <= LOOP[0][0]) return VOL; for (let i = 1; i < LOOP.length; i++) if (v < LOOP[i][0]) { const [a, p] = LOOP[i - 1], [b, q] = LOOP[i]; return p + (q - p) * zacht((v - a) / (b - a)); } return VOL; };
