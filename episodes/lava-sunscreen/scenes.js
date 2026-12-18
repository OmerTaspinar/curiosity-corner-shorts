import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, stars, glowMat, atmosphere } from '/engine/props.js';
import { starBall, glowSprite, hud, orbit, warp } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.lava = {
    build(sc) {
      const g = new THREE.Group(); g.add(stars(1300, 70));
      const sun = starBall({ r: 2.6, hot: '#fff0c0', cool: '#ffb040', spots: '#a8500a', corona: '#ffc060', coronaK: 0.8 }); sun.position.set(-9, 2, -12); g.add(sun);
      const pl = starBall({ r: 1.3, hot: '#ff9a30', cool: '#160804', spots: '#000000', corona: '#ff5a1a', coronaK: 0.25, gran: 3.5, seed: 5 }); g.add(pl);
      const cloud = new THREE.Mesh(new THREE.SphereGeometry(1.45, 64, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uL: { value: V(-1, 0.1, -0.8).normalize() } },
        vertexShader: `varying vec3 vO; varying vec3 vN; varying vec3 vW; void main(){ vO=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: NOISE + `uniform float uT,uA; uniform vec3 uL; varying vec3 vO; varying vec3 vN; varying vec3 vW; void main(){ float n=snoise(normalize(vO)*2.5+vec3(uT*.05,0.,0.))*.5+.5+snoise(normalize(vO)*6.)*.2; float c=smoothstep(.45,.75,n);
          float l=clamp(dot(normalize(vN),uL),0.,1.)*.9+.1; gl_FragColor=vec4(vec3(.95,.92,.85)*l*1.3,c*uA*.9); }` })); g.add(cloud);
      const thermal = atmosphere(1.6, '#ff3a1a', 2); g.add(thermal);
      const orb = orbit(3.2, 3.2, '#ffd84d', 0.015, 1.2); orb.position.copy(sun.position); g.add(orb);
      const wind = warp({ n: 200, color: '#ffd0a0' }); wind.rotation.y = -Math.PI / 2 - 0.6; wind.position.set(-3, 0.5, -2); g.add(wind);
      const NR = 24, rays = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 6), glowMat('#fff0a0', 2.2), NR); g.add(rays);
      const ring = hud({ r: 1.9, color: '#62f0ff' }); g.add(ring);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lT = new Label(ov, 'TOI-561 b', { size: 46, accent: true }), lY = new Label(ov, '< 11 HOUR YEAR', { size: 42 }), lC = new Label(ov, 'COOLER THAN PREDICTED', { size: 40, accent: true }), lL = new Label(ov, '280 LIGHT-YEARS', { size: 40 });
      g.userData = { sun, pl, cloud, thermal, orb, wind, rays, ring, ov, lT, lY, lC, lL }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); g.children[0].visible = true; [u.lT, u.lY, u.lC, u.lL].forEach(l => l.update(stage, V(), 0));
      u.sun.visible = u.pl.visible = true; u.sun.update(t); u.pl.update(t); u.pl.rotation.y = t * 0.1; u.cloud.material.uniforms.uT.value = t; u.cloud.material.uniforms.uA.value = 0; u.pl.position.set(0, 0, 0);
      const clouds = a => { u.cloud.visible = true; u.cloud.material.uniforms.uA.value = a; u.cloud.position.copy(u.pl.position); };
      if (mode === 'hero') { clouds(ease.inOutCubic(remap(lt, 0.3, 1.3))); look(V(2, 1, lerp(12, 10, lt / dur)), V(-0.5, 0.5, 0)); }
      else if (mode === 'orbit') { u.orb.visible = true; const a = lt * 1.6; u.pl.position.copy(u.sun.position).add(V(Math.cos(a) * 3.2, 0, Math.sin(a) * 3.2)); u.pl.scale.setScalar(0.45); u.lT.update(stage, u.pl.position, clamp((lt - 0.3) / 0.3), 0, 60); u.lY.update(stage, u.sun.position, clamp((lt - 1.6) / 0.3), 0, -260); look(u.sun.position.clone().add(V(4, 12, 12)), u.sun.position.clone().add(V(0, -0.5, 0))); }
      else if (mode === 'strip') { u.wind.visible = true; u.wind.update(t, 1, 0.8); u.thermal.visible = true; u.thermal.material.uniforms.uC.value.set('#ffb060'); look(V(3, 1, 11), V(-0.5, 0.4, 0)); }
      else if (mode === 'thermal') { u.thermal.visible = true; u.thermal.material.uniforms.uC.value.set('#ff3a1a').lerp(C('#3a8aff'), ease.inOutCubic(remap(lt, 0.6, 1.8))); u.ring.visible = true; u.ring.update(t, clamp(lt / 0.4)); u.ring.lookAt(stage.camera.position);
        u.lC.update(stage, V(0, -1.6, 0), clamp((lt - 1.4) / 0.3), 0, -60); look(V(1, 0.5, 11), V(0, 0.5, 0)); }
      else if (mode === 'clouds' || mode === 'outro') { clouds(1); u.rays.visible = mode === 'clouds'; const dir = V(-9, 2, -12).normalize(); const r = rng(3);
        for (let i = 0; i < 24; i++) { const k = ((t * 0.8 + i / 24) % 1), off = V((r() - .5) * 2, (r() - .5) * 2, 0); const hit = dir.clone().multiplyScalar(1.45).add(off.clone().multiplyScalar(0.4));
          const p = k < 0.5 ? hit.clone().add(dir.clone().multiplyScalar((0.5 - k) * 8)) : hit.clone().add(dir.clone().reflect(V(0, 1, 0)).multiplyScalar((k - 0.5) * 6)); setInstance(u.rays, i, p, V(1, 0.6, 1), [Math.PI / 2, 0, Math.atan2(dir.x, dir.z)]); }
        u.rays.instanceMatrix.needsUpdate = true; if (mode === 'outro') u.lL.update(stage, V(0, -1.7, 0), clamp((lt - 0.5) / 0.3), 0, -40);
        look(V(Math.sin(lt * .2) * 2 + 1.5, 0.8, mode === 'outro' ? lerp(11, 14, lt / dur) : 11), V(-0.5, 0.5, 0)); }
    },
  };
  return S;
}
