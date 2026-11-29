// RANGER FILES — CASE 02 "The Pink Egg Invasion" as a live 3D rice field.
// Golden apple snails crawl through the water and eat the young rice, lay bright pink egg clusters on the stems,
// hatch and multiply. Frogs eat young snails, ducks walk the rows eating snails, farmers pick eggs, spray, drain,
// the monsoon brings snails in through the water gate. Every event and every team choice is acted out here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const DOT_TEX = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();   /* soft round particles */

const R = Math.random, lerp = THREE.MathUtils.lerp;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PLOT = { x0: -5, x1: 5, z0: -4, z1: 4 }, GATE = { x: 5.25, z: 0 }, SP = .32, BIG = 2;   // snails + eggs drawn 2x life size so students can see them
let renderer, scene, camera, controls, root, capEl, clock, raf, ready = null;
let M = {}, IM = {}, W = {}, S0 = null, CTX = { flags: {}, ctl: {} };
let snails = [], eggs = [], frogs = [], ducks = [], hills = [];
let water = .06, waterTo = .06, night = 0, nightTo = 0, rain = 0, rainTo = 0, gold = 0, shot = 'macro', shotUntil = 0, userUntil = 0, autoT = 0;
const MAXS = 700, MAXE = 90;
const C_GOLD = new THREE.Color(0xc9a640), C_DEAD = new THREE.Color(0x6b5a32), C_BLEACH = new THREE.Color(2.2, 2.1, 1.9), C_RAIN = new THREE.Color(0x56606c), C_NIGHT = new THREE.Color(0x152238), tSky = new THREE.Color(), tV = new THREE.Vector3();
const tM = new THREE.Matrix4(), tQ = new THREE.Quaternion(), tS = new THREE.Vector3(), tP = new THREE.Vector3(), tC = new THREE.Color(), tE = new THREE.Euler();

