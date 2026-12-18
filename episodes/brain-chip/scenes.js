import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, DynText, setInstance, soundRing } from '/engine/kit.js';
import { V, C, glowMat, fresnelMat, std, RoundedBoxGeometry } from '/engine/props.js';
import { neuronNet, gridFloor, hud, glowSprite } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.neuro = {
    build(sc) {
      const g = new THREE.Group(); const fl = gridFloor({ op: 0.15, color: '#7dffb0' }); fl.position.y = -3.2; g.add(fl);
      const cube = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(5, 5, 5)), new THREE.LineBasicMaterial({ color: C('#62f0ff').multiplyScalar(1.6), toneMapped: false, transparent: true })); g.add(cube);
      const lp = []; const n = 5; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const a = -2.5 + i * 5 / n, b = -2.5 + j * 5 / n; lp.push(a, b, -2.5, a, b, 2.5, a, -2.5, b, a, 2.5, b, -2.5, a, b, 2.5, a, b); }
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
      const mesh = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: C('#9fb8ff').multiplyScalar(0.8), toneMapped: false, transparent: true, opacity: 0.35 })); g.add(mesh);
      const NE = 36, el = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), glowMat('#ffd84d', 2), NE); const er = rng(3); const ep = [];
      for (let i = 0; i < NE; i++) { const p = V(-2.5 + Math.floor(er() * 6) * 1, -2.5 + Math.floor(er() * 6) * 1, -2.5 + Math.floor(er() * 6) * 1); ep.push(p); setInstance(el, i, p, 1, [0, 0, 0]); } g.add(el);
      const net = neuronNet({ n: 110, R: 2.4, link: 1.05, color: '#7dffb0', pulse: '#ffd84d', seed: 5 }); g.add(net);
      const somaS = net.userData.nodes.map((p, i) => 0.06 + ((i * 37) % 10) / 100);
      const inA = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.8, 0.2, 3, 0.05), glowMat('#62f0ff', 1)); inA.position.set(-3.6, 0.9, 0); g.add(inA);
      const inB = inA.clone(); inB.material = glowMat('#ff6fa8', 1); inB.position.set(-3.6, -0.9, 0); g.add(inB);
      const outs = [0, 1].map(i => { const o = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 12), glowMat(i ? '#ff6fa8' : '#62f0ff', 1)); o.position.set(3.6, i ? -0.9 : 0.9, 0); g.add(o); return o; });
      const chip = new THREE.Group(); const die = new THREE.Mesh(new RoundedBoxGeometry(3, 0.35, 3, 3, 0.05), std('#1c2230', 0.4, 0.7)); chip.add(die);
      for (let i = 0; i < 10; i++) for (const sd of [1, -1]) { const pin = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.4), std('#d8d8d8', 0.3, 1)); pin.position.set(-1.35 + i * 0.3, -0.1, sd * 1.65); chip.add(pin); const p2 = pin.clone(); p2.rotation.y = Math.PI / 2; p2.position.set(sd * 1.65, -0.1, -1.35 + i * 0.3); chip.add(p2); }
      g.add(chip); const rings = [0, 1, 2].map(() => { const r = soundRing(C('#7dffb0')); g.add(r); return r; });
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const month = new DynText(ov, { size: 120, fill: '#ffffff', strokeW: 10, glow: '#7dffb0', maxChars: 10 });
      const lA = new Label(ov, 'WHERE', { size: 40 }), lB = new Label(ov, 'WHEN', { size: 40 }), lN = new Label(ov, 'LIVING NEURONS', { size: 42, accent: true });
      g.userData = { fl, cube, mesh, el, ep, net, somaS, inA, inB, outs, chip, rings, ov, month, lA, lB, lN }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; });
      [u.lA, u.lB, u.lN].forEach(l => l.update(stage, V(), 0)); u.month.mesh.visible = false; u.fl.visible = true; u.rings.forEach(r => r.visible = false);
      const N = u.net.userData.nodes, E = u.net.userData.edges, soma = u.net.userData.soma, lines = u.net.userData.lines;
      soma.material.color.set(C('#7dffb0').multiplyScalar(1.8)); lines.geometry.setDrawRange(0, Infinity);
      const grow = k => { N.forEach((p, i) => setInstance(soma, i, p, u.somaS[i] * clamp(k * N.length - i), [0, 0, 0])); soma.instanceMatrix.needsUpdate = true; };
      const links = k => lines.geometry.setDrawRange(0, Math.floor(E.length * 2 * clamp(k)));
      const frame = (a = 1) => { u.cube.visible = u.mesh.visible = u.el.visible = true; u.cube.material.opacity = a; u.mesh.material.opacity = 0.35 * a; };
      const spin = (r = 13, y = 2.5) => look(V(Math.sin(t * 0.18) * r, y, Math.cos(t * 0.18) * r), V(0, 0.2, 0));
      if (mode === 'hero') {
        frame(); u.net.visible = true; grow(1); links(1); u.net.update(t, 1); const beat = Math.exp(-((lt % 0.9) * 6)); soma.material.color.set(C('#7dffb0').multiplyScalar(1.4 + 1.6 * beat));
        u.rings.forEach((r, i) => { r.update(lt - 0.2 - i * 0.3, 1.5, 1, 6); r.lookAt(stage.camera.position); });
        look(V(Math.sin(lt * .4) * 3, 2, lerp(17, 14, ease.outCubic(lt / dur))), V(0, 0.4, 0));
      } else if (mode === 'mesh') {
        frame(clamp(lt / 0.6)); u.mesh.material.opacity = 0.35 * clamp(lt / 0.8); spin(15, 3);
      } else if (mode === 'grow') {
        frame(0.6); u.net.visible = true; grow(ease.outCubic(remap(lt, 0.2, dur - 0.3))); links(0); u.net.update(t, 0); u.lN.update(stage, V(0, 2.6, 0), clamp((lt - 1) / 0.3), 0, 40); spin(14, 2.5);
      } else if (mode === 'wire') {
        frame(0.5); u.net.visible = true; grow(1); links(ease.inOutCubic(remap(lt, 0.1, dur - 0.4))); u.net.update(t, remap(lt, 0.4, dur)); soma.material.color.set(C('#7dffb0').multiplyScalar(1.8)); spin(13, 2);
      } else if (mode === 'learn') {
        frame(0.35); u.net.visible = true; grow(1); links(1); u.net.update(t, 1); u.inA.visible = u.inB.visible = true; u.outs.forEach(o => o.visible = true);
        const ph = lt % 2.2 < 1.1 ? 0 : 1, f = Math.exp(-((lt % 1.1) * 5));
        u.inA.material.color.set(C('#62f0ff').multiplyScalar(0.4 + (ph === 0 ? 2.4 * f : 0))); u.inB.material.color.set(C('#ff6fa8').multiplyScalar(0.4 + (ph === 1 ? 2.4 * f : 0)));
        u.outs[0].material.color.set(C('#62f0ff').multiplyScalar(0.4 + (ph === 0 ? 2.4 * Math.exp(-(((lt % 1.1) - 0.4) ** 2) * 20) : 0)));
        u.outs[1].material.color.set(C('#ff6fa8').multiplyScalar(0.4 + (ph === 1 ? 2.4 * Math.exp(-(((lt % 1.1) - 0.4) ** 2) * 20) : 0)));
        u.lA.update(stage, u.inA.position, clamp((lt - 0.3) / 0.3), 0, 70); u.lB.update(stage, u.inB.position, clamp((lt - 0.6) / 0.3), 0, -70);
        look(V(0, 1, 16), V(0, 0.4, 0)); g.scale.setScalar(0.8);
      } else if (mode === 'months') {
        frame(0.6); u.net.visible = true; grow(1); links(1); u.net.update(t, 0.7); const m = 1 + Math.floor(clamp((lt - 0.2) / (dur - 0.7)) * 5.999);
        u.month.mesh.visible = true; u.month.set(`MONTH ${m}`); u.month.mesh.position.set(0, -60, 0); u.month.mesh.material.opacity = clamp(lt / 0.2); spin(15, 3);
      } else if (mode === 'outro') {
        const k = ease.inOutCubic(remap(lt, 0.4, dur - 0.4)); u.chip.visible = true; u.chip.position.set(0, lerp(0, -2.6, k), 0); u.chip.scale.setScalar(lerp(1.2, 0.6, k)); u.chip.rotation.y = t * 0.3;
        u.net.visible = true; grow(k); links(k); u.net.update(t, k); u.net.position.y = 0.6; u.net.scale.setScalar(lerp(0.3, 1, k)); spin(14, 2.5);
      }
      if (mode !== 'learn') g.scale.setScalar(1); if (mode !== 'outro') u.net.position.y = 0, u.net.scale.setScalar(1);
    },
  };
  return S;
}
