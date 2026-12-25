import * as T from "three";

/** Blad in de wind aan het slot: een eindeloze wervel om de tuin heen, erachter langs en ervoor langs. Een zwaai met de muis blaast het blad weg en geeft de wervel vaart in die richting; daarna vindt elk blad zijn baan terug. */
export function maakBladval(rnd: () => number, licht: boolean) {
  const n = licht ? 70 : 150, g = new T.PlaneGeometry(1, 0.6, 8, 4), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.35 * p.getX(i) ** 2 + 0.5 * p.getY(i) ** 2); g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ roughness: 0.7, side: T.DoubleSide, envMapIntensity: 1.1, transparent: true });
  m.onBeforeCompile = (s) => { s.vertexShader = "varying vec2 vB;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvB=uv;");
    s.fragmentShader = "varying vec2 vB;\n" + s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nfloat dw=abs(vB.y-.5)*2.,omt=max(pow(max(0.,sin(3.1416*pow(vB.x,.82))),.75)*(1.-.07*abs(sin(vB.x*42.))),.05*step(vB.x,.12)),zoom=max(fwidth(vB.y)*2.,.002),dek=smoothstep(zoom,-zoom,dw-omt);if(dek<.02)discard;float nerf=min(1.,min(smoothstep(0.,.08,dw),smoothstep(0.,.16,abs(fract(vB.x*7.-dw*1.5)-.5))));").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=mix(1.35,.9,nerf);diffuseColor.a*=dek;"); };
  const q = new T.InstancedMesh(g, m, n), dm = new T.Object3D(), k = new T.Color(), KL = ["#c9702a", "#a8481c", "#d9992f", "#7d4a26", "#b85a1e", "#93702c"]; q.frustumCulled = false; q.visible = false; q.renderOrder = 6;
  const l = Array.from({ length: n }, (_, i) => { q.setColorAt(i, k.set(KL[i % 6])); return { h: rnd() * 6.283, r: 1.12 + Math.pow(rnd(), 1.4) * 1.35, tempo: 0.65 + rnd() * 0.7, hoog: rnd() * 6.283, op: 0.16 + rnd() * 0.2, laag: -0.55 + rnd() * 0.25, top: 0.7 + rnd() * 1.0, o: new T.Vector3(), v: new T.Vector3(), a: rnd() * 6, b: rnd() * 6, wa: 0.8 + rnd() * 1.4, wb: 0.5 + rnd() * 1.1, wild: 0, s: 0.055 + rnd() * 0.05 }; });
  let ox = 0, oy = 0, t = 0, vaart = 0.32, aanwezig = 0; const w = new T.Vector3(), ndc = new T.Vector3(), re = new T.Vector3(), om = new T.Vector3(), diep = new T.Vector3();
  return {
    mesh: q,
    /** `hart`: het midden van de tuin. mx, my: de muis van -1 tot 1. */
    stap(aan: boolean, dt: number, mx: number, my: number, cam: T.PerspectiveCamera, hart: T.Vector3, stil: boolean) {
      aanwezig += ((aan ? 1 : 0) - aanwezig) * (1 - Math.exp(-dt * 2.2)); q.visible = aan || aanwezig > 0.02; const sx = Math.max(-8, Math.min(8, (mx - ox) / Math.max(dt, 0.008))), sy = Math.max(-8, Math.min(8, (my - oy) / Math.max(dt, 0.008))), snel = Math.min(1, Math.hypot(sx, sy) / 2.4); ox = mx; oy = my; if (!q.visible) return;
      if (stil) dt = 0; t += dt; vaart += ((vaart < 0 ? -0.32 : 0.32) - vaart) * (1 - Math.exp(-dt * 0.35)) + sx * dt * 0.55 * (aan ? 1 : 0); vaart = Math.max(-2.2, Math.min(2.2, vaart)); cam.matrixWorld.extractBasis(re, om, diep); const asp = cam.aspect;
      l.forEach((b, i) => {
        b.h += vaart * b.tempo * dt; b.hoog += b.op * (1 + Math.abs(vaart)) * dt; const golf = 0.5 + 0.5 * Math.sin(b.hoog), r = (b.r + Math.sin(t * 0.7 + b.a) * 0.08) * (0.86 + 0.14 * golf) + (1 - aanwezig) * 1.6;
        w.set(Math.sin(b.h) * r, b.laag + (b.top - b.laag) * golf + Math.sin(t * 1.7 + b.b) * 0.05, Math.cos(b.h) * r).add(hart).add(b.o); ndc.copy(w).project(cam); const dx = (ndc.x - mx) * asp, dy = ndc.y - my, d = Math.hypot(dx, dy), duw = Math.exp(-(d * d) / 0.1) * snel;
        if (duw > 0.02 && !stil) { b.v.addScaledVector(re, (sx * 0.09 + (dx / Math.max(d, 0.03)) * 0.35) * duw).addScaledVector(om, (sy * 0.09 + 0.18 + (dy / Math.max(d, 0.03)) * 0.25) * duw).addScaledVector(diep, (rnd() - 0.4) * 0.3 * duw); b.wild = Math.min(7, b.wild + 5 * duw); }
        b.v.addScaledVector(b.o, -2.1 * dt).multiplyScalar(Math.exp(-dt * 1.7)); b.o.addScaledVector(b.v, dt); b.wild *= Math.exp(-dt * 0.9); b.a += (b.wa + b.wild) * dt; b.b += (b.wb + b.wild * 0.7) * dt;
        dm.position.copy(w); dm.rotation.set(b.a, b.h + b.b, Math.sin(b.a * 0.7) * 0.8); dm.scale.setScalar(b.s * aanwezig * 1.5); dm.updateMatrix(); q.setMatrixAt(i, dm.matrix);
      });
      q.instanceMatrix.needsUpdate = true;
    },
    weg() { g.dispose(); m.dispose(); q.dispose(); },
  };
}
