import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, stars, glowMat, std } from '/engine/props.js';
import { starBall, glowSprite, hud, orbit, rocks } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const COLS = ['#ff5a3a', '#ffa040', '#fff07a', '#ffffff', '#8ab8ff'];
  const S = {};
  S.gstar = {
    build(sc) {
      const g = new THREE.Group(); const st = stars(1400, 60); g.add(st);
      const wd = starBall({ r: 1.0, hot: '#f4fff4', cool: '#cfe8ff', spots: '#9fb8d0', corona: '#e8f4ff', coronaK: 1.0, gran: 4 }); g.add(wd);
      const row = COLS.map((c, i) => { const s = starBall({ r: 0.55, hot: '#ffffff', cool: c, spots: c, corona: c, coronaK: 0.8, seed: i }); s.position.x = (i - 2) * 1.35; g.add(s); return s; });
      const ghost = glowSprite('#3aff7a', 1.6, 0.6, 2.5); g.add(ghost); const xg = new THREE.Group(); [1, -1].forEach(sg => { const b = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 0.05), glowMat('#ff3b4f', 2.2)); b.rotation.z = sg * Math.PI / 4; xg.add(b); }); g.add(xg);
      const rays = new THREE.Group(); const rc = ['#ff3b3b', '#ff8a2a', '#ffd84d', '#4cff6a', '#3ad8ff', '#3a6aff', '#a04aff'];
      rc.forEach((c, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(4, 0.16), glowMat(c, 1.8, { blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.userData.i = i; rays.add(m); });
      const white = new THREE.Mesh(new THREE.PlaneGeometry(3, 0.5), glowMat('#ffffff', 2.4, { blending: THREE.AdditiveBlending, depthWrite: false })); rays.add(white); g.add(rays); rays.userData.white = white;
      const spec = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.9), new THREE.ShaderMaterial({ uniforms: { uN: { value: 0 } }, toneMapped: false,
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform float uN; varying vec2 vUv; vec3 hsv(float h){ return clamp(abs(mod(h*6.+vec3(0.,4.,2.),6.)-3.)-1.,0.,1.); } void main(){ float x=vUv.x; vec3 c=hsv(x*.78)*1.5;
          float notch=exp(-pow((x-.11)/.05,2.))*uN; c*=1.-notch*.97; gl_FragColor=vec4(c,1.); }` })); g.add(spec);
      const rk = rocks({ n: 90, color: '#8a7a6a', seed: 4, s0: 0.03, s1: 0.12 }); g.add(rk);
      const orbs = [2.2, 3.2, 4.4].map(r => { const o = orbit(r, r, '#7dffb0', 0.01, 1); o.rotation.x = 0.35; g.add(o); return o; });
      const ring = hud({ r: 1.8, color: '#7dffb0' }); g.add(ring);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lW = new Label(ov, 'WD J1330+6435', { size: 42, accent: true }), lNa = new Label(ov, 'SODIUM', { size: 48, accent: true }), lQ = new Label(ov, 'GREEN?', { size: 46 });
      g.userData = { st, wd, row, ghost, xg, rays, spec, rk, orbs, ring, ov, lW, lNa, lQ }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.row.forEach(r => r.visible = false); u.orbs.forEach(o => o.visible = false);
      [u.lW, u.lNa, u.lQ].forEach(l => l.update(stage, V(), 0)); u.st.visible = true; u.wd.update(t);
      const tint = k => { const b = u.wd.userData.body.material.uniforms; b.uH.value.set('#f4fff4').lerp(C('#8dffa8'), k); b.uC.value.set('#cfe8ff').lerp(C('#2aff6a'), k); u.wd.userData.cor.material.uniforms.uC.value.set('#e8f4ff').lerp(C('#3aff7a'), k); };
      const debris = (a = 1) => { u.rk.visible = true; u.rk.userData.items.forEach((d, i) => { const rr = lerp(4, 1.1, ((t * 0.08 * d.sp + d.ph) % 1)); const an = d.a + t * (1.5 / rr); setInstance(u.rk, i, V(Math.cos(an) * rr, d.y * 0.25 * rr * 0.3, Math.sin(an) * rr).applyAxisAngle(V(1, 0, 0), 0.35), d.s * a, d.rot.map(x => x + t)); }); u.rk.instanceMatrix.needsUpdate = true; };
      if (mode === 'hero' || mode === 'outro' || mode === 'eat' || mode === 'found') {
        u.wd.visible = true; tint(mode === 'found' ? 0 : mode === 'eat' ? 0.3 : 1);
        if (mode === 'hero') { debris(); look(V(0, 1.2, lerp(12, 10, ease.outCubic(lt / dur))), V(0, 0.5, 0)); }
        else if (mode === 'eat') { debris(); stage.shake = 0.15; look(V(Math.sin(lt * .3) * 2, 2.5, 8), V(0, 0.4, 0)); }
        else if (mode === 'found') { const z = lerp(30, 8, ease.outExpo(remap(lt, 0.3, 1.6))); u.ring.visible = true; u.ring.position.set(0, 0, 0.5); u.ring.update(t, clamp((lt - 1) / 0.4)); look(V(0, 0.2, z), V(0, 0.5, 0)); u.lW.update(stage, V(0, -1.3, 0), clamp((lt - 1.4) / 0.3), 0, -40); }
        else { u.orbs.forEach((o, i) => { o.visible = true; o.material.uniforms.uOp.value = (0.5 + 0.3 * Math.sin(t * 2 + i)) * (1 - remap(lt, dur - 1.5, dur)); }); look(V(0, lerp(3, 5, lt / dur), lerp(9, 12, lt / dur)), V(0, 0.3, 0)); }
      } else if (mode === 'colors') {
        u.row.forEach((r, i) => { r.visible = true; r.update(t); r.scale.setScalar(Math.max(0.001, ease.outBack(clamp((lt - i * 0.25) / 0.3)))); r.position.y = 0.9; });
        u.ghost.visible = u.xg.visible = true; u.ghost.position.set(0, -1.1, 0); u.xg.position.set(0, -1.1, 0.3); const k = clamp((lt - 1.8) / 0.2); u.xg.scale.setScalar(Math.max(0.001, k)); u.lQ.update(stage, V(0, -1.1, 0), clamp((lt - 1.4) / 0.3), 0, -90);
        look(V(0, 0.2, 18), V(0, 0.3, 0));
      } else if (mode === 'mix' || mode === 'green') {
        u.rays.visible = true; const k = mode === 'mix' ? ease.inOutCubic(remap(lt, 0.3, dur - 0.5)) : 1;
        u.rays.children.forEach(m => { if (m === u.rays.userData.white) return; const i = m.userData.i, dy = (i - 3) * 0.55 * (1 - k); m.position.set(-2, 0.4 + dy, 0); m.rotation.z = -dy * 0.25;
          m.visible = !(mode === 'green' && i === 1 && lt > 0.4); m.material.opacity = 1; });
        const w = u.rays.userData.white; w.position.set(1.4, 0.4, 0.01); w.material.color.set(mode === 'green' && lt > 0.5 ? C('#4cff7a').multiplyScalar(2.4) : C('#ffffff').multiplyScalar(2.4 * (0.3 + 0.7 * k)));
        if (mode === 'green') { u.wd.visible = true; u.wd.position.set(0, -2.2, 0); u.wd.scale.setScalar(0.7); tint(ease.inOutCubic(remap(lt, 0.5, 1.5))); }
        look(V(0, 0, 10), V(0, 0, 0)); 
      } else if (mode === 'sodium') {
        u.spec.visible = true; u.spec.material.uniforms.uN.value = ease.inOutCubic(remap(lt, 0.5, 1.5)); u.spec.position.set(0, 0.4, 0); u.lNa.update(stage, V(-1.6 + 0.11 * 3.2, 0.4, 0), clamp((lt - 1) / 0.3), 0, 110);
        look(V(0, 0, 10), V(0, 0.4, 0));
      }
      u.wd.position.y = mode === 'green' ? -2.2 : 0; if (mode !== 'green') u.wd.scale.setScalar(1);
    },
  };
  return S;
}
