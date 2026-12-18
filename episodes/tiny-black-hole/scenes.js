import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, stars, glowMat, fresnelMat, std, pathTube } from '/engine/props.js';
import { blackHole, starBall, glowSprite, warp, galaxy, rocks } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.tbh = {
    build(sc) {
      const g = new THREE.Group(); const st = stars(1400, 60); g.add(st);
      const star = starBall({ r: 2.0, hot: '#fff4d6', cool: '#ff9a3c', spots: '#a8400a', corona: '#ffb347', coronaK: 0.8 }); g.add(star);
      const shell = new THREE.Mesh(new THREE.SphereGeometry(2.0, 64, 32), fresnelMat({ color: '#ffb347', body: 0.06, rim: 1.4, additive: true })); g.add(shell);
      const core = glowSprite('#fff0c0', 2.2, 1.2, 2.2); g.add(core);
      const bh = blackHole({ r: 0.12, rIn: 0.18, rOut: 0.55, speed: 2 }); g.add(bh);
      const wp = warp({ n: 300 }); g.add(wp);
      const pbh = [0, 1, 2, 3, 4].map(i => { const b = blackHole({ r: 0.08, rIn: 0.12, rOut: 0.35, speed: 2 }); g.add(b); return b; });
      const spiral = []; for (let i = 0; i <= 120; i++) { const k = i / 120, a = k * Math.PI * 6, rr = lerp(4.5, 0.02, Math.pow(k, 0.8)); spiral.push(V(Math.cos(a) * rr, Math.sin(k * 3) * 0.3, Math.sin(a) * rr)); }
      const path = pathTube(new THREE.CatmullRomCurve3(spiral), 0.02, '#9fe8ff', 2); g.add(path); path.userData.curve = new THREE.CatmullRomCurve3(spiral);
      // atom vs asteroid
      const atom = new THREE.Group(); atom.add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 12), glowMat('#ff6fa8', 1.8)));
      [0, 1, 2].forEach(i => { const o = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 8, 96), glowMat('#62f0ff', 2)); o.rotation.set(i * 1.05, i * 0.6, 0); atom.add(o); const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), glowMat('#ffffff', 2.5)); e.userData.o = o; atom.add(e); });
      g.add(atom);
      const ast = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 3), std('#7a6a5c', 0.95, 0, { flatShading: true })); const pa = ast.geometry.attributes.position; const rr = rng(4);
      for (let i = 0; i < pa.count; i++) { const v = V(pa.getX(i), pa.getY(i), pa.getZ(i)); const n = 1 + 0.18 * Math.sin(v.x * 3 + 1) * Math.cos(v.y * 2.5) + 0.08 * Math.sin(v.z * 7); v.multiplyScalar(n); pa.setXYZ(i, v.x * 1.2, v.y * 0.85, v.z); }
      ast.geometry.computeVertexNormals(); g.add(ast);
      const eq = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.05, 8, 32), glowMat('#ffd84d', 2)); g.add(eq);
      // matter stream + explosion
      const NP = 260, pr = rng(7), parts = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ color: C('#ffcf8a').multiplyScalar(2), toneMapped: false }), NP); g.add(parts);
      const pd = [...Array(NP)].map(() => ({ dir: V(pr() - .5, pr() - .5, pr() - .5).normalize(), sp: 0.5 + pr(), ph: pr(), s: 0.02 + pr() * 0.05 }));
      const jets = [1, -1].map(sg => { const j = new THREE.Mesh(new THREE.ConeGeometry(0.5, 7, 32, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uOp: { value: 1 }, uT: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform float uOp,uT; varying vec2 vUv; void main(){ float s=.6+.4*sin(vUv.y*40.+uT*30.); float a=pow(vUv.y,1.5)*s*(1.-abs(vUv.x-.5)*1.2); gl_FragColor=vec4(vec3(.6,.85,1.)*a*2.*uOp,1.); }` }));
        j.rotation.x = sg > 0 ? Math.PI : 0; j.position.y = sg * 3.5; g.add(j); return j; });
      const blast = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 32), fresnelMat({ color: '#ffd9a0', body: 0.15, rim: 2, additive: true })); g.add(blast);
      const gal = galaxy({ n: 9000, R: 6, inner: '#ffe2b0', outer: '#7aa8ff' }); gal.userData.core.material.uniforms.uC.value.multiplyScalar(0.45); g.add(gal);
      const flashes = [0, 1, 2, 3].map(i => { const f = glowSprite('#ffffff', 1.2, 2, 2.5); g.add(f); return f; });
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const l1 = new Label(ov, 'SIZE OF AN ATOM', { size: 42 }), l2 = new Label(ov, 'MASS OF AN ASTEROID', { size: 42, accent: true }), l3 = new Label(ov, 'BLACK HOLE', { size: 40, accent: true });
      g.userData = { st, star, shell, core, bh, wp, pbh, path, atom, ast, eq, parts, pd, jets, blast, gal, flashes, ov, l1, l2, l3 }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.pbh.forEach(b => b.visible = false); u.jets.forEach(j => j.visible = false);
      u.flashes.forEach(f => f.visible = false); [u.l1, u.l2, u.l3].forEach(l => l.update(stage, V(), 0)); u.st.visible = true;
      u.star.update(t); const cam = stage.camera; const bhAt = (p, s = 1) => { u.bh.visible = true; u.bh.position.copy(p); u.bh.scale.setScalar(s); u.bh.update(t, cam); };
      if (mode === 'hero') {
        u.star.visible = true; u.wp.visible = true; u.wp.update(t, lerp(1.5, 0.2, ease.outCubic(lt / 1.2)), 1 - clamp(lt / 1.2));
        const k = ease.inCubic ? 0 : ease.inOutCubic(remap(lt, 0.1, 1.4)); bhAt(V(lerp(1.4, 0.2, k), lerp(-1.5, 0.1, k), lerp(8, 1.6, k)), lerp(2.5, 1, k));
        if (lt > 1.4) { u.bh.visible = false; stage.flashExtra = 0.4 * Math.exp(-(lt - 1.4) * 5); stage.shake = 1.2 * Math.exp(-(lt - 1.4) * 4); }
        look(V(0, 0.2, lerp(18, 16, lt / dur)), V(0, 1.0, 0));
      } else if (mode === 'drift') {
        u.wp.visible = true; u.wp.update(t, 0.15, 0.6);
        u.pbh.forEach((b, i) => { b.visible = true; b.position.set(Math.sin(i * 2.3) * 2 + Math.sin(t * 0.3 + i) * 0.4, -2 + i * 1.1 + Math.cos(t * 0.25 + i) * 0.3, -i * 1.5 + lt * 0.6); b.scale.setScalar(2.2); b.update(t + i, cam); });
        look(V(0, 0.3, 10), V(0, 0.4, -2));
      } else if (mode === 'mass') {
        u.atom.visible = u.ast.visible = true; u.atom.position.set(0, 2.0, 0); u.atom.rotation.set(t * 0.4, t * 0.6, 0); u.ast.position.set(0, -1.6, 0); u.ast.rotation.set(t * 0.2, t * 0.3, 0);
        u.atom.children.forEach(c => { if (c.userData.o) { const a = t * 3 + c.userData.o.rotation.x * 2; c.position.set(Math.cos(a), Math.sin(a), 0).applyEuler(c.userData.o.rotation); } });
        u.atom.scale.setScalar(ease.outBack(clamp(lt / 0.4))); u.ast.scale.setScalar(ease.outBack(clamp((lt - 0.6) / 0.4)));
        u.l1.update(stage, V(0, 2.0, 0), clamp((lt - 0.2) / 0.3), 0, -150); u.l2.update(stage, V(0, -1.6, 0), clamp((lt - 0.8) / 0.3), 0, -200);
        look(V(Math.sin(lt * .4) * 1.5, 0.2, 13), V(0, 0.4, 0));
      } else if (mode === 'sink' || mode === 'feed') {
        u.shell.visible = true; u.core.visible = true; u.core.material.uniforms.uOp.value = mode === 'feed' ? 0.5 + 0.2 * Math.sin(t * 3) : 0.8;
        if (mode === 'sink') { u.path.visible = true; const k = ease.inOutSine(remap(lt, 0.2, dur - 0.2)); u.path.material.uniforms.uP.value = k; bhAt(u.path.userData.curve.getPointAt(Math.min(0.999, k)), 2.2);
          u.l3.update(stage, u.bh.position, clamp((lt - 0.2) / 0.3) * (1 - remap(lt, dur - 0.8, dur - 0.4)), 0, 70);
          look(V(Math.sin(lt * .3) * 2, 3.5, 10.5), V(0, 0.2, 0)); }
        else { bhAt(V(0, 0, 0), 2.4 + lt * 0.15); u.parts.visible = true; const s = lerp(1, 0.86, lt / dur); u.shell.scale.setScalar(s);
          u.pd.forEach((p, i) => { const k = (t * 0.25 * p.sp + p.ph) % 1; const rr = lerp(1.9, 0.15, Math.pow(k, 0.7)); const a = k * 6 + p.ph * 6;
            setInstance(u.parts, i, V(Math.cos(a) * rr * p.dir.x * 1.4, p.dir.y * rr * 0.4, Math.sin(a) * rr), p.s, [0, 0, 0]); }); u.parts.instanceMatrix.needsUpdate = true;
          look(V(Math.sin(lt * .25) * 3, 1.8, 8.5), V(0, 0.4, 0)); }
      } else if (mode === 'jets') {
        const boom = sc.words[sc.kickerWord].s - sc.t0; u.shell.visible = lt < boom + 0.1; u.core.visible = true; bhAt(V(0, 0, 0), 2.6);
        u.jets.forEach(j => { j.visible = true; const k = ease.outCubic(remap(lt, 0.3, boom)); j.scale.set(1, Math.max(0.01, k), 1); j.position.y = Math.sign(j.position.y || 1) * 3.5 * k; j.material.uniforms.uT.value = t; });
        u.jets[0].position.y = 3.5 * ease.outCubic(remap(lt, 0.3, boom)); u.jets[1].position.y = -3.5 * ease.outCubic(remap(lt, 0.3, boom));
        if (lt > boom) { const k = lt - boom; u.blast.visible = true; u.blast.scale.setScalar(2 + k * 7); u.blast.material.uniforms.uOp.value = Math.max(0, 1 - k / 1.4);
          u.parts.visible = true; u.pd.forEach((p, i) => setInstance(u.parts, i, p.dir.clone().multiplyScalar(2 + k * 6 * p.sp), p.s * 2 * (1 - clamp(k / 2)), [0, 0, 0])); u.parts.instanceMatrix.needsUpdate = true;
          stage.flashExtra = 0.7 * Math.exp(-k * 4); stage.shake = 2 * Math.exp(-k * 3); }
        look(V(2.5, 1.0, 14), V(0, 0.6, 0));
      } else if (mode === 'outro') {
        u.gal.visible = true; u.gal.rotation.set(0.9, t * 0.05, 0.2);
        u.flashes.forEach((f, i) => { const per = 1.6, k = ((lt + i * 0.55) % per) / per; f.visible = true; f.position.set(Math.cos(i * 2.1) * 3.5, Math.sin(i * 1.7) * 1.2, Math.sin(i * 2.1) * 3.5).applyEuler(u.gal.rotation);
          f.scale.setScalar(0.3 + 1.6 * Math.exp(-k * 6)); f.material.uniforms.uOp.value = Math.exp(-k * 5); });
        look(V(0, 0.5, lerp(13, 16, lt / dur)), V(0, 0.5, 0));
      }
    },
  };
  return S;
}
