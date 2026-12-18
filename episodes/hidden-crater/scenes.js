import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, setInstance, textMesh } from '/engine/kit.js';
import { V, C, planet, glowMat, std, stars } from '/engine/props.js';
import { terrain, hud, orbit, glowSprite, gridFloor, warp } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.crater = {
    build(sc) {
      const g = new THREE.Group();
      const land = terrain({ size: 40, seg: 300, low: '#2a3a2a', high: '#7a8a6a', amp: 0.8, freq: 0.1, seed: 4, crater: { x: 0, z: 0, r: 5 }, water: '#1a4a6a', veg: '#1f4a26' }); g.add(land);
      const grid = gridFloor({ size: 40, op: 0.18 }); grid.position.y = 1.2; g.add(grid);
      const circ = orbit(5.4, 5.4, '#ffd84d', 0.05, 2); circ.position.y = 0.9; g.add(circ);
      const ring = hud({ r: 6.2, color: '#62f0ff' }); ring.rotation.x = -Math.PI / 2; ring.position.y = 1; g.add(ring);
      // shatter cones
      const coneMat = new THREE.ShaderMaterial({ uniforms: { uL: { value: V(0.5, 0.8, 0.4).normalize() } },
        vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vP=position; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform vec3 uL; varying vec3 vN; varying vec3 vP; float h(float x){ return fract(sin(x*91.7)*437.5); }
          void main(){ float a=atan(vP.z,vP.x); float str=.5+.5*sin(a*38.+sin(vP.y*6.)*1.5+h(floor(a*6.))*6.); float l=clamp(dot(normalize(vN),normalize(vec3(.3,.8,.6))),0.,1.);
            vec3 c=mix(vec3(.28,.26,.24),vec3(.62,.58,.52),str)*(.2+.9*l); gl_FragColor=vec4(c,1.); }` });
      const cones = new THREE.Group(); const cr = rng(6); for (let i = 0; i < 9; i++) { const h = 0.6 + cr() * 1.1; const m = new THREE.Mesh(new THREE.ConeGeometry(h * 0.45, h, 48, 8), coneMat);
        m.position.set((cr() - .5) * 3, h / 2 - 0.1, (cr() - .5) * 2.4); m.rotation.set((cr() - .5) * 0.5, cr() * 6, (cr() - .5) * 0.5); cones.add(m); }
      const rockBed = new THREE.Mesh(new THREE.CircleGeometry(4, 48), std('#3a3530', 1, 0)); rockBed.rotation.x = -Math.PI / 2; cones.add(rockBed); g.add(cones);
      const ast = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), std('#6a5a4a', 0.9, 0, { flatShading: true })); g.add(ast);
      const trail = glowSprite('#ffb347', 2, 1.0, 2); g.add(trail);
      const shock = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 96), new THREE.MeshBasicMaterial({ color: C('#ffd9a0').multiplyScalar(2.5), transparent: true, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
      shock.rotation.x = -Math.PI / 2; shock.position.y = 0.6; g.add(shock);
      const earth = planet({ r: 3, type: 'earth', seed: 3 }); g.add(earth); const st = stars(900, 60); g.add(st);
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const lQ = new Label(ov, 'QUEBEC, CANADA', { size: 40 }), lName = new Label(ov, 'UHACKATIK', { size: 72, accent: true }), lHere = new Label(ov, '25 KM', { size: 46, accent: true });
      g.userData = { land, grid, circ, ring, cones, ast, trail, shock, earth, st, ov, lQ, lName, lHere }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); [u.lQ, u.lName, u.lHere].forEach(l => l.update(stage, V(), 0));
      u.land.visible = true; u.land.material.uniforms.uCr.value = 1; u.land.material.uniforms.uScan.value = -99; stage.setTheme('sky');
      const top = (h, x = 0, z = 0.01) => look(V(x, h, z + 0.01), V(x, 0, z - 0.2));
      if (mode === 'hero') {
        u.grid.visible = u.circ.visible = u.ring.visible = true; top(lerp(40, 16, ease.outExpo(lt / 1.2))); u.circ.material.uniforms.uP.value = ease.inOutCubic(remap(lt, 0.4, 1.4)); u.ring.update(t, clamp((lt - 0.6) / 0.4));
      } else if (mode === 'map') {
        u.grid.visible = true; const k = ease.inOutSine(lt / dur); top(30, lerp(-10, -4, k), lerp(8, 3, k)); u.land.material.uniforms.uScan.value = lerp(-15, 15, lt / dur); u.lQ.update(stage, V(lerp(-10, -4, k), 0, lerp(8, 3, k)), clamp((lt - 0.4) / 0.3), 0, 0);
      } else if (mode === 'circle') {
        u.grid.visible = u.circ.visible = u.ring.visible = true; const k = ease.inOutSine(lt / dur); top(lerp(30, 22, k), lerp(-4, 0, k), lerp(3, 0, k));
        u.circ.material.uniforms.uP.value = ease.inOutCubic(remap(lt, 0.8, 2.4)); u.ring.update(t, clamp((lt - 1.6) / 0.4));
      } else if (mode === 'cones') {
        u.land.visible = false; u.cones.visible = true; stage.setTheme('default'); look(V(Math.sin(lt * .3) * 3, 2.2, 5.5), V(0, 0.4, 0));
      } else if (mode === 'impact') {
        const hit = 0.5, k = clamp(lt / hit); u.land.material.uniforms.uCr.value = ease.outExpo(remap(lt, hit, hit + 0.8));
        if (lt < hit) { u.ast.visible = u.trail.visible = true; const p = V(lerp(-14, 0, k), lerp(14, 0.5, k), lerp(-6, 0, k)); u.ast.position.copy(p); u.trail.position.copy(p); }
        else { u.shock.visible = true; const e = lt - hit; u.shock.scale.setScalar(1 + e * 9); u.shock.material.opacity = Math.max(0, 1 - e / 1.5); stage.flashExtra = 0.45 * Math.exp(-e * 7); stage.shake = 2 * Math.exp(-e * 3); }
        look(V(9, 9, 15), V(0, 0, 0));
      } else if (mode === 'name') {
        const k = ease.inOutSine(lt / dur), a = lt * 0.25; look(V(Math.sin(a) * 13, 8, Math.cos(a) * 13), V(0, -0.5, 0)); u.circ.visible = true; u.circ.material.uniforms.uP.value = 1;
        u.lName.update(stage, V(0, 1, 0), clamp((lt - 0.2) / 0.3), 0, 140);
      } else if (mode === 'outro') {
        const k = ease.inOutCubic(remap(lt, 0.2, dur)); if (k < 0.5) { top(lerp(22, 60, k * 2)); u.grid.visible = true; u.circ.visible = true; }
        else { u.land.visible = false; u.earth.visible = u.st.visible = true; u.earth.material.uniforms.uT.value = t; u.earth.rotation.y = 2.2 + t * 0.05; look(V(0, 0.5, lerp(5, 12, (k - 0.5) * 2)), V(0, 0.4, 0)); stage.setTheme('space'); }
      }
    },
  };
  return S;
}
