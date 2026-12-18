import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, DynText, setInstance } from '/engine/kit.js';
import { V, C, planet, stars, glowMat, fresnelMat, pathTube } from '/engine/props.js';
import { terrain, hud, glowSprite, rocks, starBall } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.moonf = {
    build(sc) {
      const g = new THREE.Group(); const st = stars(1400, 70); g.add(st);
      const proto = starBall({ r: 1.8, hot: '#ffcf7a', cool: '#7a2a10', spots: '#2a0a04', corona: '#ff6a2a', coronaK: 0.35, gran: 2 }); g.add(proto);
      const theia = planet({ r: 0.9, type: 'mars', colA: '#a86a4a', colB: '#4a2a1a', seed: 4 }); g.add(theia);
      const moon = planet({ r: 0.5, type: 'moon', colA: '#d8d0c8', colB: '#7a7068', seed: 6 }); g.add(moon);
      const glowM = glowSprite('#ffb060', 2, 1, 2); g.add(glowM);
      const deb = rocks({ n: 260, color: '#9a7a5a', seed: 7, s0: 0.03, s1: 0.12 }); g.add(deb);
      const blobs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 10), fresnelMat({ color: '#ff9a5a', body: 0.5, rim: 1.2 }), 120); g.add(blobs);
      const arc = []; for (let i = 0; i <= 60; i++) { const k = i / 60; arc.push(V(lerp(1.5, 4.5, k), Math.sin(k * Math.PI) * 2.2 + k * 0.4, lerp(0.5, -1, k))); } const ac = new THREE.CatmullRomCurve3(arc); const path = pathTube(ac, 0.025, '#ffd84d', 2); path.userData.c = ac; g.add(path);
      const land = terrain({ size: 30, low: '#0e1420', high: '#2a3448', amp: 0.6, freq: 0.15, seed: 3 }); g.add(land);
      const flash = glowSprite('#fff0c0', 6, 2, 2); g.add(flash);
      const ov = new THREE.Group(); stage.overlay.add(ov); const clock = new DynText(ov, { size: 130, fill: '#ffffff', strokeW: 10, glow: '#ffd84d', maxChars: 12 });
      const lT = new Label(ov, 'THEIA', { size: 46, accent: true }), lE = new Label(ov, 'EARLY EARTH', { size: 42 }), lY = new Label(ov, 'MONTHS → YEARS', { size: 44 });
      g.userData = { st, proto, theia, moon, glowM, deb, blobs, path, land, flash, ov, clock, lT, lE, lY }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.st.visible = true; u.clock.mesh.visible = false; [u.lT, u.lE, u.lY].forEach(l => l.update(stage, V(), 0));
      u.proto.update(t); u.moon.material.uniforms.uT.value = t; u.theia.material.uniforms.uT.value = t;
      const showClock = (h, y = -330) => { u.clock.mesh.visible = true; u.clock.set(`${h.toFixed(1)} HRS`); u.clock.mesh.position.set(0, y, 0); u.clock.mesh.material.opacity = 1; };
      const ringDeb = (rad, spread, accrete = 0) => { u.deb.visible = true; u.deb.userData.items.forEach((d, i) => { const a = d.a + t * 0.6 / (rad + d.rad); let p = V(Math.cos(a) * (rad + d.rad * spread), d.y * 0.3, Math.sin(a) * (rad + d.rad * spread));
          p.lerp(u.moon.position, accrete * (0.5 + 0.5 * d.ph)); setInstance(u.deb, i, p, d.s * (1 - accrete * 0.7), d.rot); }); u.deb.instanceMatrix.needsUpdate = true; };
      if (mode === 'hero' || mode === 'fling') {
        u.proto.visible = true; u.path.visible = true; const k = mode === 'hero' ? ease.inOutCubic(remap(lt, 0.2, 1.4)) : ease.inOutCubic(remap(lt, 0.3, dur - 0.5));
        u.path.material.uniforms.uP.value = k; u.moon.visible = true; u.moon.position.copy(u.path.userData.c.getPointAt(Math.max(0.001, k))); u.moon.scale.setScalar(lerp(0.4, 1, k)); u.glowM.visible = true; u.glowM.position.copy(u.moon.position); u.glowM.material.uniforms.uOp.value = 1 - k * 0.7;
        showClock(lerp(0, 5, k), mode === 'hero' ? -300 : -150); look(V(1.5, 1.2, 12), V(1.8, 0.9, 0));
      } else if (mode === 'impact') {
        u.proto.visible = true; const hit = dur - 1.0, k = clamp(lt / hit); u.lE.update(stage, V(0, -1.8, 0), clamp((lt - 0.4) / 0.3), 0, -50);
        if (lt < hit) { u.theia.visible = true; u.theia.position.set(lerp(7, 2.0, ease.inCubicX ? 0 : k * k), lerp(3, 0.6, k * k), 0); u.lT.update(stage, u.theia.position, clamp((lt - 0.6) / 0.3), 0, 70); }
        else { const e = lt - hit; u.flash.visible = true; u.flash.position.set(1.6, 0.5, 0.5); u.flash.material.uniforms.uOp.value = Math.exp(-e * 2); ringDeb(1.5 + e * 3, 2); stage.flashExtra = 0.6 * Math.exp(-e * 4); stage.shake = 2 * Math.exp(-e * 3); }
        look(V(0, 1, 15), V(1.5, 0.7, 0));
      } else if (mode === 'disk') {
        u.proto.visible = true; u.moon.visible = true; const k = ease.inOutSine(lt / dur); u.moon.position.set(3.6, 0, 0); u.moon.scale.setScalar(lerp(0.2, 0.8, k)); ringDeb(3.2, 1.4, k * 0.6); u.lY.update(stage, V(0, 2.2, 0), clamp((lt - 0.5) / 0.3), 0, 60); look(V(0, 6, 10), V(0, 0, 0));
      } else if (mode === 'liquid' || mode === 'solid') {
        const liquid = mode === 'liquid'; if (liquid) { u.blobs.visible = true; const r = rng(2); for (let i = 0; i < 120; i++) { const a = r() * 6.28, rr = 0.5 + r() * 2.5; setInstance(u.blobs, i, V(Math.cos(a + t * 0.5) * rr, Math.sin(t * 2 + i) * 0.3, Math.sin(a + t * 0.5) * rr), 0.1 + 0.08 * Math.sin(t * 3 + i), [0, 0, 0]); } u.blobs.instanceMatrix.needsUpdate = true; }
        else { ringDeb(1.0, 2.2); u.moon.visible = true; u.moon.position.set(0, 0, 0); u.moon.scale.setScalar(ease.outBack(clamp((lt - 1.0) / 0.8))); }
        look(V(Math.sin(lt * .3) * 3, 3.5, 8), V(0, 0.2, 0));
      } else if (mode === 'outro') {
        u.land.visible = true; u.moon.visible = true; u.moon.position.set(1, 3.5, -10); u.moon.scale.setScalar(2.2); stage.setTheme('space'); const k = ease.inOutSine(lt / dur); look(V(0, 1.2, lerp(6, 4, k)), V(0.4, lerp(1.5, 2.6, k), -6));
      }
    },
  };
  return S;
}
