import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, stars, glowMat, std, RoundedBoxGeometry } from '/engine/props.js';
import { blackHole, hud, glowSprite, warp } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.bhs = {
    build(sc) {
      const g = new THREE.Group(); g.add(stars(1500, 70));
      const bh = blackHole({ r: 0.9, rIn: 1.4, rOut: 3.6 }); g.add(bh);
      const a = blackHole({ r: 0.6, rIn: 0.9, rOut: 2.2, speed: 1.6 }), b = blackHole({ r: 0.5, rIn: 0.8, rOut: 1.9, speed: 1.6 }); g.add(a, b);
      const xx = new THREE.Group(); [1, -1].forEach(sg => { const m = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.25, 0.1), glowMat('#ff3b4f', 2.2)); m.rotation.z = sg * Math.PI / 4; xx.add(m); }); g.add(xx);
      const NP = 200, pr = rng(4), parts = new THREE.InstancedMesh(new THREE.OctahedronGeometry(0.06, 0), glowMat('#62f0ff', 2), NP); const pd = [...Array(NP)].map(() => ({ p: V(pr() - .5, pr() - .5, pr() - .5).multiplyScalar(6), g: V((pr() - .5) * 0.3, (pr() - .5) * 0.3, 0) })); g.add(parts);
      const key = hud({ r: 1.6, color: '#ffd84d' }); g.add(key);
      const sat = new THREE.Group(); const body = new THREE.Mesh(new RoundedBoxGeometry(1, 1.4, 1, 3, 0.06), std('#c9a23a', 0.4, 0.8)); sat.add(body); [1, -1].forEach(sd => { const p = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 0.9), std('#1a2a6a', 0.3, 0.6, { emissive: '#0a1030' })); p.position.x = sd * 1.8; sat.add(p); }); g.add(sat);
      const gam = warp({ n: 120, color: '#b08aff' }); g.add(gam);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lE = new Label(ov, 'ENTROPY ↓', { size: 50, accent: true }), lF = new Label(ov, 'GAMMA-RAY TELESCOPE', { size: 40 }), lM = new Label(ov, 'MAX SPIN', { size: 46, accent: true });
      g.userData = { bh, a, b, xx, parts, pd, key, sat, gam, ov, lE, lF, lM }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode, cam = stage.camera; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); g.children[0].visible = true; [u.lE, u.lF, u.lM].forEach(l => l.update(stage, V(), 0));
      const one = (sp = 1, s = 1) => { u.bh.visible = true; u.bh.scale.setScalar(s); u.bh.update(t * sp, cam); };
      if (mode === 'hero') { one(1); const sh = 0.3 * Math.sin(lt * 3); u.bh.scale.set(1 + Math.max(0, sh) * 0.3, 1, 1); look(V(0, 2.2, lerp(13, 11, lt / dur)), V(0, 0.4, 0)); }
      else if (mode === 'no') { one(); u.xx.visible = true; u.xx.position.z = 3; u.xx.scale.setScalar(Math.max(0.001, ease.outBack(clamp((lt - 0.3) / 0.2)))); look(V(0, 2, 12), V(0, 0.4, 0)); }
      else if (mode === 'entropy') { one(0.5, 0.7); u.parts.visible = true; u.pd.forEach((p, i) => setInstance(u.parts, i, p.p.clone().add(p.g.clone().multiplyScalar(Math.sin(t * 3 + i))), 1, [t, t, 0])); u.parts.instanceMatrix.needsUpdate = true;
        u.lE.update(stage, V(0, 2.6, 0), clamp((lt - 1.2) / 0.3), 0, 40); look(V(0, 2, 12), V(0, 0.4, 0)); }
      else if (mode === 'loop1') { one(); u.key.visible = true; u.key.position.set(0, 0, 2.5); u.key.update(t * 3, clamp(lt / 0.3)); look(V(0, 1.5, 11), V(0, 0.4, 0)); }
      else if (mode === 'spin') { one(lerp(1, 6, ease.inCubicX ? 0 : remap(lt, 0, dur))); u.lM.update(stage, V(0, -2, 0), clamp((lt - 1.4) / 0.3), 0, -40); stage.shake = remap(lt, 1, dur) * 0.5; look(V(Math.sin(t * .5) * 3, 3, 11), V(0, 0.4, 0)); }
      else if (mode === 'split' || mode === 'outro') { const s = mode === 'split' ? remap(lt, 1.6, 2.8) : 1; const k = ease.inOutCubic(s);
        if (s <= 0) { one(5, 1); u.bh.scale.set(1 + remap(lt, 0.5, 1.6) * 0.5, 1, 1); }
        else { const d = mode === 'outro' ? lerp(1.6, 3.5, lt / dur) : lerp(0.2, 1.6, k); u.a.visible = u.b.visible = true; u.a.position.set(-d, 0.1 * d, 0); u.b.position.set(d, -0.1 * d, 0); u.a.update(t * 2, cam); u.b.update(t * 2 + 1, cam); if (mode === 'split') stage.flashExtra = 0.4 * Math.exp(-(lt - 2.6) * 5) * (lt > 2.6 ? 1 : 0); }
        look(V(0, 2.5, mode === 'outro' ? lerp(12, 16, lt / dur) : 13), V(0, 0.4, 0)); }
      else if (mode === 'search') { u.sat.visible = true; u.sat.position.set(0, -1.6, 2); u.sat.rotation.set(0.3, t * 0.2, 0); u.gam.visible = true; u.gam.update(t, 0.6, 0.8); u.lF.update(stage, u.sat.position, clamp((lt - 0.4) / 0.3), 0, -120); one(0.5, 0.5); u.bh.position.set(0, 2.2, -6); look(V(0, 0.5, 10), V(0, 0.4, 0)); }
      if (mode !== 'search') u.bh.position.set(0, 0, 0);
    },
  };
  return S;
}
