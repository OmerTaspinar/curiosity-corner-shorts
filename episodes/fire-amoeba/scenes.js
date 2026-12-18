import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, DynText, setInstance, bubbleMaterial } from '/engine/kit.js';
import { V, C, planet, stars, glowMat, fresnelMat, waterPlane, std } from '/engine/props.js';
import { microbe, terrain, hud, glowSprite } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  function thermometer() {
    const g = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 5.2, 8, 32), fresnelMat({ color: '#ffd9c0', body: 0.05, rim: 0.9 })); g.add(glass);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 32, 16), glowMat('#ff4a2a', 1.6)); bulb.position.y = -2.9; g.add(bulb);
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 1, 24), glowMat('#ff4a2a', 1.8)); g.add(col);
    for (let i = 0; i <= 10; i++) { const tk = new THREE.Mesh(new THREE.BoxGeometry(i % 5 ? 0.18 : 0.34, 0.025, 0.02), glowMat('#ffffff', 1.2)); tk.position.set(0.42, -2.3 + i * 0.47, 0); g.add(tk); }
    const lim = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.035, 0.035), glowMat('#ffd84d', 2.2)); g.add(lim);
    // 0°C at y=-2.3, 100°C at y=2.4
    const yOf = c => -2.3 + c / 100 * 4.7;
    g.userData = { col, lim, yOf }; g.setTemp = c => { const top = yOf(c), bot = -2.6; col.scale.y = top - bot; col.position.y = (top + bot) / 2; };
    return g;
  }
  const S = {};
  S.amoeba = {
    build(sc) {
      const g = new THREE.Group();
      const am = microbe({ r: 1.3, color: '#ff8a3c', rim: '#ffd9a0', nucleus: '#ff3b6b', pods: 0.32, seed: 2 }); g.add(am);
      const am2 = microbe({ r: 1.3, color: '#ff8a3c', rim: '#ffd9a0', nucleus: '#ff3b6b', pods: 0.3, seed: 7 }); g.add(am2);
      const th = thermometer(); g.add(th);
      const NB = 90, r = rng(4), bub = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 16, 10), bubbleMaterial(), NB); g.add(bub);
      const bd = [...Array(NB)].map(() => ({ x: (r() - .5) * 9, z: (r() - .5) * 6 - 1, s: 0.04 + r() * 0.12, sp: 0.6 + r() * 1.2, ph: r() * 10 }));
      const land = terrain({ size: 30, low: '#3a2218', high: '#c9a27a', amp: 0.9, freq: 0.16, seed: 3, crater: { x: 0, z: 0, r: 4.5 } }); land.position.y = -1.2; g.add(land);
      const pool = waterPlane(9.5, '#1fb5b0', 120); pool.position.y = -1.75; pool.material.uniforms.uOp.value = 0.85; g.add(pool);
      const steam = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uOp: { value: 0.22 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform float uOp; varying vec2 vUv; void main(){ float d=length(vUv-.5)*2.; gl_FragColor=vec4(vec3(.95),pow(max(1.-d,0.),2.)*uOp*.35); }` }), 40); g.add(steam);
      const sd = [...Array(40)].map(() => ({ x: (r() - .5) * 7, z: (r() - .5) * 5, ph: r() * 6, s: 0.8 + r() * 1.2 }));
      const ring = hud({ r: 2.4, color: '#ffb347' }); g.add(ring);
      const moonA = planet({ r: 1.3, type: 'moon', colA: '#e8eef5', colB: '#9fb4c8', seed: 6 }); g.add(moonA);
      const moonB = planet({ r: 0.9, type: 'mars', colA: '#d06a2a', colB: '#5a2410', seed: 9 }); g.add(moonB);
      const st = stars(900, 50); g.add(st); const glowS = glowSprite('#ff7a2a', 7, 0.5, 2.5); g.add(glowS);
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const temp = new DynText(ov, { size: 120, fill: '#ffffff', strokeW: 10, glow: '#ff5a2a' });
      const lab = new Label(ov, 'LIMIT FOR COMPLEX LIFE', { size: 38, accent: true });
      g.userData = { am, am2, th, bub, bd, land, pool, steam, sd, ring, moonA, moonB, st, glowS, ov, temp, lab }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; });
      u.temp.mesh.visible = false; u.lab.update(stage, V(), 0);
      const bubbles = (y0, y1, a = 1, x0 = 0) => { u.bub.visible = true; u.bd.forEach((b, i) => { const y = y0 + ((t * b.sp + b.ph) % 1) * (y1 - y0);
        setInstance(u.bub, i, V(b.x * 0.6 + x0 + Math.sin(t * 2 + b.ph) * 0.1, y, b.z * 0.5), b.s * a, [0, 0, 0]); }); u.bub.instanceMatrix.needsUpdate = true; };
      const showTemp = (c, pos, a = 1) => { u.temp.mesh.visible = true; u.temp.set(`${Math.round(c)}°C`); const p = stage.project(pos); u.temp.mesh.position.set(p.x, p.y, 0); u.temp.mesh.material.opacity = a; u.temp.mesh.scale.setScalar(0.9); };
      u.am.update(t); u.am.position.set(0, 0, 0); u.am.scale.setScalar(1); u.am.rotation.set(0, t * 0.15, 0); u.am.userData.mem.material.uniforms.uShell.value = 0;
      u.am.userData.mem.material.uniforms.uC.value.set('#ff8a3c');
      if (mode === 'hero') {
        u.am.visible = u.th.visible = u.glowS.visible = true; u.am.position.set(-0.8, -0.4, 0); u.am.scale.setScalar(0.85); u.th.position.set(1.7, -0.3, -0.5); u.th.scale.setScalar(0.6);
        const c = lerp(20, 63, ease.outExpo(remap(lt, 0.2, 1.3))); u.th.setTemp(c); u.th.userData.lim.position.y = u.th.userData.yOf(60); u.th.userData.lim.scale.x = 0.6;
        bubbles(-3, 3, 1, -0.5); showTemp(c, V(1.4, -2.6, -0.5), clamp(lt / 0.3)); stage.shake = lt > 1.2 && lt < 1.6 ? 0.8 : 0;
        look(V(0, 0.2, lerp(12, 11, lt / dur)), V(0.3, 0.3, 0));
      } else if (mode === 'limit') {
        u.th.visible = true; u.th.position.set(0, -0.6, 0); u.th.scale.setScalar(0.7); u.th.setTemp(60); const L = u.th.userData.lim; L.position.y = u.th.userData.yOf(60); L.scale.x = ease.outCubic(remap(lt, 0.4, 1.0)) * 1.6 + 0.01;
        showTemp(60, V(0, -0.6 + 0.7 * u.th.userData.yOf(60) + 0.55, 0), clamp((lt - 0.5) / 0.3));
        u.lab.update(stage, V(0, -0.6 + 0.7 * u.th.userData.yOf(60), 0), clamp((lt - 0.9) / 0.3), 0, -50);
        look(V(Math.sin(lt * .3) * 1.5, 0.5, 13), V(0, 0.4, 0));
      } else if (mode === 'spring') {
        u.land.visible = u.pool.visible = u.steam.visible = true; u.pool.material.uniforms.uT.value = t;
        u.sd.forEach((s, i) => { const k = (t * 0.25 + s.ph / 6) % 1; const q = V(s.x, -1.6 + k * 4, s.z); u.steam.setMatrixAt(i, new THREE.Matrix4().compose(q, stage.camera.quaternion, V(1, 1, 1).multiplyScalar(s.s * (0.5 + k)))); });
        u.steam.instanceMatrix.needsUpdate = true; bubbles(-1.9, -1.7, 0.5); const k = ease.inOutSine(lt / dur);
        look(V(lerp(-6, 3, k), lerp(6, 3.5, k), lerp(11, 8, k)), V(0, -1.5, 0));
      } else if (mode === 'reveal' || mode === 'outro') {
        u.am.visible = u.ring.visible = true; u.ring.position.set(0, 0, 1); u.ring.update(t, clamp(lt / 0.4)); bubbles(-4, 4, 0.6);
        if (mode === 'reveal') { const z = lerp(18, 10, ease.outExpo(lt / 1.0)); look(V(Math.sin(t * .3) * 0.6, 0.3, z), V(0, 0.5, 0)); stage.flashExtra = 0.3 * Math.exp(-lt * 8); }
        else { u.ring.visible = false; u.moonA.visible = u.moonB.visible = u.st.visible = true; u.moonA.material.uniforms.uT.value = t; u.moonB.material.uniforms.uT.value = t;
          const k = ease.inOutCubic(remap(lt, 0.3, dur)); u.am.scale.setScalar(lerp(1, 0.05, k)); u.am.position.set(0, lerp(0, -0.2, k), lerp(0, 3, k));
          u.moonA.position.set(-1.1, 1.6, -4); u.moonB.position.set(1.3, -0.9, -5); look(V(0, 0.3, lerp(10, 13, k)), V(0, 0.4, -2)); }
      } else if (mode === 'divide') {
        u.am.visible = u.am2.visible = true; u.am2.update(t); const k = ease.inOutCubic(remap(lt, 0.4, dur - 0.3));
        u.am.position.set(-k * 1.5, 0, 0); u.am2.position.set(k * 1.5, 0, 0); u.am.scale.setScalar(lerp(1, 0.78, k)); u.am2.scale.setScalar(lerp(0.0001, 0.78, ease.outCubic(k * 2)));
        showTemp(63, V(0, -2.3, 0), clamp((lt - 0.3) / 0.3)); bubbles(-4, 4, 0.5); look(V(0, 0.3, 11), V(0, 0.4, 0));
      } else if (mode === 'shell' || mode === 'revive') {
        u.am.visible = true; const sh = mode === 'shell' ? ease.inOutCubic(remap(lt, 0.4, 1.6)) : 1 - ease.inOutCubic(remap(lt, 0.3, 1.3));
        u.am.userData.mem.material.uniforms.uShell.value = sh; u.am.scale.setScalar(lerp(1, 0.8, sh));
        if (mode === 'revive') u.am.userData.mem.material.uniforms.uC.value.set('#ff8a3c').lerp(C('#62f0ff'), 0.0);
        showTemp(mode === 'shell' ? lerp(63, 70, ease.outCubic(lt / 1.2)) : lerp(70, 30, ease.outCubic(lt / 1.5)), V(0, -2.2, 0), 1);
        u.glowS.visible = mode === 'shell'; u.glowS.material.uniforms.uOp.value = 0.6 + 0.2 * Math.sin(t * 6); stage.shake = mode === 'shell' ? 0.25 : 0;
        if (mode === 'revive') stage.flashExtra = 0.25 * Math.exp(-Math.abs(lt - 1.3) * 6);
        look(V(Math.sin(lt * .4) * 1.2, 0.4, 9.5), V(0, 0.5, 0));
      }
    },
  };
  return S;
}
