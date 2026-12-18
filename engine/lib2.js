// Batch-2 library: reusable cinematic props (black hole, star, galaxy, microbe, neurons, terrain, HUD)
// plus spec-driven visuals "card" (holographic case file) and "timeline".
import { THREE, PAL, NOISE, clamp, lerp, remap, ease, spring, rng, textMesh, DynText, setInstance } from '/engine/kit.js';
const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const C = c => new THREE.Color(c);
const ADD = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false };
const VS = `varying vec2 vUv; varying vec3 vP; varying vec3 vN; varying vec3 vW; void main(){ vUv=uv; vP=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FBM = NOISE + `float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*snoise(p); p*=2.03; a*=.5; } return s; }`;

// soft additive billboard glow
export function glowSprite(color = '#ffffff', size = 2, k = 1, power = 2.2) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...ADD, uniforms: { uC: { value: C(color).multiplyScalar(k) }, uOp: { value: 1 }, uPow: { value: power } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz)),0.,0.)); }`,
    fragmentShader: `uniform vec3 uC; uniform float uOp,uPow; varying vec2 vUv; void main(){ float d=length(vUv-.5)*2.; float a=pow(clamp(1.-d,0.,1.),uPow); gl_FragColor=vec4(uC*a*uOp,1.); }` }));
  m.scale.setScalar(size); m.frustumCulled = false; return m;
}

// ---------- black hole: horizon + swirling accretion disk + lensed back arc + photon ring ----------
export function blackHole({ r = 0.8, rIn = 1.25, rOut = 3.6, hot = '#fff2d6', warm = '#ff9a3c', cool = '#b8361a', speed = 1 } = {}) {
  const g = new THREE.Group();
  const diskMat = () => new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uIn: { value: rIn }, uOut: { value: rOut }, uHot: { value: C(hot) }, uWarm: { value: C(warm) }, uCool: { value: C(cool) }, uOp: { value: 1 }, uSp: { value: speed }, uDop: { value: 0.6 } },
    vertexShader: VS, fragmentShader: FBM + `uniform float uT,uIn,uOut,uOp,uSp,uDop; uniform vec3 uHot,uWarm,uCool; varying vec3 vP;
      void main(){ float rr=length(vP.xy); float k=(rr-uIn)/(uOut-uIn); if(k<0.||k>1.) discard; float a=atan(vP.y,vP.x);
        float sw=a+uT*uSp*1.6/(0.35+k*2.); float n=fbm(vec3(cos(sw)*2.5,sin(sw)*2.5,k*6.))*.5+.5; float st=.6+.4*sin(k*60.+n*4.);
        float b=pow(1.-k,1.6)*smoothstep(0.,.06,k)*(.35+.9*n)*st; float dop=1.+uDop*cos(a);
        vec3 c=mix(uCool,uWarm,smoothstep(.0,.6,1.-k)); c=mix(c,uHot,smoothstep(.55,1.,1.-k)*.9);
        gl_FragColor=vec4(c*b*dop*2.2*uOp,1.); }` });
  const disk = new THREE.Mesh(new THREE.RingGeometry(rIn, rOut, 200, 8), diskMat()); disk.rotation.x = -Math.PI / 2 + 0.12; g.add(disk);
  const arc = new THREE.Mesh(new THREE.RingGeometry(r * 1.05, r * 2.3, 160, 4), diskMat()); arc.material.uniforms.uIn.value = r * 1.05; arc.material.uniforms.uOut.value = r * 2.3; arc.material.uniforms.uDop.value = 0.25;
  g.add(arc);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.06, r * 0.025, 8, 160), new THREE.MeshBasicMaterial({ color: C(hot).multiplyScalar(3), ...ADD })); g.add(ring);
  const hz = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 32), new THREE.MeshBasicMaterial({ color: 0x000000 })); hz.renderOrder = 2; g.add(hz);
  const halo = glowSprite(warm, rOut * 3.2, 0.35, 3); g.add(halo);
  g.userData = { disk, arc, ring, hz, halo };
  g.update = (t, cam, op = 1) => {
    disk.material.uniforms.uT.value = t; arc.material.uniforms.uT.value = t * 0.7; disk.material.uniforms.uOp.value = op; arc.material.uniforms.uOp.value = op * 0.9;
    const q = cam.quaternion.clone(); const inv = new THREE.Quaternion(); g.getWorldQuaternion(inv); inv.invert();
    arc.quaternion.copy(inv).multiply(q); ring.quaternion.copy(arc.quaternion); halo.material.uniforms.uOp.value = op;
  };
  return g;
}

