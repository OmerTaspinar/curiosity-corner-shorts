import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, glowMat, fresnelMat, std, waterPlane, RoundedBoxGeometry } from '/engine/props.js';
import { terrain, hud, glowSprite, gridFloor } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const chitin = std('#4a2414', 0.6, 0.15, { emissive: '#0c0301' }), stone = std('#8d8478', 0.95, 0);
  function scorpion() {
    const g = new THREE.Group(), parts = [];
    const add = (m) => { parts.push(m); return m; };
    const seg = (w, l, h) => add(new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), chitin)).scale.set(w, h, l) && parts[parts.length - 1];
    const carap = seg(0.55, 0.5, 0.22); carap.position.set(0, 0.35, 0.9); g.add(carap);
    for (let i = 0; i < 7; i++) { const s = seg(0.6 - i * 0.03, 0.2, 0.2); s.position.set(0, 0.36, 0.45 - i * 0.3); g.add(s); }
    const tail = new THREE.Group(); tail.position.set(0, 0.38, -1.6); g.add(tail); const tailSegs = []; let par = tail;
    for (let i = 0; i < 6; i++) { const j = new THREE.Group(); j.position.z = i ? -0.36 : 0; par.add(j); const s = seg(0.17 - i * 0.012, 0.21, 0.15); s.position.z = -0.18; j.add(s); tailSegs.push(j); par = j; }
    const sting = add(new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.4, 12), chitin)); sting.rotation.x = -Math.PI / 2 - 0.6; sting.position.set(0, -0.1, -0.5); par.add(sting);
    const bulb = seg(0.16, 0.2, 0.15); bulb.position.z = -0.25; par.add(bulb);
    const claws = [1, -1].map(sd => { const arm = new THREE.Group(); arm.position.set(sd * 0.4, 0.33, 1.2); g.add(arm);
      const a1 = seg(0.09, 0.45, 0.09); a1.position.set(sd * 0.25, 0, 0.2); a1.rotation.y = sd * 0.9; arm.add(a1);
      const fore = new THREE.Group(); fore.position.set(sd * 0.55, 0, 0.45); arm.add(fore);
      const a2 = seg(0.1, 0.4, 0.1); a2.position.z = 0.3; a2.rotation.y = -sd * 0.4; fore.add(a2);
      const hand = seg(0.26, 0.42, 0.18); hand.position.set(-sd * 0.15, 0, 0.85); fore.add(hand);
      const fA = seg(0.07, 0.4, 0.07); fA.position.set(-sd * 0.25, 0, 1.3); fore.add(fA); const fB = seg(0.06, 0.38, 0.06); fB.position.set(-sd * 0.05, 0, 1.3); fore.add(fB);
      return { arm, fore, fA, fB, sd }; });
    const legs = []; for (let i = 0; i < 4; i++) for (const sd of [1, -1]) { const L = new THREE.Group(); L.position.set(sd * 0.45, 0.3, 0.65 - i * 0.32); g.add(L);
      const up = seg(0.32, 0.05, 0.05); up.position.set(sd * 0.25, 0.12, 0); up.rotation.z = sd * 0.5; L.add(up); const lo = seg(0.34, 0.04, 0.04); lo.position.set(sd * 0.62, -0.05, 0); lo.rotation.z = sd * -0.7; L.add(lo); legs.push({ L, sd, i }); }
    g.userData = { parts, tailSegs, claws, legs, tail };
    g.setMat = m => parts.forEach(p => p.material = m);
    g.animate = (t, walk = 0, tailUp = 1) => { tailSegs.forEach((j, i) => j.rotation.x = (i === 0 ? 0.5 : 0.42) * tailUp + Math.sin(t * 1.5 + i * 0.5) * 0.04);
      claws.forEach(c => { const o = 0.2 + 0.15 * Math.sin(t * 2.2 + c.sd); c.fA.rotation.y = c.sd * o; c.fB.rotation.y = -c.sd * o; c.arm.rotation.y = Math.sin(t * 0.9 + c.sd) * 0.08; });
      legs.forEach(l => { l.L.rotation.y = Math.sin(t * 6 * walk + l.i * 1.4 + (l.sd > 0 ? 0 : Math.PI)) * 0.25 * walk; l.L.rotation.z = Math.max(0, Math.sin(t * 6 * walk + l.i * 1.4 + (l.sd > 0 ? 0 : Math.PI))) * 0.15 * walk * l.sd; }); };
    return g;
  }
  const S = {};
  S.scorp = {
    build(sc) {
      const g = new THREE.Group(); const sco = scorpion(); g.add(sco);
      const slab = new THREE.Mesh(new RoundedBoxGeometry(5.5, 0.5, 6.5, 4, 0.15), std('#6e665c', 0.95, 0)); slab.position.y = -0.05; g.add(slab);
      const louse = new THREE.Group(); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: C('#62f0ff').multiplyScalar(1.4), wireframe: true, toneMapped: false, transparent: true }));
        m.scale.set(0.9 - Math.abs(i - 4) * 0.07, 0.45, 0.2); m.position.z = 1.2 - i * 0.3; louse.add(m); } g.add(louse);
      const land = terrain({ size: 34, low: '#3d3326', high: '#8a7458', amp: 0.7, freq: 0.12, seed: 5 }); land.position.y = -0.25; g.add(land);
      const plants = new THREE.Group(); const pr = rng(4); for (let i = 0; i < 70; i++) { const h = 0.3 + pr() * 0.9; const st = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.025, h, 5), std('#5f7a32', 0.8, 0)); const x = (pr() - .5) * 14, z = (pr() - .5) * 12 - 2; if (Math.hypot(x, z) < 2.2) continue;
        st.position.set(x, h / 2 - 0.2, z); st.rotation.z = (pr() - .5) * 0.3; plants.add(st); const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), std('#c9a23a', 0.6, 0)); tip.position.set(x, h - 0.2, z); plants.add(tip); } g.add(plants);
      const water = waterPlane(30, '#2b5a52', 120); water.position.y = 0.22; water.material.uniforms.uOp.value = 0.72; g.add(water);
      const ruler = new THREE.Group(); const bar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.04, 0.04), glowMat('#ffd84d', 2)); ruler.add(bar);
      for (let i = 0; i <= 10; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(0.03, i % 5 ? 0.12 : 0.26, 0.03), glowMat('#ffd84d', 2)); tk.position.x = -2.3 + i * 0.46; ruler.add(tk); } g.add(ruler);
      const caseG = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 7.2), fresnelMat({ color: '#bfe9ff', body: 0.03, rim: 0.6 })); caseG.position.y = 1.2; g.add(caseG);
      const plinth = new THREE.Mesh(new RoundedBoxGeometry(6.4, 1.2, 7.6, 4, 0.1), std('#1a1626', 0.5, 0.3)); plinth.position.y = -0.9; g.add(plinth);
      const fl = gridFloor({ op: 0.12 }); fl.position.y = -1.5; g.add(fl);
      const ring = hud({ r: 2.6, color: '#ffd84d' }); g.add(ring);
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const q = new Label(ov, 'WOODLOUSE?', { size: 52, accent: true }), lm = new Label(ov, '≈ 1 METER', { size: 56, accent: true }), lc = new Label(ov, 'CLAWS 16+ CM', { size: 42 }), ln = new Label(ov, 'PRAEARCTURUS GIGAS', { size: 42, accent: true });
      g.userData = { sco, slab, louse, land, plants, water, ruler, caseG, plinth, fl, ring, ov, q, lm, lc, ln }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); [u.q, u.lm, u.lc, u.ln].forEach(l => l.update(stage, V(), 0));
      u.sco.visible = true; u.sco.setMat(chitin); u.sco.position.set(0, 0, 0); u.sco.rotation.set(0, 0, 0); u.sco.scale.setScalar(1); u.sco.animate(t, 0, 1); u.sco.userData.tail.visible = true;
      if (mode === 'hero') {
        u.land.visible = true; u.sco.animate(t, 0, 1); u.sco.rotation.y = -0.5; stage.bgMat.uniforms.uGlowAmt.value = 0.5;
        const k = ease.outExpo(lt / 1.2); u.sco.rotation.y = 0.25; look(V(lerp(0.5, 1.2, k), lerp(3.2, 5.5, k), lerp(4.5, 6.8, k)), V(0, 0.2, -0.4));
      } else if (mode === 'fossil') {
        u.slab.visible = true; u.louse.visible = true; u.sco.setMat(stone); u.sco.userData.tail.visible = false; u.sco.position.y = -0.22; u.sco.animate(0, 0, 0.0);
        u.louse.position.set(0, 1.6 + Math.sin(t * 1.5) * 0.08, 0); u.louse.rotation.y = t * 0.4; u.louse.children.forEach(m => m.material.opacity = clamp((lt - 0.8) / 0.4));
        u.q.update(stage, V(0, 2.2, 0), clamp((lt - 1.0) / 0.3), 0, 40);
        look(V(Math.sin(lt * .3) * 2, 6.5, 6.5), V(0, 0.4, 0));
      } else if (mode === 'reveal') {
        u.slab.visible = true; const k = remap(lt, 0.15, 0.25); u.sco.setMat(k < 1 ? stone : chitin); u.sco.position.y = lerp(-0.22, 0.3, ease.outBack(remap(lt, 0.2, 0.8)));
        u.sco.userData.tail.visible = lt > 0.2; u.sco.animate(t, 0, ease.outBack(remap(lt, 0.2, 1.0))); stage.flashExtra = 0.35 * Math.exp(-Math.abs(lt - 0.22) * 12);
        u.ring.visible = true; u.ring.position.set(0, 0.4, 0); u.ring.rotation.x = -Math.PI / 2; u.ring.update(t, clamp((lt - 0.3) / 0.4));
        look(V(1.8, 5.5, 6.5), V(0, 0.2, -0.3));
      } else if (mode === 'size') {
        u.fl.visible = true; u.ruler.visible = true; u.ruler.position.set(1.7, 0.02, -0.6); u.ruler.rotation.y = Math.PI / 2; u.ruler.scale.x = Math.max(0.01, ease.outCubic(remap(lt, 0.3, 1.2)));
        
        u.lm.update(stage, V(1.7, 0.02, -0.6), clamp((lt - 0.9) / 0.3), 110, 0); u.lc.update(stage, V(2.2, 0.4, 0.4), clamp((lt - 1.8) / 0.3), 0, 70); u.ln.update(stage, V(0, 1.2, 0), clamp((lt - 0.2) / 0.3) * (1 - remap(lt, 1.4, 1.7)), 0, 80);
        look(V(0.6, 7.5, 4.2), V(0.3, 0, -0.5));
      } else if (mode === 'world' || mode === 'outro') {
        if (mode === 'world') { u.land.visible = u.plants.visible = true; u.sco.position.z = lerp(-0.5, 0.8, lt / dur); u.sco.animate(t, 1, 1); stage.bgMat.uniforms.uGlowAmt.value = 0.55;
          const k = ease.inOutSine(lt / dur); look(V(lerp(-3, 3, k), lerp(3.5, 4.5, k), lerp(6.5, 7.5, k)), V(0, 0.2, 0)); }
        else { u.caseG.visible = u.plinth.visible = u.fl.visible = true; u.sco.position.y = 0.05; u.sco.rotation.y = t * 0.15;
          const k = ease.inOutSine(lt / dur); look(V(lerp(3, 5, k), lerp(3, 4.5, k), lerp(8, 12, k)), V(0, 0.4, 0)); }
      } else if (mode === 'water') {
        u.water.visible = u.land.visible = true; u.water.material.uniforms.uT.value = t; u.sco.position.y = -0.15; u.sco.animate(t, 0.6, 1); u.sco.position.z = lerp(-0.6, 0.6, lt / dur);
        look(V(2.8, 4.2, 6.2), V(0, 0.1, -0.2));
      }
    },
  };
  return S;
}
