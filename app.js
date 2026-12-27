if(!inReader){
/* RPL Group 9 · scroll-driven 3D presentation. No build step; three.js r160 global build. */
(function () {
'use strict';
const T = THREE;
const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
const clamp = (x, a, b) => Math.min(b === undefined ? 1 : b, Math.max(a === undefined ? 0 : a, x));
const ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const s5 = t => t * t * t * (t * (t * 6 - 15) + 10);
const lerp = (a, b, t) => a + (b - a) * t;
const eo = t => 1 - Math.pow(1 - clamp(t), 4);
const win = (p, a, b, w) => ss(a - w, a - w * .25, p) * (1 - ss(b + w * .25, b + w, p));
const TAU = Math.PI * 2;
const C = { ink: 0x060b10, paper: 0xf1ebdf, teal: 0x35c2b3, orange: 0xf26b34, slate: 0x5c6b78 };

/* ------------------------------------------------------------------ renderer */
const canvas = $('#gl');
let renderer;
try {
  renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  if (!renderer.capabilities.isWebGL2) throw new Error('webgl2');
} catch (e) {
  $('#nogl').style.display = 'block'; $('#curtain').classList.add('off');
  $$('.panel').forEach(el => { el.style.visibility = 'visible'; el.style.position = 'relative'; });
  return;
}
const QFORCE = (/[?&]q=(\d)/.exec(location.search) || [])[1];
const context=renderer.getContext(),debugGL=context.getExtension('WEBGL_debug_renderer_info')
const software=debugGL&&/swiftshader|llvmpipe|software adapter|basic render/i.test(context.getParameter(debugGL.UNMASKED_RENDERER_WEBGL))
const ratioFor=level=>Math.min(window.devicePixelRatio||1,[1.5,1,1,.75][level])
let Q=QFORCE?Math.min(3,+QFORCE):software?3:0; // 0 full, 1 no reflections, 2 no bloom / shadows / MSAA
let PR = ratioFor(Q), W = 1, H = 1;
const clipP = new T.Plane(new T.Vector3(0, 1, 0), 100); renderer.clippingPlanes = [clipP];
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFSoftShadowMap;

const scene = new T.Scene();
scene.background = new T.Color(C.ink);
scene.fog = new T.FogExp2(C.ink, 0.03);
const camera = new T.PerspectiveCamera(32, 1, 0.1, 300);

/* studio environment for reflections */
(function () {
  const es = new T.Scene(); es.background = new T.Color(0x020406);
  const box = (w, h, col, k, pos) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col).multiplyScalar(k), side: T.DoubleSide }));
    m.position.set(pos[0], pos[1], pos[2]); m.lookAt(0, 0, 0); es.add(m);
  };
  box(10, 3, 0xffffff, 14, [0, 9, 3]); box(2.2, 9, 0x9fe8df, 9, [-9, 3, 2]); box(2.2, 9, 0xffb08a, 9, [9, 3, -3]);
  box(14, 1.2, 0xffffff, 6, [0, 1.2, 10]); box(7, 3, 0x6f8ea3, 3, [0, 4, -10]); box(1, 10, 0xffffff, 8, [5, 5, 8]); box(1, 10, 0xffffff, 5, [-6, 6, 7]);
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(es, 0.03).texture;
})();

const key = new T.SpotLight(0xfff0de, 900, 60, .62, .95, 2);
key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.camera.near = 4; key.shadow.camera.far = 40;
key.shadow.bias = -0.0003; key.shadow.normalBias = 0.03; key.shadow.radius = 6;
const rim = new T.DirectionalLight(C.teal, 1.05);
const warm = new T.PointLight(C.orange, 9, 14, 2);
scene.add(key, key.target, rim, rim.target, warm, new T.HemisphereLight(0x9bbccf, 0x05080b, 0.5));

/* floor: grid, planar mirror reflection, stage rings */
const mirror = (function () {
  const rt = new T.WebGLRenderTarget(256, 256, { type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: true });
  const vcam = new T.PerspectiveCamera(), texMat = new T.Matrix4(), up = new T.Vector3(), fw = new T.Vector3(), cp = new T.Vector3();
  return { rt, texMat, render(floor, hide) {
    camera.updateMatrixWorld(); cp.setFromMatrixPosition(camera.matrixWorld);
    up.setFromMatrixColumn(camera.matrixWorld, 1); fw.setFromMatrixColumn(camera.matrixWorld, 2).negate().add(cp);
    vcam.position.set(cp.x, -cp.y, cp.z); vcam.up.set(up.x, -up.y, up.z); vcam.lookAt(fw.x, -fw.y, fw.z);
    vcam.updateMatrixWorld(); vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert();
    vcam.projectionMatrix.copy(camera.projectionMatrix); vcam.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    texMat.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse).multiply(floor.matrixWorld);
    floor.visible = false; hide.forEach(o => { o.userData.v = o.visible; o.visible = false; }); clipP.constant = 0;
    renderer.setRenderTarget(rt); renderer.render(scene, vcam);
    floor.visible = true; hide.forEach(o => { o.visible = o.userData.v; }); clipP.constant = 100;
  } };
})();
const floorU = { tMirror: { value: mirror.rt.texture }, uTexMat: { value: mirror.texMat }, uRefl: { value: .7 }, uCtr: { value: new T.Vector3() } };
const floor = (function () {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#131c25'; g.fillRect(0, 0, 512, 512);
  g.strokeStyle = 'rgba(241,235,223,.05)'; g.lineWidth = 1;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 512); g.moveTo(0, i * 128); g.lineTo(512, i * 128); g.stroke(); }
  g.strokeStyle = 'rgba(241,235,223,.16)'; g.lineWidth = 2; g.strokeRect(0, 0, 512, 512);
  g.fillStyle = 'rgba(241,235,223,.28)'; g.fillRect(0, 0, 5, 5);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(300, 300);
  t.colorSpace = T.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const mat = new T.MeshStandardMaterial({ map: t, roughness: .7, metalness: 0, envMapIntensity: 0 });
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, floorU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uTexMat;varying vec4 vMir;varying vec3 vWp;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvMir=uTexMat*vec4(transformed,1.);vWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tMirror;uniform float uRefl;uniform vec3 uCtr;varying vec4 vMir;varying vec3 vWp;')
      .replace('#include <opaque_fragment>', [
        'vec2 muv=vMir.xy/vMir.w;',
        'vec2 mt=uCtr.z*0.+vec2(.004,.0052);vec3 rf=(textureLod(tMirror,muv+mt*vec2(1.,.4),1.2).rgb+textureLod(tMirror,muv+mt*vec2(-.5,1.),1.2).rgb+textureLod(tMirror,muv+mt*vec2(-.7,-.8),1.2).rgb+textureLod(tMirror,muv+mt*vec2(.6,-.9),1.2).rgb)*.16+textureLod(tMirror,muv,3.2).rgb*.36;',
        'float fr=.1+.9*pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.2);',
        'outgoingLight+=rf*fr*uRefl;',
        'float dC=length(vWp.xz-uCtr.xy);float fade=exp(-dC*.16);',
        'float ring=smoothstep(.02,0.,abs(fract(dC*.5)-.5)-.488)*.05;',
        'float pulse=smoothstep(.22,0.,abs(dC-mod(uCtr.z*1.7,16.)))*.2;',
        'outgoingLight+=vec3(.21,.76,.7)*(ring+pulse)*fade;',
        '#include <opaque_fragment>'].join('\n'));
  };
  const m = new T.Mesh(new T.PlaneGeometry(600, 600), mat);
  m.rotation.x = -Math.PI / 2; m.receiveShadow = true; scene.add(m); return m;
})();

/* volumetric shaft from the key light */
const shaft = (function () {
  const g = new T.CylinderGeometry(.25, 6.5, 1, 64, 1, true); g.translate(0, .5, 0);
  const m = new T.ShaderMaterial({
    uniforms: { uK: { value: .11 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec3 vN;varying vec3 vV;varying float vH;void main(){vH=position.y;vec4 mv=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'uniform float uK;varying vec3 vN;varying vec3 vV;varying float vH;void main(){float f=pow(abs(dot(normalize(vN),normalize(vV))),2.5);float hh=clamp(vH,0.,1.);float h=smoothstep(0.,.25,hh)*pow(hh+1e-4,1.6);gl_FragColor=vec4(vec3(1.,.93,.82)*f*h*uK,1.);}'
  });
  const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); return mesh;
})();

/* dust */
const dust = (function () {
  const n = 900, pos = new Float32Array(n * 3), seed = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) { pos[i] = Math.random() * 40; seed[i] = Math.random(); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aSeed', new T.BufferAttribute(seed, 3));
  const m = new T.ShaderMaterial({
    uniforms: { uCam: { value: new T.Vector3() }, uT: { value: 0 }, uPx: { value: 1 } },
    vertexShader: 'uniform vec3 uCam;uniform float uT,uPx;attribute vec3 aSeed;varying float vA;void main(){vec3 b=vec3(40.,12.,40.);vec3 q=position+uT*vec3(.06*(aSeed.x-.5),.035*aSeed.y,.05*(aSeed.z-.5));vec3 r=mod(q-uCam+b*.5,b)-b*.5;vec4 mv=viewMatrix*vec4(uCam+r,1.);gl_Position=projectionMatrix*mv;float d=-mv.z;vA=smoothstep(20.,7.,d)*smoothstep(.6,3.,d)*(.25+.75*aSeed.y);gl_PointSize=min(uPx*(1.5+2.5*aSeed.x)*7./max(d,.6),uPx*7.);}',
    fragmentShader: 'varying float vA;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(vec3(.62,.78,.85)*vA*smoothstep(.5,0.,r)*.9,1.);}',
    blending: T.AdditiveBlending, depthWrite: false, transparent: true
  });
  const p = new T.Points(g, m); p.frustumCulled = false; scene.add(p); return m;
})();

/* materials */
const M = {
  dark: new T.MeshStandardMaterial({ color: 0x141c25, metalness: .92, roughness: .36 }),
  black: new T.MeshStandardMaterial({ color: 0x0a0f14, metalness: .7, roughness: .55 }),
  steel: new T.MeshStandardMaterial({ color: 0xc3cbd1, metalness: 1, roughness: .22 }),
  alu: new T.MeshStandardMaterial({ color: 0x8a959e, metalness: 1, roughness: .4 })
};
const accent = c => new T.MeshPhysicalMaterial({ color: c, metalness: .5, roughness: .3, clearcoat: 1, clearcoatRoughness: .12 });
const glow = (c, k) => new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) });