// ---------- star: granulated surface + limb darkening + corona ----------
export function starBall({ r = 1.5, hot = '#fff1c4', cool = '#ff8a2a', spots = '#7a1d05', corona = '#ffb347', coronaK = 1, seed = 1, gran = 3 } = {}) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(r, 96, 48), new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uH: { value: C(hot) }, uC: { value: C(cool) }, uS: { value: C(spots) }, uSeed: { value: seed }, uG: { value: gran }, uBright: { value: 1 } },
    vertexShader: VS, fragmentShader: FBM + `uniform float uT,uSeed,uG,uBright; uniform vec3 uH,uC,uS; varying vec3 vP; varying vec3 vN; varying vec3 vW;
      void main(){ vec3 n=normalize(vP); float g1=fbm(n*uG*3.+vec3(uT*.08,uSeed,0.)); float g2=snoise(n*uG*14.+uT*.25)*.5+.5;
        float sp=smoothstep(.45,.75,fbm(n*1.6+uSeed+uT*.01)); vec3 c=mix(uC,uH,clamp(.55+g1*.7,0.,1.))*(.75+.4*g2); c=mix(c,uS,sp*.7);
        float mu=max(dot(normalize(vN),normalize(cameraPosition-vW)),0.); c*=.35+.75*pow(mu,.45); gl_FragColor=vec4(c*1.6*uBright,1.); }` }));
  g.add(body);
  const cor = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ ...ADD, uniforms: { uT: { value: 0 }, uC: { value: C(corona) }, uK: { value: coronaK }, uR: { value: 0.33 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*(modelViewMatrix*vec4(0.,0.,0.,1.)+vec4(position.xy*vec2(length(modelMatrix[0].xyz)),0.,0.)); }`,
    fragmentShader: NOISE + `uniform float uT,uK,uR; uniform vec3 uC; varying vec2 vUv; void main(){ vec2 d=vUv-.5; float rr=length(d)*2.; float a=atan(d.y,d.x);
      float rays=.6+.4*snoise(vec3(cos(a)*3.,sin(a)*3.,uT*.15+rr*2.)); float f=(exp(-(rr-uR)*9.)*.9*rays+exp(-(rr-uR)*3.)*.25)*smoothstep(uR*.97,uR*1.01,rr)*smoothstep(1.,.55,rr);
      gl_FragColor=vec4(uC*f*uK,1.); }` }));
  cor.scale.setScalar(r * 6); cor.frustumCulled = false; g.add(cor);
  g.userData = { body, cor };
  g.update = t => { body.material.uniforms.uT.value = t; cor.material.uniforms.uT.value = t; };
  return g;
}

// ---------- spiral galaxy of points ----------
export function galaxy({ n = 9000, R = 5, arms = 2, inner = '#ffe2b0', outer = '#6fa8ff', seed = 4, twist = 3.2, thick = 0.18 } = {}) {
  const r = rng(seed), p = new Float32Array(n * 3), col = new Float32Array(n * 3), sz = new Float32Array(n), ci = C(inner), co = C(outer);
  for (let i = 0; i < n; i++) {
    const k = Math.pow(r(), 1.6), arm = Math.floor(r() * arms), ang = arm / arms * Math.PI * 2 + k * twist * Math.PI + (r() - .5) * (0.5 + (1 - k) * 0.6);
    const rad = k * R, sp = (r() - .5) * (0.25 + k * 0.6);
    p.set([Math.cos(ang) * rad + sp, (r() - .5) * thick * (1 - k * 0.6) * R * 0.3, Math.sin(ang) * rad + sp], i * 3);
    const c = ci.clone().lerp(co, Math.min(1, k * 1.3)); if (r() < 0.05) c.set('#ff7ab8'); col.set([c.r, c.g, c.b], i * 3); sz[i] = r();
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aS', new THREE.BufferAttribute(sz, 1));
  const m = new THREE.ShaderMaterial({ ...ADD, vertexColors: true, uniforms: { uOp: { value: 1 }, uSize: { value: 1 } },
    vertexShader: `attribute float aS; uniform float uSize; varying vec3 vC; void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*mv; gl_PointSize=(2.+aS*5.)*uSize*(12./-mv.z); }`,
    fragmentShader: `uniform float uOp; varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vC*smoothstep(.5,0.,d)*uOp*1.3,1.); }` });
  const pts = new THREE.Points(geo, m); pts.frustumCulled = false;
  const g = new THREE.Group(); g.add(pts); const core = glowSprite(inner, R * 0.9, 0.9, 2.5); g.add(core); g.userData = { pts, core };
  g.setOpacity = a => { m.uniforms.uOp.value = a; core.material.uniforms.uOp.value = a; };
  return g;
}

// closed elliptical orbit tube in the xz plane, revealable (mat.uniforms.uP)
export function orbit(a = 3, b = 2, color = '#62f0ff', r = 0.018, k = 1.6, cx = 0) {
  const pts = []; for (let i = 0; i <= 160; i++) { const t = i / 160 * Math.PI * 2; pts.push(V(Math.cos(t) * a + cx, 0, Math.sin(t) * b)); }
  const curve = new THREE.CatmullRomCurve3(pts, false);
  const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { uP: { value: 1 }, uC: { value: C(color).multiplyScalar(k) }, uOp: { value: 1 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform float uP,uOp; uniform vec3 uC; varying vec2 vUv; void main(){ if(vUv.x>uP) discard; gl_FragColor=vec4(uC*uOp,1.); }` });
  const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 320, r, 6, false), m); mesh.userData.curve = curve; return mesh;
}