async function load() {
  const gltf = await new GLTFLoader().loadAsync('media/models/paddy.glb');
  gltf.scene.traverse(o => { if (o.isMesh) { o.geometry.computeVertexNormals(); M[o.name] = o.geometry; } });
}
const mat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7, ...o });
function inst(geo, n, material) { const m = new THREE.InstancedMesh(geo, material, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; scene.add(m); return m; }

// ---------------- the field ----------------
function build() {
  scene.background = new THREE.Color(0xa9c7d6); scene.fog = new THREE.Fog(0xa9c7d6, 25, 90);
  W.hemi = new THREE.HemisphereLight(0xe6f2ff, 0x5a5236, 1.2); W.sun = new THREE.DirectionalLight(0xfff0d0, 2.4); W.sun.position.set(-8, 14, 6); scene.add(W.hemi, W.sun);
  // mud + surrounding land
  const g = new THREE.PlaneGeometry(120, 90, 60, 45); g.rotateX(-Math.PI / 2); const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); const far = Math.max(0, Math.hypot(x, z) - 22); p.setY(i, -0.02 + far * far * .006 + (far > 0 ? Math.sin(x * .3) * Math.cos(z * .25) * far * .05 : 0)); }
  g.computeVertexNormals(); W.land = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x6e6a40 })); scene.add(W.land);
  W.mud = new THREE.Mesh(new THREE.PlaneGeometry(10.4, 8.4), new THREE.MeshLambertMaterial({ color: 0x33291e })); W.mud.rotation.x = -Math.PI / 2; W.mud.position.y = -0.01; scene.add(W.mud);
  // shallow water (we see the snails through it)
  W.water = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshStandardMaterial({ color: 0x8fb0a0, transparent: true, opacity: .26, roughness: .05, metalness: .1 })); W.water.rotation.x = -Math.PI / 2; scene.add(W.water);
  // bunds (earth walls) around the plot, with a gap for the water gate
  const bm = new THREE.MeshLambertMaterial({ color: 0x7a6544 });
  const bund = (x, z, w, d) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, .32, d), bm); b.position.set(x, .12, z); scene.add(b); };
  bund(0, -4.3, 11, .6); bund(0, 4.3, 11, .6); bund(-5.3, 0, .6, 8); bund(5.3, -2.4, .6, 3.8); bund(5.3, 2.4, .6, 3.8);
  // canal beside the field + wooden water gate
  W.canal = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 40), new THREE.MeshStandardMaterial({ color: 0x5f6f58, roughness: .1, transparent: true, opacity: .9 })); W.canal.rotation.x = -Math.PI / 2; W.canal.position.set(6.4, -.05, 0); scene.add(W.canal);
  const wood = new THREE.MeshLambertMaterial({ color: 0x5b4630 });
  for (const z of [-.5, .5]) { const post = new THREE.Mesh(new THREE.BoxGeometry(.12, .7, .12), wood); post.position.set(5.3, .25, z); scene.add(post); }
  W.mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, .5, 10, 5), new THREE.MeshBasicMaterial({ color: 0xd9d9d9, wireframe: true })); W.mesh.rotation.y = Math.PI / 2; W.mesh.position.set(5.32, .2, 0); W.mesh.visible = false; scene.add(W.mesh);
  // neighbour's field (left), more fields, palms, a farm house, hills
  const nb = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshLambertMaterial({ color: 0x3a3a26 })); nb.rotation.x = -Math.PI / 2; nb.position.set(-11.2, .02, 0); scene.add(nb);
  bund(-11.2, -4.3, 10.4, .5); bund(-11.2, 4.3, 10.4, .5); bund(-16.5, 0, .5, 8.6);
  for (let i = 0; i < 4; i++) { const f = new THREE.Mesh(new THREE.PlaneGeometry(10, 8), new THREE.MeshLambertMaterial({ color: [0x6c9a41, 0x8aa84a, 0x5f8a3a, 0x9fae55][i] })); f.rotation.x = -Math.PI / 2; f.position.set(-11.2 + (i % 2) * 11, .02, -9.2 - (i >> 1) * 9); scene.add(f); }
  const palm = (x, z, s) => { const gp = new THREE.Group(); const tr = new THREE.Mesh(new THREE.CylinderGeometry(.12, .2, 6, 6), new THREE.MeshLambertMaterial({ color: 0x6b5a44 })); tr.position.y = 3; gp.add(tr);
    for (let k = 0; k < 7; k++) { const lf = new THREE.Mesh(new THREE.ConeGeometry(.35, 3, 4), new THREE.MeshLambertMaterial({ color: 0x3f6b2a })); lf.position.y = 6; lf.rotation.set(1.2, k / 7 * 6.28, 0, 'YXZ'); lf.translateY(1.4); gp.add(lf); }
    gp.position.set(x, 0, z); gp.scale.setScalar(s); scene.add(gp); };
  [[-6, -14], [9, -12], [12, 6], [-20, -6], [14, -3], [-19, 8], [3, -18]].forEach(([x, z]) => palm(x, z, .8 + R() * .4));
  const house = new THREE.Group(); const hb = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 3), new THREE.MeshLambertMaterial({ color: 0x8b6b43 })); hb.position.y = 2.6; house.add(hb);
  const hr = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.8, 4), new THREE.MeshLambertMaterial({ color: 0x6b3a26 })); hr.rotation.y = Math.PI / 4; hr.position.y = 4.7; house.add(hr); house.position.set(9, 0, -9); scene.add(house);
  // rice: hills of blades in rows (each blade instanced)
  const bl = new THREE.PlaneGeometry(.016, 1, 1, 4); bl.translate(0, .5, 0); const bp = bl.attributes.position; for (let i = 0; i < bp.count; i++) { const y = bp.getY(i); bp.setX(i, bp.getX(i) * (1 - y * .8)); bp.setZ(i, y * y * .18); } bl.computeVertexNormals();
  hills = []; for (let x = PLOT.x0 + SP / 2; x < PLOT.x1; x += SP) for (let z = PLOT.z0 + SP / 2; z < PLOT.z1; z += SP) hills.push({ x: x + (R() - .5) * .03, z: z + (R() - .5) * .03, h: 1, rot: R() * 6.28, eat: 0 });
  IM.blade = inst(bl, hills.length * 4, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  const pan = new THREE.SphereGeometry(.011, 5, 4); pan.scale(1, 2.6, 1); IM.panicle = inst(pan, hills.length, new THREE.MeshLambertMaterial({ color: 0xd8b04a }));
  const nbl = []; for (let x = -16.1; x < -6.3; x += .42) for (let z = -3.8; z < 3.8; z += .42) nbl.push([x + (R() - .5) * .05, z + (R() - .5) * .05, R() * 6.28]);
  W.nbRice = new THREE.InstancedMesh(bl, new THREE.MeshLambertMaterial({ color: 0x5d9a2f, side: THREE.DoubleSide }), nbl.length * 4); let ni = 0;
  for (const [x, z, r] of nbl) for (let b = 0; b < 4; b++) { const a = r + b * 1.57; tE.set(.2 * Math.cos(a), a, .2 * Math.sin(a), 'YXZ'); tM.compose(tP.set(x, 0, z), tQ.setFromEuler(tE), tS.set(1, .42, 1)); W.nbRice.setMatrixAt(ni++, tM); }
  scene.add(W.nbRice);
  // snails, eggs, frogs, ducks
  IM.shell = inst(M.shell, MAXS, mat({ roughness: .45 })); IM.sbody = inst(M.snailbody, MAXS, mat({ roughness: .5 }));
  const eg = []; for (let k = 0; k < 38; k++) { const s = new THREE.SphereGeometry(.0034, 6, 5); s.translate((R() - .5) * .022, (R() - .5) * .03, (R() - .5) * .01 + .01); eg.push(s); }
  const egg = mergeGeos(eg); IM.egg = inst(egg, MAXE, new THREE.MeshStandardMaterial({ color: 0xf0829e, roughness: .55, emissive: 0x3a0a14 }));
  IM.frog = inst(M.frog, 16, mat()); IM.duck = inst(M.duck, 30, mat({ roughness: .9 }));
  // people
  W.people = Array.from({ length: 5 }, (_, i) => { const gp = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .75, 4, 8), new THREE.MeshLambertMaterial({ color: [0x2f4f6f, 0x8e3b2f, 0x5a5a5a, 0x2e6b4f, 0x6b4f2e][i] })); b.position.y = .75; gp.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), new THREE.MeshLambertMaterial({ color: 0x8d5a3b })); h.position.y = 1.42; gp.add(h);
    const hat = new THREE.Mesh(new THREE.ConeGeometry(.36, .2, 12), new THREE.MeshLambertMaterial({ color: 0xc9a96a })); hat.position.y = 1.6; gp.add(hat);
    const tank = new THREE.Mesh(new THREE.BoxGeometry(.28, .38, .16), new THREE.MeshLambertMaterial({ color: 0xc0392b })); tank.position.set(-.16, 1, 0); tank.visible = false; gp.add(tank); gp.userData.tank = tank;
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(.2, .15, .25, 10), new THREE.MeshLambertMaterial({ color: 0xa57b45 })); basket.position.set(.2, .6, .2); basket.visible = false; gp.add(basket); gp.userData.basket = basket;
    gp.visible = false; scene.add(gp); return gp; });
  W.mist = particles(1000, 0xeef3e6, .34, .6); W.rain = particles(1800, 0xc8d8e8, .09, .75); W.puff = particles(200, 0xf59ab0, .05, 1);
}
function mergeGeos(list) { // tiny merge (positions + normals) for the egg cluster
  let n = 0; list.forEach(g => n += g.index.count); const pos = [], nor = []; for (const g of list) { const gi = g.toNonIndexed(); pos.push(...gi.attributes.position.array); nor.push(...gi.attributes.normal.array); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return out;
}
function particles(n, color, size, opacity) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(-99), 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT_TEX, alphaTest: .02, color, size, transparent: true, opacity, depthWrite: false })); p.frustumCulled = false; p.userData = { n, v: new Float32Array(n * 3), life: new Float32Array(n), on: 0, src: null }; scene.add(p); return p;
}