/* ------------------------------------------------------------------ stations */
const X = { P: 0, B: 18, K: 37, S: 52, H: 65, R: 79, N: 93, V: 107, E: 121 };
const RX = [0, 2.7, 5.4];
const STOPS = [
  { ch: 0, t: [0, 2.05, 0], dir: [.5, .1, 1], rx: 2.0, ry: 2.3, fx: .40, fy: .86, sh: .42, fov: 32 },
  { ch: 1, t: [2.7, 2.05, 0], dir: [.06, .1, 1], rx: 4.6, ry: 2.5, fx: .52, fy: .8, sh: .38, fov: 32 },
  { ch: 1, t: [RX[2], 2.3, .8], dir: [1, .3, .42], rx: 1.9, ry: 1.9, fx: .41, fy: .74, sh: -.42, fov: 30 },
  { ch: 1, t: [RX[2], 2.05, 0], dir: [.2, .05, 1], rx: 2.0, ry: 2.3, fx: .40, fy: .86, sh: .42, fov: 30 },
  { ch: 2, t: [X.B, 2.1, 0], dir: [.14, .1, 1], rx: 3.7, ry: 2.6, fx: .46, fy: .8, sh: .40, fov: 30 },
  { ch: 2, c: [X.B, 1.2, 10], t: [X.B, 3.9, 0], sh: 0, fov: 32 },
  { ch: 2, c: [X.B + 8, 1.3, 10], t: [X.B + 8, 3.6, 0], sh: 0, fov: 32 },
  { ch: 3, t: [X.K, .75, 0], dir: [.55, .72, .82], rx: 4.4, ry: 3.3, fx: .448, fy: .75, sh: .453, fov: 30 },
  { ch: 3, t: [X.K, .75, 0], dir: [-.42, .66, .9], rx: 4.4, ry: 3.3, fx: .448, fy: .75, sh: .453, fov: 30 },
  { ch: 3, t: [X.S, 1.45, 0], dir: [.16, .34, 1], rx: 4.3, ry: 2.3, fx: .45, fy: .63, sh: .453, fov: 30 },
  { ch: 4, t: [X.H, 1.55, 0], dir: [-.16, .16, 1], rx: 4.0, ry: 2.2, fx: .45, fy: .59, sh: -.437, fov: 30 },
  { ch: 5, t: [X.R, 1.6, 0], dir: [-.5, .66, 1], rx: 4.7, ry: 2.6, fx: .432, fy: .68, sh: .47, fov: 30 },
  { ch: 6, t: [X.N, 1.65, 0], dir: [.9, .3, 1], rx: 2.9, ry: 1.9, fx: .42, fy: .62, sh: -.40, fov: 30 },
  { ch: 7, c: [X.V, 1.3, 10], t: [X.V, 3.6, 0], sh: 0, fov: 32 },
  { ch: 8, t: [X.E, 2.05, 0], dir: [.5, .1, 1], rx: 2.0, ry: 2.3, fx: .40, fy: .86, sh: .42, fov: 32 }
];
function frameStops(aspect, narrow) {
  STOPS.forEach(s => {
    if (!s.dir) return;
    const th = Math.tan(s.fov * Math.PI / 360), fx = narrow ? .86 : s.fx, fy = narrow ? .39 : s.fy;
    const d = Math.max(s.ry / (fy * th), s.rx / (fx * th * aspect)), n = Math.hypot(s.dir[0], s.dir[1], s.dir[2]);
    s.c = [s.t[0] + s.dir[0] / n * d, s.t[1] + s.dir[1] / n * d, s.t[2] + s.dir[2] / n * d];
  });
}
const NS = STOPS.length;
const CH = ['Opening', 'Two simulators', 'The surprise', 'Indicator A', 'Why 85%', 'Indicator B', 'Why waiting hurts', 'Validation', 'The rule'];
const CH0 = CH.map((_, i) => STOPS.findIndex(s => s.ch === i));

/* ------------------------------------------------------------------ labels */
const labsEl = $('#labels'), labs = [];
function lab(html, cls, pos, vis) {
  const el = document.createElement('div'); el.className = 'lab ' + (cls || ''); el.innerHTML = html; labsEl.appendChild(el);
  const L = { el, pos, vis, on: false }; labs.push(L); return L;
}

/* ------------------------------------------------------------------ pendulum rigs */
const PH = 2.35, LEN = 1.44;
function springGeo() {
  const Mn = 240, R = 8, g = new T.BufferGeometry();
  const pos = new Float32Array((Mn + 1) * R * 3), nor = new Float32Array((Mn + 1) * R * 3), idx = [];
  for (let i = 0; i < Mn; i++) for (let j = 0; j < R; j++) {
    const a = i * R + j, b = i * R + (j + 1) % R, c = a + R, d = b + R; idx.push(a, c, b, b, c, d);
  }
  g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(idx);
  g.userData.update = function (am, ab) {
    const turns = 3.25, rin = .08, rout = .37, rt = .016, sweep = ab - am + TAU * turns, f0 = am - TAU * turns;
    for (let i = 0; i <= Mn; i++) {
      const u = i / Mn, f = f0 + sweep * u, r = rin + (rout - rin) * u, nx = Math.sin(f), ny = -Math.cos(f);
      for (let j = 0; j < R; j++) {
        const th = j / R * TAU, cs = Math.cos(th), sn = Math.sin(th), o = (i * R + j) * 3;
        pos[o] = (r + rt * cs) * nx; pos[o + 1] = (r + rt * cs) * ny; pos[o + 2] = rt * sn;
        nor[o] = cs * nx; nor[o + 1] = cs * ny; nor[o + 2] = sn;
      }
    }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  };
  g.boundingSphere = new T.Sphere(new T.Vector3(), .5);
  return g;
}
function makeRig(col, hasSpring) {
  const g = new T.Group(), acc = accent(col), tickA = glow(C.paper, .95), tickB = glow(0x6b7985, .8);
  const add = (geo, mat, p, par, rx) => {
    const m = new T.Mesh(geo, mat); m.position.set(p[0], p[1], p[2]); if (rx) m.rotation.x = Math.PI / 2;
    m.castShadow = m.receiveShadow = true; (par || g).add(m); return m;
  };
  // base and column
  add(new T.CylinderGeometry(.8, .9, .14, 80), M.dark, [0, .07, -.3]);
  add(new T.CylinderGeometry(.66, .66, .03, 80), M.black, [0, .155, -.3]);
  add(new T.TorusGeometry(.735, .011, 10, 120), glow(col, 1.9), [0, .142, -.3]).rotation.x = Math.PI / 2;
  add(new T.BoxGeometry(.012, PH - .7, .004), glow(col, 1.5), [0, PH / 2 + .05, -.474]).castShadow = false;
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .39; add(new T.CylinderGeometry(.032, .032, .05, 6), M.steel, [Math.cos(a) * .57, .175, -.3 + Math.sin(a) * .57]); }
  add(new T.CylinderGeometry(.125, .17, PH - .1, 48), M.dark, [0, (PH - .1) / 2 + .1, -.62]);
  add(new T.CylinderGeometry(.19, .21, .1, 48), M.black, [0, .2, -.62]);
  // motor housing, axis along z
  const mot = new T.Group(); mot.position.set(0, PH, 0); g.add(mot);
  add(new T.CylinderGeometry(.39, .39, .58, 72), M.dark, [0, 0, -.41], mot, true);
  for (let i = 0; i < 6; i++) add(new T.CylinderGeometry(.43, .43, .022, 72), M.black, [0, 0, -.64 + i * .085], mot, true);
  add(new T.CylinderGeometry(.32, .24, .1, 48), M.dark, [0, 0, -.75], mot, true);
  add(new T.CylinderGeometry(.52, .52, .05, 96), M.dark, [0, 0, -.095], mot, true);
  add(new T.TorusGeometry(.52, .016, 12, 120), M.steel, [0, 0, -.07], mot);
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * TAU, long = i % 5 === 0, len = long ? .07 : .035, r = .495 - len / 2;
    const tk = add(new T.BoxGeometry(long ? .008 : .005, len, .004), long ? tickA : tickB, [Math.sin(a) * r, -Math.cos(a) * r, -.068], mot); tk.rotation.z = a; tk.castShadow = false;
  }
  // motor side (angle a)
  const mg = new T.Group(); mot.add(mg);
  const shaft = add(new T.CylinderGeometry(.042, .042, .36, 28), M.steel, [0, 0, .1], mg, true);
  add(new T.CylinderGeometry(.115, .115, .05, 48), M.steel, [0, 0, -.04], mg, true);
  add(new T.BoxGeometry(.022, .27, .014), glow(C.paper, 1.6), [0, -.27, -.058], mg).castShadow = false;
  // arm side (angle b)
  const ag = new T.Group(); mot.add(ag);
  let spring = null;
  if (hasSpring) {
    spring = new T.Mesh(springGeo(), new T.MeshStandardMaterial({ color: col, metalness: 1, roughness: .26 }));
    spring.position.z = .1; spring.castShadow = true; mot.add(spring); spring.geometry.userData.update(0, 0);
    add(new T.TorusGeometry(.405, .03, 16, 96), M.dark, [0, 0, .1], ag);
    add(new T.BoxGeometry(.12, .11, .15), M.dark, [0, -.42, .16], ag);
    add(new T.BoxGeometry(.074, LEN - .45, .04), M.alu, [0, -(LEN + .45) / 2, .2], ag);
    add(new T.BoxGeometry(.012, LEN - .45, .058), M.steel, [-.043, -(LEN + .45) / 2, .2], ag); add(new T.BoxGeometry(.012, LEN - .45, .058), M.steel, [.043, -(LEN + .45) / 2, .2], ag);
    add(new T.CylinderGeometry(.06, .06, .05, 32), M.steel, [0, 0, .3], mg, true);
  } else {
    add(new T.CylinderGeometry(.26, .26, .05, 64), M.alu, [0, 0, .1], ag, true);
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; add(new T.CylinderGeometry(.022, .022, .07, 6), M.steel, [Math.cos(a) * .19, Math.sin(a) * .19, .11], ag, true); }
    add(new T.BoxGeometry(.074, LEN, .04), M.alu, [0, -LEN / 2, .2], ag);
    add(new T.BoxGeometry(.012, LEN, .058), M.steel, [-.043, -LEN / 2, .2], ag); add(new T.BoxGeometry(.012, LEN, .058), M.steel, [.043, -LEN / 2, .2], ag);
    add(new T.CylinderGeometry(.075, .075, .07, 32), M.steel, [0, 0, .21], ag, true);
  }
  add(new T.CylinderGeometry(.058, .058, .12, 32), M.steel, [0, -LEN + .2, .2], ag);
  const tip = add(new T.SphereGeometry(.15, 56, 40), acc, [0, -LEN, .2], ag);
  // trail
  const TN = 70, tg = new T.BufferGeometry(), tp = new Float32Array(TN * 3), tc = new Float32Array(TN * 3), cc = new T.Color(col);
  for (let i = 0; i < TN; i++) { const k = Math.pow(1 - i / TN, 2) * 1.6; tc[i * 3] = cc.r * k; tc[i * 3 + 1] = cc.g * k; tc[i * 3 + 2] = cc.b * k; }
  tg.setAttribute('position', new T.BufferAttribute(tp, 3)); tg.setAttribute('color', new T.BufferAttribute(tc, 3));
  const trail = new T.Line(tg, new T.LineBasicMaterial({ vertexColors: true, blending: T.AdditiveBlending, depthWrite: false, transparent: true }));
  trail.frustumCulled = false; scene.add(trail);
  const wp = new T.Vector3(); let primed = false;
  return {
    g, mg, ag, spring, trail,
    set(a, b, e) {
      mg.rotation.z = a; ag.rotation.z = b; ag.position.z = 1.5 * e;
      shaft.scale.y = 1 + 5.2 * e; shaft.position.z = -.08 + .18 * shaft.scale.y;
      if (spring) { spring.position.z = .1 + .72 * e; spring.geometry.userData.update(a, b); }
    },
    track() {
      tip.getWorldPosition(wp);
      if (!primed) { for (let i = 0; i < TN; i++) { tp[i * 3] = wp.x; tp[i * 3 + 1] = wp.y; tp[i * 3 + 2] = wp.z; } primed = true; }
      tp.copyWithin(3, 0, (TN - 1) * 3); tp[0] = wp.x; tp[1] = wp.y; tp[2] = wp.z; tg.attributes.position.needsUpdate = true;
    },
    reprime() { primed = false; }
  };
}
const rigsRoot = new T.Group(); scene.add(rigsRoot);
const rigs = [makeRig(C.paper, false), makeRig(C.teal, true), makeRig(C.orange, true)];
rigs.forEach((r, i) => { r.g.position.x = RX[i]; rigsRoot.add(r.g); });