// ---------- microbe / cell: wobbling translucent membrane with pseudopods, nucleus and granules ----------
export function microbe({ r = 1.2, color = '#7dffb0', rim = '#c8fff0', nucleus = '#ff6fa8', pods = 0.35, seed = 1, granules = 60, body = 0.18 } = {}) {
  const g = new THREE.Group();
  const mem = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 5), new THREE.ShaderMaterial({ transparent: true, depthWrite: false,
    uniforms: { uT: { value: 0 }, uC: { value: C(color) }, uR: { value: C(rim) }, uPods: { value: pods }, uSeed: { value: seed }, uBody: { value: body }, uOp: { value: 1 }, uShell: { value: 0 } },
    vertexShader: NOISE + `uniform float uT,uPods,uSeed,uShell; varying vec3 vN; varying vec3 vW; varying float vH;
      float D(vec3 n){ float h=snoise(n*1.2+vec3(uSeed,uT*.22,0.)); return 1.+smoothstep(.05,.95,h)*uPods*(1.-uShell)+snoise(n*3.+uT*.5)*.015*(1.-uShell); }
      void main(){ vec3 n=normalize(position); float d=D(n); vec3 p=n*length(position)*d; vH=d-1.;
        vec3 t1=normalize(cross(n,vec3(0.,1.,.1))); vec3 t2=cross(n,t1); float e=.04;
        vec3 pa=normalize(n+t1*e)*length(position)*D(normalize(n+t1*e)); vec3 pb=normalize(n+t2*e)*length(position)*D(normalize(n+t2*e));
        vec3 nn=normalize(cross(pa-p,pb-p)); if(dot(nn,n)<0.) nn=-nn;
        vec4 wp=modelMatrix*vec4(p,1.); vW=wp.xyz; vN=normalize(mat3(modelMatrix)*nn); gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `uniform vec3 uC,uR; uniform float uBody,uOp,uShell; varying vec3 vN; varying vec3 vW; varying float vH;
      void main(){ vec3 N=normalize(vN); vec3 Vv=normalize(cameraPosition-vW); float fr=pow(1.-abs(dot(N,Vv)),2.2);
        float sp=pow(max(dot(N,normalize(normalize(vec3(.4,.8,.6))+Vv)),0.),60.);
        vec3 c=uC*(uBody+fr*1.1)+uR*fr*.5+vec3(sp)+uC*vH*.4; c=mix(c,vec3(.95,.8,.55)*(.4+fr),uShell);
        gl_FragColor=vec4(c*uOp,(uBody+fr*.8+sp+uShell*.5)*uOp); }` }));
  g.add(mem);
  const nuc = new THREE.Mesh(new THREE.SphereGeometry(r * 0.33, 32, 16), new THREE.MeshStandardMaterial({ color: C(nucleus).multiplyScalar(0.7), emissive: C(nucleus).multiplyScalar(0.18), roughness: 0.35, transparent: true }));
  nuc.position.set(r * 0.1, r * 0.05, 0); g.add(nuc);
  const R = rng(seed + 3), gr = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(1.6), toneMapped: false, transparent: true }), granules);
  const gd = [...Array(granules)].map(() => ({ p: V(R() - .5, R() - .5, R() - .5).normalize().multiplyScalar(r * (0.35 + R() * 0.45)), s: r * (0.012 + R() * 0.022), ph: R() * 6 }));
  g.add(gr);
  g.userData = { mem, nuc, gr };
  g.update = (t, op = 1) => { mem.material.uniforms.uT.value = t; mem.material.uniforms.uOp.value = op; nuc.material.opacity = op; gr.material.opacity = op;
    gd.forEach((d, i) => setInstance(gr, i, d.p.clone().add(V(Math.sin(t + d.ph) * .06, Math.cos(t * .8 + d.ph) * .06, 0)), d.s, [0, 0, 0])); gr.instanceMatrix.needsUpdate = true; };
  return g;
}

// ---------- neuron network: glowing nodes, thin links, pulses travelling along links ----------
export function neuronNet({ n = 70, R = 3, link = 1.35, color = '#62f0ff', pulse = '#ffd84d', seed = 2, flat = 1 } = {}) {
  const r = rng(seed), nodes = [];
  while (nodes.length < n) { const p = V(r() - .5, r() - .5, (r() - .5) * flat).multiplyScalar(2 * R); if (p.length() < R) nodes.push(p); }
  const edges = []; nodes.forEach((a, i) => nodes.forEach((b, j) => { if (j > i && a.distanceTo(b) < link) edges.push([i, j]); }));
  const g = new THREE.Group();
  const soma = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(1.8), ...ADD }), n);
  nodes.forEach((p, i) => setInstance(soma, i, p, 0.06 + r() * 0.06, [0, 0, 0])); g.add(soma);
  const lp = new Float32Array(edges.length * 6); edges.forEach(([a, b], k) => { lp.set([nodes[a].x, nodes[a].y, nodes[a].z, nodes[b].x, nodes[b].y, nodes[b].z], k * 6); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
  const lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: C(color).multiplyScalar(0.9), ...ADD, opacity: 0.6 })); g.add(lines);
  const NP = Math.min(edges.length, 90), pulses = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), new THREE.MeshBasicMaterial({ color: C(pulse).multiplyScalar(2.5), ...ADD }), NP);
  const pd = [...Array(NP)].map(() => ({ e: edges[Math.floor(r() * edges.length)], sp: 0.5 + r() * 1.2, ph: r() })); g.add(pulses);
  g.userData = { soma, lines, pulses, nodes, edges };
  g.update = (t, act = 1) => { pd.forEach((d, i) => { const k = (t * d.sp + d.ph) % 1, a = nodes[d.e[0]], b = nodes[d.e[1]];
      setInstance(pulses, i, a.clone().lerp(b, k), act > 0 ? 0.05 * Math.sin(Math.PI * k) * act + 0.0001 : 0.0001, [0, 0, 0]); }); pulses.instanceMatrix.needsUpdate = true;
    lines.material.opacity = 0.25 + 0.45 * act; };
  return g;
}

// ---------- terrain: shaded height field. opts: crater {x,z,r}, trenches, palette ----------
export function terrain({ size = 24, seg = 260, low = '#3a2a22', high = '#b48a62', amp = 0.6, freq = 0.18, crater = null, trenches = 0, seed = 1, water = null, veg = null } = {}) {
  const fn = `uniform float uAmp,uFreq,uSeed,uTr,uCr; uniform vec3 uCrater;
    float H(vec2 q){ float h=fbm(vec3(q*uFreq,uSeed))*uAmp;
      if(uCr>0.){ float d=length(q-uCrater.xy)/uCrater.z; h+= (-.9*smoothstep(1.,.0,d)+.55*exp(-pow((d-1.)*5.,2.)))*uCr; }
      if(uTr>0.){ for(int i=0;i<5;i++){ float fi=float(i); float x=(fi-2.)*3.4+sin(q.y*.15+fi)*.6; float len=step(abs(q.y-(fi-2.)*1.3),5.+fi);
        h-= .35*uTr*len*smoothstep(.55,.1,abs(q.x-x)); } }
      return h; }`;
  const m = new THREE.ShaderMaterial({ extensions: {},
    uniforms: { uAmp: { value: amp }, uFreq: { value: freq }, uSeed: { value: seed }, uTr: { value: trenches }, uCr: { value: crater ? 1 : 0 }, uCrater: { value: crater ? V(crater.x, crater.z, crater.r) : V(0, 0, 1) },
      uLow: { value: C(low) }, uHigh: { value: C(high) }, uScan: { value: -99 }, uScanC: { value: C('#62f0ff') }, uWater: { value: water ? 1 : 0 }, uWaterC: { value: C(water || '#123a5a') }, uVeg: { value: veg ? 1 : 0 }, uVegC: { value: C(veg || '#1f4a2a') }, uFade: { value: size * 0.45 } },
    vertexShader: FBM + fn + `varying vec3 vW; varying float vH; varying vec3 vNn; void main(){ vec3 p=position; float h=H(p.xy); vH=h; float e=.08; float hx=H(p.xy+vec2(e,0.)), hy=H(p.xy+vec2(0.,e));
      vec3 nl=normalize(vec3(-(hx-h)/e,-(hy-h)/e,1.)); vNn=normalize(mat3(modelMatrix)*nl); p.z+=h; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: FBM + `uniform vec3 uLow,uHigh,uScanC,uWaterC,uVegC; uniform float uScan,uAmp,uWater,uVeg,uFade; varying vec3 vW; varying float vH; varying vec3 vNn;
      void main(){ vec3 N=normalize(vNn); float l=clamp(dot(N,normalize(vec3(-.5,.7,.4))),0.,1.);
        float tex=snoise(vW*1.7)*.5+.5; vec3 c=mix(uLow,uHigh,clamp(vH/uAmp*.5+.5+tex*.2-.1,0.,1.));
        if(uVeg>0.) c=mix(c,uVegC*(.7+.6*tex),smoothstep(.2,.7,snoise(vW*.35)*.5+.5)*.85);
        c*=.18+1.0*l; if(uWater>0. && vH< -0.25) c=mix(c,uWaterC*(.6+.3*tex),.85);
        float s=exp(-pow((vW.z-uScan)*3.,2.)); c+=uScanC*s*1.4; float fade=smoothstep(uFade,uFade*.55,length(vW.xz));
        gl_FragColor=vec4(c,fade); }`, transparent: true });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size, seg, seg), m); mesh.rotation.x = -Math.PI / 2; return mesh;
}

