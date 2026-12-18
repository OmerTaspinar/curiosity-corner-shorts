import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, setInstance, soundRing } from '/engine/kit.js';
import { V, C, stars, glowMat } from '/engine/props.js';
import { starBall, blackHole, glowSprite, gridFloor, hud } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const BINS = [3, 6, 14, 30, 9, 0.6, 0.5, 4, 6, 5, 4, 3, 2.5, 2, 1.5, 1];   // masses 6..36 step 2 -> peak at 10, gap 12-16
  const S = {};
  S.fsn = {
    build(sc) {
      const g = new THREE.Group(); const st = stars(1500, 60); g.add(st);
      const star = starBall({ r: 2.2, hot: '#ffcf9a', cool: '#d8401a', spots: '#5a1005', corona: '#ff6a3a', coronaK: 0.9, gran: 1.6 }); g.add(star);
      const bh = blackHole({ r: 0.5, rIn: 0.8, rOut: 2.2 }); g.add(bh);
      const bhA = blackHole({ r: 0.35, rIn: 0.5, rOut: 1.1, speed: 2 }), bhB = blackHole({ r: 0.3, rIn: 0.45, rOut: 1.0, speed: 2 }); g.add(bhA, bhB);
      const grid = gridFloor({ op: 0.3, color: '#7aa8ff' }); grid.position.y = -1.2; g.add(grid);
      const waves = [0, 1, 2, 3, 4].map(() => { const r = soundRing(C('#7aa8ff')); r.rotation.x = Math.PI / 2; r.position.y = -1.15; g.add(r); return r; });
      const bars = BINS.map((v, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1, 0.42), glowMat(i === 2 ? '#ffd84d' : '#62f0ff', 1.3)); m.position.x = (i - 7.5) * 0.52; g.add(m); return m; });
      const gapBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.4, 0.6), new THREE.MeshBasicMaterial({ color: C('#ff3b4f').multiplyScalar(1.2), transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      const gapEdge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.5, 3.4, 0.6)), new THREE.LineBasicMaterial({ color: C('#ff3b4f').multiplyScalar(2.5), toneMapped: false, transparent: true })); gapBox.add(gapEdge); g.add(gapBox);
      const NP = 220, pr = rng(3), parts = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), glowMat('#ffb070', 2), NP); const pd = [...Array(NP)].map(() => ({ d: V(pr() - .5, pr() - .5, pr() - .5).normalize(), r: 2.5 + pr() * 3, ph: pr() })); g.add(parts);
      const blink = glowSprite('#ffe0c0', 1.4, 1.6, 2.5); g.add(blink); const ring = hud({ r: 0.9, color: '#ff3b4f' }); g.add(ring);
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const l10 = new Label(ov, '10 SUNS', { size: 46, accent: true }), lG = new Label(ov, '12–16', { size: 52 }), lM = new Label(ov, 'MASS →', { size: 36 });
      g.userData = { st, star, bh, bhA, bhB, grid, waves, bars, gapBox, parts, pd, blink, ring, ov, l10, lG, lM }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode, cam = stage.camera; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.st.visible = true;
      u.waves.forEach(w => w.visible = false); u.bars.forEach(b => b.visible = false); [u.l10, u.lG, u.lM].forEach(l => l.update(stage, V(), 0)); u.star.update(t);
      const histo = (gapA) => { u.bars.forEach((b, i) => { b.visible = true; const k = ease.outCubic(remap(lt, 0.1 + i * 0.05, 0.6 + i * 0.05)); const h = Math.max(0.01, BINS[i] / 30 * 4.2 * k); b.scale.y = h; b.position.y = -0.9 + h / 2; });
        u.l10.update(stage, V(u.bars[2].position.x, -0.9 + BINS[2] / 30 * 4.2, 0), clamp((lt - 0.8) / 0.3), 0, 50); u.lM.update(stage, V(2.6, -1.3, 0), clamp(lt / 0.4), 0, 0);
        if (gapA > 0) { u.gapBox.visible = true; u.gapBox.position.set((5.5 - 7.5) * 0.52 + 0.26, 0.8, 0); const f = gapA * (0.7 + 0.3 * Math.sin(t * 8)); u.gapBox.material.opacity = 0.18 * f; u.gapBox.children[0].material.opacity = f;
          u.lG.update(stage, V(u.gapBox.position.x, 2.6, 0), gapA, 0, 30); } };
      if (mode === 'hero' || mode === 'collapse' || mode === 'dark') {
        const T0 = mode === 'hero' ? 0.6 : mode === 'collapse' ? 0.5 : -9, T1 = mode === 'hero' ? 1.7 : dur - 0.3; const k = mode === 'dark' ? 1 : ease.inCubicX ? 0 : ease.inOutCubic(remap(lt, T0, T1));
        u.star.visible = k < 0.98; u.star.scale.setScalar(Math.max(0.02, 1 - k)); u.star.userData.body.material.uniforms.uBright.value = 1 + k * 0.6;
        if (k > 0.6 || mode === 'dark') { u.bh.visible = true; u.bh.update(t, cam, mode === 'dark' ? 0.25 + 0.1 * Math.sin(t * 2) : remap(k, 0.6, 1) * 0.6); u.bh.scale.setScalar(mode === 'dark' ? 1 : remap(k, 0.6, 1)); }
        if (mode === 'collapse') { u.parts.visible = true; u.pd.forEach((p, i) => { const q = (lt * 0.5 + p.ph) % 1; setInstance(u.parts, i, p.d.clone().multiplyScalar(p.r * (1 - q) * (1 - k * 0.5)), 0.04 * (1 - q), [0, 0, 0]); }); u.parts.instanceMatrix.needsUpdate = true; }
        look(V(Math.sin(lt * .2) * 1.5, 0.4, mode === 'hero' ? lerp(13, 11, lt / dur) : 12), V(0, 0.5, 0));
      } else if (mode === 'merge') {
        u.grid.visible = true; const tm = dur - 0.6, k = clamp(lt / tm), a = 2 + Math.pow(k, 2) * 30, rad = lerp(2.2, 0.05, Math.pow(k, 1.6));
        if (k < 1) { u.bhA.visible = u.bhB.visible = true; u.bhA.position.set(Math.cos(a) * rad, 0, Math.sin(a) * rad); u.bhB.position.set(-Math.cos(a) * rad, 0, -Math.sin(a) * rad); u.bhA.update(t, cam); u.bhB.update(t + 1, cam); }
        else { u.bh.visible = true; u.bh.update(t, cam); u.bh.scale.setScalar(0.8); stage.flashExtra = 0.4 * Math.exp(-(lt - tm) * 6); }
        u.waves.forEach((w, i) => w.update(((lt * (1 + k * 2) + i * 0.3) % 1.5), 1.5, 0.5, 7));
        look(V(0, 4.5, 10), V(0, 0, 0));
      } else if (mode === 'hist' || mode === 'gap') { histo(mode === 'gap' ? clamp((lt - 0.4) / 0.3) : 0); look(V(Math.sin(lt * .3) * 1.5, 0.8, 13), V(0, 0.6, 0)); }
      else if (mode === 'outro') {
        const b = sc.t1 - sc.t0 - 1.2; u.blink.visible = true; u.blink.position.set(0.6, 0.8, 0); u.blink.material.uniforms.uOp.value = lt < b ? 1 : Math.max(0, 1 - (lt - b) / 0.15);
        u.ring.visible = true; u.ring.position.copy(u.blink.position); u.ring.update(t, clamp((lt - 0.3) / 0.4)); look(V(0, 0.3, lerp(8, 10, lt / dur)), V(0.3, 0.6, 0));
      }
    },
  };
  return S;
}