/* physics: rigid LF arm with a swing-up controller; its torque is replayed on the two spring arms */
const Jm = .03, Jl = .5 * .36 + .3 * .36 / 3, GG = (.5 * .6 + .15 * .6) * 9.81, JJ = Jm + Jl, TM = 4, DT = 1 / 1000;
const wrap = x => Math.atan2(Math.sin(x), Math.cos(x));
const sim = { t: 0, run: true, r: { th: .05, om: 0 }, s: [{ k: 16, a: .05, wa: 0, b: .05, wb: 0, up: 0 }, { k: 2, a: .05, wa: 0, b: .05, wb: 0, up: 0 }] };
function ctrl(th, om) { // hand-written swing-up controller for the rigid LF arm
  const e = wrap(th - Math.PI), E = .5 * JJ * om * om + GG * (1 - Math.cos(th));
  if (Math.abs(e) < .45 && Math.abs(om) < 3) return clamp(-30 * e - 6 * om, -TM, TM);
  if (Math.abs(om) < .03 && Math.cos(th) > .9) return TM;
  return TM * Math.sign((2 * GG - E) * om);
}
let simLive = false;
function simStep() {
  const R = sim.r;
  if (sim.run) R.om += DT * (ctrl(R.th, R.om) - GG * Math.sin(R.th)) / JJ;
  else R.om += DT * ((sim.t < .2 ? .8 : 0) - GG * Math.sin(R.th) - 1.2 * R.om) / JJ;
  R.th += DT * R.om;
  const dm = sim.run ? 0 : .3, dl = sim.run ? 0 : 1.2;
  for (let i = 0; i < 2; i++) {
    const S = sim.s[i], c = .04 * Math.sqrt(S.k), ts = S.k * (S.a - S.b) + c * (S.wa - S.wb), u = sim.run ? ctrl(S.a, S.f = (S.f || 0) + DT / .05 * (S.wa - (S.f || 0))) : (sim.t < .2 ? .8 : 0);
    S.wa += DT * (u - ts - dm * S.wa) / Jm; S.wb += DT * (ts - GG * Math.sin(S.b) - dl * S.wb) / Jl;
    S.a += DT * S.wa; S.b += DT * S.wb;
    S.up = (Math.abs(wrap(S.b - Math.PI)) < .25 && Math.abs(S.wb) < 1.2) ? Math.min(1.5, (S.up || 0) + DT) : Math.max(0, (S.up || 0) - DT * 3);
  }
  sim.t += DT;
  if (sim.run && sim.t > 7.5 && !simLive) { sim.run = false; sim.t = 0; }
  else if (!sim.run && sim.t > 3.4) {
    sim.run = true; sim.t = 0; R.th = wrap(R.th);
    sim.s.forEach(S => { const n = Math.round(S.b / TAU) * TAU; S.a -= n; S.b -= n; });
  }
}
lab('<b>Rigid joint</b>LF model', 'sm', new T.Vector3(RX[0], 4.5, 0), p => win(p, 1, 1, .4));
lab('<b>Stiff spring</b>HF model · k = 16', 'sm te', new T.Vector3(RX[1], 4.5, 0), p => win(p, 1, 1, .4));
lab('<b>Soft spring</b>HF model · k = 2', 'sm o', new T.Vector3(RX[2], 4.5, 0), p => win(p, 1, 1, .4));
let explode = 0;
lab('<b>Motor</b>LF and HF', 'sm tag', () => new T.Vector3(RX[2], PH + 1.13, -.45), p => win(p, 2, 2, .35));
lab('<b>Torsion spring</b>HF only', 'sm tag o', () => new T.Vector3(RX[2], PH - .84, .1 + .72 * explode), p => win(p, 2, 2, .35));
lab('<b>Arm and tip mass</b>LF and HF', 'sm tag', () => new T.Vector3(RX[2], PH + 1.52, 1.5 * explode + .2), p => win(p, 2, 2, .35));

/* ------------------------------------------------------------------ bars */
const barsG = new T.Group(); barsG.position.set(X.B, 0, 0); scene.add(barsG);
const BARS = [[17.4, 'HF only', -2.3], [46.4, 'Switch at round 100', 0], [11.8, 'Switch at round 800', 2.3]], BS = .082;
const barMeshes = BARS.map((b, i) => {
  const geo = new T.BoxGeometry(1.15, 1, 1.15); geo.translate(0, .5, 0);
  const mat = i === 1 ? new T.MeshStandardMaterial({ color: C.orange, emissive: C.orange, emissiveIntensity: .32, roughness: .32, metalness: .2 })
    : new T.MeshStandardMaterial({ color: C.slate, roughness: .38, metalness: .7 });
  const m = new T.Mesh(geo, mat); m.position.set(b[2], .06, 0); m.castShadow = m.receiveShadow = true; barsG.add(m);
  const pl = new T.Mesh(new T.BoxGeometry(1.42, .06, 1.42), M.dark); pl.position.set(b[2], .03, 0); pl.receiveShadow = true; barsG.add(pl);
  lab('<b>' + b[0].toFixed(1) + '%</b>', i === 1 ? 'o' : '', () => new T.Vector3(X.B + b[2], .06 + m.scale.y + .36, 0), p => win(p, 4, 4, .3));
  lab(b[1], '', new T.Vector3(X.B + b[2], -.02, 1.25), p => win(p, 4, 4, .3));
  return m;
});
const refLine = new T.Mesh(new T.BoxGeometry(7.4, .012, .012), new T.MeshBasicMaterial({ color: C.paper, transparent: true, opacity: .5 }));
refLine.position.set(0, .06 + 17.4 * BS, .59); barsG.add(refLine);
//lab('level of no LF practice', '', new T.Vector3(X.B + 4.3, .06 + 17.4 * BS - .2, .59), p => win(p, 4, 4, .3));

/* ------------------------------------------------------------------ critic kernel */
const kerG = new T.Group(); kerG.position.set(X.K, 0, 0); scene.add(kerG);
const KN = 64, KC = .088, KGAP = .34, KH = 1.55;
const ker = (function () {
  const geo = new T.BoxGeometry(1, 1, 1); geo.translate(0, .5, 0);
  const im = new T.InstancedMesh(geo, new T.MeshStandardMaterial({ roughness: .42, metalness: .25 }), KN * KN);
  im.castShadow = im.receiveShadow = true; im.frustumCulled = false; kerG.add(im);
  im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(KN * KN * 3), 3);
  const slab = new T.Mesh(new T.BoxGeometry(KN * KC + KGAP + .5, .1, KN * KC + KGAP + .5), M.dark); slab.position.y = .05; slab.receiveShadow = true; kerG.add(slab);
  const A = DATA.kernels.stiff, B = DATA.kernels.soft, mat = im.instanceMatrix.array, col = im.instanceColor.array;
  const cT = new T.Color(C.teal), cO = new T.Color(C.orange), cS = new T.Color(0x1c2731), cHi = new T.Color(0xa8f2e6), tmp = new T.Color();
  const co = j => (j - (KN - 1) / 2) * KC + (j >= KN / 2 ? KGAP / 2 : -KGAP / 2);
  const dl = new Float32Array(KN * KN);
  for (let i = 0; i < KN; i++) for (let j = 0; j < KN; j++) { const n = i * KN + j, o = n * 16; mat[o] = KC * .86; mat[o + 10] = KC * .86; mat[o + 15] = 1; mat[o + 12] = co(j); mat[o + 13] = .1; mat[o + 14] = co(i); dl[n] = Math.hypot(i - 31.5, j - 31.5) / 45; }
  let last = -1;
  return function (rise, m) {
    const keyv = rise * 10 + m; if (Math.abs(keyv - last) < 1e-4) return; last = keyv;
    for (let n = 0; n < KN * KN; n++) {
      const mm = ss(0, 1, clamp(m * 1.7 - dl[n] * .7)), v = lerp(A[n], B[n], mm);
      const rr = eo(clamp(rise * 1.6 - dl[n] * .6));
      mat[n * 16 + 5] = (.015 + Math.max(v, 0) * KH) * rr + .004;
      if (v >= 0) { tmp.copy(cS).lerp(cT, Math.pow(v, .8)); if (v > .85) tmp.lerp(cHi, (v - .85) * 1.6); } else tmp.copy(cS).lerp(cO, Math.min(1, -v * 2.4 + .25));
      col[n * 3] = tmp.r; col[n * 3 + 1] = tmp.g; col[n * 3 + 2] = tmp.b;
    }
    im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true;
  };
})();
{
  const q = KN * KC / 4 + KGAP / 2, y = 2.1, v = p => win(p, 7, 8, .3);
  lab('<b>LF × LF</b>', 'sm', new T.Vector3(X.K - q, y, -q), v); lab('<b>HF × HF</b>', 'sm', new T.Vector3(X.K + q, y, q), v);
  lab('<b>LF × HF</b>cross block', 'sm o', new T.Vector3(X.K + q, y, -q), v); lab('<b>HF × LF</b>cross block', 'sm o', new T.Vector3(X.K - q, y, q), v);
  lab('<b>A = 0.98</b>Stiff spring · strong alignment', 'te', new T.Vector3(X.K, 3.6, -2.95), p => win(p, 7, 7, .3));
  lab('<b>A = 0.11</b>Soft spring · weak alignment', 'o', new T.Vector3(X.K, 3.6, -2.95), p => win(p, 8, 8, .3));
}

