import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, DynText } from '/engine/kit.js';
import { V, C, glowMat, std, RoundedBoxGeometry } from '/engine/props.js';
import { terrain, hud, glowSprite, gridFloor } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  function shrew() {
    const g = new THREE.Group(); const fur = new THREE.ShaderMaterial({ uniforms: {}, vertexShader: `varying vec3 vN; varying vec3 vP; void main(){ vP=position; vN=normalize(normalMatrix*normal); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: NOISE + `varying vec3 vN; varying vec3 vP; void main(){ float f=snoise(vP*40.)*.5+.5; vec3 c=mix(vec3(.22,.16,.12),vec3(.42,.32,.24),f*.6+smoothstep(-.1,.4,vP.y)*.4); float l=clamp(dot(normalize(vN),normalize(vec3(.4,.9,.6))),0.,1.); gl_FragColor=vec4(c*(.3+.9*l),1.); }` });
    const body = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), fur); body.scale.set(0.55, 0.45, 0.95); g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 16), fur); head.scale.set(0.9, 0.8, 1.1); head.position.set(0, 0.05, 0.95); g.add(head);
    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.6, 20), fur); snout.rotation.x = Math.PI / 2; snout.position.set(0, -0.02, 1.5); g.add(snout);
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), std('#d08a8a', 0.4, 0)); nose.position.set(0, -0.02, 1.8); g.add(nose);
    [-1, 1].forEach(s => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), std('#050505', 0.1, 0)); e.position.set(s * 0.2, 0.15, 1.2); g.add(e); const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 8), fur); ear.position.set(s * 0.26, 0.3, 0.9); g.add(ear); });
    const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 1.1, 10), fur); tail.rotation.x = Math.PI / 2 - 0.2; tail.position.set(0, -0.05, -1.4); g.add(tail);
    g.userData = { head, snout }; g.anim = t => { g.userData.snout.rotation.z = Math.sin(t * 9) * 0.1; head.rotation.y = Math.sin(t * 1.3) * 0.2; }; return g;
  }
  const S = {};
  S.shrew = {
    build(sc) {
      const g = new THREE.Group(); const sh = shrew(); g.add(sh);
      const forest = terrain({ size: 20, low: '#2a3a20', high: '#5a6a3a', amp: 0.2, freq: 0.6, seed: 2, veg: '#2c4a22' }); forest.position.y = -0.45; g.add(forest);
      const nickel = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 0.06, 64), std('#c9ccd1', 0.25, 1)); g.add(nickel);
      const mts = terrain({ size: 60, seg: 240, low: '#3a4a3a', high: '#e8eef5', amp: 7, freq: 0.06, seed: 9, veg: '#2a4a2a' }); mts.position.y = -4; g.add(mts);
      const dots = [...Array(9)].map((_, i) => { const d = glowSprite('#ffd84d', 0.6, 2, 2); g.add(d); return d; });
      const ring = hud({ r: 2, color: '#9be15d' }); g.add(ring);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lN = new Label(ov, '5¢', { size: 52, accent: true }), lC = new Label(ov, 'SAN JUAN MTS, COLORADO', { size: 40 }), lName = new Label(ov, 'SOREX MIIPUVUCHI', { size: 52, accent: true });
      const cnt = new DynText(ov, { size: 200, fill: '#ffffff', strokeW: 14, glow: '#ffd84d' });
      g.userData = { sh, forest, nickel, mts, dots, ring, ov, lN, lC, lName, cnt }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.dots.forEach(d => d.visible = false); [u.lN, u.lC, u.lName].forEach(l => l.update(stage, V(), 0)); u.cnt.mesh.visible = false;
      u.sh.visible = true; u.sh.anim(t); u.sh.position.set(0, 0, 0); u.sh.rotation.set(0, -0.6, 0); u.sh.scale.setScalar(1); stage.setTheme('sky');
      if (mode === 'hero' || mode === 'name' || mode === 'outro') {
        u.forest.visible = true; u.ring.visible = mode === 'hero'; u.ring.rotation.x = -Math.PI / 2; u.ring.position.y = -0.4; u.ring.update(t, clamp((lt - 0.4) / 0.4));
        if (mode === 'name') u.lName.update(stage, V(0, 0.8, 0), clamp((lt - 0.3) / 0.3), 0, 80);
        const k = ease.inOutSine(lt / dur), z = mode === 'outro' ? lerp(7, 12, k) : lerp(8, 7, k); look(V(Math.sin(t * 0.2) * 2 + 2, 2.6 + (mode === 'outro' ? k * 3 : 0), z), V(0, 0, 0.3));
      } else if (mode === 'nickel') {
        u.nickel.visible = true; u.nickel.position.set(1.4, -0.42, 0.6); u.forest.visible = true; u.lN.update(stage, V(1.4, -0.4, 0.6), clamp((lt - 0.5) / 0.3), 0, -60); look(V(3, 4.5, 7), V(0.6, -0.2, 0.3));
      } else if (mode === 'mountains') {
        u.sh.visible = false; u.mts.visible = true; const a = lt * 0.15; look(V(Math.sin(a) * 18, 9, Math.cos(a) * 18), V(0, 1, 0)); u.lC.update(stage, V(0, 3, 0), clamp((lt - 0.4) / 0.3), 0, 60);
      } else if (mode === 'nine') {
        u.sh.visible = false; u.mts.visible = true; const n = Math.min(9, Math.floor(lt / 0.15) + 1); u.dots.forEach((d, i) => { d.visible = i < n; d.position.set(Math.sin(i * 2.4) * 3, 2.2 + Math.cos(i * 1.7) * 0.6, Math.cos(i * 2.4) * 3); d.scale.setScalar(0.6 + 0.2 * Math.sin(t * 4 + i)); });
        u.cnt.mesh.visible = true; u.cnt.set(String(n)); u.cnt.mesh.position.set(0, -150, 0); look(V(10, 10, 14), V(0, 1, 0));
      }
    },
  };
  return S;
}
