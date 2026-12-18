import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, stars, planet, glowMat } from '/engine/props.js';
import { starBall, glowSprite, hud, orbit, galaxy } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const NAMES = ['PLUTO', 'CERES', 'ERIS', 'HAUMEA', 'MAKEMAKE', '2026 ED138'];
  const S = {};
  S.dwarf = {
    build(sc) {
      const g = new THREE.Group(); const st = stars(1500, 70); g.add(st);
      const mw = galaxy({ n: 14000, R: 14, inner: '#ffe8c8', outer: '#9fb8ff', thick: 0.05, twist: 1 }); mw.rotation.set(Math.PI / 2 - 0.15, 0, 0.3); mw.position.z = -20; g.add(mw);
      const dw = planet({ r: 0.9, type: 'moon', colA: '#c9a88a', colB: '#6a5444', seed: 11 }); g.add(dw);
      const sun = glowSprite('#fff0c0', 2.5, 1.5, 2.5); g.add(sun);
      const orbs = [1.6, 2.4, 3.6, 4.6, 6.4, 7.4].map((r, i) => { const o = orbit(r, r * 0.98, i === 5 ? '#ffd84d' : i === 4 ? '#9fe8ff' : '#5a6a8a', 0.02, 1.2); g.add(o); return o; });
      const lineup = NAMES.map((n, i) => { const p = planet({ r: [0.6, 0.25, 0.58, 0.42, 0.36, 0.45][i], type: 'moon', colA: ['#d8c8b0', '#9a948e', '#e8e8f0', '#d8d8d8', '#c9a080', '#c9a88a'][i], colB: '#6a6058', seed: i + 3 }); p.position.x = (i - 2.5) * 1.5; g.add(p); return p; });
      const ring = hud({ r: 1.3, color: '#ffd84d' }); g.add(ring);
      const track = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 8, 6), glowMat('#ffd84d', 2.2), 20); g.add(track);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lP = new Label(ov, 'PLUTO', { size: 38 }), lD = new Label(ov, '2026 ED138', { size: 48, accent: true }), lN = NAMES.map((n, i) => new Label(ov, n, { size: 30, accent: i === 5 }));
      g.userData = { st, mw, dw, sun, orbs, lineup, ring, track, ov, lP, lD, lN }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.orbs.forEach(o => o.visible = false); u.lineup.forEach(p => p.visible = false);
      [u.lP, u.lD, ...u.lN].forEach(l => l.update(stage, V(), 0)); u.st.visible = true; u.dw.material.uniforms.uT.value = t; u.dw.position.set(0, 0, 0); u.dw.rotation.y = t * 0.2; u.dw.scale.setScalar(1);
      const sys = (a = 1) => { u.sun.visible = true; u.orbs.forEach((o, i) => { o.visible = true; o.material.uniforms.uOp.value = a * (i >= 4 ? 1 : 0.5); }); };
      if (mode === 'hero') { u.dw.visible = true; u.mw.visible = true; u.ring.visible = true; u.ring.position.set(0, 0, 0.5); u.ring.update(t, clamp((lt - 0.5) / 0.4)); look(V(0, 0.3, lerp(10, 7, ease.outCubic(lt / dur))), V(0, 0.6, 0)); }
      else if (mode === 'detect' || mode === 'stars') { u.mw.visible = true; u.mw.setOpacity(mode === 'stars' ? 1.4 : 1); u.dw.visible = true; u.dw.scale.setScalar(0.06); u.dw.position.set(0.3 + lt * 0.05, 0.6, 0); u.ring.visible = mode === 'detect' && lt > 1.6; u.ring.position.copy(u.dw.position); u.ring.scale.setScalar(0.25); u.ring.update(t, clamp((lt - 1.6) / 0.3));
        look(V(0, 0.3, mode === 'stars' ? lerp(6, 4, lt / dur) : 6), V(0.2, 0.6, -5)); }
      else if (mode === 'size') { sys(); const a = t * 0.05; u.dw.visible = true; u.dw.scale.setScalar(0.25); u.dw.position.set(Math.cos(a) * 7.4, 0, Math.sin(a) * 7.4); u.lD.update(stage, u.dw.position, clamp((lt - 0.4) / 0.3), 0, 50);
        const pp = V(Math.cos(2) * 6.4, 0, Math.sin(2) * 6.4); u.lP.update(stage, pp, clamp((lt - 0.8) / 0.3), 0, 40); look(V(0, 16, 10), V(0, 0, 0)); }
      else if (mode === 'hide') { u.mw.visible = true; u.mw.setOpacity(1.3); u.dw.visible = true; u.dw.scale.setScalar(0.08); u.dw.position.set(0, 0.6, -3); look(V(Math.sin(t * .1), 0.3, 6), V(0, 0.6, -5)); }
      else if (mode === 'track') { u.mw.visible = true; u.track.visible = true; for (let i = 0; i < 20; i++) setInstance(u.track, i, V(-1.5 + i * 0.16, 0.2 + i * 0.03, 0), i / 20 < (lt / dur) ? 1 : 0.0001, [0, 0, 0]); u.track.instanceMatrix.needsUpdate = true; look(V(0, 0.3, 7), V(0, 0.5, 0)); }
      else if (mode === 'lineup') { u.lineup.forEach((p, i) => { p.visible = true; p.material.uniforms.uT.value = t; p.rotation.y = t * 0.3; p.scale.setScalar(Math.max(0.001, ease.outBack(clamp((lt - i * 0.2) / 0.3)))); u.lN[i].update(stage, p.position, clamp((lt - i * 0.2) / 0.3), 0, i % 2 ? -80 : 80); }); look(V(0, 0.5, 10), V(0, 0.3, 0)); }
      else if (mode === 'outro') { sys(); const k = ease.inOutSine(lt / dur); look(V(0, lerp(16, 30, k), lerp(10, 20, k)), V(0, 0, 0)); }
    },
  };
  return S;
}