/* ------------------------------------------------------------------ 24 settings: A against the late-switch loss */
const scG = new T.Group(); scG.position.set(X.S, 0, 0); scene.add(scG);
const SW = 7.2, SD = 3.0, sax = a => (a - .15) / .85 * SW - SW / 2, SHS = .078;
const scat = (function () {
  const base = new T.Mesh(new T.BoxGeometry(SW + .8, .06, SD + .6), M.dark); base.position.y = .03; base.receiveShadow = true; scG.add(base);
  const safe = new T.Mesh(new T.BoxGeometry(sax(1) - sax(.9) + .4, .012, SD + .6), new T.MeshStandardMaterial({ color: 0x1b6f68, emissive: C.teal, emissiveIntensity: .06, roughness: .5 }));
  safe.position.set((sax(1) + sax(.9)) / 2 + .2, .067, 0); scG.add(safe);
  const wall = new T.Mesh(new T.BoxGeometry(.014, 3.3, SD + .6), new T.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: .13, depthWrite: false })); wall.position.set(sax(.9), 1.7, 0); scG.add(wall);
  const mo = new T.MeshStandardMaterial({ color: C.orange, emissive: C.orange, emissiveIntensity: .28, roughness: .35, metalness: .2 }), mt = new T.MeshStandardMaterial({ color: C.teal, emissive: C.teal, emissiveIntensity: .3, roughness: .35, metalness: .2 });
  const geo = new T.CylinderGeometry(.12, .12, 1, 32); geo.translate(0, .5, 0);
  const cells = DATA.cells.slice().sort((a, b) => a[0] - b[0]);
  const ms = cells.map(c => { const m = new T.Mesh(geo, c[0] >= .9 ? mt : mo); m.position.set(sax(c[0]), .06, ({ 0.5: .95, 0.6: 0, 0.7: -.95 })[c[3]]); m.castShadow = true; scG.add(m); return m; });
  return function (q) { ms.forEach((m, i) => { m.scale.y = Math.max(.02, Math.max(cells[i][1], 0) * SHS * eo(clamp(q * 1.8 - i / 24 * .8))); }); };
})();
{
  const v = p => win(p, 9, 9, .3);
  [[.2, 'A = 0.2'], [.5, '0.5'], [.9, '0.9']].forEach(a => lab(a[1], a[0] === .9 ? 'te' : '', new T.Vector3(X.S + sax(a[0]), -.02, SD / 2 + .75), v));
  lab('<b>ρ = −0.88</b>24 swing-up settings', 'o', new T.Vector3(X.S + sax(.72), 3.5, -SD / 2), v);
  lab('<b>soft springs</b>lose up to 37 points', 'sm tag o', new T.Vector3(X.S + sax(.27), 3.55, 0), v);
  lab('<b>A ≥ 0.9</b>loss < 1 pt', 'sm tag te', new T.Vector3(X.S + sax(.93), 1.25, SD / 2), v);
}

/* ------------------------------------------------------------------ gain hill and cost sheet */
const hillG = new T.Group(); hillG.position.set(X.H, 0, 0); scene.add(hillG);
const HW = 6.4, HH = 2.9, HD = 2.6, CC = .51, hx = s => (s - .5) * HW, hy = s => 4 * s * (1 - s) * HH;
const hill = (function () {
  const sh = new T.Shape(); sh.moveTo(hx(0), 0); for (let i = 0; i <= 120; i++) sh.lineTo(hx(i / 120), hy(i / 120) + .001); sh.lineTo(hx(1), 0);
  const geo = new T.ExtrudeGeometry(sh, { depth: HD, bevelEnabled: false, curveSegments: 1 }); geo.translate(0, 0, -HD / 2);
  const body = new T.Mesh(geo, new T.MeshPhysicalMaterial({ color: 0x1d8f85, metalness: .25, roughness: .28, clearcoat: .6, clearcoatRoughness: .3 }));
  body.castShadow = body.receiveShadow = true; hillG.add(body);
  const pts = []; for (let i = 0; i <= 120; i++) pts.push(new T.Vector3(hx(i / 120), hy(i / 120) + .012, HD / 2 + .004));
  const edge = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: new T.Color(C.teal).multiplyScalar(2.2) })); hillG.add(edge);
  const sheet = new T.Mesh(new T.BoxGeometry(HW + .9, .016, HD + .9), new T.MeshStandardMaterial({ color: C.orange, emissive: C.orange, emissiveIntensity: .25, transparent: true, opacity: .34, roughness: .3, depthWrite: false }));
  sheet.position.y = CC * HH; hillG.add(sheet);
  const sd = .5 + .5 * Math.sqrt(1 - CC), cut = [];
  [sd, 1 - sd].forEach((s, i) => { const m = new T.Mesh(new T.BoxGeometry(.035, .035, HD + .02), glow(C.orange, i ? 1.2 : 3)); m.position.set(hx(s), CC * HH, 0); hillG.add(m); cut.push(m); });
  const drop = new T.Mesh(new T.BoxGeometry(.014, CC * HH, .014), glow(C.orange, 2)); drop.position.set(hx(sd), CC * HH / 2, HD / 2 + .02); hillG.add(drop);
  const ball = new T.Mesh(new T.SphereGeometry(.11, 32, 24), new T.MeshBasicMaterial({ color: 0xffffff })); hillG.add(ball);
  const bl = new T.PointLight(C.teal, 1.6, 3, 2); ball.add(bl);
  const cTe = new T.Color(C.teal).multiplyScalar(2.2), cOr = new T.Color(C.orange).multiplyScalar(2.4), cGr = new T.Color(0x9aa7b1);
  return { sd, upd(rise, t) {
    body.scale.y = edge.scale.y = Math.max(.001, eo(rise)); sheet.visible = cut[0].visible = cut[1].visible = drop.visible = rise > .75;
    sheet.material.opacity = .34 * ss(.75, 1, rise);
    const tt = t % 9.5, s = 1 / (1 + Math.exp(-(tt - 3.4) * 1.15));
    ball.position.set(hx(s), hy(s) * body.scale.y + .12, 0);
    const c = s > sd ? cOr : (s > 1 - sd ? cTe : cGr); ball.material.color.copy(c); bl.color.set(s > sd ? C.orange : C.teal);
    this.s = s;
  } };
})();
{
  const v = p => win(p, 10, 10, .3);
  [[0, '0%'], [.5, '50%'], [1, '100%']].forEach(a => lab(a[1], '', new T.Vector3(X.H + hx(a[0]), -.02, HD / 2 + .5), v));
  lab('<b>85%</b>LF success', 'sm o', new T.Vector3(X.H + hx(hill.sd), -.02, HD / 2 + .62), v);
  lab('<b>Gain</b>shared skill from one more LF round', 'sm tag te', new T.Vector3(X.H + hx(.36), HH + .5, 0), v);
  lab('<b>Cost</b>what one more LF round takes away', 'sm tag o', new T.Vector3(X.H + hx(.02) - .2, CC * HH + .55, HD / 2), v);
  lab('<b>Switch here</b>', 'sm o', new T.Vector3(X.H + hx(hill.sd) + .25, CC * HH + .5, HD / 2), v);
}

/* ------------------------------------------------------------------ 84 learning curves */
const raceG = new T.Group(); raceG.position.set(X.R, 0, 0); scene.add(raceG);
const RW = 7.6, RHt = 3.0, RD = 4.6, rx = r => (r / 300 - .5) * RW, ry = u => u / 100 * RHt;
const race = (function () {
  const P = DATA.policies.slice().sort((a, b) => a.t85 - b.t85), n = P.length, rz = i => (i / (n - 1) - .5) * RD;
  const pos = [], aR = [], aT = [];
  P.forEach((q, i) => { for (let k = 0; k < 60; k++) { pos.push(rx(k * 5), ry(q.u[k]), rz(i), rx(k * 5 + 5), ry(q.u[k + 1]), rz(i)); aR.push(k * 5, k * 5 + 5); aT.push(q.t85, q.t85); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aR', new T.Float32BufferAttribute(aR, 1)); g.setAttribute('aT', new T.Float32BufferAttribute(aT, 1));
  const lm = new T.ShaderMaterial({
    uniforms: { uT: { value: 0 } },
    vertexShader: 'attribute float aR,aT;varying float vR,vT;void main(){vR=aR;vT=aT;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uT;varying float vR,vT;void main(){if(vR>uT||vR>vT)discard;float k=smoothstep(vT-45.,vT,vR);vec3 c=mix(vec3(.36,.74,.72),vec3(1.5,.62,.3),k*k);gl_FragColor=vec4(c,1.);}'
  });
  const lines = new T.LineSegments(g, lm); lines.frustumCulled = false; raceG.add(lines);
  const dc = document.createElement('canvas'); dc.width = dc.height = 64; const d2 = dc.getContext('2d'); const gr = d2.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); d2.fillStyle = gr; d2.fillRect(0, 0, 64, 64);
  const hp = new Float32Array(n * 3), hc = new Float32Array(n * 3), hg = new T.BufferGeometry();
  hg.setAttribute('position', new T.BufferAttribute(hp, 3)); hg.setAttribute('color', new T.BufferAttribute(hc, 3));
  const heads = new T.Points(hg, new T.PointsMaterial({ size: .17, map: new T.CanvasTexture(dc), vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending, sizeAttenuation: true }));
  heads.frustumCulled = false; raceG.add(heads);
  const plane = new T.Mesh(new T.BoxGeometry(RW + .4, .012, RD + .4), new T.MeshBasicMaterial({ color: C.teal, transparent: true, opacity: .09, depthWrite: false }));
  plane.position.y = ry(85); raceG.add(plane);
  const wall = new T.Mesh(new T.BoxGeometry(.012, RHt + .2, RD + .4), new T.MeshBasicMaterial({ color: C.paper, transparent: true, opacity: .055, depthWrite: false }));
  wall.position.set(rx(140), (RHt + .2) / 2, 0); raceG.add(wall);
  const fr = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(RW, .001, RD)), new T.LineBasicMaterial({ color: 0x3d4b57 })); fr.position.y = .01; raceG.add(fr);
  const base = new T.Mesh(new T.BoxGeometry(RW + .6, .06, RD + .6), M.dark); base.position.y = -.025; base.receiveShadow = true; raceG.add(base);
  return { n, upd(t) {
    lm.uniforms.uT.value = t; let done = 0;
    for (let i = 0; i < n; i++) {
      const q = P[i], tt = Math.min(t, q.t85), k = Math.min(59, Math.floor(tt / 5)), f = tt / 5 - k, sw = t >= q.t85;
      hp[i * 3] = rx(tt); hp[i * 3 + 1] = ry(lerp(q.u[k], q.u[k + 1], f)); hp[i * 3 + 2] = rz(i);
      if (sw) { done++; const pop = 1 + 2.5 * Math.exp(-(t - q.t85) * .12); hc[i * 3] = 2.6 * pop; hc[i * 3 + 1] = 1.0 * pop; hc[i * 3 + 2] = .42 * pop; } else { hc[i * 3] = .8; hc[i * 3 + 1] = 1.25; hc[i * 3 + 2] = 1.2; }
    }
    hg.attributes.position.needsUpdate = true; hg.attributes.color.needsUpdate = true; this.done = done;
  } };
})();
const raceLab = lab('', 'o', new T.Vector3(X.R, RHt + 1.54, -RD / 2), p => win(p, 11, 11, .3));
{
  const v = p => win(p, 11, 11, .3);
  lab('85% LF success', 'te', new T.Vector3(X.R + RW / 2 - .4, ry(85) + .38, RD / 2 - .65), v);
  lab('round 0', '', new T.Vector3(X.R + rx(0), -.03, RD / 2 + .55), v); lab('round 300', '', new T.Vector3(X.R + rx(300), -.03, RD / 2 + .55), v);
  lab('fixed round 140', '', new T.Vector3(X.R + rx(140), -.03, RD / 2 + .55), v);
}