// ---------- targeting HUD: rotating segmented rings + ticks ----------
export function hud({ r = 2, color = '#62f0ff', k = 1.8 } = {}) {
  const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: C(color).multiplyScalar(k), ...ADD, side: THREE.DoubleSide });
  const rings = [];
  [[1, 0.012, 6, 0.75], [1.12, 0.03, 3, 0.4], [0.86, 0.008, 1, 1]].forEach(([s, w, segs, fill]) => { const sub = new THREE.Group();
    for (let i = 0; i < segs; i++) { const a0 = i / segs * Math.PI * 2; sub.add(new THREE.Mesh(new THREE.RingGeometry(r * s - w, r * s + w, 64, 1, a0, Math.PI * 2 / segs * fill), mat)); }
    g.add(sub); rings.push(sub); });
  for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, L = i % 4 ? 0.06 : 0.16; const tk = new THREE.Mesh(new THREE.PlaneGeometry(0.012, L * r), mat);
    tk.position.set(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25, 0); tk.rotation.z = a - Math.PI / 2; rings[2].add(tk); }
  g.userData = { rings, mat };
  g.update = (t, a = 1) => { rings[0].rotation.z = t * 0.4; rings[1].rotation.z = -t * 0.25; rings[2].rotation.z = t * 0.05; mat.opacity = a; g.scale.setScalar(0.9 + 0.1 * ease.outBack(a)); };
  return g;
}