// ---------------- agents ----------------
function newSnail(x, z, size = 1, vx = 0, vz = 0) { return { x, z, a: R() * 6.28, size, grow: size < 1, state: 'crawl', t: R() * 3, vx, vz, dead: 0 }; }
function setSnailCount(n, near) {
  const live = snails.filter(s => !s.dead);
  if (live.length < n) {
    for (let i = live.length; i < n && snails.length < MAXS; i++) {
      let x, z, size = 1;
      if (near === 'eggs' && eggs.length) { const e = eggs[R() * eggs.length | 0]; x = e.x + (R() - .5) * .4; z = e.z + (R() - .5) * .4; size = .35; }
      else { x = PLOT.x0 + .2 + R() * 9.6; z = PLOT.z0 + .2 + R() * 7.6; size = .45 + R() * .55; }
      snails.push(newSnail(x, z, size));
    }
  } else if (live.length > n) live.sort(() => R() - .5).slice(0, live.length - n).forEach(s => s.dead = .01);
}
function setEggs(n) {
  while (eggs.length < n) { const h = hills[R() * hills.length | 0]; eggs.push({ x: h.x + (R() - .5) * .05, z: h.z + (R() - .5) * .05, y: .1 + R() * .12, r: R() * 6.28, age: 0 }); }
  while (eggs.length > n) eggs.splice(R() * eggs.length | 0, 1);
}
function setFrogs(n) {
  while (frogs.filter(f => !f.dead).length < n) { const onBund = R() < .6; frogs.push({ x: onBund ? PLOT.x0 + R() * 10 : PLOT.x0 + R() * 10, z: onBund ? (R() < .5 ? -4.05 : 4.05) : PLOT.z0 + R() * 8, y: onBund ? .29 : water, a: R() * 6.28, hop: 0, t: R() * 4, dead: 0 }); }
  const live = frogs.filter(f => !f.dead); if (live.length > n) live.slice(0, live.length - n).forEach(f => f.dead = .01);
}
function setDucks(flocks, poisoned) {
  const want = flocks * 10;
  while (ducks.length < want) ducks.push({ x: -5.6, z: -3 + (ducks.length % 10) * .25, a: 0, row: ducks.length % 10, flock: ducks.length / 10 | 0, t: R(), dead: 0, path: 0 });
  while (ducks.length > want) ducks.pop();
  if (poisoned) ducks.forEach(d => d.dead = d.dead || .01);
}

