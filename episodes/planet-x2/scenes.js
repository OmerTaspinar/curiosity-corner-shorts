import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, stars, planet, glowMat, fresnelMat } from '/engine/props.js';
import { glowSprite, hud, orbit } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.px2 = {
    build(sc) {
      const g = new THREE.Group(); g.add(stars(1600, 80));
      const sun = glowSprite('#fff0c0', 1.6, 1.6, 2.5); g.add(sun);
      const inner = [1.2, 1.8, 2.6, 3.2].map((r, i) => { const o = orbit(r, r, i === 3 ? '#62f0ff' : '#4a5a7a', 0.015, 1); g.add(o); return o; });
      const tnos = [0, 1, 2, 3, 4, 5].map(i => { const a = 9 + i * 1.5, b = 4 + i * 0.4; const o = orbit(a, b, '#ffd84d', 0.02, 1.1, a - 4); o.rotation.set(0.35 + i * 0.05, 0.4 + i * 0.12, 0.1); g.add(o); return o; });
      const tb = tnos.map(o => { const m = planet({ r: 0.18, type: 'moon', colA: '#cfd8e8', colB: '#6a7488', seed: 3 }); g.add(m); return m; });
      const x2 = planet({ r: 0.9, type: 'moon', colA: '#3a4a6a', colB: '#141a2a', seed: 9 }); g.add(x2); const rim = new THREE.Mesh(new THREE.SphereGeometry(0.93, 48, 24), fresnelMat({ color: '#7aa8ff', body: 0.0, rim: 1.2, additive: true })); g.add(rim);
      const x2orb = orbit(16, 12, '#ff6fa8', 0.03, 1.4, -6); x2orb.rotation.set(0.15, 0, 0); g.add(x2orb);
      const ring = hud({ r: 1.6, color: '#ff6fa8' }); g.add(ring);
      const pulls = [0, 1, 2, 3, 4, 5].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1, 6), glowMat('#ff6fa8', 1.8, { blending: THREE.AdditiveBlending, depthWrite: false })); g.add(m); return m; });
      const ov = new THREE.Group(); stage.overlay.add(ov); const lN = new Label(ov, 'NEPTUNE', { size: 36 }), lX = new Label(ov, 'PLANET X2', { size: 52, accent: true }), lY = new Label(ov, '4.5 BILLION YEARS', { size: 44 });
      g.userData = { sun, inner, tnos, tb, x2, rim, x2orb, ring, pulls, ov, lN, lX, lY }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; [u.x2, u.rim, u.x2orb, u.ring].forEach(o => o.visible = false); u.pulls.forEach(p => p.visible = false); [u.lN, u.lX, u.lY].forEach(l => l.update(stage, V(), 0));
      const xp = V(Math.cos(t * 0.03 + 2) * 16 - 6, 0, Math.sin(t * 0.03 + 2) * 12).applyEuler(u.x2orb.rotation); u.x2.material.uniforms.uT.value = t;
      u.tb.forEach((m, i) => { const o = u.tnos[i]; m.position.copy(o.userData.curve.getPointAt((t * 0.02 + i * 0.17) % 1).applyEuler(o.rotation)); });
      const showX = (a) => { u.x2.visible = u.rim.visible = a > 0.01; u.x2.position.copy(xp); u.rim.position.copy(xp); u.x2.scale.setScalar(a); u.rim.scale.setScalar(a); };
      if (mode === 'hero') { showX(1); u.ring.visible = true; u.ring.position.copy(xp); u.ring.lookAt(stage.camera.position); u.ring.update(t, clamp((lt - 0.4) / 0.4)); look(xp.clone().add(V(1.5, 1, lerp(7, 5, lt / dur))), xp.clone().add(V(0, 0.4, 0))); }
      else if (mode === 'orbits' || mode === 'pull') { u.lN.update(stage, V(3.2, 0, 0), clamp((lt - 0.3) / 0.3), 0, 30);
        if (mode === 'pull') u.tb.forEach((m, i) => { const p = u.pulls[i]; p.visible = true; const d = m.position.clone().normalize().multiplyScalar(-3); p.position.copy(m.position).add(d.clone().multiplyScalar(0.5)); p.scale.y = 3; p.quaternion.setFromUnitVectors(V(0, 1, 0), d.clone().normalize()); p.material.opacity = 0.4 + 0.3 * Math.sin(t * 6 + i); });
        look(V(0, 26, 22), V(2, 0, 0)); }
      else if (mode === 'sim') { const k = ease.inOutSine(lt / dur); u.tnos.forEach((o, i) => o.rotation.y = 0.4 + i * 0.12 + lt * 0.4); u.lY.update(stage, V(0, 4, 0), clamp((lt - 0.3) / 0.3), 0, 60); look(V(Math.sin(lt * 0.5) * 30, 18, Math.cos(lt * 0.5) * 30), V(0, 0, 0)); }
      else if (mode === 'reveal') { u.x2orb.visible = true; u.x2orb.material.uniforms.uP.value = ease.inOutCubic(remap(lt, 0.2, 1.4)); showX(ease.outBack(clamp((lt - 1.0) / 0.4))); u.lX.update(stage, xp, clamp((lt - 1.2) / 0.3), 0, 90); look(V(0, 30, 26), V(-2, 0, 0)); }
      else if (mode === 'dark') { showX(1); u.rim.material.uniforms.uOp.value = 0.15 + 0.1 * Math.sin(t); look(xp.clone().add(V(-2, 0.5, 6)), xp); }
      else if (mode === 'outro') { showX(1); u.x2orb.visible = true; u.rim.material.uniforms.uOp.value = 1; const k = ease.inOutSine(lt / dur); look(V(lerp(8, 0, k), lerp(10, 34, k), lerp(20, 30, k)), V(-2, 0, 0)); }
    },
  };
  return S;
}
