import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, glowMat, std, fresnelMat, waterPlane, RoundedBoxGeometry } from '/engine/props.js';
import { terrain, hud, glowSprite } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const lumpGeo = (seed, r = 1) => { const g = new THREE.IcosahedronGeometry(r, 4), p = g.attributes.position, R = rng(seed); const a = [R() * 6, R() * 6, R() * 6];
    for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)); const n = 1 + 0.14 * Math.sin(v.x * 3 + a[0]) * Math.cos(v.y * 2.7 + a[1]) + 0.07 * Math.sin(v.z * 6 + a[2]); v.multiplyScalar(n); p.setXYZ(i, v.x * 1.15, v.y * 0.85, v.z); } g.computeVertexNormals(); return g; };
  function plesio() {
    const g = new THREE.Group(), skin = std('#4a6a72', 0.55, 0.05, { emissive: '#06100f' });
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), skin); body.scale.set(0.9, 0.55, 1.8); g.add(body);
    const neck = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0.1, 1.5), V(0, 0.5, 2.6), V(0, 0.9, 3.7), V(0, 1.0, 4.6)]), 40, 0.2, 12), skin); g.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 20, 12), skin); head.scale.set(0.9, 0.7, 1.6); head.position.set(0, 1.0, 4.85); g.add(head);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.8, 16), skin); tail.rotation.x = -Math.PI / 2; tail.position.z = -2.3; g.add(tail);
    const fl = [[1, 0.9], [-1, 0.9], [1, -0.9], [-1, -0.9]].map(([x, z]) => { const piv = new THREE.Group(); piv.position.set(x * 0.7, -0.15, z); const f = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), skin); f.scale.set(1.0, 0.07, 0.3); f.position.x = x * 0.9; f.rotation.y = -x * 0.4 * Math.sign(z); piv.add(f); g.add(piv); piv.userData.x = x; return piv; });
    g.anim = t => fl.forEach((p, i) => p.rotation.z = p.userData.x * Math.sin(t * 2.4 + (i > 1 ? 1 : 0)) * 0.45);
    return g;
  }
  const S = {};
  S.vomit = {
    build(sc) {
      const g = new THREE.Group();
      const lump = new THREE.Mesh(lumpGeo(3, 1.4), std('#6a5a44', 0.9, 0)); g.add(lump);
      const xray = new THREE.Mesh(lumpGeo(3, 1.42), fresnelMat({ color: '#9fe8ff', body: 0.05, rim: 1.2, additive: true })); g.add(xray);
      const inner = new THREE.Group(); const R = rng(5);
      for (let i = 0; i < 9; i++) { const sh = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), glowMat('#ffe0b0', 1.3, { side: THREE.DoubleSide })); sh.scale.set(1, 0.4, 1); sh.position.set((R() - .5) * 1.6, (R() - .5) * 1.0, (R() - .5) * 1.4); sh.rotation.set(R() * 6, R() * 6, 0); inner.add(sh); }
      for (let i = 0; i < 5; i++) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.9, 10), glowMat('#ffd84d', 1.6)); b.position.set((R() - .5) * 1.4, (R() - .5) * 0.8, (R() - .5) * 1.2); b.rotation.set(R() * 6, R() * 6, R() * 6); inner.add(b); }
      for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.05, 6, 10), glowMat('#ff9ad0', 1.4)); c.position.set((R() - .5) * 1.4, (R() - .5) * 0.8, (R() - .5) * 1.2); inner.add(c); }
      g.add(inner);
      const NL = 22, lumps = new THREE.InstancedMesh(lumpGeo(7, 1), std('#6a5a44', 0.9, 0), NL); const ld = [...Array(NL)].map((_, i) => ({ p: V((R() - .5) * 7, 0, (R() - .5) * 5), s: 0.2 + R() * 0.35, r: R() * 6 })); g.add(lumps);
      const bed = terrain({ size: 30, low: '#1c2a2a', high: '#4a5a50', amp: 0.4, freq: 0.2, seed: 6 }); bed.position.y = -0.6; g.add(bed);
      const sea = waterPlane(60, '#0d4a5e', 120); sea.position.y = 4; g.add(sea);
      const rig = new THREE.Group(); [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 7, 10), std('#c9b23a', 0.5, 0.6)); l.position.set(x * 1.3, 1, z * 1.3); rig.add(l); });
      const deck = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.4, 3.6, 2, 0.05), std('#8a8f9a', 0.5, 0.6)); deck.position.y = 4.6; rig.add(deck); const der = new THREE.Mesh(new THREE.ConeGeometry(0.8, 2.6, 4, 1, true), new THREE.MeshBasicMaterial({ color: '#d8d0a0', wireframe: true })); der.position.y = 6.1; rig.add(der);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), std('#ccc', 0.3, 0.9)); rig.add(pipe); g.add(rig);
      const pl = plesio(); g.add(pl); const pellet = new THREE.Mesh(lumpGeo(9, 0.25), std('#6a5a44', 0.9, 0)); g.add(pellet);
      const ring = hud({ r: 2.1, color: '#ffd84d' }); g.add(ring); const rays = glowSprite('#9fe8ff', 12, 0.25, 2); g.add(rays);
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const lB = new Label(ov, 'BELEMNITES', { size: 40, accent: true }), lS = new Label(ov, 'SHELLS', { size: 40 }), lC = new Label(ov, 'SEA LILIES', { size: 40 }), lN = new Label(ov, 'NORWAY', { size: 44 }), lW = new Label(ov, 'WALNUT → MANGO', { size: 42, accent: true });
      g.userData = { lump, xray, inner, lumps, ld, bed, sea, rig, pipe, pl, pellet, ring, rays, ov, lB, lS, lC, lN, lW }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); [u.lB, u.lS, u.lC, u.lN, u.lW].forEach(l => l.update(stage, V(), 0));
      u.lump.material.transparent = true; u.lump.material.opacity = 1; u.lump.rotation.set(0.3, t * 0.4, 0); u.xray.rotation.copy(u.lump.rotation); u.inner.rotation.copy(u.lump.rotation);
      const xr = k => { u.lump.visible = k < 0.99; u.lump.material.opacity = 1 - k; u.lump.material.depthWrite = k < 0.5; u.xray.visible = u.inner.visible = k > 0.01; u.inner.scale.setScalar(Math.max(0.001, k)); };
      if (mode === 'hero' || mode === 'name' || mode === 'inside' || mode === 'outro') {
        const k = mode === 'hero' ? ease.inOutCubic(remap(lt, 0.8, 1.5)) : mode === 'name' ? 0 : 1; xr(k); u.ring.visible = mode === 'name'; u.ring.update(t, clamp(lt / 0.4)); u.ring.lookAt(stage.camera.position);
        if (mode === 'inside') { u.lS.update(stage, u.inner.children[0].getWorldPosition(V()), clamp((lt - 0.3) / 0.3), 0, 60); u.lC.update(stage, u.inner.children[15].getWorldPosition(V()), clamp((lt - 1.0) / 0.3), 0, -60); u.lB.update(stage, u.inner.children[10].getWorldPosition(V()), clamp((lt - 2.0) / 0.3), 0, 60); }
        const z = mode === 'outro' ? lerp(8, 11, lt / dur) : lerp(9, 8, lt / dur); look(V(Math.sin(lt * .3) * 1.5, 0.8, z), V(0, 0.4, 0));
      } else if (mode === 'drill') {
        u.rig.visible = u.sea.visible = u.bed.visible = true; u.sea.material.uniforms.uT.value = t; stage.setTheme('ocean'); const d = ease.inOutCubic(remap(lt, 0.3, dur - 0.3));
        u.pipe.scale.y = Math.max(0.01, 4.4 + d * 1.5); u.pipe.position.y = 4.4 - (4.4 + d * 1.5) / 2; u.lN.update(stage, V(0, 6.8, 0), clamp((lt - 0.3) / 0.3), 0, 40); look(V(12, 5, 18), V(0, 2.5, 0));
      } else if (mode === 'lumps') {
        u.lumps.visible = u.bed.visible = true; u.ld.forEach((d, i) => setInstance(u.lumps, i, d.p.clone().add(V(0, d.s * 0.6 - 0.4, 0)), d.s * Math.max(0.001, ease.outBack(clamp((lt - i * 0.05) / 0.3))), [0, d.r, 0])); u.lumps.instanceMatrix.needsUpdate = true;
        u.lW.update(stage, V(0, 0.5, 0), clamp((lt - 1) / 0.3), 0, 200); look(V(Math.sin(lt * .2) * 2, 5, 8), V(0, -0.3, 0));
      } else if (mode === 'plesio' || mode === 'swim') {
        u.pl.visible = true; u.pl.anim(t); u.rays.visible = true; u.rays.position.set(0, 8, -5); stage.setTheme('ocean'); u.bed.visible = true; u.bed.position.y = -3;
        if (mode === 'plesio') { u.pl.position.set(0, Math.sin(t) * 0.2, 0); u.pl.rotation.set(0, t * 0.25, 0); look(V(9, 4, 11), V(0, 0.6, 0.8)); }
        else { const k = ease.inOutSine(lt / dur); u.pl.position.set(lerp(-4, 3, k), lerp(-1.6, 1.6, k), 0); u.pl.rotation.set(-0.3, Math.PI / 2, 0);
          const ej = sc.t1 - sc.t0 - 1.4; if (lt > ej) { u.pellet.visible = true; const e = lt - ej; u.pellet.position.set(u.pl.position.x + 4.6 + e * 1.5, u.pl.position.y + 1 - e * e * 2, 0); }
          look(V(0, 1, 15), V(0.5, 0.4, 0)); }
      }
      if (mode !== 'plesio' && mode !== 'swim') u.bed.position.y = -0.6;
    },
  };
  return S;
}
