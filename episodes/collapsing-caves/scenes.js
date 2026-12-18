import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, glowMat, std, planet, stars } from '/engine/props.js';
import { terrain, hud, glowSprite, gridFloor } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.trench = {
    build(sc) {
      const g = new THREE.Group();
      const land = terrain({ size: 36, seg: 300, low: '#7a5a3a', high: '#c9a070', amp: 0.25, freq: 0.15, seed: 6, trenches: 1, veg: '#6a6a3a' }); g.add(land);
      const block = new THREE.Group(); g.add(block);
      ['#c9a070', '#a8845a', '#8a6a48', '#6e543a'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(10, 1.3, 4), std(c, 0.95, 0)); m.position.y = -0.65 - i * 1.3; block.add(m); });
      const caves = [-3, 0.4, 3.4].map((x, i) => { const c = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), std('#120c08', 1, 0)); c.scale.set(1.2, 0.7, 0.5); c.position.set(x, -4, 1.85); block.add(c); return c; });
      const cracks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.4, 0.05), glowMat('#ffb347', 2), 90); const cr = rng(3); const cd = [...Array(90)].map((_, i) => ({ x: [-3, 0.4, 3.4][i % 3] + (cr() - .5) * 1.4, y: -0.5 - cr() * 3.2, r: (cr() - .5) * 1.2 })); block.add(cracks);
      const drone = new THREE.Group(); const db = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.5), std('#222', 0.3, 0.5)); drone.add(db); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.02, 16), glowMat('#62f0ff', 1.2, { opacity: 0.6 })); r.position.set(x * 0.4, 0.08, z * 0.4); drone.add(r); }); g.add(drone);
      const scan = new THREE.Mesh(new THREE.ConeGeometry(1.5, 3, 32, 1, true), glowMat('#62f0ff', 1, { blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.25, side: THREE.DoubleSide })); g.add(scan);
      const river = new THREE.Group(); [1, -1].forEach(sg => { const b = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 0.1), glowMat('#ff3b4f', 2.2)); b.rotation.z = sg * Math.PI / 4; river.add(b); }); g.add(river);
      const mars = terrain({ size: 36, seg: 260, low: '#5a2412', high: '#c9693a', amp: 0.6, freq: 0.12, seed: 2, trenches: 1 }); g.add(mars);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lN = new Label(ov, 'NULLARBOR PLAIN', { size: 46, accent: true }), lC = new Label(ov, 'CAVE', { size: 44 }), lM = new Label(ov, 'MARS?', { size: 50, accent: true });
      g.userData = { land, block, caves, cracks, cd, drone, scan, river, mars, ov, lN, lC, lM }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); [u.lN, u.lC, u.lM].forEach(l => l.update(stage, V(), 0)); stage.setTheme('sky');
      u.land.material.uniforms.uScan.value = -99;
      const cut = (k) => { u.block.visible = true; u.cracks.visible = true; u.cd.forEach((c, i) => setInstance(u.cracks, i, V(c.x, lerp(-4, c.y, k), 1.95), clamp(k * 1.5 - (i % 3) * 0.1), [0, 0, c.r])); u.cracks.instanceMatrix.needsUpdate = true;
        u.caves.forEach((c, i) => c.position.y = lerp(-4, -2.6, k)); };
      if (mode === 'hero' || mode === 'collapse') { cut(mode === 'hero' ? ease.inOutCubic(remap(lt, 0.2, dur)) : ease.inOutSine(remap(lt, 0.2, dur))); stage.shake = 0.2; look(V(2, 2, 14), V(0, -1.8, 0)); }
      else if (mode === 'plain' || mode === 'lines') { u.land.visible = true; const k = ease.inOutSine(lt / dur); if (mode === 'plain') { look(V(lerp(-8, 8, k), 12, 14), V(0, 0, 0)); u.lN.update(stage, V(0, 0, 0), clamp((lt - 0.4) / 0.3), 0, 200); }
        else { look(V(0, 22, 4), V(0, 0, 0)); u.land.material.uniforms.uScan.value = lerp(-12, 12, k); } }
      else if (mode === 'noriver') { u.land.visible = true; u.river.visible = true; u.river.position.set(0, 3, 0); u.river.scale.setScalar(Math.max(0.001, ease.outBack(clamp((lt - 0.8) / 0.3)))); u.river.lookAt(stage.camera.position); look(V(4, 8, 10), V(0, 0.5, 0)); }
      else if (mode === 'scan') { u.land.visible = true; u.drone.visible = u.scan.visible = true; const x = lerp(-5, 5, lt / dur); u.drone.position.set(x, 3.5, 0); u.scan.position.set(x, 2, 0); u.land.material.uniforms.uScan.value = 0; look(V(3, 6, 12), V(0, 1, 0)); }
      else if (mode === 'below') { cut(1); u.lC.update(stage, V(0.4, -2.6, 1.9), clamp((lt - 0.6) / 0.3), 0, -70); look(V(0, -0.5, 14), V(0, -1.8, 0)); }
      else if (mode === 'outro') { u.mars.visible = true; stage.setTheme('fire'); const k = ease.inOutSine(lt / dur); look(V(lerp(-6, 6, k), 9, 12), V(0, 0, 0)); u.lM.update(stage, V(0, 0.5, 0), clamp((lt - 1.5) / 0.3), 0, 150); }
    },
  };
  return S;
}
