import * as T from "three";

/** De onderkant van de schijf: een ronde plaat van geschuurde steen met het woordmerk erin gebeiteld. Het merk komt ongewijzigd uit public/brand. */
export function maakOnderkant(licht: boolean, ruis: string) {
  const B = licht ? 1024 : 2048, H = Math.round((B * 167) / 784), RAND = Math.round(B * 0.02), c = document.createElement("canvas"); c.width = B + RAND * 2; c.height = H + RAND * 2; const t = new T.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = T.NoColorSpace;
  const merk = new Image(); merk.onload = () => { const d = c.getContext("2d")!; d.clearRect(0, 0, c.width, c.height); d.drawImage(merk, RAND, RAND, B, H); t.needsUpdate = true; }; merk.src = "/brand/woordmerk-primair-antraciet.svg";
  const BREED = 0.74, vak = new T.Vector2(BREED * (c.width / B), (BREED * c.height) / B), u = { t: { value: t }, vak: { value: vak } };
  const m = new T.MeshStandardMaterial({ color: "#8d8069", roughness: 0.88 }); m.defines = { ...m.defines, USE_UV: "" };
  m.onBeforeCompile = (h) => {
    Object.assign(h.uniforms, u);
    h.vertexShader = "varying vec3 tX,tY;\n" + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntX=normalize(normalMatrix*vec3(1.,0.,0.));tY=normalize(normalMatrix*vec3(0.,0.,1.));");
    h.fragmentShader = `varying vec3 tX,tY;uniform sampler2D t;uniform vec2 vak;${ruis}
      vec4 merk(vec2 q){vec2 k=(q-.5)/vak+.5;vec2 r=step(vec2(0.),k)*step(k,vec2(1.));return texture2D(t,clamp(k,0.,1.))*r.x*r.y;}\n` + h.fragmentShader
      .replace("#include <map_fragment>", `vec2 q=vUv;float e=.0026,gx=0.,gy=0.;vec4 m0=merk(q);float vol=m0.a;
        for(int i=0;i<12;i++){float a=float(i)*.5236;vec2 o=vec2(cos(a),sin(a));float w=merk(q+o*e).a+merk(q+o*e*.5).a;gx+=w*o.x*.4;gy+=w*o.y*.4;vol+=w;}vol/=25.;
        float r=length(q-.5)*2.,korrel=ruis(vec3(q*vec2(420.,380.),9.)),vlek=ruis(vec3(q*7.,1.))*.5+ruis(vec3(q*23.,4.))*.3+korrel*.2;
        diffuseColor.rgb*=.78+.38*vlek;diffuseColor.rgb*=1.-.16*smoothstep(.72,.95,ruis(vec3(q*95.,6.)));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.075,.04),smoothstep(.93,1.03,r+(ruis(vec3(q*26.,5.))-.5)*.09+(ruis(vec3(q*90.,2.))-.5)*.04));
        vec3 kl=m0.rgb;kl=kl*kl;diffuseColor.rgb=mix(diffuseColor.rgb,kl*(.86+.2*korrel),m0.a);diffuseColor.rgb*=1.-.5*smoothstep(.03,.4,vol)*smoothstep(1.,.55,vol);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {float k=ruis(vec3(q*150.,3.))-.5,l=ruis(vec3(q*150.+17.,3.))-.5;normal=normalize(normal+tX*(gx*.7+k*.2)+tY*(gy*.7+l*.2));}`);
  };
  const g = new T.CircleGeometry(1, 128).rotateX(Math.PI / 2), groep = new T.Group(); groep.add(new T.Mesh(g, m)); groep.visible = false;
  const rg = new T.CylinderGeometry(0.97, 1, 0.2, 128, 1, true).translate(0, 0.1, 0), rm = new T.MeshStandardMaterial({ color: "#4a3626", roughness: 0.98 }); const band = new T.Mesh(rg, rm); groep.add(band);
  return {
    groep,
    /** Straal en hoogte van de onderkant van het model. */
    pas(r: number, y: number) { groep.scale.set(r, 1, r); groep.position.y = y; },
    /** `n`: hoe ver de onderkant naar je toe staat. Pas dan is de plaat er; de zijkant groeit mee, zodat je hem nooit onder de rechtopstaande tuin ziet. */
    kant(n: number) { const k = Math.min(1, Math.max(0, n / 0.4)); groep.visible = n > 0.01; band.scale.y = Math.max(0.001, k * k * (3 - 2 * k)); },
    weg() { t.dispose(); m.dispose(); g.dispose(); rg.dispose(); rm.dispose(); },
  };
}
