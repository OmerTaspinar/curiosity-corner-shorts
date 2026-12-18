import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, stars, glowMat, std } from '/engine/props.js';
import { starBall, glowSprite, hud, galaxy, warp } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.pristine = {
    build(sc) {
      const g = new THREE.Group(); const st = stars(1500, 80); g.add(st);
      const pg = galaxy({ n: 2500, R: 3, inner: '#bfe0ff', outer: '#6a8aff', arms: 0, twist: 0.5, thick: 0.8, seed: 7 }); g.add(pg);
      const mw = galaxy({ n: 14000, R: 6, inner: '#ffe2b0', outer: '#7aa8ff', seed: 3 }); g.add(mw);
      const star = starBall({ r: 1.6, hot: '#fff4d6', cool: '#ff9a3c', spots: '#a8400a', corona: '#ffb347', coronaK: 0.7 }); g.add(star);
      const atoms = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 10), glowMat('#ffffff', 1.4), 160); const R = rng(4); const ad = [...Array(160)].map((_, i) => ({ d: V(R() - .5, R() - .5, R() - .5).normalize(), s: R(), c: i % 5 })); g.add(atoms);
      const cols = ['#62f0ff', '#ffd84d', '#ff6fa8', '#9be15d', '#ffffff']; ad.forEach((a, i) => atoms.setColorAt(i, C(cols[a.c]).multiplyScalar(1.5))); atoms.instanceColor.needsUpdate = true;
      const quasar = glowSprite('#c8b0ff', 3, 2, 2); quasar.position.set(0, 0.4, -30); g.add(quasar); const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 30, 12), glowMat('#c8b0ff', 1.6, { blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.6 })); beam.rotation.x = Math.PI / 2; beam.position.set(0, 0.4, -15); g.add(beam);
      const tele = new THREE.Group(); const dome = new THREE.Mesh(new THREE.SphereGeometry(1.4, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), std('#e8ecf2', 0.3, 0.4)); tele.add(dome); const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 1.2, 32), std('#cfd6e0', 0.4, 0.3)); base.position.y = -0.6; tele.add(base);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.4), std('#111', 0.5, 0)); slit.position.set(0, 0.7, 1.15); slit.rotation.x = -0.6; tele.add(slit); g.add(tele);
      const ring = hud({ r: 1.4, color: '#c8b0ff' }); g.add(ring);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lH = new Label(ov, 'H + He', { size: 60, accent: true }), lQ = new Label(ov, 'QUASAR', { size: 42 }), lG = new Label(ov, 'UMP-DLA-1', { size: 46, accent: true }), lC = new Label(ov, 'GEMINI SOUTH · CHILE', { size: 40 });
      const l1 = new Label(ov, '< 10,000 STARS', { size: 42, accent: true }), l2 = new Label(ov, 'MILKY WAY: 100s OF BILLIONS', { size: 38 });
      g.userData = { st, pg, mw, star, atoms, ad, quasar, beam, tele, ring, ov, lH, lQ, lG, lC, l1, l2 }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.st.visible = true; [u.lH, u.lQ, u.lG, u.lC, u.l1, u.l2].forEach(l => l.update(stage, V(), 0));
      u.pg.rotation.set(0.6, t * 0.05, 0); u.pg.position.set(0, 0, 0); u.mw.position.set(0, 0, 0);
      if (mode === 'hero' || mode === 'outro' || mode === 'hhe') { u.pg.visible = true; if (mode === 'hhe') { u.lH.update(stage, V(0, 1.8, 0), clamp((lt - 0.4) / 0.3), 0, 60); }
        look(V(0, 0.8, mode === 'outro' ? lerp(8, 12, lt / dur) : lerp(10, 8, lt / dur)), V(0, 0.4, 0)); }
      else if (mode === 'forge') { u.star.visible = true; u.star.update(t); u.atoms.visible = true; u.ad.forEach((a, i) => { const k = ((t * 0.3 + a.s) % 1); setInstance(u.atoms, i, a.d.clone().multiplyScalar(1.8 + k * 4), 0.06 * (1 - k * 0.5), [0, 0, 0]); }); u.atoms.instanceMatrix.needsUpdate = true; look(V(0, 0.5, 10), V(0, 0.4, 0)); }
      else if (mode === 'found') { u.tele.visible = true; u.tele.position.set(0, -1.2, 0); u.tele.rotation.y = t * 0.1; u.lC.update(stage, V(0, -2, 0), clamp((lt - 0.4) / 0.3), 0, -40); stage.setTheme('space'); look(V(5, 2, 10), V(0, 0, 0)); }
      else if (mode === 'shadow') { u.quasar.visible = u.beam.visible = u.pg.visible = true; u.pg.position.set(0, 0.4, -12); u.beam.material.opacity = 0.6;
        u.lQ.update(stage, u.quasar.position, clamp((lt - 0.3) / 0.3), 0, 60); u.lG.update(stage, V(0, 0.4, -12), clamp((lt - 1.2) / 0.3), 0, 120); const k = ease.inOutSine(lt / dur); look(V(lerp(6, 3, k), 2, lerp(4, 8, k)), V(0, 0.4, -12)); }
      else if (mode === 'stars') { u.pg.visible = u.mw.visible = true; u.pg.position.set(-1.6, 2.4, 0); u.pg.scale.setScalar(0.35); u.mw.position.set(0, -1.6, 0); u.mw.rotation.set(0.9, t * 0.04, 0); u.mw.scale.setScalar(0.5);
        u.l1.update(stage, V(-1.6, 2.4, 0), clamp((lt - 0.3) / 0.3), 0, 110); u.l2.update(stage, V(0, -1.6, 0), clamp((lt - 1.6) / 0.3), 0, -150); look(V(0, 0.5, 13), V(0, 0.4, 0)); }
      if (mode !== 'stars') { u.pg.scale.setScalar(1); u.mw.scale.setScalar(1); }
    },
  };
  return S;
}
