import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, glowMat, std, fresnelMat, waterPlane, RoundedBoxGeometry } from '/engine/props.js';
import { hud, glowSprite, gridFloor } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  function robot() {
    const g = new THREE.Group(); const gel = new THREE.Mesh(new RoundedBoxGeometry(1.0, 0.12, 2.6, 3, 0.05), fresnelMat({ color: '#ffc0d8', body: 0.35, rim: 1 })); g.add(gel);
    const fins = [1, -1].map(sd => { const piv = new THREE.Group(); piv.position.set(sd * 0.5, 0, 0.2); const f = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.05, 1.3), new THREE.ShaderMaterial({ transparent: true, uniforms: { uOn: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `uniform float uOn; varying vec2 vUv; void main(){ float fib=.5+.5*sin(vUv.x*80.); vec3 c=mix(vec3(.75,.2,.3),vec3(1.,.5,.55),fib*.5)+vec3(.4,.8,1.)*uOn*.8; gl_FragColor=vec4(c,.92); }` }));
      f.position.x = sd * 0.55; piv.add(f); g.add(piv); piv.userData = { sd, f }; return piv; });
    g.userData = { fins }; g.anim = (t, on) => fins.forEach((p, i) => { const a = on[i]; p.rotation.z = p.userData.sd * Math.sin(t * 10) * 0.35 * a; p.userData.f.material.uniforms.uOn.value = a; }); return g;
  }
  const S = {};
  S.robo = {
    build(sc) {
      const g = new THREE.Group(); const rb = robot(); g.add(rb);
      const water = waterPlane(30, '#1a6a8a', 100); water.position.y = -0.3; water.material.uniforms.uOp.value = 0.6; g.add(water);
      const dish = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.1, 96), std('#d0e4ee', 0.2, 0.1, { transparent: true, opacity: 0.5 })); dish.position.y = -0.4; g.add(dish);
      const maze = new THREE.Group(); [[-2, 0, 0.15, 5], [2, 0, 0.15, 5], [0, -2.5, 4, 0.15], [-0.6, 0.6, 2.8, 0.15], [0.6, -0.8, 2.8, 0.15]].forEach(([x, z, w, d]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.6, d), fresnelMat({ color: '#9fe8ff', body: 0.2, rim: 1 })); m.position.set(x, 0, z); maze.add(m); }); g.add(maze);
      const beams = [0, 1].map(() => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.4, 5, 24, 1, true), glowMat('#62f0ff', 1.4, { blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.15, side: THREE.DoubleSide })); g.add(b); return b; });
      const fl = gridFloor({ op: 0.15 }); fl.position.y = -0.5; g.add(fl);
      const cells = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.08, 0.9, 4, 10), std('#d04060', 0.5, 0, { emissive: '#3a0a12' }), 40); for (let i = 0; i < 40; i++) setInstance(cells, i, V((i % 8 - 3.5) * 0.25, 0.15, (Math.floor(i / 8) - 2) * 0.45), 1, [Math.PI / 2, 0, 0]); g.add(cells);
      const card = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.076 * 4, 2.1, 3, 0.05), std('#3a6aff', 0.4, 0.2)); g.add(card); const film = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.05 * 4, 2.1), fresnelMat({ color: '#ffc0d8', body: 0.4, rim: 1 })); g.add(film);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lC = new Label(ov, 'CREDIT CARD', { size: 40 }), lG = new Label(ov, 'GEL + MUSCLE', { size: 40, accent: true });
      g.userData = { rb, water, dish, maze, beams, fl, cells, card, film, ov, lC, lG }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.beams.forEach(b => b.visible = false); [u.lC, u.lG].forEach(l => l.update(stage, V(), 0));
      u.rb.position.set(0, 0, 0); u.rb.rotation.set(0, 0, 0); u.rb.anim(t, [0.6, 0.6]); stage.setTheme('ocean');
      const beam = (i, pos) => { const b = u.beams[i]; b.visible = true; b.position.copy(pos).add(V(0, 2.5, 0)); b.material.opacity = 0.12 + 0.06 * Math.sin(t * 20); };
      const swimScene = (on, path) => { u.rb.visible = u.water.visible = u.dish.visible = true; u.water.material.uniforms.uT.value = t; u.rb.anim(t, on); on.forEach((a, i) => { if (a > 0.5) beam(i, u.rb.position.clone().add(V(i ? -0.9 : 0.9, 0, 0.2).applyEuler(u.rb.rotation))); }); };
      if (mode === 'hero') { swimScene([1, 1], 0); u.rb.position.z = lerp(-1.5, 1, lt / dur); look(V(4, 6, 9), V(0, 0, 0)); }
      else if (mode === 'film') { u.card.visible = u.film.visible = true; u.fl.visible = true; u.card.position.set(0, -0.2, 0); u.film.position.set(0, 0.25, 0); u.cells.visible = lt > 1.2; u.cells.position.y = 0.2;
        u.lC.update(stage, V(1.7, -0.2, 0), clamp((lt - 0.4) / 0.3), 0, -50); u.lG.update(stage, V(-1.2, 0.3, 0), clamp((lt - 0.9) / 0.3), 0, 60); look(V(3, 2.4, 4.5), V(0, 0, 0)); }
      else if (mode === 'light') { u.fl.visible = true; u.rb.visible = true; const on = (lt % 1.2) < 0.6 ? 1 : 0; u.rb.anim(t, [on, on]); if (on) { beam(0, V(0.9, 0, 0.2)); beam(1, V(-0.9, 0, 0.2)); } look(V(3, 5, 7.5), V(0, 0, 0)); }
      else if (mode === 'turn') { const k = ease.inOutSine(lt / dur); swimScene([1, 0.1]); u.rb.rotation.y = k * 1.4; u.rb.position.set(Math.sin(k * 1.4) * 1.5, 0, Math.cos(k * 1.4) * 1.5 - 1.5); look(V(0, 7, 5), V(0, 0, -0.5)); }
      else if (mode === 'maze' || mode === 'outro') { u.maze.visible = mode === 'maze'; swimScene([0.6 + 0.4 * Math.sin(t * 2), 0.6 - 0.4 * Math.sin(t * 2)]); const k = lt / dur; u.rb.scale.setScalar(0.5);
        u.rb.position.set(lerp(-1, 1, k), 0, lerp(2, -2, k) * (mode === 'maze' ? 1 : 0.3)); u.rb.rotation.y = Math.PI + Math.sin(t) * 0.3; look(V(0, mode === 'maze' ? 9 : lerp(4, 9, ease.inOutSine(k)), 6), V(0, 0, 0)); }
      if (mode !== 'maze' && mode !== 'outro') u.rb.scale.setScalar(1);
    },
  };
  return S;
}
