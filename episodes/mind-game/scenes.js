import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, setInstance, soundRing } from '/engine/kit.js';
import { V, C, glowMat, std, fresnelMat, RoundedBoxGeometry, pathTube } from '/engine/props.js';
import { gridFloor, hud, glowSprite, neuronNet } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const brainMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uHot: { value: V(0, 0, 0) }, uA: { value: 0 } },
    vertexShader: NOISE + `varying vec3 vN; varying vec3 vW; varying vec3 vO; void main(){ vO=position; float f=snoise(position*3.2)*.06+snoise(position*7.)*.02; vec3 p=position+normal*f; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + `uniform float uT,uA; uniform vec3 uHot; varying vec3 vN; varying vec3 vW; varying vec3 vO; void main(){ vec3 Vv=normalize(cameraPosition-vW); float fr=pow(1.-abs(dot(normalize(vN),Vv)),2.);
      float fold=abs(snoise(vO*3.2)); float hot=exp(-dot(vO-uHot,vO-uHot)*4.)*uA; float spark=pow(max(snoise(vO*5.+uT*.8),0.),6.)*2.;
      vec3 c=vec3(1.,.45,.7)*(.15+fr*1.1)*(.6+fold)+vec3(.4,.9,1.)*spark*.6+vec3(1.,.85,.3)*hot*2.; gl_FragColor=vec4(c,.35+fr*.6+hot); }` });
  const S = {};
  S.mind = {
    build(sc) {
      const g = new THREE.Group(); const fl = gridFloor({ op: 0.3 }); fl.position.y = -1.5; g.add(fl);
      const brain = new THREE.Group(); const bm = brainMat(); [-1, 1].forEach(sd => { const h = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), bm); h.scale.set(0.78, 0.9, 1.25); h.position.x = sd * 0.42; brain.add(h); }); g.add(brain); brain.userData.m = bm;
      const avatar = new THREE.Group(); const ab = new THREE.Mesh(new THREE.CapsuleGeometry(0.25, 0.5, 6, 16), glowMat('#62f0ff', 1.6)); ab.position.y = 0.5; avatar.add(ab); const ah = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), glowMat('#ffffff', 1.8)); ah.position.y = 1.15; avatar.add(ah); avatar.position.y = -1.5; g.add(avatar);
      const goal = hud({ r: 0.7, color: '#ffd84d' }); goal.rotation.x = -Math.PI / 2; goal.position.set(2.5, -1.45, -3); g.add(goal);
      const walls = new THREE.Group(); [[-4, 0, 0.2, 8], [4, 0, 0.2, 8], [0, -4, 8, 0.2], [0, 4, 8, 0.2], [-1, 1, 3, 0.2], [1.5, -1.5, 0.2, 3]].forEach(([x, z, w, d]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.6, d), glowMat('#7a5aff', 0.9, { opacity: 0.7 })); m.position.set(x, -1.2, z); walls.add(m); }); g.add(walls);
      const mri = new THREE.Group(); const torus = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.75, 32, 96), std('#e8ecf2', 0.35, 0.1)); mri.add(torus); const inner = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, 1.5, 48, 1, true), std('#cfd6e0', 0.4, 0, { side: THREE.BackSide })); inner.rotation.x = Math.PI / 2; mri.add(inner);
      const bed = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.25, 5, 3, 0.08), std('#9aa4b5', 0.4, 0.2)); bed.position.set(0, -0.9, 2.2); mri.add(bed); const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.35, 2.2, 6, 16), std('#6a7a9a', 0.6, 0)); body.rotation.x = Math.PI / 2; body.position.set(0, -0.45, 2.4); mri.add(body);
      const scan = new THREE.Mesh(new THREE.RingGeometry(0.05, 1.2, 48), new THREE.MeshBasicMaterial({ color: C('#62f0ff').multiplyScalar(1.5), transparent: true, opacity: 0.35, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); mri.add(scan); g.add(mri);
      const pad = new THREE.Group(); const pb = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.5, 1.4, 4, 0.3), std('#2a2a35', 0.4, 0.3)); pad.add(pb); [[-0.7, 0], [0.7, 0.2], [0.95, -0.1], [0.45, -0.1]].forEach(([x, z]) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 16), glowMat('#ff6fa8', 1.4)); b.position.set(x, 0.28, z); pad.add(b); }); g.add(pad);
      const xx = new THREE.Group(); [1, -1].forEach(sg => { const b = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.18, 0.1), glowMat('#ff3b4f', 2.2)); b.rotation.z = sg * Math.PI / 4; xx.add(b); }); g.add(xx);
      const screen = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.8, 0.2, 3, 0.08), std('#1a1d28', 0.4, 0.5)); g.add(screen);
      const wave = new THREE.Line(new THREE.BufferGeometry().setFromPoints([...Array(120)].map((_, i) => V(0, 0, 0))), new THREE.LineBasicMaterial({ color: C('#62f0ff').multiplyScalar(2), toneMapped: false })); g.add(wave);
      const beams = [0, 1, 2].map(() => { const r = soundRing(C('#ff9ad0')); g.add(r); return r; });
      const ov = new THREE.Group(); stage.overlay.add(ov); const lE = new Label(ov, 'EVERY 2 SECONDS', { size: 42, accent: true }), lM = new Label(ov, 'MACHINE', { size: 42 });
      g.userData = { fl, brain, avatar, goal, walls, mri, scan, body, pad, xx, screen, wave, beams, ov, lE, lM }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); [u.lE, u.lM].forEach(l => l.update(stage, V(), 0)); u.beams.forEach(b => b.visible = false);
      const bm = u.brain.userData.m; bm.uniforms.uT.value = t; bm.uniforms.uA.value = 0; u.brain.position.set(0, 0, 0); u.brain.scale.setScalar(1); u.brain.rotation.set(0, t * 0.25, 0);
      const arena = (speedT) => { u.fl.visible = u.walls.visible = u.avatar.visible = u.goal.visible = true; u.goal.update(t, 1);
        const path = [V(-3, 0, 3), V(-3, 0, -0.2), V(0.5, 0, -0.2), V(0.5, 0, -3), V(2.5, 0, -3)]; const k = clamp(speedT) * (path.length - 1), i = Math.min(path.length - 2, Math.floor(k)), f = k - i;
        const p = path[i].clone().lerp(path[i + 1], ease.inOutSine(f)); u.avatar.position.set(p.x, -1.5, p.z); u.avatar.children[0].position.y = 0.5 + Math.abs(Math.sin(t * 8)) * 0.1; };
      if (mode === 'hero') {
        arena(lt / dur * 0.8); u.brain.visible = true; u.brain.position.set(0, 2.2, -1); u.brain.scale.setScalar(0.8); bm.uniforms.uA.value = 0.8; bm.uniforms.uHot.value.set(0, 0.6, 0.6);
        u.beams.forEach((b, i) => { b.position.set(0, 2.2, -1); b.update(((lt + i * 0.4) % 1.2), 1.2, 0.8, 3); b.lookAt(stage.camera.position); });
        look(V(5, 7, 14), V(0, 0.4, -0.5));
      } else if (mode === 'no') {
        u.pad.visible = u.xx.visible = true; u.pad.rotation.set(0.5, t * 0.4, 0); u.xx.position.z = 1; u.xx.scale.setScalar(Math.max(0.001, ease.outBack(clamp((lt - 0.4) / 0.2)))); look(V(0, 0.5, 9), V(0, 0.3, 0));
      } else if (mode === 'mri') {
        u.mri.visible = true; const k = ease.inOutCubic(remap(lt, 0.2, 1.6)); u.mri.children[3].position.z = lerp(2.4, 0.4, k); u.mri.children[2].position.z = lerp(2.2, 0.2, k);
        u.scan.position.z = Math.sin(t * 3) * 0.6; u.scan.material.opacity = 0.35 * (lt % 2 < 0.4 ? 1 : 0.3); u.lE.update(stage, V(0, 2.8, 0), clamp((lt - 1.5) / 0.3), 0, 40);
        look(V(8, 4, 11), V(0, 0.2, 0.6));
      } else if (mode === 'arena' || mode === 'win') {
        arena(mode === 'arena' ? lt / dur * 0.75 : lerp(0.75, 1, ease.outCubic(lt / 1))); u.brain.visible = true; u.brain.position.set(-1.6, 2.4, -1); u.brain.scale.setScalar(0.55); bm.uniforms.uA.value = 0.6 + 0.4 * Math.sin(t * 4); bm.uniforms.uHot.value.set(Math.sin(t), 0.5, 0.5);
        if (mode === 'win' && lt > 0.9) { stage.flashExtra = 0.3 * Math.exp(-(lt - 0.9) * 6); u.beams.forEach((b, i) => { b.position.set(2.5, -1.4, -3); b.rotation.x = Math.PI / 2; b.update(lt - 0.9 - i * 0.2, 1.2, 0.5, 3); }); }
        look(V(5, 10, 13), V(0, -0.2, -0.5));
      } else if (mode === 'trick' || mode === 'outro') {
        u.brain.visible = true; u.brain.scale.setScalar(0.9); bm.uniforms.uA.value = 0.9; bm.uniforms.uHot.value.set(Math.sin(t * 1.3) * 0.6, Math.cos(t * 0.9) * 0.5, 0.5);
        u.brain.position.set(0, mode === 'outro' ? 1.6 : 0.6, 0);
        if (mode === 'outro') { u.screen.visible = u.wave.visible = true; u.screen.position.set(0, -1.6, 0); u.lM.update(stage, V(0, -2.7, 0), clamp((lt - 0.4) / 0.3), 0, 0);
          const pts = u.wave.geometry.attributes.position; for (let i = 0; i < 120; i++) { const x = -1.1 + i / 119 * 2.2; pts.setXYZ(i, x, -1.6 + Math.sin(x * 9 + t * 6) * 0.25 * Math.sin(t * 2 + x), 0.12); } pts.needsUpdate = true;
          u.beams.forEach((b, i) => { const k = ((lt + i * 0.5) % 1.5) / 1.5; b.visible = true; b.position.set(0, lerp(0.8, -1.0, k), 0.2); b.scale.setScalar(0.6 - k * 0.3); b.material.opacity = Math.sin(Math.PI * k); b.rotation.x = Math.PI / 2; }); }
        look(V(Math.sin(lt * .3) * 2, 0.8, 8.5), V(0, 0.4, 0));
      }
    },
  };
  return S;
}
