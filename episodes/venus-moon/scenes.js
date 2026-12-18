import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, planet, atmosphere, stars, glowMat, fresnelMat, arrow, pathTube } from '/engine/props.js';
import { terrain, hud, glowSprite, rocks } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const spiral = (r0, turns, seed) => { const pts = []; for (let i = 0; i <= 200; i++) { const k = i / 200, a = k * turns * 6.283 + seed, r = lerp(r0, 1.6, Math.pow(k, 1.4)); pts.push(V(Math.cos(a) * r, Math.sin(seed * 3) * 0.3 * (1 - k), Math.sin(a) * r)); } return new THREE.CatmullRomCurve3(pts); };
  const S = {};
  S.venus = {
    build(sc) {
      const g = new THREE.Group(); g.add(stars(1300, 60));
      const ven = planet({ r: 1.6, type: 'gas', colA: '#f0d9a0', colB: '#c9a060', seed: 5 }); g.add(ven); const atm = atmosphere(1.75, '#ffd59a', 1.3); g.add(atm);
      const moons = [0.35, 0.5, 0.7].map((r, i) => { const m = planet({ r, type: 'moon', colA: '#c8c8c8', colB: '#7a7a7a', seed: i + 2 }); g.add(m); return m; });
      const paths = [4.2, 5.2, 6.4].map((r, i) => { const c = spiral(r, 2.2 + i * 0.5, i * 2.1); const p = pathTube(c, 0.015, ['#62f0ff', '#ffd84d', '#ff6fa8'][i], 1.6); p.userData.curve = c; g.add(p); return p; });
      const earth = planet({ r: 1.1, type: 'earth', seed: 3 }); g.add(earth); const ourMoon = planet({ r: 0.3, type: 'moon', colA: '#d8d8d8', colB: '#888', seed: 9 }); g.add(ourMoon);
      const arr = arrow('#ffd84d', 1.2, 0.05); g.add(arr);
      const deb = rocks({ n: 80, color: '#8a7a6a', seed: 3, s0: 0.04, s1: 0.14 }); g.add(deb); const flash = glowSprite('#fff0c0', 4, 2, 2); g.add(flash);
      const land = terrain({ size: 30, low: '#4a2412', high: '#c97a3a', amp: 0.7, freq: 0.14, seed: 7 }); g.add(land);
      const ring = hud({ r: 2.4, color: '#ffb347' }); g.add(ring);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lS = new Label(ov, '0.5× – 10× MOON MASS', { size: 40, accent: true }), lM = new Label(ov, 'OUR MOON', { size: 40 }), l80 = new Label(ov, '≈80% SAME AGE', { size: 46, accent: true });
      g.userData = { ven, atm, moons, paths, earth, ourMoon, arr, deb, flash, land, ring, ov, lS, lM, l80 }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.moons.forEach(m => m.visible = false); u.paths.forEach(p => p.visible = false);
      [u.lS, u.lM, u.l80].forEach(l => l.update(stage, V(), 0)); g.children[0].visible = true; u.ven.material.uniforms.uT.value = t; u.ven.rotation.y = t * 0.02;
      const showV = () => { u.ven.visible = u.atm.visible = true; };
      if (mode === 'hero' || mode === 'sims' || mode === 'crash') {
        showV(); const list = mode === 'sims' ? [0, 1, 2] : [1];
        list.forEach(i => { const p = u.paths[i], m = u.moons[i]; p.visible = true; const T = mode === 'crash' ? dur * 0.45 : mode === 'hero' ? dur : dur + 1; const k = clamp(lt / T) * (mode === 'hero' ? 0.6 : 1);
          p.material.uniforms.uP.value = k; m.visible = k < 0.995; m.position.copy(p.userData.curve.getPointAt(Math.min(0.999, k))); m.material.uniforms.uT.value = t; });
        if (mode === 'crash') { const e = lt - dur * 0.45; if (e > 0) { u.flash.visible = true; const hp = u.paths[1].userData.curve.getPointAt(0.999); u.flash.position.copy(hp); u.flash.material.uniforms.uOp.value = Math.exp(-e * 2.5);
          u.deb.visible = true; u.deb.userData.items.forEach((d, i) => setInstance(u.deb, i, hp.clone().add(V(Math.cos(d.a) * d.rad, d.y, Math.sin(d.a) * d.rad).normalize().multiplyScalar(e * (1 + d.sp * 2))), d.s * (1 - clamp(e / 2.5)), d.rot)); u.deb.instanceMatrix.needsUpdate = true;
          stage.flashExtra = 0.5 * Math.exp(-e * 5); stage.shake = 1.5 * Math.exp(-e * 3); } }
        if (mode === 'sims') u.lS.update(stage, V(0, 2.2, 0), clamp((lt - 0.8) / 0.3), 0, 80);
        look(V(Math.sin(lt * .15) * 3, 7, lerp(12, 11, lt / dur)), V(0, 0, 0));
      } else if (mode === 'ours') {
        u.earth.visible = u.ourMoon.visible = u.arr.visible = true; u.earth.material.uniforms.uT.value = t; u.earth.rotation.y = t * 0.2; const r = lerp(2.6, 3.4, ease.inOutSine(lt / dur)), a = lt * 0.35 + 0.6;
        u.ourMoon.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); u.arr.position.copy(u.ourMoon.position).multiplyScalar(1.12); u.arr.quaternion.setFromUnitVectors(V(0, 1, 0), u.ourMoon.position.clone().normalize());
        u.lM.update(stage, u.ourMoon.position, clamp((lt - 0.3) / 0.3), 0, 60); look(V(0, 8, 11), V(0, 0, 0.5));
      } else if (mode === 'surface') {
        u.land.visible = true; stage.setTheme('fire'); u.land.material.uniforms.uScan.value = lerp(-12, 12, ease.inOutSine(remap(lt, 0.5, dur))); u.land.material.uniforms.uScanC.value.set('#ffb347');
        u.l80.update(stage, V(0, 1, 0), clamp((lt - 1.5) / 0.3), 0, 160); const k = ease.inOutSine(lt / dur); look(V(lerp(-6, 6, k), 4, 8), V(0, 0, 0));
      } else if (mode === 'outro') {
        showV(); u.ring.visible = true; u.ring.update(t, clamp(lt / 0.4)); u.ring.lookAt(stage.camera.position); look(V(0, 1, lerp(10, 12, lt / dur)), V(0, 0.3, 0));
      }
    },
  };
  return S;
}