/* ------------------------------------------------------------------ policy network lattice */
const netG = new T.Group(); netG.position.set(X.N, 0, 0); scene.add(netG);
const net = (function () {
  const LAY = 3, G = 8, n = LAY * G * G, sp = .34, pos = [];
  const im = new T.InstancedMesh(new T.SphereGeometry(.075, 20, 14), new T.MeshBasicMaterial(), n); im.frustumCulled = false; netG.add(im);
  im.instanceColor = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
  const d = new T.Object3D(), ph = [], rank = [];
  for (let l = 0; l < LAY; l++) for (let i = 0; i < G; i++) for (let j = 0; j < G; j++) {
    const v = new T.Vector3((l - 1) * 2.1, 1.65 + (i - 3.5) * sp, (j - 3.5) * sp); pos.push(v); d.position.copy(v); d.updateMatrix(); im.setMatrixAt(pos.length - 1, d.matrix);
    ph.push(Math.random() * TAU); rank.push(Math.random());
  }
  const lp = []; let sd = 7; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  for (let l = 0; l < LAY - 1; l++) for (let a = 0; a < G * G; a++) for (let k = 0; k < 3; k++) { const b = Math.floor(rnd() * G * G), A = pos[l * 64 + a], B = pos[(l + 1) * 64 + b]; lp.push(A.x, A.y, A.z, B.x, B.y, B.z); }
  const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3));
  netG.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x35c2b3, transparent: true, opacity: .1, blending: T.AdditiveBlending, depthWrite: false })));
  const col = im.instanceColor.array;
  return function (t, frac) {
    for (let i = 0; i < n; i++) {
      const stuck = rank[i] < frac, pu = .5 + .5 * Math.sin(t * (1.2 + rank[i] * 1.6) + ph[i]);
      if (stuck) { col[i * 3] = 1.35; col[i * 3 + 1] = .44; col[i * 3 + 2] = .16; }
      else { const k = .22 + 1.25 * pu * pu; col[i * 3] = .21 * k; col[i * 3 + 1] = .76 * k; col[i * 3 + 2] = .7 * k; }
    }
    im.instanceColor.needsUpdate = true;
  };
})();
const netLabA = lab('<b>≈ 35% stuck</b>swing-up, after long LF training', 'o', new T.Vector3(X.N, 3.45, 0), () => 0);
const netLabB = lab('<b>2–3% stuck</b>stamping', 'te', new T.Vector3(X.N, 3.45, 0), () => 0);