// faint 3D grid floor for "lab / data" scenes
export function gridFloor({ size = 30, color = '#62f0ff', op = 0.25 } = {}) {
  const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { uC: { value: C(color) }, uOp: { value: op }, uT: { value: 0 } },
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform vec3 uC; uniform float uOp,uT; varying vec3 vW; void main(){ vec2 q=vW.xz; vec2 g=abs(fract(q-.5)-.5)/fwidth(q); float l=1.-min(min(g.x,g.y),1.);
      float f=smoothstep(14.,3.,length(q)); float sweep=exp(-pow(length(q)-mod(uT*3.,16.),2.)*.8)*.6; gl_FragColor=vec4(uC*(l*(.6+sweep))*f*uOp,1.); }` });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); p.rotation.x = -Math.PI / 2; return p;
}

// warp streaks flying past the camera (hook energy). update(t, speed, opacity)
export function warp({ n = 400, color = '#bfe4ff', seed = 9 } = {}) {
  const r = rng(seed), p = new Float32Array(n * 6), sd = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) { const a = r() * 6.283, rad = 1.2 + r() * 6, z = -r() * 60; p.set([Math.cos(a) * rad, Math.sin(a) * rad, z, Math.cos(a) * rad, Math.sin(a) * rad, z], i * 6); sd[i * 2] = r(); sd[i * 2 + 1] = 1; }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3)); geo.setAttribute('aEnd', new THREE.BufferAttribute(new Float32Array([...Array(n)].flatMap(() => [0, 1])), 1));
  const m = new THREE.ShaderMaterial({ ...ADD, uniforms: { uT: { value: 0 }, uSp: { value: 1 }, uOp: { value: 1 }, uC: { value: C(color).multiplyScalar(2) } },
    vertexShader: `attribute float aEnd; uniform float uT,uSp; varying float vA; void main(){ vec3 p=position; float z=mod(p.z+uT*30.*uSp,60.)-58.; p.z=z+aEnd*uSp*2.5; vA=aEnd*smoothstep(-58.,-20.,z);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
    fragmentShader: `uniform vec3 uC; uniform float uOp; varying float vA; void main(){ gl_FragColor=vec4(uC*vA*uOp,1.); }` });
  const l = new THREE.LineSegments(geo, m); l.frustumCulled = false; l.update = (t, sp = 1, op = 1) => { m.uniforms.uT.value = t; m.uniforms.uSp.value = sp; m.uniforms.uOp.value = op; }; return l;
}