// ---------------- camera ----------------
const SHOTS = {
  macro: [[-.7, .5, 1.25], [.05, .02, .3]],
  plot: [[-6.5, 3.2, 7.5], [0, 0, 0]],
  field: [[-15, 8, 14], [-4, 0, 0]],
  gate: [[4, 2.2, 3.4], [6.1, 0, -.3]],
  neighbour: [[-6, 3.2, 7.8], [-9.5, .6, -1]],
  rows: [[-1.4, 2.7, 4.8], [-1.8, .35, -1]]
};
function setShot(n, ms = 7000) { shot = n; shotUntil = performance.now() + ms; userUntil = 0; }

// =====================================================================================
async function mount(view) {
  unmount(); if (!ready) ready = load(); await ready;
  root = document.createElement('div'); root.className = 'world3d'; view.appendChild(root);
  renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; root.appendChild(renderer.domElement);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(45, 1, .02, 300); camera.position.set(...SHOTS.plot[0]);
  controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.maxPolarAngle = 1.48; controls.minDistance = .25; controls.maxDistance = 40; controls.target.set(0, 0, 0);
  controls.addEventListener('start', () => { userUntil = performance.now() + 9000; });
  capEl = document.createElement('div'); capEl.className = 'wcap'; root.appendChild(capEl);
  const note = document.createElement('div'); note.className = 'wnote'; note.textContent = 'Snails and eggs shown 2\u00d7 life size'; root.appendChild(note);
  snails = []; eggs = []; frogs = []; ducks = []; build(); clock = new THREE.Clock();
  water = waterTo = .06; night = nightTo = 0; rain = rainTo = 0; gold = 0; shot = 'macro';
  new ResizeObserver(resize).observe(root); resize(); loop();
  if (S0) update(S0, CTX);
}
function resize() { if (!renderer) return; const r = root.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); }
function unmount() { cancelAnimationFrame(raf); if (renderer) { renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); } if (root) root.remove(); root = renderer = null; }
function reset() { snails = []; eggs = []; frogs = []; ducks = []; hills.forEach(h => { h.h = 1; h.eat = 0; }); waterTo = .06; rainTo = 0; nightTo = 0; }

function update(S, ctx) {
  S0 = S; CTX = ctx; if (!renderer) return;
  const c = ctx.ctl || {}, obs = ctx.phase === 'observe', m = S.t % 4;
  setSnailCount(Math.min(MAXS, Math.round(S.S * 11)), 'eggs');
  setEggs(Math.min(MAXE, Math.round(S.S * 1.6 * (1 - .3 * (obs ? 0 : c.pick || 0)))));
  setFrogs(Math.round(S.F * 9));
  setDucks(obs ? 0 : S.D, S.poisoned);
  waterTo = !obs && c.drain && m === 3 ? -.02 : .06;
  if (!obs && c.spray && m === 1 && W.lastSpray !== S.t) { W.lastSpray = S.t; const p = W.people[4]; p.visible = true; p.position.set(-4.6, .12, 2); p.userData.tank.visible = true; W.mist.userData.on = 1; W.mist.userData.src = () => [p.position.x + .6 + R() * 1.6, .8 + R() * .5, p.position.z + (R() - .5) * 2]; (async () => { for (let i = 0; i < 60; i++) { p.position.x += .13; await sleep(40); } W.mist.userData.on = 0; p.visible = false; })(); }
  W.mesh.visible = !!S.mesh;
  gold = m === 0 && S.t > 0 ? 1 : 0;     // harvest month: golden rice
  // rice eaten to match the simulation (snails near a hill eat it first)
  const target = Math.round((1 - S.Rc) * hills.length), eaten = hills.filter(h => h.h < .5).length;
  if (m === 0 && S.t > 0) { /* harvest shown; new rice next month */ }
  if (m === 1 || S.t === 0) hills.forEach(h => { if (S.Rc > .97) h.h = 1; });
  if (eaten < target) { const live = snails.filter(s => !s.dead); for (let k = eaten; k < target && live.length; k++) { const s = live[R() * live.length | 0]; let best = null, bd = 9; for (const h of hills) { if (h.h < .5) continue; const d = Math.abs(h.x - s.x) + Math.abs(h.z - s.z); if (d < bd) { bd = d; best = h; } } if (best) best.h = .2; } }
  else if (eaten > target) { hills.filter(h => h.h < .5).slice(0, eaten - target).forEach(h => h.h = 1); }
}