/* ------------------------------------------------------------------ post-processing */
const post = (function () {
  const VS = 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const mk = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
  const fsS = new T.Scene(), fsC = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; fsS.add(quad);
  const mBright = mk('uniform sampler2D t;uniform vec2 px;varying vec2 vUv;void main(){vec3 s=(texture2D(t,vUv+px*vec2(-.5,-.5)).rgb+texture2D(t,vUv+px*vec2(.5,-.5)).rgb+texture2D(t,vUv+px*vec2(-.5,.5)).rgb+texture2D(t,vUv+px*vec2(.5,.5)).rgb)*.25;float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(max(s,0.)*smoothstep(.9,1.8,l),1.);}', { t: { value: null }, px: { value: new T.Vector2() } });
  const mBlur = mk('uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.227027;c+=(texture2D(t,vUv+d*1.3846).rgb+texture2D(t,vUv-d*1.3846).rgb)*.316216;c+=(texture2D(t,vUv+d*3.2308).rgb+texture2D(t,vUv-d*3.2308).rgb)*.070270;gl_FragColor=vec4(c,1.);}', { t: { value: null }, d: { value: new T.Vector2() } });
  const mCopy = mk('uniform sampler2D t;varying vec2 vUv;void main(){gl_FragColor=texture2D(t,vUv);}', { t: { value: null } });
  const mFinal = mk([
    'uniform sampler2D tS,tA,tB,tC,tD;uniform float uT,uBloom,uCA,uFade;varying vec2 vUv;',
    'vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}',
    'void main(){vec2 d=vUv-.5;float r2=dot(d,d);vec2 o=d*(r2*uCA+uCA*.08);',
    'vec3 c=vec3(texture2D(tS,vUv+o).r,texture2D(tS,vUv).g,texture2D(tS,vUv-o).b);',
    'vec3 b=texture2D(tA,vUv).rgb*.55+texture2D(tB,vUv).rgb*.75+texture2D(tC,vUv).rgb*.95;',
    'c+=b*uBloom+texture2D(tD,vUv).rgb*vec3(.5,.85,1.)*uBloom*1.1;c=aces(c*1.08);c=pow(c,vec3(1./2.2));',
    'float n=fract(sin(dot(gl_FragCoord.xy+fract(uT)*91.7,vec2(12.9898,78.233)))*43758.5453);',
    'c+=(n-.5)*.013;c*=1.-r2*.62;gl_FragColor=vec4(c*uFade,1.);}'
  ].join('\n'), { tS: { value: null }, tA: { value: null }, tB: { value: null }, tC: { value: null }, tD: { value: null }, uT: { value: 0 }, uBloom: { value: .42 }, uCA: { value: .003 }, uFade: { value: 1 } });
  let rtS, r1a, r1b, r2a, r2b, r3a, r3b, rSa, rSb;
  const mkrt = (w, h, ms) => new T.WebGLRenderTarget(Math.max(2, w | 0), Math.max(2, h | 0), { type: T.HalfFloatType, samples: ms || 0, depthBuffer: !!ms, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
  const pass = (m, tgt) => { quad.material = m; renderer.setRenderTarget(tgt); renderer.render(fsS, fsC); };
  const blur = (a, b) => { mBlur.uniforms.t.value = a.texture; mBlur.uniforms.d.value.set(1 / a.width, 0); pass(mBlur, b); mBlur.uniforms.t.value = b.texture; mBlur.uniforms.d.value.set(0, 1 / a.height); pass(mBlur, a); };
  return {
    f: mFinal.uniforms, bloom: Q < 2,
    size(w, h) {
      [rtS, r1a, r1b, r2a, r2b, r3a, r3b, rSa, rSb].forEach(r => r && r.dispose());
      rtS = mkrt(w, h, Q > 1 ? 0 : 4); if (Q > 1) { rtS.dispose(); rtS = new T.WebGLRenderTarget(w | 0, h | 0, { type: T.HalfFloatType }); }
      rSa = mkrt(w / 4, h / 4); rSb = mkrt(w / 4, h / 4); r1a = mkrt(w / 2, h / 2); r1b = mkrt(w / 2, h / 2); r2a = mkrt(w / 4, h / 4); r2b = mkrt(w / 4, h / 4); r3a = mkrt(w / 8, h / 8); r3b = mkrt(w / 8, h / 8);
    },
    render() {
      renderer.shadowMap.needsUpdate = Q < 2;
      if (Q < 1) mirror.render(floor, [shaft]);
      renderer.setRenderTarget(rtS); renderer.render(scene, camera);
      if (this.bloom) {
        mBright.uniforms.t.value = rtS.texture; mBright.uniforms.px.value.set(1 / rtS.width, 1 / rtS.height); pass(mBright, r1a); blur(r1a, r1b);
        mCopy.uniforms.t.value = r1a.texture; pass(mCopy, r2a); blur(r2a, r2b);
        mCopy.uniforms.t.value = r2a.texture; pass(mCopy, r3a); blur(r3a, r3b); blur(r3a, r3b);
        mBlur.uniforms.t.value = r2a.texture; mBlur.uniforms.d.value.set(2.5 / rSa.width, 0); pass(mBlur, rSa);
        mBlur.uniforms.t.value = rSa.texture; mBlur.uniforms.d.value.set(6 / rSa.width, 0); pass(mBlur, rSb);
        mBlur.uniforms.t.value = rSb.texture; mBlur.uniforms.d.value.set(13 / rSa.width, 0); pass(mBlur, rSa);
      }
      mFinal.uniforms.tS.value = rtS.texture; mFinal.uniforms.tA.value = r1a.texture; mFinal.uniforms.tB.value = r2a.texture; mFinal.uniforms.tC.value = r3a.texture; mFinal.uniforms.tD.value = rSa.texture; mFinal.uniforms.uBloom.value = this.bloom ? .42 : 0;
      pass(mFinal, null);
    }
  };
})();

/* ------------------------------------------------------------------ DOM: panels, videos, HUD */
function splitWords(h) {
  const out = [];
  const walk = node => {
    Array.from(node.childNodes).forEach(ch => {
      if (ch.nodeType === 3) {
        const frag = document.createDocumentFragment();
        ch.textContent.split(/(\s+)/).forEach(tok => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w'; const i = document.createElement('span'); i.className = 'wi'; i.textContent = tok; w.appendChild(i); frag.appendChild(w); out.push(i);
        });
        node.replaceChild(frag, ch);
      } else if (ch.nodeType === 1 && ch.tagName !== 'BR') walk(ch);
    });
  };
  walk(h); return out;
}
const mobileCopy = {
  0:'Swing-up success after 250 high-fidelity (HF) rounds. Across 21 seeds, a little low-fidelity (LF) training helps. Too much hurts.',
  1:'Left to right: rigid LF joint, stiff HF spring, soft HF spring. All three use the same hand-written LF controller. Watch the right arm fall.',
  2:'From left to right: arm, torsion spring, motor. The LF model omits the spring. Mean twist in HF rises from 7° with a stiff spring to 65° with a soft one.',
  3:'Try a soft spring, then a stiff one. This live model uses a hand-written controller designed for the rigid arm.',
  4:'Left to right: HF only (17.4%), switch at round 100 (46.4%) or 800 (11.8%). With 250 HF rounds each, round 100 wins in all 21 paired seeds.',
  6:'LF uses springs. HF simulates the rubber with finite elements. A press takes 0.3 vs. 342 seconds. Switch at round 180 or 1,000 and print scores barely change: 92.4 vs. 92.8 out of 100.',
  7:'The cross blocks show how an LF critic update changes HF predictions. Scroll to compare a stiff spring (A = 0.98) with a soft one (A = 0.11).',
  9:'24 swing-up settings. From left to right, alignment A increases. Height shows lost HF success in points. Rank correlation: −0.88.',
  10:'Skill gain peaks at 50% LF success. On the downslope it meets the cost of habits and lost plasticity near 85%. Below: HF points gained per extra LF round.',
  11:'84 policies reach 85% LF success at rounds 65–295. Switch at 85% or by round 200. Below: HF success on eight held-out seeds.',
  13:'Earlier, policy-specific switches solved 16 of 18 runs versus 9 at round 200. They saved 13–76% in compute time across four settings.'
};
for(const panel of $$('.panel')){
 const i=Number(panel.dataset.s.split('-')[0]),lead=panel.querySelector('.lede')
 if(!lead||!mobileCopy[i])continue
 const compact=document.createElement('p');compact.className='lede mobile-summary'
 compact.textContent=mobileCopy[i]
 lead.after(compact)
}
const panels = $$('.panel').map(el => {
  const r = el.dataset.s.split('-').map(Number);
  const kids = Array.from(el.children).map(k => ({ el: k, words: /^H[12]$/.test(k.tagName) ? splitWords(k) : null }));
  return { el, a: r[0], b: r[1], kids, on: false };
});
const vids = $$('.vid').map(el => ({ el, v: el.querySelector('video'), s: +el.dataset.s, on: false, play: false }));
$$('#tabs button').forEach((b, i, all) => {
  const v = $('#vR video');
  b.addEventListener('click', () => { all.forEach(x => x.classList.toggle('on', x === b)); v.src = b.dataset.src; v.play().catch(() => {}); });
  if (i === 0) v.addEventListener('ended', () => { const cur = all.findIndex(x => x.classList.contains('on')); all[(cur + 1) % all.length].click(); });
});
const rail = $('#rail'); CH.forEach((_, i) => { const t = document.createElement('i'); t.title = CH[i]; t.addEventListener('click', () => goTo(CH0[i])); rail.appendChild(t); });
const wipe = $('#wipe'), wipeN = wipe.querySelector('b'), wipeT = wipe.querySelector('span'); let wipeCh = -1;
const railT = Array.from(rail.children), chapN = $('#chapN'), chapT = $('#chapT'), bar = $('#bar'), hint = $('#scrollhint'), keysEl = $('#keys');
let curCh = -1;

/* stiffness slider */
const ksl = $('#kslider'), kval = $('#kval'), twval = $('#twval'), okval = $('#okval');
const kOf = v => 1.5 * Math.pow(16 / 1.5, v / 1000);
let kUser = 2;
ksl.addEventListener('input', () => { kUser = kOf(+ksl.value); kval.textContent = kUser < 10 ? kUser.toFixed(1) : kUser.toFixed(0); });

/* evidence drawer */
const EV = [['Q01', 'Is the effect real, or just seed noise?'], ['Q02', 'LF training also costs compute. Is the comparison fair?'], ['Q03', "Why doesn't stamping suffer from a late switch?"], ['Q04', 'What exactly does Indicator A measure?'], ['Q05', 'Is A just a proxy for spring stiffness?'], ['Q06', 'Why measure A at round 25? Does it change later?'], ['Q07', 'Why switch at 85%, not at 50% or 100%?'], ['Q08', 'Would 80% or 90% work just as well?'], ['Q09', 'Is Indicator B just "switch earlier"?'], ['Q10', 'Why does extra LF training hurt?'], ['Q12', 'What is the critic surge on the poster?'], ['Q13', 'Does this hold beyond swing-up?'], ['Q14', 'How would I use this on my own task?'], ['S1', 'Theory and measurement, side by side'], ['S2', 'Why a soft spring gives low A'], ['S3', 'Skill, habits and plasticity, measured'], ['S4', 'Each policy has its own best switch round']];
const drawer = $('#drawer'), zoom = $('#zoom'), zimg = zoom.querySelector('img'); let zi = -1;
EV.forEach((e, i) => {
  const a = document.createElement('a'); a.style.transitionDelay = (i * 28) + 'ms';
  a.innerHTML = '<img loading="lazy" src="cards/' + e[0].toLowerCase() + '.png" alt=""><span><b>' + e[0] + '</b>' + e[1] + '</span>';
  a.addEventListener('click', () => showZoom(i)); $('#grid').appendChild(a);
});
function showZoom(i) { zi = (i + EV.length) % EV.length; zimg.src = 'cards/' + EV[zi][0].toLowerCase() + '.png'; zoom.classList.add('on'); }
zoom.addEventListener('click', () => zoom.classList.remove('on'));
const drawerOpen = () => drawer.classList.contains('on');

/* ------------------------------------------------------------------ scroll engine */
let jump=null;let S = 1, p = 0, pT = 0, tw = null, lastScroll = 0, aim = 0;
function layout() {
  W = window.innerWidth; H = window.innerHeight; S = Math.round(H * 1.1);
  $('#track').style.height = (S * (NS - 1) + H) + 'px';
  renderer.setPixelRatio(PR); renderer.setSize(W, H, false); post.size(W * PR, H * PR); mirror.rt.setSize(Math.max(2, W * PR * .7 | 0), Math.max(2, H * PR * .7 | 0));
  floorU.uRefl.value = Q < 1 ? .7 : 0; renderer.shadowMap.enabled = Q < 2; post.bloom = Q < 2;
  camera.aspect = W / H; frameStops(W / H, W <= 900); dust.uniforms.uPx.value = PR * H / 900;
}
function goTo(stop, dur) {
  stop = clamp(stop, 0, NS - 1); aim = stop; const y0 = window.scrollY, y1 = stop * S, d = Math.abs(y1 - y0) / S;
  if(d>1.2){
  jump={to:stop,t:clock,hit:false};tw=null;return
 }
 tw = { y0, y1, t0: clock, dur: dur || (755 + 270 * Math.min(d, 3)) };
}
window.addEventListener('scroll', () => { lastScroll = clock; }, { passive: true });
['wheel', 'touchstart', 'mousedown'].forEach(ev => window.addEventListener(ev, e => { if (ev === 'mousedown' && e.target.closest('.int,#rail,#drawer,#zoom')) return; tw = null; }, { passive: true }));
window.addEventListener('resize',()=>{layout();scrollTo(0,p*S);tw=null;});
 window.addEventListener('wheel',e=>{if(drawerOpen()||document.querySelector('dialog[open]'))return;lastScroll=clock},{passive:true});
window.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (zoom.classList.contains('on')) {
    if (k === 'Escape' || k === 'q' || k === 'Q') zoom.classList.remove('on'); else if (k === 'ArrowRight' || k === ' ') showZoom(zi + 1); else if (k === 'ArrowLeft') showZoom(zi - 1);
    e.preventDefault(); return;
  }
  if (k === 'q' || k === 'Q') { drawer.classList.toggle('on'); e.preventDefault(); return; }
  if (drawerOpen()) { if (k === 'Escape') drawer.classList.remove('on'); return; }
  if(k.toLowerCase()==='l'){e.preventDefault();if(!e.repeat)setLevel((Q+1)%4,true);return}
  if (e.target === ksl && (k === 'ArrowLeft' || k === 'ArrowRight')) return;
  const cur = tw ? aim : Math.round(pT);
  if (k === ' ' || k === 'ArrowDown' || k === 'PageDown' || k === 'ArrowRight' || k === 'Enter') { goTo(cur + 1); e.preventDefault(); }
  else if (k === 'ArrowUp' || k === 'PageUp' || k === 'ArrowLeft' || k === 'Backspace') { goTo(cur - 1); e.preventDefault(); }
  else if (k === 'Home') { goTo(0); e.preventDefault(); } else if (k === 'End') { goTo(NS - 1); e.preventDefault(); }
  else if (k >= '0' && k <= '8') goTo(CH0[+k]);
  else if (k === 'f' || k === 'F') { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); }
});
let mx = 0, my = 0, mxs = 0, mys = 0;
window.addEventListener('pointermove', e => { mx = e.clientX / W * 2 - 1; my = e.clientY / H * 2 - 1; }, { passive: true });

/* ------------------------------------------------------------------ frame */
const yAxis = new T.Vector3(0, 1, 0);
const vA = new T.Vector3(), vB = new T.Vector3(), vP = new T.Vector3(), vT = new T.Vector3(), v3 = new T.Vector3();
let cine = 0, cineT = 0;
const RSTOP = (vids.find(v => v.el.id === 'vR') || { s: -9 }).s;
let tPrev = performance.now(), time = 0, intro = -1, frames = 0, shS = 0, raceT = 0, netT = 0, hillT = 0, simAcc = 0, rigSide = 0;
let clock = 0;
const qualityNames=['full','balanced','fast','fastest']
let locked=!!QFORCE,waitUntil=0,lastNote,msTotal=0,count=0
const samples=new Float32Array(60)
function setLevel(q,manual=false){
 if(manual)locked=true
 const old=Q
 Q=q;PR=ratioFor(Q)
 layout()
 if((Q>=2)!==(old>=2))scene.traverse(o=>{if(o.material)o.material.needsUpdate=true})
 count=msTotal=0;waitUntil=performance.now()+2000
 const badge=$('#quality')
 badge.textContent='Quality: '+qualityNames[Q]+(manual?'':' · auto')
 badge.classList.add('on')
 clearTimeout(lastNote);lastNote=setTimeout(()=>badge.classList.remove('on'),1900)
}
function slowHint(){
 count=msTotal=0;waitUntil=performance.now()+45000
 const badge=$('#quality')
 badge.textContent=(matchMedia('(pointer: coarse)').matches?'Slow on this device? Tap here for lighter quality':'Slow on this device? Press L for lighter quality')
 badge.classList.add('on')
 clearTimeout(lastNote);lastNote=setTimeout(()=>badge.classList.remove('on'),6500)
}
$('#quality').addEventListener('click',()=>setLevel((Q+1)%4,true))
let stalled=0
function loop(t){
 const ms=t-tPrev;tPrev=t
 if(!locked && software && frames>1 && location.hash!=='#tour' && !document.hidden && !drawerOpen() && !document.querySelector('#screen[open]') && p<.05 && !tw && !jump){
  stalled=ms>125 ? stalled+1 : 0
  if(stalled>=6){location.hash='slow';location.reload();return}
 }
 if(!locked && intro>=0 && clock>intro+600 && t>waitUntil && !document.hidden && !document.querySelector('#screen[open]') && !drawerOpen() && ms>0 && ms<1000){
  const i=count%60
  if(count>=60)msTotal-=samples[i]
  samples[i]=ms;msTotal+=samples[i];count++
  if(count>=60){
   if(Q<3 && msTotal/60>28){ if(software)setLevel(Q+1); else slowHint() }
   else if(Q===3 && software && msTotal/60>1000/15 && p<.05 && !tw && !jump && location.hash!=='#tour'){
    location.hash='slow';location.reload();return
   }
  }
 }
 requestAnimationFrame(loop)
 frame(Math.min(.05,Math.max(0,ms)*.001))
}