// rocky debris / asteroid chunks (instanced, flat shaded)
export function rocks({ n = 60, color = '#8a7a6a', seed = 5, s0 = 0.05, s1 = 0.18 } = {}) {
  const r = rng(seed), mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true }), n);
  mesh.userData.items = [...Array(n)].map(() => ({ a: r() * 6.283, rad: r(), y: r() - .5, s: s0 + r() * (s1 - s0), rot: [r() * 6, r() * 6, r() * 6], sp: 0.3 + r(), ph: r() }));
  return mesh;
}

export default function lib2(stage, EP) {
  const look = (p, tg = V(0, 0, 0)) => { stage.camera.position.copy(p); stage.camera.lookAt(tg); };
  const L = {};
  // holographic "case file": spec card {title, lines:[...], color, icon}
  L.card = {
    build(sc) {
      const cd = sc.card, col = C(cd.color || '#62f0ff'), g = new THREE.Group();
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 7.2), new THREE.ShaderMaterial({ ...ADD, side: THREE.DoubleSide, uniforms: { uC: { value: col }, uT: { value: 0 }, uOp: { value: 0 } },
        vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
        fragmentShader: `uniform vec3 uC; uniform float uT,uOp; varying vec2 vUv; void main(){ vec2 q=vUv*vec2(28.,36.); vec2 g=abs(fract(q)-.5); float grid=step(.47,max(g.x,g.y))*.12;
          float edge=step(vUv.x,.006)+step(.994,vUv.x)+step(vUv.y,.005)+step(.995,vUv.y); float scan=exp(-pow((vUv.y-fract(1.-uT*.35))*30.,2.))*.5;
          float lines=.04*step(.5,fract(vUv.y*240.)); gl_FragColor=vec4(uC*(.08+grid+edge*1.2+scan+lines)*uOp,1.); }` }));
      g.add(panel); const h = hud({ r: 1.0, color: cd.color || '#62f0ff' }); h.position.set(0, 2.2, 0.05); g.add(h);
      const ov = new THREE.Group(); stage.overlay.add(ov); g.userData = { panel, h, ov, rows: [], col };
      const title = textMesh(cd.title, { size: 64, weight: 900, fill: cd.color || '#62f0ff', strokeW: 6, stroke: '#04121a', track: 6 }); ov.add(title);
      const tw = title.userData.textW; if (tw > 760) title.scale.setScalar(760 / tw);
      g.userData.title = title;
      cd.lines.forEach((ln, i) => { const acc = ln.startsWith('*'); const m = textMesh(ln.replace(/\*/g, ''), { size: 50, weight: acc ? 900 : 700, fill: acc ? PAL.accent : '#e8fbff', strokeW: 5, stroke: '#04121a', track: 2 });
        const w = m.userData.textW; if (w > 760) m.scale.setScalar(760 / w); ov.add(m); g.userData.rows.push(m); });
      return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, a = ease.outCubic(lt / 0.5);
      look(V(Math.sin(lt * .35) * 1.4, 0.3 + Math.sin(lt * .25) * .3, lerp(15, 13.2, ease.outCubic(lt / dur))), V(0, -0.2, 0));
      g.rotation.set(-0.06, -0.18 + lt * 0.04, 0); g.scale.set(1, a, 1);
      u.panel.material.uniforms.uT.value = t; u.panel.material.uniforms.uOp.value = a; u.h.update(t, a);
      const out = clamp((dur - lt) / 0.2), c = stage.project(V(0, 2.2, 0).applyMatrix4(g.matrixWorld));
      u.title.position.set(c.x, c.y - 10, 0); u.title.material.opacity = clamp((lt - 0.25) / 0.2) * out;
      const top = stage.project(V(0, 0.9, 0).applyMatrix4(g.matrixWorld)), bot = stage.project(V(0, -3.0, 0).applyMatrix4(g.matrixWorld));
      const n = u.rows.length, step = Math.min(100, (top.y - bot.y) / Math.max(1, n - 1));
      u.rows.forEach((m, i) => { const st = 0.45 + i * Math.min(0.45, (dur - 0.9) / n); const k = clamp((lt - st) / 0.18);
        m.position.set(top.x - (1 - ease.outCubic(k)) * 40, top.y - i * step, 0); m.material.opacity = k * out; });
    },
  };
  // timeline: spec timeline {marks:[{label, sub, accent}], color}
  L.timeline = {
    build(sc) {
      const tl = sc.timeline, n = tl.marks.length, g = new THREE.Group(), col = tl.color || '#62f0ff';
      const line = new THREE.Mesh(new THREE.BoxGeometry(1, 0.03, 0.03), new THREE.MeshBasicMaterial({ color: C(col).multiplyScalar(1.8), toneMapped: false })); g.add(line);
      const nodes = tl.marks.map((m, i) => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.16, 24, 12), new THREE.MeshBasicMaterial({ color: C(m.accent ? PAL.accent : col).multiplyScalar(2), toneMapped: false })); s.position.x = (i - (n - 1) / 2) * 2.6; g.add(s); return s; });
      const rings = nodes.map((s, i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.015, 8, 64), new THREE.MeshBasicMaterial({ color: C(tl.marks[i].accent ? PAL.accent : col).multiplyScalar(2), ...ADD })); r.position.copy(s.position); g.add(r); return r; });
      const ov = new THREE.Group(); stage.overlay.add(ov);
      const labels = tl.marks.map(m => { const t1 = textMesh(m.label, { size: 70, weight: 900, fill: m.accent ? PAL.accent : '#ffffff', strokeW: 7, stroke: '#0b0618' }); ov.add(t1);
        const t2 = m.sub ? textMesh(m.sub, { size: 40, weight: 800, fill: '#bfe9ff', strokeW: 5, stroke: '#0b0618', track: 3 }) : null; if (t2) ov.add(t2); return [t1, t2]; });
      g.userData = { line, nodes, rings, labels, ov, n, span: (n - 1) * 2.6 }; return g;
    },
    update(g, lt, dur, t, sc) {
      const u = g.userData, per = (dur - 0.4) / u.n, out = clamp((dur - lt) / 0.2);
      const focus = clamp((lt - 0.2) / (dur - 0.6)) * u.span - u.span / 2;
      look(V(focus + 0.6, 0.8, 7.5), V(focus, 0, 0)); const rev = clamp((lt - 0.1) / (dur - 0.5));
      u.line.scale.x = Math.max(0.01, u.span * rev + 0.4); u.line.position.x = -u.span / 2 + (u.span * rev + 0.4) / 2 - 0.2;
      u.nodes.forEach((s, i) => { const st = 0.15 + i * per, k = clamp((lt - st) / 0.25); s.scale.setScalar(Math.max(0.001, ease.outBack(k)));
        u.rings[i].scale.setScalar(Math.max(0.001, k * (1 + 0.15 * Math.sin(t * 4)))); u.rings[i].rotation.y = t;
        const p = stage.project(s.position.clone().applyMatrix4(g.matrixWorld)), [t1, t2] = u.labels[i];
        t1.position.set(p.x, p.y + 120 + (1 - ease.outCubic(k)) * 30, 0); t1.material.opacity = k * out; const w = t1.userData.textW; t1.scale.setScalar(Math.min(1, 420 / w));
        if (t2) { t2.position.set(p.x, p.y - 110, 0); t2.material.opacity = k * out; const w2 = t2.userData.textW; t2.scale.setScalar(Math.min(1, 440 / w2)); } });
    },
  };
  return L;
}
