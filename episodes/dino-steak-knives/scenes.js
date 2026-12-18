import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, glowMat, std, fresnelMat, RoundedBoxGeometry, arrow } from '/engine/props.js';
import { hud, glowSprite, gridFloor, terrain } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  function tooth(s = 1) {   // flat curved blade with serrations on front and back
    const sh = new THREE.Shape(); const N = 22, H = 3, W = 0.9; const front = [], back = [];
    for (let i = 0; i <= N; i++) { const k = i / N, y = k * H, curve = Math.pow(k, 2) * 0.9; const w = W * (1 - k * 0.92), ser = (i % 2) * 0.06 * (1 - k * 0.5);
      front.push([curve + w / 2 + ser, y]); back.push([curve - w / 2 - ser, y]); }
    sh.moveTo(...back[0]); front.forEach(p => sh.lineTo(...p)); back.reverse().forEach(p => sh.lineTo(...p));
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.05, bevelSegments: 3 }); geo.translate(0, -H / 2, -0.14);
    const m = new THREE.Mesh(geo, std('#efe4c8', 0.35, 0.05, { emissive: '#1a140a' })); m.scale.setScalar(s); return m;
  }
  function skull() {
    const g = new THREE.Group(), bone = std('#d8c8a8', 0.6, 0); const head = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.3, 3.6), bone); g.add(head);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 3.2), bone); jaw.position.set(0, -0.9, 0.2); g.add(jaw);
    for (let i = 0; i < 8; i++) { const tt = tooth(0.14); tt.rotation.z = Math.PI; tt.rotation.y = Math.PI / 2; tt.position.set(0.55, -0.85, 1.6 - i * 0.4); g.add(tt); const t2 = tt.clone(); t2.position.x = -0.55; g.add(t2); }
    const neck = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, 0, -1.6), V(0, -0.8, -2.6), V(0, 0.2, -3.6), V(0, -0.6, -4.6)]), 40, 0.45, 12), std('#5a6a3a', 0.7, 0)); g.add(neck);
    return g;
  }
  const S = {};
  S.dino = {
    build(sc) {
      const g = new THREE.Group(); const fl = gridFloor({ op: 0.16, color: '#ffb347' }); fl.position.y = -2; g.add(fl);
      const T = tooth(1); g.add(T); const sk = skull(); g.add(sk);
      const gel = new THREE.Mesh(new RoundedBoxGeometry(4, 1.6, 2, 3, 0.1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uCut: { value: V(0, 0, 0) }, uS: { value: 0 } },
        vertexShader: `varying vec3 vW; varying vec3 vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `uniform vec3 uCut; uniform float uS; varying vec3 vW; varying vec3 vN; void main(){ vec3 Vv=normalize(cameraPosition-vW); float fr=pow(1.-abs(dot(normalize(vN),Vv)),2.); float d=length(vW.xy-uCut.xy);
          float stress=uS*(.5+.5*sin(d*14.))*exp(-d*.9); vec3 c=vec3(1.,.75,.6)*(.2+fr*.6)+vec3(.9,.3,1.)*stress*vec3(.6+.4*sin(d*6.),.4,1.); gl_FragColor=vec4(c,.45+fr*.4+stress*.4); }` })); g.add(gel);
      const machine = new THREE.Group(); const frame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 5, 0.3), std('#3a4458', 0.4, 0.7)); frame.position.set(-2.6, 0.5, 0); machine.add(frame);
      const top = new THREE.Mesh(new THREE.BoxGeometry(4, 0.3, 0.3), std('#3a4458', 0.4, 0.7)); top.position.set(-0.8, 3, 0); machine.add(top); const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.6, 0.2), std('#8a96a8', 0.3, 0.9)); arm.position.set(0, 2.1, 0); machine.add(arm);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), glowMat('#ff3b4f', 2)); led.position.set(-2.6, 2.6, 0.2); machine.add(led); g.add(machine);
      const arr = arrow('#ffd84d', 1.6, 0.06); g.add(arr);
      const bird = new THREE.Group(); const bb = new THREE.Mesh(new THREE.SphereGeometry(0.8, 24, 12), std('#5a3a22', 0.6, 0)); bb.scale.set(0.8, 0.9, 1.3); bird.add(bb); const bh = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), std('#e8e0d0', 0.6, 0)); bh.position.set(0, 0.7, 0.9); bird.add(bh);
      const beak = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.4, 12), std('#e8b030', 0.4, 0)); beak.rotation.x = Math.PI / 2 + 0.6; beak.position.set(0, 0.55, 1.3); bird.add(beak); g.add(bird);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lS = new Label(ov, 'SERRATED BOTH EDGES', { size: 40, accent: true }), lB = new Label(ov, 'BALLISTIC GEL', { size: 40 }), lP = new Label(ov, 'PULL', { size: 48, accent: true });
      g.userData = { fl, T, sk, gel, machine, arm, arr, bird, ov, lS, lB, lP }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode === 'outro' ? 'pull' : sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); [u.lS, u.lB, u.lP].forEach(l => l.update(stage, V(), 0)); u.fl.visible = true; stage.setTheme('fire');
      u.T.position.set(0, 0, 0); u.T.rotation.set(0, 0, 0); u.T.scale.setScalar(1);
      if (mode === 'hero' || mode === 'pull' || mode === 'gel') {
        u.gel.visible = true; u.gel.position.set(0, -1.2, 0); u.T.visible = true; u.T.rotation.z = Math.PI; u.T.scale.setScalar(0.6);
        const per = 1.8, k = (lt % per) / per, pull = mode !== 'gel'; const x = pull ? lerp(1.2, -1.2, ease.inOutSine(k)) : 0, y = pull ? lerp(0.6, -0.5, Math.sin(k * Math.PI)) : lerp(1.4, -0.2, ease.inOutSine(Math.min(1, k * 1.4)));
        u.T.position.set(x, y + 0.3, 0); u.gel.material.uniforms.uCut.value.set(x, -0.4, 0); u.gel.material.uniforms.uS.value = clamp(0.6 - y); if (pull) { u.arr.visible = true; u.arr.position.set(1.5, 1.6, 0); u.arr.rotation.z = Math.PI / 2 + 0.3; }
        if (mode === 'gel') { u.machine.visible = true; u.arm.position.y = 1.4 + y; u.lB.update(stage, V(0, -1.2, 1), clamp((lt - 0.4) / 0.3), 0, -90); } if (sc.mode === 'pull') u.lP.update(stage, V(1.5, 1.6, 0), clamp((lt - 0.3) / 0.3), -80, 40);
        look(V(0.5, 1.2, 8.5), V(0, 0.2, 0));
      } else if (mode === 'teeth') { u.T.visible = true; u.T.rotation.y = t * 0.6; u.T.position.y = 0.4; u.lS.update(stage, V(0, 2, 0), clamp((lt - 0.8) / 0.3), 0, 40); look(V(0, 0.5, 7), V(0, 0.4, 0)); }
      else if (mode === 'machine') { u.machine.visible = true; u.gel.visible = true; u.gel.position.set(0, -1.2, 0); u.T.visible = true; u.T.scale.setScalar(0.6); u.T.rotation.z = Math.PI; u.T.position.set(0, 1.2 + Math.sin(t * 3) * 0.2, 0); u.arm.position.y = 2.3 + Math.sin(t * 3) * 0.2; look(V(3, 2, 10), V(-0.5, 0.5, 0)); }
      else if (mode === 'outro') { u.sk.visible = true; u.sk.position.set(0, 0.6, 0); u.sk.rotation.set(0.1, 0.9 + Math.sin(t) * 0.1, 0); const pk = Math.sin(lt * 2.5); u.sk.position.z = -Math.max(0, pk) * 0.6;
        u.bird.visible = lt > dur * 0.6; u.bird.position.set(-2.2, -1.2, 1.5); u.bird.rotation.y = 0.8; look(V(7, 3, 8), V(0, 0, 0)); }
    },
  };
  return S;
}