// The angular scale belongs to the shaft, so the camera and the mechanism share one projection.
const scaleG=new T.Group();scene.add(scaleG)
const dialInk=new T.LineBasicMaterial({color:0x73c6ca,transparent:true,opacity:.38,depthWrite:false})
const dialCopper=new T.LineBasicMaterial({color:0xff7537,transparent:true,depthWrite:false})
const dialFine=new T.LineBasicMaterial({color:0x90cbdf,transparent:true,depthWrite:false})
function scaleLines(pts,m){
 const path=new T.BufferGeometry().setFromPoints(pts)
 const l=new T.LineSegments(path,m);scaleG.add(l)
}
const tickP=[],tickQ=[],ticks=[]
const angle=(n,r)=>new T.Vector3(r*Math.sin(n),-r*Math.cos(n),0)
for(let i=0;i<180;i++){
 let a=i/180*TAU
 ticks.push(angle(a,1.83),angle(a+TAU/180,1.83))
 if(i%3===0)ticks.push(angle(a,1.56),angle(a+.014,1.56))
 if(i%15===0)tickQ.push(angle(a,1.69),angle(a,1.87))
 else tickP.push(angle(a,i%5===0?1.71:1.76),angle(a,1.8))
}
scaleLines(ticks,dialFine);scaleLines(tickP,dialInk);scaleLines(tickQ,dialCopper)
const tipM=new T.MeshBasicMaterial({color:new T.Color(0xff7737).multiplyScalar(2),transparent:true})
const tDot=new T.Mesh(new T.SphereGeometry(.027,12,12),tipM)
scaleG.add(tDot)
function dial(p){
 const weight=1-ss(.05,.52,p)+ss(13.55,13.98,p)+win(p,3,3,.4)
 scaleG.visible=weight>.008
 if(!scaleG.visible)return
 scaleG.position.set(p>12?X.E:p>2?RX[2]:0,PH,-.21)
 dialCopper.opacity=.8*weight;dialInk.opacity=.5*weight;dialFine.opacity=.17*weight;tipM.opacity=weight
 tDot.position.copy(angle(p>2&&p<4?sim.s[1].b:sim.r.th,1.83))
}

