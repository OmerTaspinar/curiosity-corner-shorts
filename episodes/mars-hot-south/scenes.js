import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, stars, planet, glowMat, std } from '/engine/props.js';
import { terrain, glowSprite, hud, orbit, warp } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.mars = {
    build(sc) {
      const g = new THREE.Group(); const st = stars(1300, 70); g.add(st);
      const mars = planet({ r: 2, type: 'mars', colA: '#c9693a', colB: '#5a2412', seed: 7 }); g.add(mars);
      const heat = new THREE.Mesh(new THREE.SphereGeometry(2.03, 64, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 0 }, uT: { value: 0 } },
        vertexShader: `varying vec3 vO; void main(){ vO=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: NOISE + `uniform float uH,uT; varying vec3 vO; void main(){ float s=smoothstep(.3,-1.4,vO.y); float n=snoise(vO*1.5+uT*.3)*.5+.5; gl_FragColor=vec4(vec3(1.,.45,.1)*s*uH*(.6+.6*n),1.); }` })); g.add(heat);
      const band = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.02, 8, 128), glowMat('#62f0ff', 2)); band.rotation.x = Math.PI / 2 + 0.25; band.position.y = 0.3; g.add(band);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(2, 96), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uH: { value: 1 } },
        vertexShader: `varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: NOISE + `uniform float uT,uH; varying vec2 vP; void main(){ float r=length(vP)/2.; vec3 crust=vec3(.25,.1,.05), mantle=vec3(.12,.04,.03), core=vec3(.45,.2,.06); vec3 c=r>.92?crust:r>.45?mantle:core*.8;
          float hot=smoothstep(.2,-1.6,vP.y)*smoothstep(.95,.5,r)*smoothstep(.3,.5,r)*uH; float n=snoise(vec3(vP*2.,uT*.4))*.5+.5; c+=vec3(1.,.4,.05)*hot*(.7+.6*n)*0.9; gl_FragColor=vec4(c,1.); }` })); g.add(disc);
      const probes = [0, 1, 2].map(i => { const p = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.3), std('#c9a23a', 0.3, 0.8)); p.add(b); const w = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.02, 0.22), std('#1a2a6a', 0.3, 0.5, { emissive: '#0a1030' })); p.add(w); g.add(p); return p; });
      const orbs = [3, 3.5, 4].map((r, i) => { const o = orbit(r, r, '#9fe8ff', 0.012, 1.2); o.rotation.set(0.4 * i + 1.3, i, 0); g.add(o); return o; });
      const sun = glowSprite('#fff0c0', 3, 1.4, 2.5); sun.position.set(-8, 3, -8); g.add(sun);
      const land = terrain({ size: 30, low: '#5a2412', high: '#d08a5a', amp: 0.9, freq: 0.15, seed: 4 }); g.add(land); const dust = warp({ n: 200, color: '#ffb080' }); dust.rotation.y = Math.PI / 2; g.add(dust);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lN = new Label(ov, 'NORTH: LOW PLAINS', { size: 38 }), lS = new Label(ov, 'SOUTH: HIGHLANDS', { size: 38, accent: true }), lM = new Label(ov, 'PARTLY MOLTEN?', { size: 44, accent: true });
      g.userData = { st, mars, heat, band, disc, probes, orbs, sun, land, dust, ov, lN, lS, lM }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.probes.forEach(p => p.visible = false); u.orbs.forEach(o => o.visible = false); [u.lN, u.lS, u.lM].forEach(l => l.update(stage, V(), 0));
      u.st.visible = true; u.mars.material.uniforms.uT.value = t; u.mars.rotation.y = t * 0.05; u.heat.material.uniforms.uT.value = t; u.disc.material.uniforms.uT.value = t; u.mars.scale.setScalar(1); u.heat.scale.setScalar(1);
      const M = (h = 0) => { u.mars.visible = true; u.heat.visible = h > 0; u.heat.material.uniforms.uH.value = h; };
      if (mode === 'hero' || mode === 'heat') { M(ease.inOutCubic(remap(lt, mode === 'hero' ? 0.5 : 0.8, mode === 'hero' ? 1.5 : 2))); look(V(0, -1.5, lerp(9.5, 8.5, lt / dur)), V(0, 0.3, 0)); }
      else if (mode === 'dead') { u.land.visible = true; u.dust.visible = true; u.dust.update(t, 0.4, 0.5); stage.setTheme('fire'); look(V(Math.sin(t * .1) * 3, 2.5, 8), V(0, 0.5, 0)); }
      else if (mode === 'probes' || mode === 'flex') { M(0); u.sun.visible = true; u.probes.forEach((p, i) => { p.visible = true; u.orbs[i].visible = true; const c = u.orbs[i].userData.curve.getPointAt((t * 0.08 + i / 3) % 1).applyEuler(u.orbs[i].rotation); p.position.copy(c); p.lookAt(0, 0, 0); });
        if (mode === 'flex') { const s = 0.04 * Math.sin(lt * 3); u.mars.scale.set(1 + s, 1 - s, 1 + s); } look(V(0, 3, 13), V(0, 0.3, 0)); }
      else if (mode === 'molten') { u.disc.visible = true; u.lM.update(stage, V(0, -1.2, 0), clamp((lt - 0.4) / 0.3), 0, -80); stage.shake = 0.15; look(V(0, 0, 11), V(0, 0.3, 0)); }
      else if (mode === 'split' || mode === 'outro') { M(mode === 'outro' ? 0.8 : 0); u.band.visible = true; u.lN.update(stage, V(0, 1.4, 1.5), clamp((lt - 0.4) / 0.3), 0, 0); u.lS.update(stage, V(0, -1.3, 1.5), clamp((lt - 1.2) / 0.3), 0, 0);
        look(V(Math.sin(lt * .2) * 2, 0.5, mode === 'outro' ? lerp(9, 12, lt / dur) : 9), V(0, 0.3, 0)); if (mode === 'outro') { u.lN.update(stage, V(), 0); u.lS.update(stage, V(), 0); } }
    },
  };
  return S;
}
