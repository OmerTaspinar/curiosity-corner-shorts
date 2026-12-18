import { THREE, PAL, clamp, lerp, remap, ease, rng, Label, DynText, setInstance } from '/engine/kit.js';
import { V, C, glowMat, std, waterPlane, planet } from '/engine/props.js';
import { terrain, hud, glowSprite, gridFloor } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  function tortoise() {
    const g = new THREE.Group(); const shellMat = new THREE.ShaderMaterial({ uniforms: {},
      vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vP=position; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `varying vec3 vN; varying vec3 vP; vec2 hx(vec2 p){ vec2 r=vec2(1.,1.732); vec2 a=mod(p,r)-r*.5, b=mod(p-r*.5,r)-r*.5; return dot(a,a)<dot(b,b)?a:b; }
        void main(){ vec2 q=vec2(atan(vP.z,vP.x)*1.6, vP.y*3.); vec2 h=hx(q*1.2); float e=smoothstep(.36,.44,length(h)); float ring=.5+.5*sin(length(h)*40.);
          vec3 c=mix(vec3(.32,.24,.14),vec3(.5,.4,.26),ring*.5)*(1.-e*.55); float l=clamp(dot(normalize(vN),normalize(vec3(.4,.9,.5))),0.,1.); gl_FragColor=vec4(c*(.25+.95*l),1.); }` });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(1.4, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2), shellMat); shell.scale.set(1, 0.75, 1.2); shell.position.y = 0.35; g.add(shell);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.1, 12, 64), std('#3a2c1a', 0.8, 0)); rim.rotation.x = Math.PI / 2; rim.scale.set(1, 1.2, 1); rim.position.y = 0.36; g.add(rim);
    const skin = std('#7a7060', 0.85, 0); const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.9, 16), skin); neck.rotation.x = 1.1; neck.position.set(0, 0.5, 1.75); g.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.33, 24, 16), skin); head.scale.set(0.9, 0.8, 1.25); head.position.set(0, 0.75, 2.25); g.add(head);
    [-1, 1].forEach(sd => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), std('#111', 0.2, 0)); e.position.set(sd * 0.2, 0.85, 2.5); g.add(e); });
    const legs = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([x, z]) => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.7, 14), skin); l.position.set(x * 0.95, 0.05, z * 1.05); g.add(l); return l; });
    g.userData = { head, neck, legs }; g.anim = (t, walk = 0) => { head.position.y = 0.75 + Math.sin(t * 0.8) * 0.04; head.rotation.y = Math.sin(t * 0.4) * 0.25; legs.forEach((l, i) => l.rotation.x = Math.sin(t * 2 + i * 1.6) * 0.3 * walk); };
    return g;
  }
  const S = {};
  S.tort = {
    build(sc) {
      const g = new THREE.Group(); const tt = tortoise(); g.add(tt);
      const land = terrain({ size: 30, low: '#3a5a2a', high: '#7a9a4a', amp: 0.35, freq: 0.15, seed: 8, veg: '#2f6a2a' }); land.position.y = -0.3; g.add(land);
      const sea = waterPlane(60, '#145a80', 140); sea.position.y = -1.3; g.add(sea);
      const island = terrain({ size: 10, low: '#3a4a2a', high: '#8a7a5a', amp: 2.6, freq: 0.3, seed: 2, veg: '#2a5a26' }); island.position.y = -1.2; g.add(island);
      const NH = 18, dna = new THREE.Group(); const hm = glowMat('#62f0ff', 1.6), hm2 = glowMat('#ff6fa8', 1.6), rung = glowMat('#ffffff', 0.9);
      for (let i = 0; i < 40; i++) { const a = i * 0.45, y = -3 + i * 0.15; [0, Math.PI].forEach((o, j) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), j ? hm2 : hm); s.position.set(Math.cos(a + o) * 0.8, y, Math.sin(a + o) * 0.8); dna.add(s); });
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.6, 6), i % 7 === 3 ? glowMat('#ffd84d', 2.5) : rung); r.position.set(0, y, 0); r.rotation.set(0, -a, Math.PI / 2); dna.add(r); }
      g.add(dna); const ring = hud({ r: 2.2, color: '#9be15d' }); g.add(ring);
      const glow = glowSprite('#c8ffb0', 6, 0.6, 2.5); g.add(glow);
      const phone = new THREE.Group(); const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 1), std('#1a1410', 0.3, 0.3)); phone.add(base);
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 0.6, 16), std('#1a1410', 0.3, 0.3)); horn.position.set(0, 1.0, 0); phone.add(horn); const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 8), std('#c9a23a', 0.3, 0.9)); stand.position.y = 0.6; phone.add(stand); g.add(phone);
      const ov = new THREE.Group(); stage.overlay.add(ov); const year = new DynText(ov, { size: 170, fill: '#ffffff', strokeW: 12, glow: '#9be15d' });
      const lJ = new Label(ov, 'JONATHAN', { size: 52, accent: true }), lS = new Label(ov, 'ST HELENA', { size: 46 }), lP = new Label(ov, '1876', { size: 50, accent: true });
      g.userData = { tt, land, sea, island, dna, ring, glow, phone, ov, year, lJ, lS, lP }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.year.mesh.visible = false; [u.lJ, u.lS, u.lP].forEach(l => l.update(stage, V(), 0));
      u.tt.visible = true; u.tt.position.set(0, 0, 0); u.tt.rotation.set(0, -0.5, 0); u.tt.scale.setScalar(1); u.tt.anim(t, 0); stage.setTheme('sky');
      if (mode === 'hero' || mode === 'meet') {
        u.land.visible = true; if (mode === 'hero') { u.year.mesh.visible = true; const y = Math.round(lerp(2026, 1832, ease.outExpo(remap(lt, 0.1, 1.2)))); u.year.set(String(y)); u.year.mesh.position.set(0, -300, 0); u.year.mesh.material.opacity = clamp(lt / 0.2); }
        else u.lJ.update(stage, V(0, 2, 0.6), clamp((lt - 0.3) / 0.3), 0, 40);
        const k = ease.outCubic(lt / dur); look(V(lerp(5.5, 6.5, k), lerp(2.6, 3.2, k), lerp(8, 9.5, k)), V(0, 0.3, 0.4));
      } else if (mode === 'island') {
        u.tt.visible = false; u.sea.visible = u.island.visible = true; u.sea.material.uniforms.uT.value = t; stage.setTheme('ocean'); const a = lt * 0.2; look(V(Math.sin(a) * 12, 6, Math.cos(a) * 12), V(0, 0.2, 0));
        u.lS.update(stage, V(0, 1.6, 0), clamp((lt - 0.4) / 0.3), 0, 60);
      } else if (mode === 'dna' || mode === 'young') {
        u.tt.visible = false; u.dna.visible = true; u.dna.rotation.y = t * 0.6; u.ring.visible = true; u.ring.position.set(0, 0, 0); u.ring.update(t, clamp(lt / 0.4)); stage.setTheme('default');
        if (mode === 'young') { u.glow.visible = true; u.glow.material.uniforms.uOp.value = 0.4 + 0.3 * Math.sin(t * 3); u.dna.scale.setScalar(1 + 0.05 * Math.sin(t * 3)); }
        look(V(0, 0.5, lerp(9, 8, lt / dur)), V(0, 0.5, 0));
      } else if (mode === 'outro') {
        u.land.visible = true; u.phone.visible = true; u.phone.position.set(-2.4, 0, -0.5); u.phone.rotation.y = 0.6; u.lP.update(stage, V(-2.4, 1.5, -0.5), clamp((lt - 1.0) / 0.3), 0, 40);
        u.tt.anim(t, 0.6); u.tt.position.z = lerp(0, 0.6, lt / dur); const k = ease.inOutSine(lt / dur); look(V(lerp(4, 6, k), lerp(3.5, 5, k), lerp(10, 13, k)), V(-0.8, 0.3, 0));
      }
    },
  };
  return S;
}
