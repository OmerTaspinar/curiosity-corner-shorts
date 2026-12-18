import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, glowMat, std, fresnelMat, RoundedBoxGeometry } from '/engine/props.js';
import { hud, glowSprite } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  function clock(op = 1, col = '#bfe4ff') {
    const g = new THREE.Group(); const face = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 0.15, 96), new THREE.MeshStandardMaterial({ color: '#141a2a', roughness: 0.4, metalness: 0.5, transparent: true, opacity: op })); face.rotation.x = Math.PI / 2; g.add(face);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(2.05, 0.08, 16, 128), glowMat(col, 1.8, { opacity: op })); g.add(rim);
    for (let i = 0; i < 60; i++) { const a = i / 60 * Math.PI * 2, L = i % 5 ? 0.12 : 0.3; const tk = new THREE.Mesh(new THREE.BoxGeometry(i % 5 ? 0.03 : 0.06, L, 0.02), glowMat(col, 1.4, { opacity: op })); tk.position.set(Math.sin(a) * (1.85 - L / 2), Math.cos(a) * (1.85 - L / 2), 0.1); tk.rotation.z = -a; g.add(tk); }
    const mk = (w, L, c) => { const p = new THREE.Group(); const m = new THREE.Mesh(new THREE.BoxGeometry(w, L, 0.03), glowMat(c, 2, { opacity: op })); m.position.y = L / 2 - 0.15; p.add(m); p.position.z = 0.14; g.add(p); return p; };
    g.userData = { h: mk(0.09, 1.1, '#ffffff'), m: mk(0.06, 1.6, '#ffffff'), s: mk(0.025, 1.8, '#ffd84d') };
    g.set = (sec) => { g.userData.s.rotation.z = -Math.floor(sec) / 60 * Math.PI * 2; g.userData.m.rotation.z = -sec / 3600 * Math.PI * 2 - 1.2; g.userData.h.rotation.z = -sec / 43200 * Math.PI * 2 - 2.5; };
    return g;
  }
  const S = {};
  S.timef = {
    build(sc) {
      const g = new THREE.Group(); const ck = clock(); g.add(ck); const ghosts = [0, 1, 2].map(i => { const c = clock(0.25, i % 2 ? '#ff6fa8' : '#62f0ff'); g.add(c); return c; });
      const grid = new THREE.Mesh(new THREE.PlaneGeometry(16, 16, 80, 80), new THREE.ShaderMaterial({ wireframe: true, transparent: true, uniforms: { uT: { value: 0 }, uJ: { value: 0 }, uW: { value: 0 } },
        vertexShader: NOISE + `uniform float uT,uJ,uW; varying float vD; void main(){ vec3 p=position; float r=length(p.xy); p.z+= -uW*1.8/(1.+r*r*.25) + uJ*snoise(vec3(p.xy*.8,uT*4.))*.25; vD=r; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
        fragmentShader: `varying float vD; void main(){ gl_FragColor=vec4(vec3(.45,.6,1.)*1.4*smoothstep(8.,2.,vD),1.); }` })); grid.rotation.x = -Math.PI / 2; grid.position.y = -1.5; g.add(grid);
      const qa = new THREE.Mesh(new THREE.SphereGeometry(0.35, 32, 16), fresnelMat({ color: '#62f0ff', body: 0.3, rim: 1.5, additive: true })), qb = qa.clone(); qb.material = fresnelMat({ color: '#ff6fa8', body: 0.3, rim: 1.5, additive: true }); g.add(qa, qb);
      const band = new THREE.Mesh(new THREE.RingGeometry(1.6, 2.0, 64, 1, 0, 0.2), new THREE.MeshBasicMaterial({ color: C('#ffd84d').multiplyScalar(1.6), transparent: true, opacity: 0.4, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); band.position.z = 0.2; g.add(band);
      const watch = new THREE.Group(); const strap = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.5, 16, 64), std('#2a2018', 0.7, 0)); strap.scale.set(1, 1, 0.3); strap.rotation.y = Math.PI / 2; strap.position.z = -0.5; watch.add(strap);
      const wc = clock(1, '#ffe9b0'); wc.scale.setScalar(0.6); watch.add(wc); watch.userData.c = wc; g.add(watch);
      const NP = 200, pr = rng(3), dust = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 4), glowMat('#bfe4ff', 2), NP); const pd = [...Array(NP)].map(() => ({ a: pr() * 6.28, r: pr() * 2, d: V(pr() - .5, pr() - .5, pr() - .5).normalize() })); g.add(dust);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lU = new Label(ov, 'UNCERTAINTY', { size: 42, accent: true }), lG = new Label(ov, 'GRAVITY', { size: 42 });
      g.userData = { ck, ghosts, grid, qa, qb, band, watch, dust, pd, ov, lU, lG }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.ghosts.forEach(c => c.visible = false); [u.lU, u.lG].forEach(l => l.update(stage, V(), 0));
      const sec = 37000 + t; u.ck.set(sec); u.ck.position.set(0, 0.4, 0); u.ck.rotation.set(0, 0, 0); u.ck.scale.setScalar(1); u.grid.material.uniforms.uT.value = t; u.grid.material.uniforms.uJ.value = 0; u.grid.material.uniforms.uW.value = 0;
      const ghosts = (amt) => u.ghosts.forEach((c, i) => { c.visible = true; c.set(sec + (i - 1) * 0.6 * amt); c.position.set(Math.sin(t * 7 + i * 2) * 0.12 * amt, 0.4 + Math.cos(t * 9 + i) * 0.12 * amt, -0.1 - i * 0.05); });
      if (mode === 'hero') { u.ck.visible = true; ghosts(1 + Math.sin(t * 3)); u.grid.visible = true; u.grid.material.uniforms.uJ.value = 1; look(V(Math.sin(lt * .4) * 1.5, 0.8, lerp(13, 11.5, lt / dur)), V(0, 0.4, 0)); }
      else if (mode === 'clock' || mode === 'doubt') { u.ck.visible = true; if (mode === 'doubt') ghosts(remap(lt, 0.8, 2.0) * 0.6); const k = ease.inOutSine(lt / dur); look(V(lerp(-3, 2, k), lerp(1, 0.5, k), 12), V(0, 0.4, 0)); }
      else if (mode === 'quantum') { u.grid.visible = true; u.grid.material.uniforms.uW.value = ease.inOutCubic(remap(lt, 0.6, 1.6)); const c = ease.inOutCubic(remap(lt, 1.4, 2.2));
        u.qa.visible = true; u.qa.position.set(lerp(-1.2, 0, c), 0.5, 0); u.qb.visible = c < 0.98; u.qb.position.set(lerp(1.2, 0, c), 0.5, 0); u.qa.scale.setScalar(1 + 0.08 * Math.sin(t * 10));
        u.lG.update(stage, V(0, -1.5, 0), clamp((lt - 0.8) / 0.3), 0, -50); look(V(0, 3, 9), V(0, 0, 0)); }
      else if (mode === 'jitter') { u.grid.visible = true; u.grid.material.uniforms.uJ.value = ease.outCubic(remap(lt, 0.2, 1)) * 2; stage.shake = 0.3; look(V(Math.sin(t * .4) * 3, 5, 9), V(0, -1, 0)); }
      else if (mode === 'limit') { u.ck.visible = true; u.band.visible = true; const a = u.ck.userData.s.rotation.z; u.band.rotation.z = a + Math.PI / 2 - 0.1; u.band.position.y = 0.4; u.band.material.opacity = 0.3 + 0.2 * Math.sin(t * 8);
        u.lU.update(stage, V(-Math.sin(-a) * 2.3, 0.4 + Math.cos(a) * 2.3, 0), clamp((lt - 0.5) / 0.3), 0, 0); ghosts(0.4); look(V(0, 0.5, 12), V(0, 0.4, 0)); }
      else if (mode === 'watch') { u.watch.visible = true; u.watch.userData.c.set(sec); u.watch.rotation.set(-0.3, Math.sin(t * .4) * 0.4, 0); u.watch.position.y = 0.3; look(V(0, 0.5, 11), V(0, 0.3, 0)); }
      else if (mode === 'outro') { const k = ease.inOutCubic(remap(lt, 0.6, dur)); u.ck.visible = k < 0.9; u.ck.scale.setScalar(1 - k * 0.2); ghosts(k * 3); u.ghosts.forEach(c => c.visible = k < 0.9);
        u.dust.visible = true; u.pd.forEach((p, i) => setInstance(u.dust, i, V(Math.cos(p.a) * p.r, 0.4 + Math.sin(p.a) * p.r, 0).add(p.d.clone().multiplyScalar(k * 4)), 0.03 * k, [0, 0, 0])); u.dust.instanceMatrix.needsUpdate = true; look(V(0, 0.6, 12), V(0, 0.4, 0)); }
    },
  };
  return S;
}
