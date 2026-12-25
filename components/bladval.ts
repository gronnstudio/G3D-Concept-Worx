import * as T from "three";

/** Vallend blad aan het slot. Het blijft liggen, tot de bezoeker er met zijn hand langs gaat. Hangt vlak voor de camera. */
export function maakBladval(rnd: () => number, licht: boolean) {
  const n = licht ? 46 : 90, g = new T.PlaneGeometry(1, 0.6, 8, 4), p = g.attributes.position, AF = 2.1; for (let i = 0; i < p.count; i++) p.setZ(i, 0.35 * p.getX(i) ** 2 + 0.5 * p.getY(i) ** 2); g.computeVertexNormals();
  const m = new T.MeshStandardMaterial({ roughness: 0.7, side: T.DoubleSide, envMapIntensity: 1.1 });
  m.onBeforeCompile = (s) => { s.vertexShader = "varying vec2 vB;\n" + s.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvB=uv;");
    s.fragmentShader = "varying vec2 vB;\n" + s.fragmentShader.replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nfloat dw=abs(vB.y-.5)*2.,omt=pow(max(0.,sin(3.1416*pow(vB.x,.82))),.75)*(1.-.07*abs(sin(vB.x*42.)));if(dw>max(omt,.05*step(vB.x,.12)))discard;float nerf=min(1.,min(smoothstep(0.,.08,dw),smoothstep(0.,.16,abs(fract(vB.x*7.-dw*1.5)-.5))));").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb*=mix(1.35,.9,nerf);"); };
  const q = new T.InstancedMesh(g, m, n), dm = new T.Object3D(), k = new T.Color(), KL = ["#c9702a", "#a8481c", "#d9992f", "#7d4a26", "#b85a1e", "#93702c"]; q.frustumCulled = false; q.visible = false;
  const l = Array.from({ length: n }, (_, i) => { q.setColorAt(i, k.set(KL[i % 6])); return { x: (rnd() - 0.5) * 2, y: 1 + rnd() * 2.4, z: rnd() * 0.35, vx: 0, vy: 0, a: rnd() * 6, b: rnd() * 6, wa: (rnd() - 0.5) * 3, wb: (rnd() - 0.5) * 3, s: 0.05 + rnd() * 0.045, f: rnd() * 6, ligt: 0, bodem: Math.pow(rnd(), 1.6) * 0.2 }; });
  let ox = 0, oy = 0, t = 0;
  return {
    mesh: q,
    stap(aan: boolean, dt: number, mx: number, my: number, tan: number, asp: number) {
      q.visible = aan; if (!aan) { for (const b of l) if (b.y < 1) { b.y = 1.1 + rnd() * 2.4; b.ligt = 0; b.vx = b.vy = 0; } ox = mx; oy = my; return; }
      t += dt; const hh = tan * AF, hb = hh * asp, sx = ((mx - ox) * hb) / Math.max(dt, 0.008), sy = ((my - oy) * hh) / Math.max(dt, 0.008), snel = Math.min(1, Math.hypot(sx, sy) / 2.5); ox = mx; oy = my;
      l.forEach((b, i) => {
        const X = b.x * hb, Y = b.y * hh, dx = X - mx * hb, dy = Y - my * hh, d = Math.hypot(dx, dy), duw = Math.exp(-(d * d) / (hh * hh * 0.07)) * snel;
        if (duw > 0.03) { b.vx += (sx * 0.05 + (dx / Math.max(d, 0.02)) * 0.5) * duw; b.vy += (Math.abs(sy) * 0.04 + 0.55 + (dy / Math.max(d, 0.02)) * 0.3) * duw; b.ligt = 0; b.wa += (rnd() - 0.5) * 9 * duw; b.wb += (rnd() - 0.5) * 9 * duw; }
        const grond = -hh * (0.97 - b.bodem);
        if (b.ligt <= 0 || Y > grond + 0.004) { b.vy += (-0.32 - b.vy) * (1 - Math.exp(-dt * 1.5)); b.vx += (Math.sin(t * 1.3 + b.f) * 0.16 - b.vx) * (1 - Math.exp(-dt * 1.3)); let y = Y + b.vy * dt; if (y <= grond && b.vy < 0) { y = grond; b.vx = b.vy = 0; b.ligt = dt; } b.x = (X + b.vx * dt) / hb; b.y = y / hh; b.a += b.wa * dt; b.b += b.wb * dt; b.wa *= Math.exp(-dt * 0.25); b.wb *= Math.exp(-dt * 0.25); if (Math.abs(b.x) > 1.15) b.x = -Math.sign(b.x) * 1.1; }
        else { b.ligt += dt; if (b.ligt > 9 && rnd() < dt * 0.05) { b.y = 1.15; b.x = (rnd() - 0.5) * 2; b.ligt = 0; b.wa = (rnd() - 0.5) * 3; b.wb = (rnd() - 0.5) * 3; } } // zo blijft er af en toe een nieuw blad komen
        const r = b.ligt > 0 ? 1 : 0; dm.position.set(b.x * hb, b.y * hh, -AF - b.z); dm.rotation.set(r ? -0.9 + Math.sin(b.f) * 0.3 : b.a + t * 0.6, r ? Math.sin(b.f * 3) * 0.4 : b.b, b.f + (r ? 0 : Math.sin(t + b.f) * 0.5)); dm.scale.setScalar(b.s * hh * 2.2); dm.updateMatrix(); q.setMatrixAt(i, dm.matrix);
      });
      q.instanceMatrix.needsUpdate = true;
    },
    weg() { g.dispose(); m.dispose(); q.dispose(); },
  };
}
