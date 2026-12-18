import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, glowMat, std, fresnelMat, RoundedBoxGeometry } from '/engine/props.js';
import { hud, glowSprite } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  function artTex() {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const x = c.getContext('2d');
    const hand = (cx, cy, s, rot, col) => { x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(s, s); x.shadowColor = col; x.shadowBlur = 40; x.fillStyle = col;
      x.beginPath(); x.ellipse(0, 40, 55, 65, 0, 0, 7); x.fill(); [[-48, -40, -0.5], [-22, -75, -0.15], [5, -85, 0], [30, -72, 0.15], [62, 10, 0.9]].forEach(([fx, fy, r]) => { x.save(); x.translate(fx, fy); x.rotate(r); x.beginPath(); x.roundRect(-11, -50, 22, 95, 11); x.fill(); x.restore(); }); x.restore(); };
    hand(260, 330, 1.3, -0.2, 'rgba(170,40,20,0.85)'); hand(420, 300, 1.1, 0.15, 'rgba(150,60,20,0.8)'); hand(780, 720, 1.2, 0.3, 'rgba(170,40,20,0.8)');
    x.strokeStyle = 'rgba(40,20,15,0.9)'; x.fillStyle = 'rgba(150,50,25,0.75)'; x.lineWidth = 10; x.save(); x.translate(560, 560);
    x.beginPath(); x.ellipse(0, 0, 170, 90, -0.05, 0, 7); x.fill(); x.stroke(); x.beginPath(); x.ellipse(-170, -30, 60, 50, 0, 0, 7); x.fill(); x.stroke();
    x.beginPath(); x.moveTo(-60, -80); x.quadraticCurveTo(0, -150, 80, -85); x.stroke(); [-110, -50, 60, 120].forEach(l => { x.beginPath(); x.moveTo(l, 70); x.lineTo(l + 10, 170); x.stroke(); }); x.restore();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const S = {};
  S.cave = {
    build(sc) {
      const g = new THREE.Group();
      const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 14, 200, 200), new THREE.ShaderMaterial({ uniforms: { uArt: { value: artTex() }, uTorch: { value: V(0, 0, 3) }, uCrust: { value: 0 }, uT: { value: 0 }, uDots: { value: 0 } },
        vertexShader: NOISE + `varying vec3 vW; varying vec2 vUv; varying vec3 vNn; float H(vec2 p){ return snoise(vec3(p*.35,1.))*.5+snoise(vec3(p*1.3,2.))*.15; } void main(){ vUv=uv; vec3 p=position; float h=H(p.xy); float e=.05; vec3 n=normalize(vec3(-(H(p.xy+vec2(e,0.))-h)/e,-(H(p.xy+vec2(0.,e))-h)/e,1.)); p.z+=h; vNn=normalize(mat3(modelMatrix)*n); vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: NOISE + `uniform sampler2D uArt; uniform vec3 uTorch; uniform float uCrust,uT,uDots; varying vec3 vW; varying vec2 vUv; varying vec3 vNn;
          void main(){ vec3 N=normalize(vNn); vec3 L=uTorch-vW; float d=length(L); float lam=clamp(dot(N,L/d),0.,1.)*1.7/(1.+d*d*.12); float fl=.85+.15*sin(uT*13.)*sin(uT*7.3);
            float tx=snoise(vW*2.)*.5+.5; vec3 rock=mix(vec3(.42,.34,.26),vec3(.7,.6,.48),tx); vec2 au=(vUv-.5)*vec2(1.,1.17)+.5; vec4 a=texture2D(uArt,vec2(au.x,au.y)*1.2-.1); rock=mix(rock,a.rgb,a.a*.9);
            vec3 c=rock*(.05+lam*fl)*vec3(1.,.8,.6); float cr=pow(max(snoise(vW*6.),0.),3.)*uCrust; c+=vec3(.8,.95,1.)*cr*1.2*(.5+.5*sin(uT*3.+vW.x*4.));
            gl_FragColor=vec4(c,1.); }` })); g.add(wall);
      const torch = glowSprite('#ffb050', 2.5, 1.2, 2); g.add(torch);
      const tool = new THREE.Group(); const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 1.6, 12), std('#c8c8d0', 0.2, 1)); tip.rotation.x = Math.PI / 2 - 0.3; tool.add(tip); g.add(tool);
      const NDOT = 54, dots = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 10, 8), glowMat('#62f0ff', 2), NDOT); const R = rng(5); const dp = [...Array(NDOT)].map(() => V((R() - .5) * 8, (R() - .5) * 8, 0.6)); g.add(dots);
      const helix = new THREE.Group(); for (let i = 0; i < 36; i++) { const a = i * 0.5, y = -2.6 + i * 0.15; [0, Math.PI].forEach((o, j) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), glowMat(j ? '#ff9ad0' : '#ffd84d', 1.8)); s.position.set(Math.cos(a + o) * 0.6, y, Math.sin(a + o) * 0.6); helix.add(s); });
        const r = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.2, 6), glowMat('#ffffff', 0.9)); r.position.y = y; r.rotation.set(0, -a, Math.PI / 2); helix.add(r); } g.add(helix);
      const vials = [0, 1, 2, 3, 4].map(i => { const v = new THREE.Group(); const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.4, 24), fresnelMat({ color: '#bfe9ff', body: 0.05, rim: 1 })); v.add(gl);
        const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.8, 24), glowMat(i < 3 ? '#ff6fa8' : i === 3 ? '#62f0ff' : '#aaaaaa', 1.3)); liq.position.y = -0.25; v.add(liq); v.position.set((i - 2) * 0.85, 0.4, 1.5); g.add(v); return v; });
      const ring = hud({ r: 1.4, color: '#62f0ff' }); g.add(ring);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lH = new Label(ov, 'HUMAN ONLY', { size: 46, accent: true }), lS = new Label(ov, 'SPAIN · PORTUGAL', { size: 42 });
      const sx = ['♀', '♀', '♀', '♂', '?'].map(s => new Label(ov, s, { size: 64, accent: s === '♀' }));
      g.userData = { wall, torch, tool, dots, dp, helix, vials, ring, ov, lH, lS, sx }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); u.vials.forEach(v => v.visible = false); [u.lH, u.lS, ...u.sx].forEach(l => l.update(stage, V(), 0));
      u.wall.visible = u.torch.visible = true; stage.setTheme('fire'); stage.bgMat.uniforms.uGlowAmt.value = 0.1; const w = u.wall.material.uniforms; w.uT.value = t; w.uCrust.value = 0;
      const tp = V(Math.sin(t * 0.6) * 1.5, 0.5 + Math.sin(t * 0.9) * 0.4, 3); w.uTorch.value.copy(tp); u.torch.position.copy(tp); u.torch.scale.setScalar(2.5 + 0.2 * Math.sin(t * 13));
      if (mode === 'hero' || mode === 'art' || mode === 'outro') { const k = ease.inOutSine(lt / dur); look(V(lerp(-1, 1, k), 0.3, mode === 'outro' ? lerp(6, 10, k) : lerp(9, 7, k)), V(0, 0.4, 0)); if (mode === 'art') u.lS.update(stage, V(0, 2.5, 0.5), clamp((lt - 0.4) / 0.3), 0, 60); }
      else if (mode === 'scrape') { u.tool.visible = true; u.tool.position.set(1 + Math.sin(t * 6) * 0.2, -0.5, 1.2); const n = Math.floor(54 * ease.outCubic(remap(lt, 0.3, dur - 0.3))); u.dots.visible = true;
        u.dp.forEach((p, i) => setInstance(u.dots, i, p, i < n ? 1 : 0.0001, [0, 0, 0])); u.dots.instanceMatrix.needsUpdate = true; look(V(0, 0.3, 10), V(0, 0.4, 0)); }
      else if (mode === 'dna' || mode === 'saliva') { u.helix.visible = true; u.helix.position.set(0, 0.4, 1.6); u.helix.rotation.y = t * 0.7; u.helix.scale.setScalar(ease.outBack(clamp(lt / 0.5)));
        u.ring.visible = true; u.ring.position.set(0, 0.4, 1.5); u.ring.update(t, clamp(lt / 0.4)); if (mode === 'saliva') u.lH.update(stage, V(0, 3.1, 1.6), clamp((lt - 1.5) / 0.3), 0, 30); look(V(0, 0.4, 8), V(0, 0.5, 0)); }
      else if (mode === 'women') { u.vials.forEach((v, i) => { v.visible = true; v.scale.setScalar(ease.outBack(clamp((lt - i * 0.12) / 0.3))); u.sx[i].update(stage, v.position.clone().add(V(0, 1, 0)), clamp((lt - 0.6 - i * 0.15) / 0.3), 0, 30); }); look(V(0, 0.8, 9.5), V(0, 0.5, 0)); }
      else if (mode === 'crust') { w.uCrust.value = ease.inOutCubic(remap(lt, 0.3, 1.5)); u.dots.visible = true; u.dp.forEach((p, i) => setInstance(u.dots, i, p, i < 5 ? 1.6 : 0.0001, [0, 0, 0])); u.dots.instanceMatrix.needsUpdate = true; look(V(1, 0.5, 7), V(0, 0.4, 0)); }
    },
  };
  return S;
}
