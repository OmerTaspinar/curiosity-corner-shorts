import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, stars, glowMat, fresnelMat, planet } from '/engine/props.js';
import { starBall, glowSprite, hud, orbit } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.betel = {
    build(sc) {
      const g = new THREE.Group(); g.add(stars(1500, 70));
      const big = starBall({ r: 3, hot: '#ffb070', cool: '#c0300a', spots: '#4a0a02', corona: '#ff5a2a', coronaK: 1.0, gran: 1.4 }); g.add(big);
      const atm = new THREE.Mesh(new THREE.SphereGeometry(4.6, 64, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uWake: { value: V(0, 0, 0) }, uW: { value: 0 } },
        vertexShader: `varying vec3 vN; varying vec3 vW; varying vec3 vO; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: NOISE + `uniform float uT,uW; uniform vec3 uWake; varying vec3 vN; varying vec3 vW; varying vec3 vO; void main(){ vec3 Vv=normalize(cameraPosition-vW); float fr=pow(1.-abs(dot(normalize(vN),Vv)),1.5);
          float n=snoise(vO*.6+uT*.1)*.5+.5; vec3 d=normalize(vO)-normalize(uWake); float wake=exp(-dot(d,d)*3.)*uW; gl_FragColor=vec4(vec3(1.,.35,.15)*(fr*.6+.05)*(.6+n*.6)+vec3(1.,.8,.5)*wake*.6,1.); }` })); g.add(atm);
      const comp = starBall({ r: 0.35, hot: '#e8f0ff', cool: '#9fc0ff', spots: '#8aa', corona: '#bfd8ff', coronaK: 0.8, gran: 5 }); g.add(comp);
      const orb = orbit(6.2, 6.2, '#9fe8ff', 0.02, 1.4); g.add(orb);
      const NW = 160, wake = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), glowMat('#ffc890', 1.6, { blending: THREE.AdditiveBlending, depthWrite: false }), NW); g.add(wake);
      const sun = starBall({ r: 0.12, hot: '#fff6c0', cool: '#ffd04a', spots: '#c90', corona: '#ffe080', coronaK: 1 }); g.add(sun);
      const marsOrb = orbit(1.5 * 0.65, 1.5 * 0.65, '#ff6f4f', 0.01, 1.5); g.add(marsOrb); const earthOrb = orbit(0.65, 0.65, '#62f0ff', 0.01, 1.5); g.add(earthOrb);
      const ring = hud({ r: 0.9, color: '#9fe8ff' }); g.add(ring);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lM = new Label(ov, 'MARS ORBIT', { size: 38 }), lS = new Label(ov, 'SIWARHA', { size: 52, accent: true }), lB = new Label(ov, 'BETELGEUSE', { size: 44 });
      g.userData = { big, atm, comp, orb, wake, sun, marsOrb, earthOrb, ring, ov, lM, lS, lB }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); g.children[0].visible = true; [u.lM, u.lS, u.lB].forEach(l => l.update(stage, V(), 0));
      u.big.userData.body.material.uniforms.uBright.value = 0.6; u.big.update(t); u.big.visible = u.atm.visible = true; u.atm.material.uniforms.uT.value = t; u.atm.scale.set(1, 1, 1); u.atm.material.uniforms.uW.value = 0; u.big.scale.setScalar(1);
      const a = t * 0.35 + 1.0, cp = V(Math.cos(a) * 6.2, 0, Math.sin(a) * 6.2);
      const compShow = (wk = 0) => { u.comp.visible = true; u.comp.update(t); u.comp.position.copy(cp); u.atm.material.uniforms.uWake.value.copy(cp); u.atm.material.uniforms.uW.value = wk;
        if (wk > 0) { u.wake.visible = true; for (let i = 0; i < 160; i++) { const k = i / 160, aa = a - k * 1.2, sp = (i % 7 - 3) * 0.08 * k * 6; setInstance(u.wake, i, V(Math.cos(aa) * (6.2 + sp), Math.sin(i) * 0.2 * k * 3, Math.sin(aa) * (6.2 + sp)), 0.08 * (1 - k) * wk, [0, 0, 0]); } u.wake.instanceMatrix.needsUpdate = true; } };
      if (mode === 'hero') { compShow(1); look(V(Math.sin(lt * .2) * 2, 9, 24), V(0, 0, 0)); }
      else if (mode === 'huge') { u.big.scale.setScalar(1.6); u.atm.visible = false; u.sun.visible = u.marsOrb.visible = u.earthOrb.visible = true; u.sun.update(t); [u.sun, u.marsOrb, u.earthOrb].forEach(o => o.position.set(0, 0, 5.2)); u.marsOrb.rotation.x = u.earthOrb.rotation.x = -1.2;
        const k = ease.inOutCubic(remap(lt, 0.5, dur)); look(V(0, 1.2, lerp(8, 20, k)), V(0, 0.5, lerp(5, 1, k))); u.lM.update(stage, V(0.98, 0, 5.2), clamp((lt - 0.4) / 0.3) * (1 - k), 0, 40); }
      else if (mode === 'shape') { const s = 1 + 0.18 * Math.sin(lt * 2.2); u.atm.scale.set(s, 1 / s, 1); u.big.scale.set(1 + 0.05 * Math.sin(lt * 2.2), 1, 1); look(V(0, 0.5, 24), V(0, 0.4, 0)); }
      else if (mode === 'reveal') { compShow(0.4); u.ring.visible = true; u.ring.position.copy(cp); u.ring.lookAt(stage.camera.position); u.ring.update(t, clamp((lt - 0.3) / 0.3)); u.lS.update(stage, cp, clamp((lt - 0.4) / 0.3), 0, 90); look(cp.clone().add(V(3, 3, 10)), cp.clone().multiplyScalar(0.6)); }
      else if (mode === 'orbit') { compShow(0.6); u.orb.visible = true; look(V(0, 20, 16), V(0, 0, 0)); u.lB.update(stage, V(0, 0, 0), clamp((lt - 0.3) / 0.3), 0, 0); }
      else if (mode === 'wake') { compShow(1); look(cp.clone().add(V(5, 8, 10)), cp.clone().multiplyScalar(0.5)); }
      else if (mode === 'outro') { compShow(1); u.comp.visible = false; const k = ease.inOutSine(lt / dur); look(V(0, lerp(14, 8, k), lerp(18, 30, k)), V(0, 0, 0)); }
    },
  };
  return S;
}