function frame(dt) {
  if(document.querySelector('#screen[open]')||drawerOpen())return;
  clock += dt * 1000; const now = clock; time += dt; frames++;
  // adaptive quality


  // scroll
  if(jump){
    let k=clamp((now-jump.t)/790),f=Math.sin(Math.PI*k)**2
    if(!jump.hit&&k>=.5){p=pT=jump.to;scrollTo(0,p*S);jump.hit=true}
    const v=$('#stage');v.style.transform='scale('+(1+.065*f)+')';v.style.filter='blur('+(f*7)+'px)';v.style.opacity=1-f
    if(k>=1){jump=null;v.style.filter=v.style.transform=v.style.opacity=''}
  }
  if (tw) { const k = clamp((now - tw.t0) / tw.dur); window.scrollTo(0, lerp(tw.y0, tw.y1, s5(k))); if (k >= 1) tw = null; }
  pT = window.scrollY / S;
  if (!tw && !drawerOpen() && now - lastScroll > 880 && Math.abs(pT - Math.round(pT)) > .041 && intro >= 0) goTo(Math.round(pT), 635);
  p += (pT - p) * (1 - Math.exp(-dt * 8.7)); if (Math.abs(pT - p) < 1e-4) p = pT;
  const i0 = clamp(Math.floor(p), 0, NS - 2), fr = clamp(p - i0), e = s5(fr), A = STOPS[i0], B = STOPS[i0 + 1], arc = Math.sin(Math.PI * e);

  // camera
  vA.fromArray(A.c); vB.fromArray(B.c); const dist = vA.distanceTo(vB), far = clamp(dist / 16);
  vP.lerpVectors(vA, vB, e); vA.fromArray(A.t); vB.fromArray(B.t); vT.lerpVectors(vA, vB, e);
  vP.y += arc * Math.min(dist * .05, 2.4); vP.z += arc * far * 6.5;
  mxs += (mx - mxs) * (1 - Math.exp(-dt * 3)); mys += (my - mys) * (1 - Math.exp(-dt * 3));
  vP.x += Math.sin(time * .21) * .16 + mxs * .32; vP.y += Math.sin(time * .29) * .07 - mys * .16;
  camera.position.copy(vP); camera.up.set(Math.sin(-arc * far * .07 * Math.sign(B.c[0] - A.c[0])), 1, 0).normalize(); camera.lookAt(vT);
  camera.fov = lerp(A.fov, B.fov, e) + arc * far * 8; camera.updateProjectionMatrix();
  const screenL=lerp(Math.sign(A.sh),Math.sign(B.sh),e),veil=$('#vig')
  veil.style.opacity=String(Math.abs(screenL));veil.style.transform=screenL<0?'scaleX(-1)':'none'

  shS = lerp(A.sh, B.sh, e) * (W <= 900 ? 0 : 1);
  camera.projectionMatrix.elements[8] = -shS; camera.projectionMatrix.elements[9] = W <= 900 ? -.47 * (A.dir || B.dir ? 1 : 0) : 0; camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  key.position.set(vT.x + 4.5, 13, 8); key.target.position.set(vT.x, 1, 0); rim.position.set(vT.x - 8, 2.2, -7); rim.target.position.set(vT.x, 1.5, 0); warm.position.set(vT.x + 4.5, 2.4, 2.5);
  floor.position.x = Math.round(vT.x / 2) * 2; floor.updateMatrixWorld(); floorU.uCtr.value.set(vT.x, 0, time);
  shaft.position.set(vT.x, .02, 0); v3.set(key.position.x - vT.x, key.position.y, key.position.z).normalize(); shaft.quaternion.setFromUnitVectors(yAxis, v3); shaft.scale.set(1, 15.9, 1); dust.uniforms.uCam.value.copy(vP); dust.uniforms.uT.value = time;
  post.f.uT.value = time; post.f.uCA.value = .0005 + arc * far * .016;

  // ---- rigs
  const rigsOn = p < 4.7 || p > 13.3; rigsRoot.visible = rigsOn;
  const side = p > 9 ? 1 : 0; if (side !== rigSide) { rigSide = side; rigs.forEach(r => r.reprime()); }
  rigsRoot.position.x = side ? X.E : 0;
  if (rigsOn) {
    const live = p > 2.45 && p < 3.6; simLive = live; sim.s[1].k += ((live ? kUser : 2) - sim.s[1].k) * (1 - Math.exp(-dt * 8));
    if (!live && Math.abs(kUser - 2) > .01 && (p < 2.2 || p > 3.8)) { kUser = 2; ksl.value = 122; kval.textContent = '2.0'; }
    simAcc += dt * lerp(.85, .04, explode); let n = 0; while (simAcc > DT && n < 60) { simStep(); simAcc -= DT; n++; } if (n === 60) simAcc = 0;
    explode = ss(1.5, 1.95, p) * (1 - ss(2.08, 2.5, p));
    const up = [side ? 1 : 1 - ss(1.3, 1.75, p), side ? 0 : ss(.3, .8, p) * (1 - ss(1.3, 1.75, p)), side ? 0 : ss(.4, .9, p) * (1 - ss(3.55, 4.1, p))];
    rigs.forEach((r, i) => {
      r.g.visible = up[i] > .002; r.trail.visible=r.g.visible && explode<.97; r.trail.material.opacity=1-explode; r.g.position.y = -(1 - eo(up[i])) * 4.4;
      if (i === 0) r.set(sim.r.th, sim.r.th, 0); else r.set(sim.s[i - 1].a, sim.s[i - 1].b, i === 2 ? explode : 0);
      if (r.g.visible) { r.g.updateMatrixWorld(true); r.track(); }
    });
    if (live && frames % 6 === 0) { const S2 = sim.s[1]; twval.textContent = Math.round(Math.abs(S2.a - S2.b) * 57.3) + '°'; const ok = S2.up > .8; okval.textContent = ok ? 'balances' : 'falls'; okval.className = ok ? 'te' : 'o'; }
  } else rigs.forEach(r => { r.trail.visible = false; });

  // ---- bars
  barsG.visible = p > 3.2 && p < 5.7;
  if (barsG.visible) {
    const q = ss(3.45, 4.0, p), out = ss(4.2, 4.7, p);
    barMeshes.forEach((m, i) => { m.scale.y = Math.max(.001, BARS[i][0] * BS * eo(clamp(q * 1.5 - i * .25)) * (1 - out)); });
    barsG.position.y = -out * .2; refLine.visible = q > .9 && out < .1;
  }
  // ---- kernel
  kerG.visible = p > 6.2 && p < 8.8;
  if (kerG.visible) { ker(ss(6.4, 7.0, p) * (1 - ss(8.3, 8.75, p)), ss(7.2, 7.85, p)); kerG.rotation.y = Math.sin(time * .17) * .05; }
  // ---- 24 settings
  scG.visible = p > 8.25 && p < 9.75;
  if (scG.visible) scat(ss(8.45, 9.0, p) * (1 - ss(9.3, 9.7, p)));
  // ---- hill
  hillG.visible = p > 9.25 && p < 10.75;
  if (hillG.visible) { if (Math.abs(p - 10) > .45) hillT = 0; else hillT += dt; hill.upd(ss(9.45, 9.95, p) * (1 - ss(10.3, 10.7, p)), hillT); }
  // ---- race
  raceG.visible = p > 10.25 && p < 11.75;
  if (raceG.visible) {
    if (Math.abs(p - 11) > .5) raceT = 0; else raceT += dt;
    const cyc = raceT % 12, t = cyc < 6.8 ? 300 * (cyc / 6.8) : 300; race.upd(t);
    raceG.scale.y = Math.max(.001, eo(ss(10.4, 10.85, p)) * (1 - ss(11.3, 11.7, p)));
    if (frames % 4 === 0) raceLab.el.innerHTML = '<b>' + race.done + ' of ' + race.n + ' at 85%</b>LF round ' + String(Math.round(t)).padStart(3, '0');
  }
  // ---- network
  netG.visible = p > 11.25 && p < 12.75;
  let nA = 0, nB = 0;
  if (netG.visible) {
    if (Math.abs(p - 12) > .5) netT = 0; else netT += dt;
    const cyc = netT % 13, inA = cyc < 8.5, frac = inA ? .35 * ss(.8, 4.5, cyc) : .025;
    net(time, frac); netG.rotation.y = Math.sin(time * .2) * .14;
    const v = win(p, 12, 12, .3); nA = v * (inA ? ss(1.2, 2.2, cyc) * (1 - ss(8, 8.5, cyc)) : 0); nB = v * (inA ? 0 : ss(8.6, 9.3, cyc) * (1 - ss(12.4, 13, cyc)));
    const sc = eo(ss(11.4, 11.9, p)) * (1 - ss(12.3, 12.7, p)); netG.scale.setScalar(Math.max(.001, sc));
  }

  dial(p);post.render();

  // ---- labels
  for (let i = 0; i < labs.length; i++) {
    const L = labs[i]; let a = L === netLabA ? nA : L === netLabB ? nB : L.vis(p);
    if (a < .01) { if (L.on) { L.el.style.opacity = 0; L.on = false; } continue; }
    const P3 = typeof L.pos === 'function' ? L.pos() : L.pos; v3.copy(P3).project(camera);
    v3.x=clamp(v3.x,-1+(L.el.offsetWidth+24)/W,1-(L.el.offsetWidth+24)/W);
    if(L.el.classList.contains('tag'))v3.x=Math.min(v3.x,1-2*(L.el.offsetWidth+15)/W);
    if (v3.z > 1) a = 0;
    const tagged = L.el.classList.contains('tag');
    L.el.style.transform = 'translate3d(' + ((v3.x * .5 + .5) * W).toFixed(1) + 'px,' + ((-v3.y * .5 + .5) * H).toFixed(1) + 'px,0) translate(' + (tagged ? '0' : '-50%') + ',-50%)';
    L.el.style.opacity = a.toFixed(3); L.on = true;
  }
  // ---- the robot film grows by itself once its page has settled
  const nearR = Math.abs(p - RSTOP) < .12; cineT = nearR ? cineT + dt : 0;
  cine += ((nearR && cineT > 1.1 ? 1 : 0) - cine) * (1 - Math.exp(-dt * 3.2)); if (cine < .001) cine = 0;
  // ---- panels
  const introK = intro < 0 ? 0 : clamp((now - intro) / 1900);
  for (let i = 0; i < panels.length; i++) {
    const P = panels[i]; let inn = ss(P.a - .55, P.a - .11, p); const out = ss(P.b + .14, P.b + .51, p);
    if (P.a === 0) inn = Math.min(inn, introK);
    if (inn * (1 - out) < .002) { if (P.on) { P.el.style.visibility = 'hidden'; P.on = false; } continue; }
    if (!P.on) { P.el.style.visibility = 'visible'; P.on = true; }
    const n = P.kids.length, d = .55 / n, lift = P.a === RSTOP && W > 900 ? cine : 0;
    for (let k = 0; k < n; k++) {
      const K = P.kids[k], t = clamp((inn - k * d) / (1 - (n - 1) * d)), te = eo(t);
      if (K.words) {
        const m = K.words.length;
        for (let j = 0; j < m; j++) K.words[j].style.transform = 'translate3d(0,' + ((1 - eo(clamp((t - j / m * .55) / .45))) * 108).toFixed(1) + '%,0)';
        K.el.style.transform = 'translate3d(0,' + (-out * 34 - lift * H * .05).toFixed(1) + 'px,0)'; K.el.style.opacity = (1 - out).toFixed(3);
      } else {
        const gone = lift && K.el.classList.contains('lede') ? 1 - lift : 1;
        K.el.style.transform = 'translate3d(0,' + ((1 - te) * 44 - out * 34 - lift * H * .05).toFixed(1) + 'px,0)'; K.el.style.opacity = (te * (1 - out) * gone).toFixed(3);
      }
    }
  }
  // ---- videos
  for (let i = 0; i < vids.length; i++) {
    const V = vids[i], inn = ss(V.s - .55, V.s - .06, p), out = ss(V.s + .1, V.s + .56, p), a = inn * (1 - out);
    if (a < .003) { if (V.on) { V.el.style.visibility = 'hidden'; V.on = false; } if (V.play) { V.v.pause(); V.play = false; } continue; }
    if (!V.on) { V.el.style.visibility = 'visible'; V.on = true; }
    const k = eo(inn);
    V.el.style.transform = 'translate3d(' + ((1 - k) * 7).toFixed(2) + 'vw,' + ((1 - k) * 5 - out * 6).toFixed(2) + 'vh,0) rotateY(' + ((1 - k) * -26).toFixed(2) + 'deg) rotateX(' + ((1 - k) * 8).toFixed(2) + 'deg) scale(' + (.88 + .12 * k).toFixed(3) + ')';
    V.el.style.opacity = a.toFixed(3);
    if (V.el.id === 'vR') {
      if (W > 900) {
        const ar = V.v.videoWidth ? V.v.videoWidth / V.v.videoHeight : 2.9;
        const h0 = Math.min(H * .42, W * .88 / ar), h1 = Math.min(H * .68, Math.max(H * .42, H * .80 - 100), W * .9 / ar), hh = lerp(h0, h1, s5(clamp(cine)));
        if (Math.abs(hh - (V.hh || 0)) > .4 || ar !== V.ar) { V.ar = ar; V.hh = hh; V.v.style.height = hh.toFixed(1) + 'px'; V.v.style.maxHeight = 'none'; V.v.style.maxWidth = 'none'; V.v.style.width = (hh * ar).toFixed(1) + 'px'; }
      } else if (V.hh) { V.hh = 0; V.v.style.height = V.v.style.maxHeight = V.v.style.maxWidth = V.v.style.width = ''; }
    }
    if (a > .6 && !V.play) { V.play = true; try { V.v.currentTime = 0; } catch (err) {} V.v.play().catch(() => {}); } else if (a < .2 && V.play) { V.v.pause(); V.play = false; }
  }
  // ---- HUD
  const ch = STOPS[clamp(Math.round(p), 0, NS - 1)].ch;
  if (ch !== curCh) { curCh = ch; chapN.textContent = String(ch).padStart(2, '0'); chapT.textContent = CH[ch]; railT.forEach((t, i) => { t.classList.toggle('on', i === ch); t.classList.toggle('done', i < ch); }); }
  const wv = A.ch !== B.ch ? Math.pow(arc, 1.6) * far : 0;
  if (wv > .004) {
    if (wipeCh !== B.ch) { wipeCh = B.ch; wipeN.textContent = String(B.ch).padStart(2, '0'); wipeT.textContent = CH[B.ch]; }
    wipe.style.opacity = wv.toFixed(3); wipe.style.transform = 'translate3d(' + ((.5 - e) * 46).toFixed(2) + 'vw,0,0)';
  } else if (wipe.style.opacity !== '0') wipe.style.opacity = '0';
  bar.style.transform = 'scaleX(' + (p / (NS - 1)).toFixed(4) + ')';
  hint.style.opacity = ((1 - ss(.04, .3, p)) * introK).toFixed(3); keysEl.style.opacity = (.35 + .65 * (1 - ss(.3, .8, p))) * introK;

  if (intro < 0 && frames > 4) boot();
}
let booting = false;
function boot() {
  if (booting) return; booting = true;
  const cnt = $('#cnt'), cur = $('#curtain'); let k = 0;
  const done = (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve());
  const tick = () => { k = Math.min(100, k + 4 + Math.random() * 7); cnt.textContent = String(Math.floor(k)).padStart(2, '0'); cur.style.setProperty('--k', k / 100); if (k < 100) setTimeout(tick, 34); else done.then(() => { cur.classList.add('off'); intro = clock + 250; }); };
  tick();
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
layout(); window.scrollTo(0, 0); rigs.forEach(r => r.set(0, 0, 0)); ker(0, 0);
requestAnimationFrame(loop);
window.__site = { goTo, adv(sec) { for (let i = 0; i < sec * 60; i++) frame(1 / 60); }, get q() { return Q; }, jump(n) { tw = null; window.scrollTo(0, n * S); p = n; }, get p() { return p; }, STOPS };
})();;
(()=>{
if(window.inReader)return
// Damped displacement of a set of phase fronts. One layer, updated on the same display clock.
const canvas=document.createElement('canvas');canvas.id='field';const g=canvas.getContext('2d')
canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;mix-blend-mode:screen;z-index:1'
document.querySelector('#gl').after(canvas)
let w,h,sim=0,ptr=0,px=0,tilt=0,tt=performance.now()
function resize(){
 const a=Math.min(1,1550/innerWidth)
 w=canvas.width=Math.round(innerWidth*a);h=canvas.height=Math.round(innerHeight*a)
}
resize();addEventListener('resize',resize)
addEventListener('pointermove',e=>ptr=e.clientX/innerWidth-.5,{passive:true})
const s=Math.sin,c=Math.cos
function frame(now){
 requestAnimationFrame(frame)
 const dt=Math.min(.048,(now-tt)*.001);tt=now;
 if(document.hidden||document.querySelector('dialog[open],#drawer.on,#zoom.on'))return
 const p=window.__site?.p??0,t=now*.00055
 sim+=(p-sim)*(1-Math.exp(-6*dt));px+=(ptr-px)*(1-Math.exp(-2*dt))
 const pulse=Math.min(1,Math.abs(p-sim)*1.3+Math.sin(Math.PI*sim)**6*.85),energy=.16+.72*pulse
 const q=Math.min(1,Math.abs(sim-Math.round(sim))*2),side=.72+.045*s(t)+px*.07
 g.clearRect(0,0,w,h)
 g.globalCompositeOperation='lighter'
 const cy=h*(.51+.1*s(t+sim))
 const r=w*.44,b=g.createRadialGradient(w*side,cy,2,w*side,cy,r)
 b.addColorStop(0,'rgba(9,128,159,'+(.073+.083*pulse)+')')
 b.addColorStop(.65,'rgba(6,76,118,.034)');b.addColorStop(1,'#0000')
 g.fillStyle=b;g.fillRect(0,0,w,h)
 // The waves occupy the base of the instrument, rising up through transitions.
 const grad=g.createLinearGradient(0,0,w,0)
 grad.addColorStop(0,'#020b1000');grad.addColorStop(.24,'#32637655');grad.addColorStop(.69,'#32dec898');grad.addColorStop(1,'#f8886288')
 g.strokeStyle=grad
 for(let k=0;k<24;k++){
  const f=k/24
  g.lineWidth=k%6===0?1:.65
  g.globalAlpha=energy*(.33+.57*f)
  g.beginPath()
  for(let i=0;i<=115;i++){
   const u=i/115,theta=u*6+f*1.2+sim*.9
   const wave=s(theta-t)*.39+c(theta*1.3+t+f*.8)*.44+s(u*11-t*.7+sim*1.9)*.23
   const lift=(.048+.14*pulse)*(1+.75*s(u*5-.9))
   g.lineTo(w*u,h*(.905+f*.105+wave*lift-.32*pulse* Math.exp(-Math.pow((u-.72)/.48,2))))
  }g.stroke()
 }
 g.globalAlpha=1
}
requestAnimationFrame(frame)
})();

}