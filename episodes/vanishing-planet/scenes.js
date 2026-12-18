import { THREE, PAL, clamp, lerp, remap, ease, rng, Label } from '/engine/kit.js';
import { V, C, planet, stars, glowMat } from '/engine/props.js';
import { starBall, orbit, hud, glowSprite } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const A = 3.3, RS = 1.15, RP = 0.32, W = Math.PI * 2 / 1.2;
  const S = {};
  S.sys = {
    build(sc) {
      const g = new THREE.Group(); g.add(stars(1200, 60));
      const star = starBall({ r: RS, hot: '#fff6dc', cool: '#ffb347', spots: '#a84a10', corona: '#ffcf7a', coronaK: 0.9 }); g.add(star);
      const sys = new THREE.Group(); g.add(sys);
      const pl = planet({ r: RP, type: 'gas', colA: '#d9a066', colB: '#7a4a2a', seed: 3 }); sys.add(pl);
      const orb = orbit(A, A, '#62f0ff', 0.012, 1.2); sys.add(orb);
      const ghost = planet({ r: 0.55, type: 'gas', colA: '#3a3f5a', colB: '#151826', seed: 8 }); g.add(ghost);
      const orb2 = orbit(6.2, 6.2, '#ff6fa8', 0.015, 1.2); orb2.rotation.x = 0.5; g.add(orb2);
      const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 8), glowMat('#ff6fa8', 2, { blending: THREE.AdditiveBlending, depthWrite: false })); g.add(tie);
      const earth = planet({ r: 0.22, type: 'earth', seed: 2 }); g.add(earth);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), glowMat('#9fe8ff', 1.8, { blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 })); g.add(beam);
      const ring = hud({ r: 1.9, color: '#62f0ff' }); g.add(ring);
      // light curve graph (world space, facing +z camera)
      const N = 220, pos = new Float32Array(N * 3), lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const curve = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: C('#62f0ff').multiplyScalar(2.2), toneMapped: false, transparent: true })); g.add(curve);
      const axis = new THREE.Mesh(new THREE.PlaneGeometry(7, 0.01), glowMat('#62f0ff', 0.6)); g.add(axis);
      const field = new THREE.Group(); const fr = rng(5); g.add(field);
      for (let i = 0; i < 16; i++) { const s = glowSprite(['#fff2d0', '#ffd0a0', '#bfd8ff'][i % 3], 0.9, 1.2, 3); s.position.set((fr() - .5) * 16, (fr() - .5) * 22, -6 - fr() * 10); const h = hud({ r: 0.55, color: i % 4 ? '#62f0ff' : '#ffd84d' }); h.position.copy(s.position); field.add(s, h); s.userData.h = h; }
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const lab = new Label(ov, 'TOI-2535 b', { size: 44, accent: true }), lab2 = new Label(ov, 'HIDDEN PLANET', { size: 40 }), lab3 = new Label(ov, 'BRIGHTNESS', { size: 34 }), lab4 = new Label(ov, 'EARTH', { size: 38 });
      g.userData = { star, sys, pl, orb, ghost, orb2, tie, earth, beam, ring, curve, axis, pos, N, field, ov, lab, lab2, lab3, lab4 }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; u.star.update(t);
      [u.ghost, u.orb2, u.tie, u.earth, u.beam, u.ring, u.curve, u.axis, u.field].forEach(o => o.visible = false);
      u.star.visible = u.sys.visible = true; u.pl.visible = true; u.pl.material.uniforms.uT.value = t; u.orb.material.uniforms.uOp.value = 0.5;
      [u.lab, u.lab2, u.lab3, u.lab4].forEach(l => l.update(stage, V(), 0));
      let inc = 0, theta = Math.PI / 2 + W * (lt - 2.2);
      const ppos = (th, i) => V(Math.cos(th) * A, 0, Math.sin(th) * A).applyAxisAngle(V(1, 0, 0), -i);
      const flux = (tt, i) => { const p = ppos(Math.PI / 2 + W * (tt - 2.2), i); if (p.z < 0) return 1; const d = Math.hypot(p.x, p.y); return 1 - 0.55 * clamp((RS + RP - d) / (2 * RP)); };
      const graph = (i, a) => { u.curve.visible = u.axis.visible = true; for (let k = 0; k < u.N; k++) { const tt = lt - 5 + k / (u.N - 1) * 5; const f = tt < 0 ? 1 : flux(tt, i);
          u.pos.set([-2.3 + k / (u.N - 1) * 4.6, -1.41 + (f - 1) * 1.1, 2], k * 3); } u.curve.geometry.attributes.position.needsUpdate = true; u.curve.material.opacity = a; u.axis.position.set(0, -1.41 - 0.75, 2); u.axis.scale.x = 4.6 / 7;
        u.lab3.update(stage, V(-1.4, -1.2, 2), a * 0.9); };
      if (mode === 'hero') {
        theta = Math.PI / 2 + (lt - 0.9) * 0.9; u.sys.rotation.x = 0; const p = ppos(theta, 0.05); u.pl.position.copy(p);
        const k = remap(lt, 1.1, 1.6); u.pl.scale.setScalar(Math.max(0.001, 1 - ease.inOutCubic(k))); u.pl.visible = k < 1; u.orb.material.uniforms.uOp.value = 0.5 * (1 - k);
        stage.flashExtra = 0.25 * Math.exp(-Math.abs(lt - 1.45) * 10); u.ring.visible = true; u.ring.position.copy(p); u.ring.update(t, 1 - k); u.ring.lookAt(stage.camera.position);
        look(V(0.3, 0.5, lerp(12, 10, ease.outCubic(lt / dur))), V(0.6, -0.3, 0));
      } else if (mode === 'transit' || mode === 'gone') {
        inc = mode === 'gone' ? 0.5 : 0.05; u.sys.rotation.x = -inc; u.pl.position.set(Math.cos(theta) * A, 0, Math.sin(theta) * A);
        graph(inc, clamp(lt / 0.4));
        if (mode === 'gone') { u.ring.visible = true; u.ring.position.set(0, 0, 0); u.ring.update(t, clamp((lt - 0.4) / 0.4)); u.ring.userData.mat.color.set(C('#ff3b4f').multiplyScalar(2)); }
        else u.ring.userData.mat.color.set(C('#62f0ff').multiplyScalar(1.8));
        look(V(0, 0.1, 16), V(0, -1.6, 0));
      } else if (mode === 'still') {
        u.sys.rotation.x = -0.5; const th = lt * 0.8 + 1; u.pl.position.set(Math.cos(th) * A, 0, Math.sin(th) * A); u.orb.material.uniforms.uOp.value = 0.9;
        const k = ease.inOutCubic(lt / dur); look(V(lerp(0, 7, k), lerp(0.2, 5, k), lerp(12, 8, k)), V(0, 0, 0));
        u.lab.update(stage, u.pl.getWorldPosition(V()), clamp((lt - 0.5) / 0.3));
      } else if (mode === 'tug') {
        const tilt = lerp(0.0, 0.5, ease.inOutCubic(remap(lt, 0.5, dur))); u.sys.rotation.x = -tilt; const th = lt * 1.1; u.pl.position.set(Math.cos(th) * A, 0, Math.sin(th) * A);
        u.orb.material.uniforms.uOp.value = 0.9; u.ghost.visible = u.orb2.visible = u.tie.visible = true; u.ghost.material.uniforms.uT.value = t;
        const gp = V(Math.cos(lt * 0.35 + 2) * 6.2, 0, Math.sin(lt * 0.35 + 2) * 6.2).applyAxisAngle(V(1, 0, 0), 0.5); u.ghost.position.copy(gp);
        u.orb2.material.uniforms.uP.value = ease.outCubic(lt / 1.2);
        const pp = u.pl.getWorldPosition(V()), mid = pp.clone().lerp(gp, 0.5); u.tie.position.copy(mid); u.tie.scale.y = pp.distanceTo(gp); u.tie.quaternion.setFromUnitVectors(V(0, 1, 0), gp.clone().sub(pp).normalize());
        u.tie.material.opacity = 0.35 + 0.35 * Math.sin(t * 8);
        look(V(6, 11, 19), V(0, -0.5, 0)); u.lab2.update(stage, gp, clamp((lt - 0.6) / 0.3));
      } else if (mode === 'miss') {
        u.sys.rotation.x = -0.5; const th = lt * 1.0 + 0.6; u.pl.position.set(Math.cos(th) * A, 0, Math.sin(th) * A); u.orb.material.uniforms.uOp.value = 0.9;
        u.earth.visible = u.beam.visible = true; const ep = V(0.5, -1.1, 8.5); u.earth.position.copy(ep); u.earth.material.uniforms.uT.value = t;
        u.beam.position.copy(ep).multiplyScalar(0.5); u.beam.scale.y = ep.length(); u.beam.quaternion.setFromUnitVectors(V(0, 1, 0), ep.clone().normalize());
        look(V(lerp(1.6, 1.0, lt / dur), lerp(0.2, 0.6, lt / dur), 14.5), V(0, -0.4, 0)); u.lab4.update(stage, ep, clamp((lt - 0.3) / 0.3), 0, 50);
      } else if (mode === 'outro') {
        u.sys.rotation.x = -0.5; const th = lt * 0.8; u.pl.position.set(Math.cos(th) * A, 0, Math.sin(th) * A); u.field.visible = true;
        u.field.children.forEach(o => { if (o.update) o.update(t, clamp((lt - 0.4) / 0.6)); if (o.update) o.lookAt(stage.camera.position); });
        const k = ease.inOutSine(lt / dur); look(V(0, lerp(1, 3, k), lerp(10, 26, k)), V(0, 0, 0));
      }
    },
  };
  return S;
}
