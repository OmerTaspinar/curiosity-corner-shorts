import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, glowMat, fresnelMat, std, lathe, waterPlane, RoundedBoxGeometry } from '/engine/props.js';
import { gridFloor, hud, glowSprite } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const iceMat = (tint = '#bfefff', fiber = 0) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uC: { value: C(tint) }, uF: { value: fiber }, uOp: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vW; varying vec3 vO; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + `uniform vec3 uC; uniform float uF,uOp; varying vec3 vN; varying vec3 vW; varying vec3 vO;
      void main(){ vec3 Vv=normalize(cameraPosition-vW); vec3 N=normalize(vN); float fr=pow(1.-abs(dot(N,Vv)),2.); float n=snoise(vO*3.)*.5+.5; float cr=smoothstep(.48,.5,snoise(vO*1.5+4.)*.5+.5)*(1.-smoothstep(.5,.52,snoise(vO*1.5+4.)*.5+.5));
        float sp=pow(max(dot(N,normalize(normalize(vec3(.4,.8,.6))+Vv)),0.),80.); vec3 c=uC*(.22+.5*n*.4+fr*.9)+vec3(sp*1.4)+vec3(cr*.6);
        c=mix(c,vec3(.55,.4,.25)*(.6+n),uF*.35*smoothstep(.55,.75,snoise(vO*vec3(8.,1.,8.)))); gl_FragColor=vec4(c,(.35+fr*.6+sp)*uOp); }` });
  const S = {};
  S.ice = {
    build(sc) {
      const g = new THREE.Group(); const fl = gridFloor({ op: 0.14, color: '#9fe8ff' }); fl.position.y = -1.5; g.add(fl);
      const ice = new THREE.Mesh(new RoundedBoxGeometry(2.4, 2.4, 2.4, 4, 0.12), iceMat('#bfefff')); g.add(ice);
      const ice2 = new THREE.Mesh(new RoundedBoxGeometry(2.4, 2.4, 2.4, 4, 0.12), iceMat('#d8f6ff')); g.add(ice2);
      const conc = new THREE.Mesh(new RoundedBoxGeometry(2.4, 2.4, 2.4, 4, 0.06), std('#8e8b86', 0.95, 0)); g.add(conc);
      const pyk = new THREE.Mesh(new RoundedBoxGeometry(2.6, 2.6, 2.6, 4, 0.1), iceMat('#e8e0c8', 1)); g.add(pyk);
      const hammer = new THREE.Group(); const hd = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.55, 0.55, 3, 0.06), std('#5a6270', 0.3, 0.9)); hd.position.y = 2.6; hammer.add(hd);
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.8, 16), std('#8a5a32', 0.6, 0)); hl.position.y = 1.3; hammer.add(hl); hammer.rotation.order = 'YXZ'; g.add(hammer);
      // shards for shattering normal ice
      const NS = 40, sr = rng(4), shards = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.35, 0), iceMat('#d8f6ff'), NS); const sd = [...Array(NS)].map(() => ({ p: V(sr() - .5, sr() - .5, sr() - .5).multiplyScalar(2), v: V(sr() - .5, sr() * 0.8, sr() - .5).multiplyScalar(5), r: [sr() * 6, sr() * 6, sr() * 6] })); g.add(shards);
      const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.04, 6, 4), glowMat('#ffffff', 3), 40); g.add(sparks);
      // nanocrystal rods + proteins + lattice
      const NR = 160, rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.025, 0.025, 0.8, 6), glowMat('#9be15d', 1.6), NR); const rr = rng(8); const rd = [...Array(NR)].map(() => ({ p: V(rr() - .5, rr() - .5, rr() - .5).multiplyScalar(5), r: [rr() * 6, rr() * 6, rr() * 6] })); g.add(rods);
      const prot = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.12, 1), glowMat('#ff6fa8', 1.6), 60); const pd = [...Array(60)].map(() => ({ p: V(rr() - .5, rr() - .5, rr() - .5).multiplyScalar(5) })); g.add(prot);
      const hexes = new THREE.InstancedMesh(new THREE.TorusGeometry(0.3, 0.02, 4, 6), glowMat('#bfefff', 1.4), 120); const hp = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 10; j++) hp.push(V((i - 5.5) * 0.52 + (j % 2) * 0.26, (j - 4.5) * 0.45, 0)); g.add(hexes);
      const beaker = lathe([[0, -1.5], [1.1, -1.5], [1.15, -1.4], [1.15, 1.4], [1.25, 1.5]], fresnelMat({ color: '#bfe9ff', body: 0.04, rim: 0.9, side: THREE.DoubleSide })); g.add(beaker);
      const liquid = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 2.0, 48), new THREE.MeshBasicMaterial({ color: C('#5fd0ff').multiplyScalar(0.7), transparent: true, opacity: 0.55, toneMapped: false })); liquid.position.y = -0.48; g.add(liquid);
      const puddle = waterPlane(6, '#5fb6d8', 60); puddle.position.y = -1.45; g.add(puddle);
      const blocks = new THREE.InstancedMesh(new RoundedBoxGeometry(0.9, 0.5, 0.6, 2, 0.06), iceMat('#cfefff'), 40); g.add(blocks); const bp = [];
      for (let row = 0; row < 5; row++) { const n = 8 - row; for (let i = 0; i < n; i++) { const a = (i + (row % 2) * 0.5) / n * Math.PI; bp.push({ p: V(Math.cos(a) * (2.2 - row * 0.35), -1.2 + row * 0.5, -Math.sin(a) * (2.2 - row * 0.35) * 0.6), ry: a }); } }
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const lI = new Label(ov, 'ICE', { size: 50 }), lC = new Label(ov, 'CONCRETE', { size: 50 }), lN = new Label(ov, 'NORMAL ICE', { size: 44 }), lS = new Label(ov, 'BIOPYKRETE', { size: 48, accent: true }), lW = new Label(ov, '1940s', { size: 52, accent: true });
      const lR = new Label(ov, 'CELLULOSE NANOCRYSTALS', { size: 36 }), lP = new Label(ov, 'PROTEIN', { size: 36, accent: true });
      g.userData = { fl, ice, ice2, conc, pyk, hammer, shards, sd, sparks, rods, rd, prot, pd, hexes, hp, beaker, liquid, puddle, blocks, bp, ov, lI, lC, lN, lS, lW, lR, lP }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; });
      [u.lI, u.lC, u.lN, u.lS, u.lW, u.lR, u.lP].forEach(l => l.update(stage, V(), 0)); u.fl.visible = true;
      const swing = (x, hitT) => { u.hammer.visible = true; u.hammer.position.set(x + 1.6, -1.2, 0); const k = lt < hitT ? ease.inOutCubic(remap(lt, hitT - 0.6, hitT)) : 1 - 0.15 * Math.exp(-(lt - hitT) * 8) * Math.abs(Math.sin((lt - hitT) * 30));
        u.hammer.rotation.set(0, 0, lerp(-0.4, 0.95, k)); };
      const sparkBurst = (pos, e) => { u.sparks.visible = e > 0 && e < 0.6; const r = rng(2); for (let i = 0; i < 40; i++) { const d = V(r() - .5, r() * 0.8, r() - .5).normalize(); setInstance(u.sparks, i, pos.clone().add(d.multiplyScalar(e * 4)), 1 - e / 0.6, [0, 0, 0]); } u.sparks.instanceMatrix.needsUpdate = true; };
      if (mode === 'hero') {
        u.ice.visible = u.conc.visible = true; u.ice.position.set(-1.5, -0.3, 0); u.conc.position.set(1.5, -0.3, 0); u.ice.rotation.y = u.conc.rotation.y = 0.3;
        swing(-1.5 - 1.6 + 0.6, 0.9); u.hammer.position.set(-0.1, -1.2, 0.2); sparkBurst(V(-1.5, 0.9, 0.3), lt - 0.9); if (lt > 0.9) stage.shake = 1.2 * Math.exp(-(lt - 0.9) * 6);
        u.lI.update(stage, V(-1.5, -1.5, 0), clamp((lt - 1.1) / 0.3), 0, -40); u.lC.update(stage, V(1.5, -1.5, 0), clamp((lt - 1.1) / 0.3), 0, -40);
        look(V(0.5, 2.0, 14), V(0, 0.3, 0));
      } else if (mode === 'ww2') {
        u.pyk.visible = true; u.pyk.position.set(0, 0, 0); u.pyk.rotation.set(0.3, t * 0.3, 0); stage.setTheme('steel'); u.lW.update(stage, V(0, 1.4, 0), clamp((lt - 0.3) / 0.3), 0, 120);
        look(V(0, 1.2, 9), V(0, 0.4, 0));
      } else if (mode === 'lab') {
        u.beaker.visible = u.liquid.visible = true; u.beaker.position.set(0, 0, 0); look(V(Math.sin(lt * .4) * 7, 2.5, Math.cos(lt * .4) * 11), V(0, 0.2, 0));
      } else if (mode === 'mix') {
        u.rods.visible = u.prot.visible = u.hexes.visible = true; u.fl.visible = false; const k = ease.inOutCubic(remap(lt, 0.4, dur - 0.4));
        u.rd.forEach((d, i) => setInstance(u.rods, i, d.p.clone().multiplyScalar(lerp(1, 0.55, k)).add(V(0, 0, 0)), 1, [d.r[0] * (1 - k), d.r[1], d.r[2] * (1 - k) + k * Math.PI / 2])); u.rods.instanceMatrix.needsUpdate = true;
        u.pd.forEach((d, i) => setInstance(u.prot, i, d.p.clone().multiplyScalar(lerp(1, 0.5, k)).add(V(Math.sin(t + i) * 0.1, Math.cos(t + i) * 0.1, 0)), 1, [0, 0, 0])); u.prot.instanceMatrix.needsUpdate = true;
        u.hp.forEach((p, i) => setInstance(u.hexes, i, p.clone().add(V(0, 0, 0.3)), clamp(k * 1.4 - (Math.abs(p.x) + Math.abs(p.y)) / 8), [0, 0, 0])); u.hexes.instanceMatrix.needsUpdate = true;
        u.lR.update(stage, V(-1, 2, 0), clamp((lt - 0.3) / 0.3) * (1 - k), 0, 0); u.lP.update(stage, V(1.2, -1.6, 0), clamp((lt - 0.9) / 0.3) * (1 - k), 0, 0);
        look(V(Math.sin(lt * .3) * 2, 0.5, 10), V(0, 0.4, 0));
      } else if (mode === 'hammer') {
        const hit = sc.words[sc.kickerWord].s - sc.t0 + 0.35; u.ice.visible = true; u.ice.position.set(1.5, -0.3, 0); u.ice.rotation.y = -0.3; u.ice.material.uniforms.uC.value.set('#9fe8ff');
        if (lt < hit) { u.ice2.visible = true; u.ice2.position.set(-1.5, -0.3, 0); } else { u.shards.visible = true; const e = lt - hit;
          u.sd.forEach((d, i) => setInstance(u.shards, i, V(-1.5, -0.3, 0).add(d.p.clone().multiplyScalar(0.6)).add(d.v.clone().multiplyScalar(e)).add(V(0, -4.9 * e * e, 0)), 1, [d.r[0] + e * 4, d.r[1], d.r[2]])); u.shards.instanceMatrix.needsUpdate = true; }
        u.hammer.visible = true; const k1 = lt < hit ? ease.inCubic ? 0 : ease.inOutCubic(remap(lt, hit - 0.5, hit)) : 1; u.hammer.position.set(0, -1.3, 0.3); u.hammer.rotation.set(0, 0, lerp(0, 0.9, k1));
        const k2 = ease.inOutCubic(remap(lt, hit + 0.5, hit + 1.0)); if (lt > hit + 0.5) u.hammer.rotation.z = lerp(0.9, -0.95, k2);
        sparkBurst(V(1.5, 0.9, 0.3), lt - hit - 1.0); if (lt > hit + 1.0) stage.shake = Math.exp(-(lt - hit - 1.0) * 6);
        u.lN.update(stage, V(-1.5, -1.6, 0), clamp((lt - 0.2) / 0.3), 0, -40); u.lS.update(stage, V(1.5, -1.6, 0), clamp((lt - 0.2) / 0.3), 0, -40);
        look(V(0.5, 2.0, 15), V(0, 0.3, 0));
      } else if (mode === 'outro') {
        u.blocks.visible = u.puddle.visible = true; u.puddle.material.uniforms.uT.value = t; const m = ease.inOutSine(remap(lt, 0.8, dur));
        u.bp.forEach((b, i) => setInstance(u.blocks, i, b.p.clone().multiplyScalar(1).add(V(0, -m * (b.p.y + 1.2) * 0.8, 0)), V(1 - m * 0.4, 1 - m * 0.85, 1 - m * 0.4), [0, b.ry, 0])); u.blocks.instanceMatrix.needsUpdate = true;
        u.puddle.scale.setScalar(0.3 + m); look(V(Math.sin(lt * .3) * 2, 2.6, 8), V(0, 0, 0));
      }
    },
  };
  return S;
}
