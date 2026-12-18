import { THREE, PAL, clamp, lerp, remap, ease, rng, Label } from '/engine/kit.js';
import { V, C, planet, ringDisk, stars, glowMat, pathTube, std } from '/engine/props.js';
import { hud, orbit, glowSprite } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const R = 2.2;
  function poly(n, rad, y, color) {
    const pts = []; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2; for (let k = 0; k < 12; k++) { const f = k / 12; pts.push(V(lerp(Math.cos(a0), Math.cos(a1), f) * rad, y, lerp(Math.sin(a0), Math.sin(a1), f) * rad)); } }
    pts.push(pts[0].clone()); const tube = pathTube(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.01), 0.025, color, 2.2);
    const shape = new THREE.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2; i ? shape.lineTo(Math.cos(a) * rad, Math.sin(a) * rad) : shape.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); }
    const fill = new THREE.Mesh(new THREE.ShapeGeometry(shape), new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(0.5), transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    fill.rotation.x = Math.PI / 2; fill.position.y = y; const g = new THREE.Group(); g.add(tube, fill); g.userData = { tube, fill }; return g;
  }
  const S = {};
  S.decagon = {
    build(sc) {
      const g = new THREE.Group(); g.add(stars(1200, 60));
      const sat = new THREE.Group(); g.add(sat); sat.rotation.z = 0.15;
      const body = planet({ r: R, type: 'gas', colA: '#e6cf9c', colB: '#b08850', seed: 6 }); sat.add(body);
      const rings = ringDisk(R * 1.25, R * 2.25); rings.rotation.x = Math.PI / 2; sat.add(rings);
      const hex = poly(6, R * 0.42, R * 0.965, '#62f0ff'); sat.add(hex);
      const dec = poly(10, R * 0.42, -R * 0.965, '#ffd84d'); sat.add(dec);
      const probe = new THREE.Group(); const pb = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.5, 12), std('#c9a23a', 0.4, 0.8)); probe.add(pb);
      const dish = new THREE.Mesh(new THREE.SphereGeometry(0.28, 24, 8, 0, Math.PI * 2, 0, 0.9), std('#e8e8e8', 0.3, 0.6, { side: THREE.DoubleSide })); dish.position.y = 0.32; dish.rotation.x = Math.PI; probe.add(dish);
      const boom = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 1.2, 6), std('#ccc', 0.4, 0.5)); boom.rotation.z = Math.PI / 2; probe.add(boom); g.add(probe);
      const corb = orbit(4.6, 3.2, '#9fe8ff', 0.012, 1.2); corb.rotation.x = 1.25; g.add(corb);
      const ring = hud({ r: 1.4, color: '#ffd84d' }); g.add(ring);
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const lN = new Label(ov, 'NORTH POLE', { size: 40 }), lS = new Label(ov, 'SOUTH POLE', { size: 40, accent: true }), lC = new Label(ov, 'CASSINI 2004–2017', { size: 40 });
      g.userData = { sat, body, rings, hex, dec, probe, corb, ring, ov, lN, lS, lC }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; u.body.material.uniforms.uT.value = t; u.sat.rotation.y = t * 0.05;
      [u.probe, u.corb, u.ring].forEach(o => o.visible = false); [u.lN, u.lS, u.lC].forEach(l => l.update(stage, V(), 0));
      u.hex.visible = u.dec.visible = true; u.hex.userData.tube.material.uniforms.uP.value = 1; u.dec.userData.tube.material.uniforms.uP.value = 1;
      u.hex.userData.fill.material.opacity = 0.35; u.dec.userData.fill.material.opacity = 0.35; u.dec.userData.tube.material.uniforms.uOp.value = 1;
      const north = V(0, R, 0).applyMatrix4(u.sat.matrixWorld), south = V(0, -R, 0).applyMatrix4(u.sat.matrixWorld);
      const ringAt = (p, a, col) => { u.ring.visible = true; u.ring.position.copy(p); u.ring.lookAt(stage.camera.position); u.ring.update(t, a); u.ring.userData.mat.color.set(C(col).multiplyScalar(1.8)); };
      if (mode === 'hero') {
        const k = ease.outCubic(lt / dur); look(V(lerp(1, 2, k), lerp(-9, -8, k), lerp(5, 3.5, k)), V(0, -1.2, 0));
        u.dec.userData.tube.material.uniforms.uP.value = ease.inOutCubic(remap(lt, 0.1, 1.2));
      } else if (mode === 'hex') {
        u.dec.visible = false; look(V(Math.sin(lt * .3) * 1.5, 9, 4.5), V(0, 1.4, 0)); u.lN.update(stage, north, clamp((lt - 0.4) / 0.3), 0, 140);
      } else if (mode === 'flip') {
        u.dec.visible = false; const k = ease.inOutCubic(remap(lt, 0.2, dur - 0.3)), a = lerp(0.4, Math.PI - 0.4, k);
        look(V(Math.sin(t * 0.2) * 1.5, Math.cos(a) * 10, Math.sin(a) * 10), V(0, Math.cos(a) * 1.3, 0)); if (k > 0.85) ringAt(south, remap(k, 0.85, 1), '#ffd84d');
      } else if (mode === 'dec') {
        const k = ease.inOutCubic(remap(lt, 0.1, dur - 0.3)); u.dec.userData.tube.material.uniforms.uP.value = k; u.dec.userData.fill.material.opacity = 0.35 * k;
        look(V(Math.sin(lt * .3) * 1.2, -9, 4.2), V(0, -1.4, 0)); u.lS.update(stage, south, clamp((lt - 0.4) / 0.3), 0, -150);
      } else if (mode === 'cassini') {
        u.dec.visible = false; u.probe.visible = u.corb.visible = true; const p = u.corb.userData.curve.getPointAt((lt * 0.12 + 0.55) % 1).applyEuler(u.corb.rotation); u.probe.position.copy(p); u.probe.rotation.set(t * 0.3, t * 0.2, 0);
        look(V(9, -8, 16), V(0, -0.3, 0)); u.lC.update(stage, p, clamp((lt - 0.4) / 0.3), 0, 60); if (lt > 1.6) ringAt(south, clamp((lt - 1.6) / 0.3), '#ff3b4f');
      } else if (mode === 'hide') {
        const f = 0.5 + 0.5 * Math.sin(lt * 9) * Math.sin(lt * 3.3); u.dec.userData.tube.material.uniforms.uOp.value = f; u.dec.userData.fill.material.opacity = 0.35 * f;
        look(V(Math.sin(lt * .5) * 2, -8.5, 5), V(0, -1.2, 0));
      } else if (mode === 'outro') {
        const k = ease.inOutSine(lt / dur); look(V(lerp(9, 14, k), lerp(1.5, 3, k), lerp(4, 9, k)), V(0, 0, 0));
      }
    },
  };
  return S;
}
