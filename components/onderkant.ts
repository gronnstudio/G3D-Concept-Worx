import * as T from "three";

/** De onderkant van de schijf: een ronde plaat van geschuurde steen waar je bericht in gebeiteld wordt. */
export function maakOnderkant(licht: boolean, ruis: string) {
  const N = licht ? 1024 : 1536, c = document.createElement("canvas"); c.width = c.height = N; const d = c.getContext("2d")!, t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.anisotropy = 4;
  const u = { t: { value: t }, in_: { value: 0 } };
  const m = new T.MeshStandardMaterial({ color: "#8d8069", roughness: 0.88 }); m.defines = { ...m.defines, USE_UV: "" };
  m.onBeforeCompile = (h) => {
    Object.assign(h.uniforms, u);
    h.vertexShader = "varying vec3 tX,tY;\n" + h.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\ntX=normalize(normalMatrix*vec3(1.,0.,0.));tY=normalize(normalMatrix*vec3(0.,1.,0.));");
    h.fragmentShader = `varying vec3 tX,tY;uniform sampler2D t;uniform float in_;${ruis}
      float gleuf(vec2 q){return texture2D(t,q).r*step(q.x+(ruis(vec3(q*30.,2.))-.5)*.1,in_*1.2);}\n` + h.fragmentShader
      .replace("#include <map_fragment>", `vec2 q=vUv;float e=.0028,g0=gleuf(q),gx=0.,gy=0.,vol=g0;
        for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 o=vec2(cos(a),sin(a));float w=gleuf(q+o*e);gx+=w*o.x;gy+=w*o.y;vol+=w;}vol/=9.;
        float r=length(q-.5)*2.,ring=smoothstep(.012,0.,abs(r-.925));
        float vlek=ruis(vec3(q*7.,1.))*.5+ruis(vec3(q*21.,4.))*.3+ruis(vec3(q*140.,9.))*.2,ader=smoothstep(.035,0.,abs(ruis(vec3(q*3.2+vlek*.5,7.))-.5));
        diffuseColor.rgb*=.74+.42*vlek;diffuseColor.rgb*=1.-.12*ader;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.075,.04),smoothstep(.9,1.02,r+(vlek-.5)*.16));
        diffuseColor.rgb*=1.-.45*ring;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.105,.002),smoothstep(.45,1.,vol));diffuseColor.rgb*=1.-.55*smoothstep(.05,.45,vol)*smoothstep(1.,.6,vol);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        {float k=ruis(vec3(q*90.,3.))-.5,l=ruis(vec3(q*90.+17.,3.))-.5;normal=normalize(normal+tX*(gx*.6+k*.16)+tY*(gy*.6+l*.16));}`);
  };
  const g = new T.CircleGeometry(1, 96).rotateX(Math.PI / 2), vlak = new T.Mesh(g, m), groep = new T.Group(); groep.add(vlak); groep.visible = false;
  const rg = new T.CylinderGeometry(1, 1.0, 0.05, 96, 1, true).translate(0, 0.025, 0), rm = new T.MeshStandardMaterial({ color: "#8f816c", roughness: 0.95 }); groep.add(new T.Mesh(rg, rm));
  const FONT = '"Syne Variable",sans-serif'; let nu = "";
  const zet = (tekst: string) => {
    d.fillStyle = "#000"; d.fillRect(0, 0, N, N); d.fillStyle = "#fff"; d.textAlign = "center"; d.textBaseline = "middle";
    const woorden = tekst.trim().split(/\s+/).filter(Boolean); if (woorden.length) for (let f = N * 0.2; f > N * 0.03; f *= 0.94) {
      d.font = `700 ${f}px ${FONT}`; const h = f * 1.04, R = N * 0.415; let best: string[] | null = null;
      for (let n = 1; n <= 6 && !best; n++) { // past de tekst in n regels binnen de cirkel?
        const l: string[] = []; let i = 0; for (let k = 0; k < n; k++) { const y = (Math.abs(k - (n - 1) / 2) + 0.42) * h; if (y >= R) break; const ruim = 2 * Math.sqrt(R * R - y * y); let r = ""; while (i < woorden.length && d.measureText(r ? `${r} ${woorden[i]}` : woorden[i]).width <= ruim) r = r ? `${r} ${woorden[i++]}` : woorden[i++]; l.push(r); }
        if (i === woorden.length && l.length === n && l.every(Boolean)) best = l;
      }
      if (best) { best.forEach((r, k) => d.fillText(r, N / 2, N / 2 + (k - (best!.length - 1) / 2) * h)); break; }
    }
    t.needsUpdate = true;
  };
  return {
    groep, u,
    schrijf(tekst: string) { if (tekst === nu) return; nu = tekst; void document.fonts.load(`700 100px ${FONT}`, tekst || "a").then(() => { if (nu === tekst) zet(tekst); }); },
    /** straal en hoogte van de onderkant van het model */
    pas(r: number, y: number) { groep.scale.set(r, 1, r); groep.position.y = y; },
    weg() { t.dispose(); m.dispose(); g.dispose(); rg.dispose(); rm.dispose(); },
  };
}