// =====================================================================================
async function moment(spec) {
  if (!renderer) return; const { act, caption, tone = 'bad', tag, dur = 6500 } = spec;
  capEl.className = 'wcap on ' + tone; capEl.innerHTML = `<span class="mtag">${tag || (tone === 'good' ? 'Good move' : tone === 'info' ? 'Field camera' : 'What happens')}</span><b>${caption || ''}</b>`;
  const fn = ACTS[act]; if (fn) await fn(spec, dur); else await sleep(dur);
  capEl.className = 'wcap'; nightTo = 0; rainTo = 0; W.mist.userData.on = 0; W.people.forEach(p => p.visible = false);
}
function person(i, x, z, face = 0, kit = '') { const p = W.people[i]; p.visible = true; p.position.set(x, .12, z); p.rotation.y = face; p.userData.tank.visible = kit === 'spray'; p.userData.basket.visible = kit === 'basket'; return p; }
async function walk(p, x, z, ms) { const x0 = p.position.x, z0 = p.position.z, t0 = performance.now(); p.rotation.y = Math.atan2(x - x0, z - z0); while (performance.now() - t0 < ms) { const k = (performance.now() - t0) / ms; p.position.x = lerp(x0, x, k); p.position.z = lerp(z0, z, k); p.position.y = .12 + Math.abs(Math.sin(k * 30)) * .04; await sleep(30); } }
const ACTS = {
  async boom(s, dur) { setShot('macro', dur); const add = 60; for (let i = 0; i < add && snails.length < MAXS; i++) { const e = eggs[R() * eggs.length | 0] || { x: 0, z: .4 }; snails.push(newSnail(e.x + (R() - .5) * .3, e.z + (R() - .5) * .3, .3)); } for (let i = 0; i < 20; i++) eggs.push({ x: (R() - .5) * 2, z: .4 + (R() - .5) * 1.4, y: .1 + R() * .12, r: R() * 6, age: 0 }); await sleep(dur); },
  async bare(s, dur) { setShot('plot', dur); await sleep(dur); },
  async eat(s, dur) { setShot('macro', dur); await sleep(dur); },
  async ducks(s, dur) {
    setShot('rows', dur); if (!ducks.length) setDucks(1, false); ducks.forEach((d, i) => { d.x = -5.4 - (i % 3) * .3; d.z = -1.6 + (i % 10) * .22; d.path = 0; d.dead = 0; });
    const p = person(0, -5.9, -2.2, Math.PI / 2); walk(p, -1.5, -2.2, dur * .9); await sleep(dur);
  },
  async pick(s, dur) {
    setShot('rows', dur); const p = person(0, -4.6, -1.1, Math.PI / 2, 'basket'); const t0 = performance.now();
    walk(p, .5, -1.1, dur * .9);
    while (performance.now() - t0 < dur) { const near = eggs.filter(e => Math.abs(e.x - p.position.x) < .9); if (near.length) { const e = near[0]; puff(e.x, e.y, e.z); eggs.splice(eggs.indexOf(e), 1); } await sleep(420); }
  },
  async spray(s, dur) {
    setShot('plot', dur); const p = person(0, -4.6, -1, Math.PI / 2, 'spray'); W.mist.userData.on = 1; W.mist.userData.src = () => [p.position.x + .6 + R() * 1.6, .8 + R() * .5, p.position.z + (R() - .5) * 2]; walk(p, 3.5, -1, dur * .95);
    await sleep(1500); snails.filter(x => !x.dead).slice(0, Math.round(snails.length * .7)).forEach(x => x.dead = .01); frogs.filter(f => !f.dead).slice(0, Math.ceil(frogs.length * .55)).forEach(f => f.dead = .01); if (ducks.length) ducks.forEach(d => d.dead = .01);
    await sleep(dur - 1500);
  },
  async drain(s, dur) { setShot('plot', dur); waterTo = -.02; await sleep(2500); snails.filter(x => !x.dead && R() < .45).forEach(x => x.dead = .01); await sleep(dur - 2500); waterTo = .06; },
  async neighbour(s, dur) { setShot('neighbour', dur); const p = person(1, -12, -1, Math.PI / 2, 'spray'); W.mist.userData.on = 1; W.mist.userData.src = () => [p.position.x + .4 + R(), .8 + R() * .4, p.position.z + (R() - .5) * 2]; W.mist.userData.wind = 1.2; walk(p, -8, -1, dur); await sleep(dur); W.mist.userData.wind = 0; },
  async talk(s, dur) { setShot('neighbour', dur); const p = person(1, -9.5, -1, Math.PI / 2, 'spray'); const me = person(0, -5, -1.2, -Math.PI / 2); await walk(p, -6.2, -1, dur * .5); p.userData.tank.visible = false; await sleep(dur * .5); },
  async drift(s, dur) {
    setShot('plot', dur); const p = person(1, -9, -1, Math.PI / 2, 'spray'); W.mist.userData.on = 1; W.mist.userData.wind = 2.4; W.mist.userData.src = () => [p.position.x + R() * 2, .7 + R() * .6, p.position.z + (R() - .5) * 4];
    await sleep(2500); frogs.filter(f => !f.dead).slice(0, Math.ceil(frogs.length * .4)).forEach(f => f.dead = .01); ducks.forEach(d => d.dead = .01); snails.filter(x => !x.dead && R() < .4).forEach(x => x.dead = .01);
    await sleep(dur - 2500); W.mist.userData.wind = 0;
  },
  async storm(s, dur) { setShot('gate', dur); nightTo = .6; rainTo = 1; W.canal.position.y = .06; snails = snails.filter(x => !x.canal); for (let i = 0; i < 40; i++) snails.push(newSnail(6.1 + R() * .7, -3 + R() * 6, .6 + R() * .4, 0, 0)), snails[snails.length - 1].canal = true; await sleep(dur); },
  async mesh(s, dur) { setShot('gate', dur); W.mesh.visible = true; rainTo = 1; nightTo = .4; snails.filter(x => x.canal).forEach(x => { x.vx = -.06; x.vz = -x.z * .05; x.blocked = true; }); await sleep(dur); snails = snails.filter(x => !x.canal); },
  async inflow(s, dur) { setShot('gate', dur); rainTo = 1; nightTo = .4; snails.filter(x => x.canal).forEach(x => { x.canal = false; x.vx = -.25 - R() * .3; x.vz = (R() - .5) * .25; }); for (let i = 0; i < 80; i++) { const sn = newSnail(5.6 + R() * .3, (R() - .5) * .9, .5 + R() * .5, -.3 - R() * .4, (R() - .5) * .3); snails.push(sn); } await sleep(dur); W.canal.position.y = -.05; },
  async buyer(s, dur) { setShot('rows', dur); person(2, -5.5, 1.2, Math.PI / 2, 'basket'); person(3, -5.6, .4, Math.PI / 2, 'basket'); await sleep(dur); },
  async collect(s, dur) {
    setShot('rows', dur); const a = person(2, -4.8, -.6, Math.PI / 2, 'basket'), b = person(3, -4.8, -1.6, Math.PI / 2, 'basket'); walk(a, 1, -.6, dur * .9); walk(b, 1, -1.6, dur * .9); const t0 = performance.now();
    while (performance.now() - t0 < dur) { for (const p of [a, b]) snails.filter(x => !x.dead && x.size > .7 && Math.abs(x.x - p.position.x) < .7 && Math.abs(x.z - p.position.z) < 1.4).slice(0, 4).forEach(x => { x.dead = .01; x.picked = true; }); await sleep(250); }
  },
  async breed(s, dur) { setShot('macro', dur); for (let i = 0; i < 30; i++) { const h = hills[R() * hills.length | 0]; eggs.push({ x: h.x, z: h.z, y: .1 + R() * .12, r: R() * 6, age: 0 }); } await sleep(dur); },
  async harvest(s, dur) { setShot('field', dur); gold = 1; await sleep(dur); },
  async win(s, dur) { setShot('field', dur); gold = 1; await sleep(dur); },
  async lose(s, dur) { setShot('plot', dur); await sleep(dur); }
};
function puff(x, y, z) { const P = W.puff, u = P.userData, pos = P.geometry.attributes.position; for (let k = 0; k < 20; k++) { const i = (u.ptr = ((u.ptr || 0) + 1) % u.n); pos.setXYZ(i, x, y, z); u.v.set([(R() - .5) * .6, R() * .6, (R() - .5) * .6], i * 3); u.life[i] = .6; } }

