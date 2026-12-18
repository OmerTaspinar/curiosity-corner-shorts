import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, DynText, setInstance, soundRing, textMesh } from '/engine/kit.js';
import { V, C, glowMat, fresnelMat, std, RoundedBoxGeometry } from '/engine/props.js';
import { gridFloor, hud, glowSprite, terrain } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const bitAt = lt => Math.floor(lt / 0.9) % 2;  // alternating 1/0
  const S = {};
  S.grav = {
    build(sc) {
      const g = new THREE.Group(); const fl = gridFloor({ op: 0.18 }); fl.position.y = -3; g.add(fl);
      // elevator shaft + counterweight
      const shaft = new THREE.Group(); shaft.position.x = -1.7; g.add(shaft);
      const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.6, 7, 1.6)), new THREE.LineBasicMaterial({ color: C('#7fb4ff').multiplyScalar(1.4), toneMapped: false })); frame.position.y = 0.5; shaft.add(frame);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(1.6, 7, 1.6), fresnelMat({ color: '#7fb4ff', body: 0.03, rim: 0.5 })); glass.position.y = 0.5; shaft.add(glass);
      const cw = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.4, 1.1, 4, 0.08), std('#8a96a8', 0.35, 0.9)); shaft.add(cw);
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 8), std('#cfd6e0', 0.3, 0.9)); shaft.add(cable);
      // brick wall
      const NB = 7 * 14, bricks = new THREE.InstancedMesh(new RoundedBoxGeometry(0.62, 0.26, 0.4, 2, 0.03), std('#a04a32', 0.85, 0), NB); g.add(bricks);
      const r = rng(3); let k = 0; for (let y = 0; y < 14; y++) for (let x = 0; x < 7; x++) { setInstance(bricks, k, V(0.1, -2.8 + y * 0.29, -2.1 + x * 0.66 + (y % 2) * 0.33), 1, [0, Math.PI / 2, 0]);
        bricks.setColorAt(k, C('#a04a32').multiplyScalar(0.75 + r() * 0.4)); k++; }
      bricks.instanceColor.needsUpdate = true;
      // gravimeter
      const meter = new THREE.Group(); meter.position.set(1.6, -2.2, 0); g.add(meter);
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.2, 1.0, 4, 0.12), std('#1d2433', 0.4, 0.6)); meter.add(body);
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.6), glowMat('#0b3a4a', 1)); screen.position.set(0, 0.15, 0.51); meter.add(screen);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 8), glowMat('#62f0ff', 2.5)); led.position.set(0.5, -0.4, 0.51); meter.add(led);
      const rings = [0, 1, 2, 3].map(() => { const s = soundRing(C('#9fe8ff')); s.rotation.y = Math.PI / 2; g.add(s); return s; });
      // icons for "no radio / light / wires"
      const icons = new THREE.Group(); g.add(icons);
      const ant = new THREE.Group(); ant.add(new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 4, 1, true), new THREE.MeshBasicMaterial({ color: C('#bfe9ff').multiplyScalar(1.5), wireframe: true, toneMapped: false })));
      [0.5, 0.8].forEach(rr => { const a = new THREE.Mesh(new THREE.TorusGeometry(rr, 0.03, 8, 48, Math.PI * 0.6), glowMat('#bfe9ff', 1.8)); a.position.y = 0.6; a.rotation.z = Math.PI * 0.2; ant.add(a); });
      const bulb = new THREE.Group(); bulb.add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 32, 16), fresnelMat({ color: '#ffe9a0', body: 0.3, rim: 1.2 }))); const bs = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.4, 24), std('#9aa4b5', 0.3, 0.9)); bs.position.y = -0.6; bulb.add(bs);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(-0.7, -0.4, 0), V(-0.2, 0.4, 0), V(0.2, -0.4, 0), V(0.7, 0.4, 0)]), 64, 0.07, 8), std('#ffb347', 0.4, 0.3));
      const ic = [ant, bulb, wire]; ic.forEach((o, i) => { o.position.set(0, 2.2 - i * 2.2, 0); icons.add(o); });
      const xs = ic.map((o, i) => { const x = new THREE.Group(); [1, -1].forEach(sg => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.13, 0.1), glowMat('#ff3b4f', 2.2)); b.rotation.z = sg * Math.PI / 4; x.add(b); }); x.position.copy(o.position).add(V(0, 0, 0.4)); icons.add(x); return x; });
      // underground cross-section for outro
      const ground = new THREE.Group(); ground.position.y = 1.4; g.add(ground);
      ['#5a4636', '#4a3a2e', '#3a2f28', '#2c2522'].forEach((c, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(5.4, 1.1, 3), std(c, 0.95, 0)); m.position.y = 1.2 - i * 1.1; ground.add(m); });
      const tunnel = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.9, 3.2), std('#120d0b', 1, 0)); tunnel.position.set(1.0, -2.85, 0.05); ground.add(tunnel);
      const lamp = glowSprite('#ffd27a', 1.6, 1.2); lamp.position.set(1.0, -2.65, 1.7); ground.add(lamp);
      const miner = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.35, 4, 12), std('#ffb000', 0.5, 0)); miner.position.set(1.0, -3.0, 1.7); ground.add(miner);
      const top = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.5, 0.6, 3, 0.08), std('#1d2433', 0.4, 0.6)); top.position.set(-1.4, 2.0, 1.0); ground.add(top);
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const bit = new DynText(ov, { size: 220, fill: '#ffffff', strokeW: 14, glow: '#62f0ff' });
      const word = new DynText(ov, { size: 150, fill: PAL.accent, strokeW: 12, glow: 'rgba(255,190,40,.7)', maxChars: 10 });
      const binary = new DynText(ov, { size: 52, fill: '#9fe8ff', strokeW: 5, maxChars: 30 });
      const lw = new Label(ov, '1.8 TONS', { size: 46, accent: true }), lm = new Label(ov, 'GRAVITY SENSOR', { size: 38 }), lr = new Label(ov, '1 BIT / MINUTE', { size: 44, accent: true });
      g.userData = { fl, shaft, cw, cable, bricks, meter, led, screen, rings, icons, ic, xs, ground, ov, bit, word, binary, lw, lm, lr }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode;
      u.shaft.visible = u.bricks.visible = u.meter.visible = u.fl.visible = true; u.icons.visible = u.ground.visible = false;
      [u.bit, u.word, u.binary].forEach(d => d.mesh.visible = false); [u.lw, u.lm, u.lr].forEach(l => l.update(stage, V(), 0)); u.rings.forEach(r => r.visible = false);
      const setW = y => { u.cw.position.y = y; u.cable.position.y = (y + 0.7 + 4) / 2; u.cable.scale.y = Math.max(0.01, 4 - (y + 0.7)); };
      const pulses = (t0, every = 0.9, n = 4) => u.rings.forEach((r, i) => { r.position.set(-1.7, u.cw.position.y, 0); r.update(((lt - t0) % every + every) % every + i * 0.0 - (i * every / n) % every, 1.6, 0.8, 5.2); });
      const ledOn = a => u.led.material.color.set(C('#62f0ff').multiplyScalar(0.4 + 2.4 * a));
      const showBit = (b, pos, a) => { u.bit.mesh.visible = true; u.bit.set(String(b)); const p = stage.project(pos); u.bit.mesh.position.set(p.x, p.y, 0); u.bit.mesh.material.opacity = a; };
      if (mode === 'hero') {
        const y = lerp(3, -1.2, ease.outBounce ? 0 : ease.inOutCubic(remap(lt, 0.3, 1.0))); setW(y); u.rings.forEach((r, i) => { r.position.set(-1.7, -1.2, 0); r.update(lt - 1.0 - i * 0.2, 1.6, 0.8, 6); });
        ledOn(Math.exp(-Math.max(0, lt - 1.4) * 3) * (lt > 1.4 ? 1 : 0)); stage.shake = lt > 1.0 && lt < 1.3 ? 1 : 0;
        look(V(lerp(9, 8, lt / dur), 2.2, lerp(10, 9, lt / dur)), V(0, -0.2, 0));
      } else if (mode === 'no') {
        u.shaft.visible = u.bricks.visible = u.meter.visible = false; u.icons.visible = true;
        u.ic.forEach((o, i) => { const k = clamp((lt - i * 0.15) / 0.3); o.scale.setScalar(Math.max(0.001, ease.outBack(k))); o.rotation.y = t * 0.6; });
        u.xs.forEach((x, i) => { const k = clamp((lt - 0.2 - i * 0.6) / 0.15); x.scale.setScalar(Math.max(0.001, 1 + 0.6 * (1 - k)) * (k > 0 ? 1 : 0.001)); });
        look(V(0, 0, 11.5), V(0, 0.2, 0));
      } else if (mode === 'lift') {
        setW(lerp(-2, 2.5, ease.inOutCubic(remap(lt, 0.2, dur - 0.3)))); u.lw.update(stage, V(-1.7, u.cw.position.y, 0.6), clamp((lt - 0.5) / 0.3), 0, 0);
        look(V(lerp(1, 3, lt / dur), lerp(0, 2, lt / dur), 9.5), V(-2.2, lerp(-0.2, 1.4, lt / dur), 0));
      } else if (mode === 'bits') {
        const b = lt < dur / 2 ? 1 : 0, k = ease.inOutCubic(remap(lt % (dur / 2), 0, 0.5)); setW(b ? lerp(-1.5, 2, k) : lerp(2, -1.5, k));
        showBit(b, V(-0.2, u.cw.position.y, 0), clamp((lt % (dur / 2)) / 0.2)); look(V(1.5, 0.6, 11), V(-1.2, 0.4, 0));
      } else if (mode === 'wall' || mode === 'decode') {
        const b = bitAt(lt), k = ease.inOutCubic(remap(lt % 0.9, 0, 0.45)); setW(b ? lerp(-1.5, 2, k) : lerp(2, -1.5, k));
        u.rings.forEach((r, i) => { r.position.set(-1.7, u.cw.position.y, 0); r.update(((lt - i * 0.45) % 1.8 + 1.8) % 1.8, 1.8, 0.8, 6); });
        ledOn(0.5 + 0.5 * Math.sin(lt * 7)); u.lm.update(stage, V(1.6, -1.5, 0), clamp((lt - 0.4) / 0.3) * (mode === 'wall' ? 1 : 0));
        if (mode === 'wall') { const kk = ease.inOutCubic(lt / dur); look(V(lerp(-6, 7, kk), lerp(1.5, 1, kk), lerp(10, 9, kk)), V(lerp(-1.2, 1.0, kk), -0.6, 0)); }
        else { const letters = 'GRAVITY', n = Math.floor(clamp((lt - 0.3) / (dur - 0.8)) * 7 + 0.001);
          u.word.mesh.visible = true; u.word.set(letters.slice(0, Math.max(1, n))); const p = stage.project(V(1.6, -0.6, 0)); u.word.mesh.position.set(0, p.y + 30, 0);
          u.binary.mesh.visible = true; u.binary.set(('01000111 01010010 01000001').slice(0, Math.floor(lt * 14) % 27)); u.binary.mesh.position.set(0, p.y + 150, 0); u.binary.mesh.material.opacity = 0.7;
          look(V(5, 0.8, 9.5), V(0.8, -0.6, 0)); }
      } else if (mode === 'slow' || mode === 'outro') {
        u.shaft.visible = u.bricks.visible = u.meter.visible = u.fl.visible = false; u.ground.visible = true;
        u.rings.forEach((r, i) => { r.rotation.set(Math.PI / 2, 0, 0); r.position.set(-1.4, 3.3, 1.62); r.rotation.set(0, 0, 0); r.update(((lt - i * 0.5) % 2 + 2) % 2, 2, 0.5, 6.5); });
        if (mode === 'slow') { u.lr.update(stage, V(-1.4, 3.6, 1.6), clamp((lt - 0.3) / 0.3), 0, 60); look(V(0, 0.2, 22), V(0, -0.2, 0)); }
        else { const kk = ease.inOutSine(lt / dur); look(V(lerp(0, 1.5, kk), lerp(0, -1.2, kk), lerp(22, 11, kk)), V(lerp(0, 0.8, kk), lerp(-0.2, -1.4, kk), 0)); }
      }
    },
  };
  return S;
}
