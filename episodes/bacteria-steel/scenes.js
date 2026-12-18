import { THREE, PAL, NOISE, clamp, lerp, remap, ease, rng, Label, setInstance } from '/engine/kit.js';
import { V, C, glowMat, std, fresnelMat } from '/engine/props.js';
import { gridFloor, hud, glowSprite } from '/engine/lib2.js';

export default function episode(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const S = {};
  S.bact = {
    build(sc) {
      const g = new THREE.Group(); const fl = gridFloor({ op: 0.15, color: '#7fe8ff' }); fl.position.y = -2.2; g.add(fl);
      const R = rng(4), NB = 26, bac = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.12, 0.4, 6, 12), std('#7dffb0', 0.4, 0, { emissive: '#1a5a3a' }), NB);
      const bd = [...Array(NB)].map(() => ({ p: V(R() - .5, R() - .5, R() - .5).multiplyScalar(5), r: [R() * 6, R() * 6, R() * 6], ph: R() * 6 })); g.add(bac);
      const NF = 420, fib = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 5), glowMat('#e8f6ff', 1.3), NF);
      const fd = [...Array(NF)].map((_, i) => ({ p: V(R() - .5, R() - .5, R() - .5).multiplyScalar(4.2), r: [R() * 6, R() * 6, R() * 6], L: 0.6 + R() * 1.4, row: V(-2, -1.6 + (i % 30) * 0.11, -0.8 + Math.floor(i / 30) * 0.12) })); g.add(fib);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 4.2, 64, 1, true), fresnelMat({ color: '#9fe8ff', body: 0.05, rim: 0.9, side: THREE.DoubleSide })); g.add(tank);
      const fluid = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 6, 4), glowMat('#62f0ff', 1.8), 300); const fl2 = [...Array(300)].map(() => ({ r: R() * 1.7, a: R() * 6.28, y: (R() - .5) * 4 })); g.add(fluid);
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(4, 5, 60, 60), new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: false, uniforms: { uT: { value: 0 }, uB: { value: 0 } },
        vertexShader: `uniform float uT,uB; varying vec3 vN; varying vec3 vW; varying vec2 vUv; void main(){ vUv=uv; vec3 p=position; float a=p.y*uB*.45; vec3 q=vec3(p.x, sin(a)/max(uB*.45,1e-3), p.z+(1.-cos(a))/max(uB*.45,1e-3)); if(uB<.01) q=p; q.z+=sin(p.x*1.5+uT*2.)*.12;
          vec4 w=modelMatrix*vec4(q,1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*vec3(0.,0.,1.)); gl_Position=projectionMatrix*viewMatrix*w; }`,
        fragmentShader: `varying vec3 vN; varying vec3 vW; varying vec2 vUv; void main(){ vec3 N=normalize(cross(dFdx(vW),dFdy(vW))); vec3 Vv=normalize(cameraPosition-vW); float fr=pow(1.-abs(dot(N,Vv)),2.);
          float lines=.5+.5*sin(vUv.x*400.); vec3 c=vec3(.75,.9,1.)*(.12+fr*.9)+vec3(.6,.8,1.)*lines*.06; float sp=pow(max(dot(N,normalize(normalize(vec3(.4,.8,.6))+Vv)),0.),60.); gl_FragColor=vec4(c+sp,.3+fr*.5+sp); }` })); g.add(sheet);
      const farm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.6, 0.6, 2, 32), std('#2a8a5a', 0.2, 0.3, { emissive: '#1a6a3a', transparent: true, opacity: 0.85 }), 25); for (let i = 0; i < 25; i++) setInstance(farm, i, V((i % 5 - 2) * 2, -1.2, (Math.floor(i / 5) - 2) * 2), 1, [0, 0, 0]); g.add(farm);
      const glow = glowSprite('#7dffb0', 9, 0.3, 2); g.add(glow);
      const ov = new THREE.Group(); stage.overlay.add(ov); const lB = new Label(ov, 'BACTERIA', { size: 44, accent: true }), lF = new Label(ov, 'CELLULOSE FIBERS', { size: 40 });
      g.userData = { fl, bac, bd, fib, fd, tank, fluid, fl2, sheet, farm, glow, ov, lB, lF }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, mode = sc.mode; Object.values(u).forEach(o => { if (o && o.isObject3D && o !== u.ov) o.visible = false; }); [u.lB, u.lF].forEach(l => l.update(stage, V(), 0)); u.fl.visible = true;
      const bugs = (s = 1, spinAround = 0) => { u.bac.visible = true; u.bd.forEach((b, i) => { const p = spinAround ? V(Math.cos(t + b.ph) * (0.6 + (i % 5) * 0.25), b.p.y * 0.7, Math.sin(t + b.ph) * (0.6 + (i % 5) * 0.25)) : b.p.clone().add(V(Math.sin(t + b.ph) * 0.2, Math.cos(t * 0.7 + b.ph) * 0.2, 0));
        setInstance(u.bac, i, p.multiplyScalar(s), 1, [b.r[0] + t * 0.3, b.r[1], b.r[2]]); }); u.bac.instanceMatrix.needsUpdate = true; };
      const fibers = (al, grow = 1) => { u.fib.visible = true; const q = new THREE.Quaternion(), qa = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2), m = new THREE.Matrix4(); u.fd.forEach((f, i) => { const e = new THREE.Euler(...f.r); q.setFromEuler(e).slerp(qa, al);
        const p = f.p.clone().lerp(f.row.clone().add(V(2, 0, 0)), al); m.compose(p, q, V(1, Math.max(0.001, lerp(f.L, 4, al) * grow), 1)); u.fib.setMatrixAt(i, m); }); u.fib.instanceMatrix.needsUpdate = true; };
      if (mode === 'hero') { u.sheet.visible = true; u.sheet.material.uniforms.uT.value = t; u.sheet.material.uniforms.uB.value = 0.6 + 0.4 * Math.sin(t); u.sheet.rotation.set(-0.3, 0.4, 0); bugs(1.3); look(V(0, 0.5, lerp(11, 9.5, lt / dur)), V(0, 0.3, 0)); }
      else if (mode === 'spin') { bugs(0.7); fibers(0, ease.outCubic(remap(lt, 0.3, dur))); u.lB.update(stage, u.bd[0].p.clone().multiplyScalar(0.7), clamp((lt - 0.3) / 0.3), 0, 50); look(V(Math.sin(lt * .3) * 3, 1, 9), V(0, 0.3, 0)); }
      else if (mode === 'tangle') { fibers(0); u.lF.update(stage, V(0, 1.6, 0), clamp((lt - 0.3) / 0.3), 0, 60); look(V(Math.sin(t * .3) * 3, 1, 8.5), V(0, 0.3, 0)); }
      else if (mode === 'tank') { u.tank.visible = u.fluid.visible = true; u.tank.rotation.y = t; bugs(1, 1); u.fl2.forEach((f, i) => setInstance(u.fluid, i, V(Math.cos(f.a + t * 2) * f.r, f.y, Math.sin(f.a + t * 2) * f.r), 1, [0, 0, 0])); u.fluid.instanceMatrix.needsUpdate = true; look(V(4, 3, 10), V(0, 0.3, 0)); }
      else if (mode === 'align') { fibers(ease.inOutCubic(remap(lt, 0.3, dur - 0.3))); look(V(Math.sin(lt * .2) * 2, 1.5, 8.5), V(0, 0.2, 0)); }
      else if (mode === 'sheet') { u.sheet.visible = true; u.sheet.material.uniforms.uT.value = t; u.sheet.material.uniforms.uB.value = 1.2 * (0.5 + 0.5 * Math.sin(lt * 1.5)); u.sheet.rotation.set(-0.2, t * 0.3, 0); look(V(0, 0.5, 10), V(0, 0.3, 0)); }
      else if (mode === 'outro') { u.farm.visible = u.glow.visible = true; const k = ease.inOutSine(lt / dur); look(V(lerp(4, 9, k), lerp(4, 8, k), lerp(8, 13, k)), V(0, -0.8, 0)); }
    },
  };
  return S;
}