// =====================================================================================
function loop() {
  raf = requestAnimationFrame(loop); if (!renderer) return;
  const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime, k = dt * 2;
  water = lerp(water, waterTo, dt * 1.2); night = lerp(night, nightTo, dt * 1.8); rain = lerp(rain, rainTo, dt * 2);
  W.water.position.y = water; W.water.visible = water > 0; W.mud.material.color.set(water < .02 ? 0x6b5536 : 0x4a3c2a);
  const sky = tSky.set(0xa9c7d6).lerp(C_RAIN, rain * .7).lerp(C_NIGHT, night); scene.background.copy(sky); scene.fog.color.copy(sky);
  W.hemi.intensity = lerp(1.2, .45, Math.max(night, rain * .5)); W.sun.intensity = lerp(2.4, .5, Math.max(night, rain * .6));
  // rice (growth by month in the crop, eaten hills lie flat, golden at harvest)
  const m = S0 ? S0.t % 4 : 1, stageH = S0 && S0.t === 0 ? .16 : [.7, .18, .3, .46][m], gk = gold;
  let bi = 0, pi = 0;
  for (let i = 0; i < hills.length; i++) {
    const h = hills[i], alive = h.h > .5, H = alive ? stageH : .07;
    for (let b = 0; b < 4; b++) {
      const ang = h.rot + b * 1.57, lean = alive ? .12 + b * .05 + Math.sin(t * 1.2 + h.x * 2 + b) * .03 : 1.35;
      tE.set(lean * Math.cos(ang), ang, lean * Math.sin(ang), 'YXZ'); tM.compose(tP.set(h.x, .0, h.z), tQ.setFromEuler(tE), tS.set(1, H, 1)); IM.blade.setMatrixAt(bi, tM);
      tC.set(alive ? 0x5d9a2f : 0x8a7a3a).lerp(C_GOLD, alive ? gk * .9 : 0); if (!alive) tC.lerp(C_DEAD, .4); IM.blade.setColorAt(bi++, tC);
    }
    if (alive && gk > .5) { tM.compose(tP.set(h.x + .04, H * .95, h.z), tQ.setFromEuler(tE.set(.6, h.rot, 0)), tS.set(1, 1, 1)); IM.panicle.setMatrixAt(pi++, tM); }
  }
  IM.blade.count = bi; IM.panicle.count = pi; IM.blade.instanceMatrix.needsUpdate = IM.panicle.instanceMatrix.needsUpdate = true; if (IM.blade.instanceColor) IM.blade.instanceColor.needsUpdate = true;
  // snails: crawl slowly to the nearest rice hill, eat, grow; dead ones lie pale and empty, then vanish
  let si = 0;
  for (const s of snails) {
    if (s.dead) { s.dead += dt; if (s.dead > 4 || s.picked && s.dead > .5) { s.gone = true; continue; } }
    else {
      if (s.vx || s.vz) { s.x += s.vx * dt; s.z += s.vz * dt; s.vx *= (1 - dt * .4); s.vz *= (1 - dt * .4); if (s.blocked && s.x < 5.45) { s.x = 5.45; s.vx = 0; } if (Math.abs(s.vx) + Math.abs(s.vz) < .01) { s.vx = s.vz = 0; } }
      else if (!s.canal) {
        s.t -= dt; if (s.t < 0) { s.t = 2 + R() * 4; s.a += (R() - .5) * 1.6; s.state = R() < .35 ? 'eat' : 'crawl'; }
        if (s.state === 'crawl') { s.x += Math.cos(s.a) * dt * .045; s.z += Math.sin(s.a) * dt * .045; }
        if (s.x < PLOT.x0 + .1 || s.x > PLOT.x1 - .1) s.a = Math.PI - s.a; if (s.z < PLOT.z0 + .1 || s.z > PLOT.z1 - .1) s.a = -s.a;
        s.x = Math.max(PLOT.x0 + .1, Math.min(PLOT.x1 - .1, s.x)); s.z = Math.max(PLOT.z0 + .1, Math.min(PLOT.z1 - .1, s.z));
      }
      if (s.grow) { s.size = Math.min(1, s.size + dt * .01); if (s.size >= 1) s.grow = false; }
    }
    const sc = s.size, y = s.canal || (s.vx && s.x > 5.4) ? W.canal.position.y + .005 : Math.max(0, water - .07), flip = s.dead ? 1.9 : 0;
    tE.set(flip, -s.a, 0, 'YXZ'); tM.compose(tP.set(s.x, s.dead ? water - .01 : y, s.z), tQ.setFromEuler(tE), tS.setScalar(sc * BIG));
    IM.shell.setMatrixAt(si, tM); IM.shell.setColorAt(si, tC.setRGB(1, 1, 1).lerp(C_BLEACH, s.dead ? Math.min(1, s.dead) : 0));
    if (s.dead) tM.compose(tP.set(0, -9, 0), tQ, tS); IM.sbody.setMatrixAt(si, tM); si++;
    if (si >= MAXS) break;
  }
  snails = snails.filter(s => !s.gone); IM.shell.count = IM.sbody.count = si; IM.shell.instanceMatrix.needsUpdate = IM.sbody.instanceMatrix.needsUpdate = true; if (IM.shell.instanceColor) IM.shell.instanceColor.needsUpdate = true;
  // pink egg clusters glued to the rice stems above the water
  eggs.forEach((e, i) => { e.age += dt; tM.compose(tP.set(e.x, e.y + .04, e.z), tQ.setFromEuler(tE.set(0, e.r, 0)), tS.setScalar(BIG * .9)); IM.egg.setMatrixAt(i, tM); }); IM.egg.count = Math.min(MAXE, eggs.length); IM.egg.instanceMatrix.needsUpdate = true;
  // frogs: sit, sometimes hop to a small snail and eat it; poisoned frogs float belly-up
  let fi = 0;
  for (const f of frogs) {
    if (f.dead) { f.dead += dt; if (f.dead > 6) { f.gone = true; continue; } }
    else { f.t -= dt; if (f.t < 0 && !f.hop) { const prey = snails.find(s => !s.dead && s.size < .6 && Math.hypot(s.x - f.x, s.z - f.z) < 1.2); f.target = prey ? [prey.x, prey.z, prey] : [f.x + (R() - .5) * .8, Math.max(PLOT.z0, Math.min(PLOT.z1, f.z + (R() - .5) * .8))]; f.hop = 1; f.a = Math.atan2(f.target[1] - f.z, f.target[0] - f.x); f.t = 2 + R() * 4; }
      if (f.hop) { f.hop = Math.max(0, f.hop - dt * 1.6); f.x = lerp(f.x, f.target[0], dt * 3); f.z = lerp(f.z, f.target[1], dt * 3); if (!f.hop && f.target[2]) f.target[2].dead = .01, f.target[2].picked = true; } }
    const fy = (Math.abs(f.z) > 4 ? .29 : water) + (f.hop ? Math.sin(f.hop * Math.PI) * .12 : 0);
    tE.set(f.dead ? Math.PI : 0, -f.a, 0, 'YXZ'); tM.compose(tP.set(f.x, fy, f.z), tQ.setFromEuler(tE), tS.setScalar(1.4)); IM.frog.setMatrixAt(fi++, tM);
  }
  frogs = frogs.filter(f => !f.gone); IM.frog.count = fi; IM.frog.instanceMatrix.needsUpdate = true;
  // ducks: walk the rows in a flock, dabble, eat any snail near their bill; poisoned ducks lie down
  let di = 0;
  for (const d of ducks) {
    if (!d.dead) {
      d.path += dt * .22; const lane = d.flock * 1.6, X = -4.6 + ((d.path + d.row * .08) % 9.2), Z = -2.6 + lane + (d.row % 5) * .3 + Math.sin(d.path * 2 + d.row) * .15;
      d.a = Math.atan2(Z - d.z, X - d.x) || d.a; d.x = lerp(d.x, X, dt * 2); d.z = lerp(d.z, Z, dt * 2);
      for (const s of snails) if (!s.dead && Math.abs(s.x - d.x) < .25 && Math.abs(s.z - d.z) < .25) { s.dead = .01; s.picked = true; break; }
    }
    const dab = d.dead ? 0 : Math.max(0, Math.sin(t * 2.4 + d.row)) * .5;
    tE.set(d.dead ? 1.4 : 0, -d.a, d.dead ? 0 : -dab * .4, 'YXZ'); tM.compose(tP.set(d.x, water - .02, d.z), tQ.setFromEuler(tE), tS.setScalar(1.15)); IM.duck.setMatrixAt(di++, tM);
  }
  IM.duck.count = di; IM.duck.instanceMatrix.needsUpdate = true;
  // particles: spray mist / rain / egg crush
  step(W.mist, dt, () => (W.mist.userData.src ? W.mist.userData.src() : [0, 1, 0]), () => [.3 + (W.mist.userData.wind || 0), -.15 + R() * .3, (R() - .5) * .3], 2.2);
  W.rain.userData.on = rain > .3 ? 1 : 0; step(W.rain, dt, () => [-14 + R() * 26, 6 + R() * 3, -10 + R() * 20], () => [-.6, -9, 0], 1);
  stepPuff(dt);
  // camera: close-up of the snails, then the whole field, unless a moment or the students choose the view
  const now = performance.now();
  if (now > shotUntil) { autoT += dt; if (autoT > 9) { autoT = 0; shot = shot === 'macro' ? 'plot' : 'macro'; } }
  if (now > userUntil) { const [p, tg] = SHOTS[shot]; camera.position.lerp(tP.set(...p), dt * 1.1); controls.target.lerp(tV.set(...tg), dt * 1.3); }
  controls.update(); renderer.render(scene, camera);
}
function step(P, dt, src, vel, life) { const u = P.userData, pos = P.geometry.attributes.position; for (let i = 0; i < u.n; i++) { u.life[i] -= dt; if (u.life[i] <= 0) { if (u.on) { const s = src(), v = vel(); pos.setXYZ(i, ...s); u.v.set(v, i * 3); u.life[i] = life * (.4 + R()); } else pos.setY(i, -99); continue; } pos.setXYZ(i, pos.getX(i) + u.v[i * 3] * dt, pos.getY(i) + u.v[i * 3 + 1] * dt, pos.getZ(i) + u.v[i * 3 + 2] * dt); } pos.needsUpdate = true; }
function stepPuff(dt) { const P = W.puff, u = P.userData, pos = P.geometry.attributes.position; for (let i = 0; i < u.n; i++) { if (u.life[i] <= 0) { pos.setY(i, -99); continue; } u.life[i] -= dt; pos.setXYZ(i, pos.getX(i) + u.v[i * 3] * dt, pos.getY(i) + u.v[i * 3 + 1] * dt, pos.getZ(i) + u.v[i * 3 + 2] * dt); } pos.needsUpdate = true; }

window.WORLDS = window.WORLDS || {};
window.WORLDS.paddy = { mount, unmount, update, moment, reset, preload() {}, setShot, look(p, t) { userUntil = performance.now() + 1e9; camera.position.set(...p); controls.target.set(...t); }, _dbg: () => ({ snails: snails.length, eggs: eggs.length, frogs: frogs.length, ducks: ducks.length }) };
