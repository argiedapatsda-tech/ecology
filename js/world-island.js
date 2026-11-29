// RANGER FILES — CASE 01 "Island of No Return" (St. Matthew Island) as a live 3D island.
// Reindeer graze the lichen carpet down to bare ground, have calves, starve and collapse; wolves chase and catch them;
// hunters shoot; fences protect lichen; a ship lands extra reindeer or takes the extras away; hay is dropped;
// the record winter buries the island in snow. Every event and team choice is acted out here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const DOT_TEX = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();   /* soft round particles */

const R = Math.random, lerp = THREE.MathUtils.lerp;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const MAXR = 150, MEADOW = { x: 0, z: 0, r: 26 }, SHORE = { x: 46, z: 18 }, ANCHOR = [57, 0, 22], FENCE = { x: -16, z: -10 };
let renderer, scene, camera, controls, root, capEl, noteEl, clock, raf, ready = null;
let G = {}, IM = {}, W = {}, S0 = null, CTX = { flags: {}, ctl: {} };
let deer = [], wolves = [], tufts = [], snow = 0, snowTo = 0, night = 0, nightTo = 0, shot = 'herd', shotUntil = 0, userUntil = 0, per = 1;
const tM = new THREE.Matrix4(), tQ = new THREE.Quaternion(), tS = new THREE.Vector3(), tP = new THREE.Vector3(), tC = new THREE.Color(), tE = new THREE.Euler(), tV = new THREE.Vector3(), tSky = new THREE.Color();
const C_SNOW = new THREE.Color(0xe8eef4), C_BARE = new THREE.Color(0x6a5a44), C_NIGHT = new THREE.Color(0x1c2638);

function heightAt(x, z) { const d = Math.hypot(x * .9, z * 1.1); let h = Math.sin(x * .09) * 1.6 + Math.cos(z * .11) * 1.3 + Math.sin((x - z) * .05) * 2; h += Math.max(0, 1 - d / 60) * 3 - Math.max(0, d - 48) * .35; if (d < MEADOW.r + 6) h *= .35; return h; }
async function load() { const g = await new GLTFLoader().loadAsync('media/models/island.glb'); g.scene.traverse(o => { if (o.isMesh) { o.geometry.computeVertexNormals(); G[o.name] = o.geometry; } }); }
const mat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, side: THREE.DoubleSide, ...o });
function inst(geo, n, material) { const m = new THREE.InstancedMesh(geo, material, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; scene.add(m); return m; }

// ---------------- the island ----------------
function build() {
  scene.background = new THREE.Color(0xb9c8d2); scene.fog = new THREE.Fog(0xb9c8d2, 60, 160);
  W.hemi = new THREE.HemisphereLight(0xe8f0f8, 0x55573f, 1.15); W.sun = new THREE.DirectionalLight(0xfff4e0, 2); W.sun.position.set(-20, 30, 15); scene.add(W.hemi, W.sun);
  const g = new THREE.PlaneGeometry(170, 140, 120, 100); g.rotateX(-Math.PI / 2); const p = g.attributes.position, col = new Float32Array(p.count * 3);
  W.base = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), h = heightAt(x, z); p.setY(i, h); const c = new THREE.Color(h < .3 ? 0x8a8068 : 0x7c8a5e).lerp(new THREE.Color(0x9aa08a), Math.max(0, Math.min(1, (h - 3) / 4))); W.base.set([c.r, c.g, c.b], i * 3); }
  col.set(W.base); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals();
  W.land = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(W.land);
  W.sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshStandardMaterial({ color: 0x3f5d6e, roughness: .25, metalness: .1 })); W.sea.rotation.x = -Math.PI / 2; W.sea.position.y = -.4; scene.add(W.sea);
  // rocks
  const rock = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshLambertMaterial({ color: 0x5a5852 }), 90);
  for (let i = 0; i < 90; i++) { const a = R() * 6.28, d = 30 + R() * 30, x = Math.cos(a) * d, z = Math.sin(a) * d * .85; tM.compose(tP.set(x, heightAt(x, z), z), tQ.setFromEuler(tE.set(R(), R() * 6, R())), tS.set(.5 + R() * 1.8, .4 + R(), .5 + R() * 1.5)); rock.setMatrixAt(i, tM); }
  scene.add(rock);
  // lichen carpet: thousands of pale tufts; how many are left shows the lichen cover
  for (let i = 0; i < 1300; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 40; const x = Math.cos(a) * d, z = Math.sin(a) * d * .85; tufts.push({ x, z, r: R(), s: .8 + R() * .9, fenced: false }); }
  for (let i = 0; i < 260; i++) { const x = FENCE.x - 6 + R() * 12, z = FENCE.z - 6 + R() * 12; tufts.push({ x, z, r: R(), s: .8 + R() * .9, fenced: true }); }
  IM.lichen = inst(G.lichen, tufts.length, mat({ roughness: 1 }));
  // fence around a lichen patch
  const posts = []; for (let k = -6; k <= 6; k += 1.5) { posts.push([FENCE.x + k, FENCE.z - 6.5], [FENCE.x + k, FENCE.z + 6.5], [FENCE.x - 6.5, FENCE.z + k], [FENCE.x + 6.5, FENCE.z + k]); }
  W.posts = posts; W.fence = inst(new THREE.BoxGeometry(.12, 1.3, .12), new THREE.MeshLambertMaterial({ color: 0x6e5a3e }), posts.length);
  // reindeer parts + wolves
  IM.body = inst(G.rbody, MAXR, mat()); IM.leg = inst(G.rleg, MAXR * 4, mat()); IM.shin = inst(G.rshin, MAXR * 4, mat()); IM.antler = inst(G.antler, MAXR * 2, mat());
  IM.wolf = inst(G.wolf, 14, mat()); const sh = new THREE.CircleGeometry(.7, 14); sh.rotateX(-Math.PI / 2); IM.shadow = inst(sh, MAXR, new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .25, depthWrite: false }));
  // ship, hay bales, hunters
  W.ship = new THREE.Group(); const hull = new THREE.Mesh(new THREE.BoxGeometry(14, 2.4, 4.4), new THREE.MeshLambertMaterial({ color: 0x5b6670 })); hull.position.y = .8; W.ship.add(hull);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(5, 2.4, 3.4), new THREE.MeshLambertMaterial({ color: 0xd8d4c8 })); deck.position.set(-3, 3.2, 0); W.ship.add(deck);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 6), new THREE.MeshLambertMaterial({ color: 0x444 })); mast.position.set(2, 5, 0); W.ship.add(mast);
  W.ship.position.set(110, 0, 40); W.ship.rotation.y = -.35; scene.add(W.ship);
  W.hay = inst(new THREE.CylinderGeometry(.6, .6, 1, 12).rotateZ(Math.PI / 2), 24, new THREE.MeshLambertMaterial({ color: 0xc9a45a })); W.hayPos = [];
  W.people = Array.from({ length: 4 }, (_, i) => { const gp = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(.22, .8, 4, 8), new THREE.MeshLambertMaterial({ color: [0x3a4a2a, 0x6b3a26, 0x2f3f5a, 0x4a4a4a][i] })); b.position.y = .8; gp.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(.17, 10, 8), new THREE.MeshLambertMaterial({ color: 0xc9a07a })); h.position.y = 1.5; gp.add(h);
    const gun = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1.1), new THREE.MeshLambertMaterial({ color: 0x222 })); gun.rotation.z = Math.PI / 2.3; gun.position.set(.35, 1.2, 0); gp.add(gun);
    gp.visible = false; scene.add(gp); return gp; });
  W.flash = new THREE.PointLight(0xffd080, 0, 14); scene.add(W.flash);
  W.blizzard = particles(2500, 0xffffff, .22, .9);
}
function particles(n, color, size, opacity) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(-99), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT_TEX, alphaTest: .02, color, size, transparent: true, opacity, depthWrite: false })); p.frustumCulled = false; p.userData = { n, v: new Float32Array(n * 3), life: new Float32Array(n), on: 0 }; scene.add(p); return p; }

// ---------------- reindeer ----------------
class Deer {
  constructor(x, z, calf) {
    this.calf = !!calf; this.age = calf ? 0 : 1; this.state = 'idle'; this.timer = R() * 3; this.speed = 0; this.phase = R() * 6; this.heading = R() * 6.28;
    this.root = new THREE.Object3D(); this.root.position.set(x, heightAt(x, z), z); this.roll = new THREE.Object3D(); this.root.add(this.roll); this.body = new THREE.Object3D(); this.roll.add(this.body);
    const mk = (pa, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); pa.add(o); return o; };
    this.legs = [[.42, .14], [.42, -.14], [-.45, .14], [-.45, -.14]].map(([x, z], i) => { const hip = mk(this.body, x, .95, z); const knee = mk(hip, 0, -.42, 0); return { hip, knee, off: [0, .5, .25, .75][i] }; });
    this.antL = mk(this.body, .8, 1.62, .05); this.antR = mk(this.body, .8, 1.62, -.05); this.antR.scale.z = -1;
    this.size = calf ? .5 : .9 + R() * .2; this.root.scale.setScalar(this.size); this.antlerS = calf ? .25 : .55 + R() * .5; this.antL.scale.setScalar(this.antlerS); this.antR.scale.set(this.antlerS, this.antlerS, -this.antlerS);
    this.sink = 0;
  }
  get alive() { return this.state !== 'dying' && this.state !== 'down' && this.state !== 'dead'; }
  goto(x, z, sp = 1.2, then = 'idle') { this.target = [x, z]; this.want = sp; this.state = 'walk'; this.then = then; }
  down() { if (!this.alive) return; this.state = 'dying'; this.timer = 0; this.target = null; }
  tick(dt, t) {
    const pos = this.root.position;
    if (this.calf && this.age < 1) { this.age = Math.min(1, this.age + dt * .02); this.root.scale.setScalar(lerp(.5, .95, this.age)); }
    if (this.state === 'dying') { this.timer += dt; this.speed = .3; this.heading += Math.sin(t * 2 + this.phase) * dt * .7; pos.x += Math.sin(this.heading) * .3 * dt; pos.z += Math.cos(this.heading) * .3 * dt; pos.y = heightAt(pos.x, pos.z); this.root.rotation.y = this.heading - Math.PI / 2; this.body.rotation.z = -Math.min(.3, this.timer * .12); this.phase += dt * 2; this.legPose(.4); if (this.timer > 2.4) { this.state = 'down'; this.timer = 0; } return; }
    if (this.state === 'down') { this.timer += dt; const k = Math.min(1, this.timer / 1.2); this.roll.rotation.x = k * k * 1.5; this.roll.position.y = -k * k * .62; this.body.rotation.z = -.3 * (1 - k); this.legPose(0); if (this.timer > 26) { this.sink += dt * .2; pos.y -= dt * .2; if (this.sink > 1) this.state = 'dead'; } return; }
    if (this.state === 'walk' && this.target) {
      const dx = this.target[0] - pos.x, dz = this.target[1] - pos.z, dist = Math.hypot(dx, dz);
      if (dist < .6) { this.target = null; this.state = this.then; this.timer = 2 + R() * 4; }
      else { let dh = Math.atan2(dx, dz) - this.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.heading += dh * Math.min(1, dt * 3); this.speed = lerp(this.speed, this.want, dt * 2.5); }
    } else { this.speed = lerp(this.speed, 0, dt * 3); this.timer -= dt; if (this.timer < 0 && this.state !== 'hold') this.wander(); }
    pos.x += Math.sin(this.heading) * this.speed * dt; pos.z += Math.cos(this.heading) * this.speed * dt; pos.y = heightAt(pos.x, pos.z);
    this.root.rotation.y = this.heading - Math.PI / 2; this.phase += dt * (1.5 + this.speed * 3.2); this.legPose(Math.min(1, this.speed / 1.2));
    const graze = this.state === 'graze' ? 1 : 0; this.body.rotation.z = lerp(this.body.rotation.z, -graze * .22, dt * 3);
  }
  legPose(w) { for (const L of this.legs) { const a = Math.sin(this.phase + L.off * 6.283); L.hip.rotation.z = a * .45 * w; L.knee.rotation.z = -Math.max(0, Math.cos(this.phase + L.off * 6.283)) * .6 * w; } }
  wander() { if (R() < .55) { this.state = 'graze'; this.timer = 3 + R() * 5; return; } const a = R() * 6.28, r = Math.sqrt(R()) * MEADOW.r; this.goto(MEADOW.x + Math.cos(a) * r, MEADOW.z + Math.sin(a) * r * .85, .7 + R() * .6); }
}
function reconcile(want) {
  const live = deer.filter(d => d.alive);
  if (live.length < want) for (let i = live.length; i < want && deer.length < MAXR; i++) { const m = live[R() * live.length | 0]; if (m && !W.fresh) { const c = new Deer(m.root.position.x + 1, m.root.position.z + .5, true); c.mother = m; deer.push(c); } else { const a = R() * 6.28, r = Math.sqrt(R()) * MEADOW.r * .7; deer.push(new Deer(Math.cos(a) * r, Math.sin(a) * r * .85, R() < .2)); } }
  else if (live.length > want) { const victims = live.sort(() => R() - .5).slice(0, live.length - want); victims.forEach((v, i) => { if (wolves.length && R() < .5) attack(v); else setTimeout(() => v.down(), i * 120); }); }
  W.fresh = false;
}
function attack(v) { const w = wolves[R() * wolves.length | 0]; if (!w) return v.down(); w.prey = v; v.goto(v.root.position.x + (R() - .5) * 8, v.root.position.z + (R() - .5) * 8, 3.2, 'hold'); }

// ---------------- camera ----------------
const SHOTS = { herd: [[-14, 16, 30], [0, 0, 0]], close: [[-5, 4, 10], [0, 1, 0]], island: [[-40, 45, 70], [0, 0, 0]], shore: [[30, 10, 38], [50, 0, 19]], fence: [[-6, 8, 4], [-16, 0, -10]] };
function setShot(n, ms = 7000) { shot = n; shotUntil = performance.now() + ms; userUntil = 0; }
function focusOn(list, ms, dist = 9) { if (!list.length) return; const c = new THREE.Vector3(); list.forEach(a => c.add(a.root.position)); c.divideScalar(list.length); SHOTS.focus = [[c.x - dist * .4, c.y + dist * .7, c.z + dist * .7], [c.x, c.y + .6, c.z]]; setShot('focus', ms); }

// =====================================================================================
async function mount(view) {
  unmount(); if (!ready) ready = load(); await ready;
  root = document.createElement('div'); root.className = 'world3d'; view.appendChild(root);
  renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; root.appendChild(renderer.domElement);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(45, 1, .1, 500); camera.position.set(...SHOTS.herd[0]);
  controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.maxPolarAngle = 1.45; controls.minDistance = 3; controls.maxDistance = 120;
  controls.addEventListener('start', () => { userUntil = performance.now() + 9000; });
  capEl = document.createElement('div'); capEl.className = 'wcap'; root.appendChild(capEl); noteEl = document.createElement('div'); noteEl.className = 'wnote'; root.appendChild(noteEl);
  deer = []; wolves = []; tufts = []; build(); clock = new THREE.Clock(); snow = snowTo = 0; night = nightTo = 0; W.fresh = true;
  new ResizeObserver(resize).observe(root); resize(); loop(); if (S0) update(S0, CTX);
}
function resize() { if (!renderer) return; const r = root.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); }
function unmount() { cancelAnimationFrame(raf); if (renderer) { renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); } if (root) root.remove(); root = renderer = null; }
function reset() { deer = []; wolves = []; W.fresh = true; snowTo = 0; W.hayPos = []; }
function update(S, ctx) {
  S0 = S; CTX = ctx; if (!renderer) return;
  per = S.N > MAXR ? Math.ceil(S.N / MAXR) : 1;
  reconcile(Math.min(MAXR, Math.round(S.N / per)));
  noteEl.textContent = per > 1 ? `Each reindeer you see = ${per} real reindeer` : 'Each reindeer you see = 1 real reindeer';
  const wantW = Math.min(12, Math.round(S.W || 0));
  while (wolves.length < wantW) wolves.push({ x: 30 + R() * 4, z: 16 + R() * 4, a: 0, t: 0, prey: null });
  while (wolves.length > wantW) wolves.pop();
  W.fenceOn = !!(ctx.ctl && ctx.ctl.fence) && ctx.phase !== 'observe';
  W.huntOn = !!(ctx.ctl && ctx.ctl.hunt) && ctx.phase !== 'observe'; if (W.huntOn && !W.acting) hunters(Math.min(3, ctx.ctl.hunt)); else if (!W.acting) W.people.forEach(p => p.visible = false);
  if (S.hayYears > 0 && W.hayPos.length < 12) for (let i = 0; i < 12; i++) W.hayPos.push([(R() - .5) * 30, (R() - .5) * 24]); if (!S.hayYears) W.hayPos = [];
}

// =====================================================================================
async function moment(spec) {
  if (!renderer) return; const { act, tone = 'bad', tag, dur = 6500 } = spec, caption = spec.captionFn ? spec.captionFn(CTX.ctl || {}) : spec.caption; W.acting = 1;
  capEl.className = 'wcap on ' + tone; capEl.innerHTML = `<span class="mtag">${tag || (tone === 'good' ? 'Good move' : tone === 'info' ? 'Ranger camera' : 'What happens')}</span><b>${caption || ''}</b>`;
  const fn = ACTS[act]; if (fn) await fn(spec, dur); else await sleep(dur);
  capEl.className = 'wcap'; nightTo = 0; W.acting = 0; if (act !== 'lose') snowTo = 0;   // the snow melts in the following years W.people.forEach(p => p.visible = false); W.blizzard.userData.on = 0;
}
const live = () => deer.filter(d => d.alive);
async function sail(to, ms) { const tok = W.sailTok = (W.sailTok || 0) + 1, from = W.ship.position.clone(), t0 = performance.now(); while (performance.now() - t0 < ms) { if (tok !== W.sailTok) return; const k = (performance.now() - t0) / ms, e = k * k * (3 - 2 * k); W.ship.position.lerpVectors(from, to, e); W.ship.position.y = Math.sin(performance.now() / 600) * .15; await sleep(30); } }
function hunters(n) { W.people.forEach((p, i) => { const x = -6 + i * 2.2, z = 16; p.visible = i < n; p.position.set(x, heightAt(x, z), z); p.rotation.y = Math.PI * .75; }); }
function shoot(v) { const p = W.people.find(p => p.visible); if (p) { W.flash.position.copy(p.position).add(tV.set(.6, 1.3, 0)); W.flash.intensity = 60; } v.down(); }
const ACTS = {
  async boom(s, dur) { setShot('herd', dur); const n = 20; for (let i = 0; i < n && deer.length < MAXR; i++) { const m = live()[R() * live().length | 0]; if (m) { const c = new Deer(m.root.position.x + 1, m.root.position.z, true); deer.push(c); } } await sleep(dur); },
  async graze(s, dur) { setShot('close', dur); live().forEach(d => { d.state = 'graze'; d.timer = 8; }); await sleep(dur); },
  async overshoot(s, dur) { setShot('island', dur); await sleep(dur); },
  async lichen(s, dur) { setShot('close', dur); await sleep(dur); },
  async wolves(s, dur) {
    await sail(new THREE.Vector3(...ANCHOR), 1500); setShot('shore', dur);
    if (!wolves.length) for (let i = 0; i < 4; i++) wolves.push({ x: SHORE.x + 2, z: SHORE.z + i, a: Math.PI, t: 0, prey: null });
    await sleep(1800); const v = live().filter(d => !d.calf).slice(0, 1); if (v.length) { setShot('herd', dur - 1800); attack(v[0]); }
    await sleep(dur - 1800); sail(new THREE.Vector3(110, 0, 40), 3000);
  },
  async hunt(s, dur) { setShot('herd', dur); const v = live().filter(d => !d.calf).slice(0, 2); hunters(3); if (v[0]) W.people.forEach((p, i) => { const x = v[0].root.position.x - 7 + i * 1.6, z = v[0].root.position.z + 6; p.position.set(x, heightAt(x, z), z); p.rotation.y = Math.atan2(v[0].root.position.x - x, v[0].root.position.z - z) - Math.PI / 2; }); await sleep(1800); focusOn(v, dur - 1800, 13); v.forEach((d, i) => setTimeout(() => shoot(d), i * 900)); await sleep(dur - 1800); },
  async cull(s, dur) { setShot('herd', dur); hunters(4); const v = live().filter(d => !d.calf).slice(0, Math.max(3, Math.round(live().length * .3))); await sleep(1500); v.forEach((d, i) => setTimeout(() => shoot(d), i * 200)); await sleep(dur - 1500); },
  async fence(s, dur) { setShot('fence', dur); W.fenceOn = true; W.fenceP = 0; await sleep(dur); },
  async ship(s, dur) { setShot('shore', dur); await sail(new THREE.Vector3(...ANCHOR), 3000); await sleep(dur - 3000); sail(new THREE.Vector3(110, 0, 40), 3000); },
  async more(s, dur) { setShot('shore', dur); await sail(new THREE.Vector3(...ANCHOR), 2500); await sleep(dur - 2500); sail(new THREE.Vector3(110, 0, 40), 3000); },
  async refuse(s, dur) { setShot('shore', dur); await sail(new THREE.Vector3(ANCHOR[0] + 4, 0, ANCHOR[2] + 3), 2000); await sleep(1500); await sail(new THREE.Vector3(110, 0, 40), dur - 3500); },
  async accept(s, dur) {
    setShot('shore', dur); W.sailTok = (W.sailTok || 0) + 1; W.ship.position.set(...ANCHOR); const n = Math.max(2, Math.round(60 / per));
    for (let i = 0; i < n && deer.length < MAXR; i++) { const d = new Deer(SHORE.x + 2 + R() * 2, SHORE.z + R() * 3); d.goto(MEADOW.x + (R() - .5) * 16, MEADOW.z + (R() - .5) * 12, 1.4); deer.push(d); }
    await sleep(dur); sail(new THREE.Vector3(110, 0, 40), 3000);
  },
  async shipout(s, dur) { setShot('shore', dur); W.sailTok = (W.sailTok || 0) + 1; W.ship.position.set(...ANCHOR); const v = live().filter(d => !d.calf).slice(0, Math.max(3, live().length * .2 | 0)); v.forEach(d => d.goto(SHORE.x + 4, SHORE.z + 2, 2.2, 'board')); await sleep(dur * .7); v.forEach(d => { d.state = 'dead'; }); await sail(new THREE.Vector3(110, 0, 40), dur * .3); },
  async hay(s, dur) { setShot('herd', dur); W.hayPos = []; for (let i = 0; i < 12; i++) W.hayPos.push([(R() - .5) * 30, (R() - .5) * 24]); live().forEach((d, i) => { const h = W.hayPos[i % 12]; d.goto(h[0] + (R() - .5) * 2, h[1] + (R() - .5) * 2, 1.4, 'graze'); }); await sleep(dur); },
  async wait(s, dur) { setShot('close', dur); live().forEach(d => { d.state = 'graze'; d.timer = 8; }); await sleep(dur); },
  async starve(s, dur) { setShot('herd', 1500); const v = live().slice(0, Math.min(40, Math.max(3, Math.round((s.real || 60) / per)))); await sleep(1200); focusOn(v, dur, 12); v.forEach((d, i) => setTimeout(() => d.down(), i * 250)); await sleep(dur - 1200); },
  async winter(s, dur) {
    snowTo = 1; nightTo = .4; W.blizzard.userData.on = 1; setShot('herd', dur); live().forEach(d => d.goto(MEADOW.x + (R() - .5) * 10, MEADOW.z + (R() - .5) * 8, .6, 'hold'));
    const L = S0 ? S0.L : .2, frac = Math.min(.99, .3 + 1.25 * Math.max(0, 1 - L / .6)); const v = live().sort(() => R() - .5).slice(0, Math.round(live().length * frac));
    await sleep(2500); focusOn(v.slice(0, 12), dur - 2500, 16); v.forEach((d, i) => setTimeout(() => d.down(), i * 60)); await sleep(dur - 2500);
  },
  async win(s, dur) { snowTo = 0; setShot('island', dur); await sleep(dur); },
  async lose(s, dur) { snowTo = 1; nightTo = .3; setShot('herd', dur); live().forEach((d, i) => setTimeout(() => d.down(), i * 80)); await sleep(dur); }
};

// =====================================================================================
function loop() {
  raf = requestAnimationFrame(loop); if (!renderer) return;
  const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
  snow = lerp(snow, snowTo, dt * 1.6); night = lerp(night, nightTo, dt * 1.8);
  const L = S0 ? S0.L : 1, sky = tSky.set(0xb9c8d2).lerp(C_NIGHT, night); scene.background.copy(sky); scene.fog.color.copy(sky);
  W.hemi.intensity = lerp(1.15, .5, night); W.sun.intensity = lerp(2, .5, night);
  // ground: green-grey lichen tundra -> bare brown earth as the lichen is eaten -> white under snow
  if ((t * 3 | 0) !== W.gt) { W.gt = t * 3 | 0; const col = W.land.geometry.attributes.color; for (let i = 0; i < col.count; i++) { tC.setRGB(W.base[i * 3], W.base[i * 3 + 1], W.base[i * 3 + 2]).lerp(C_BARE, (1 - L) * .7).lerp(C_SNOW, snow); col.setXYZ(i, tC.r, tC.g, tC.b); } col.needsUpdate = true; }
  // lichen tufts: only the share that is left is shown (fenced patch stays full)
  let li = 0; for (const u of tufts) { const keep = u.fenced ? (W.fenceOn ? 1 : L) : L; if (u.r > keep || snow > .7) continue; tM.compose(tP.set(u.x, heightAt(u.x, u.z), u.z), tQ.setFromEuler(tE.set(0, u.r * 40, 0)), tS.setScalar(u.s * 2.1)); IM.lichen.setMatrixAt(li++, tM); }
  IM.lichen.count = li; IM.lichen.instanceMatrix.needsUpdate = true;
  const fp = W.fenceP = lerp(W.fenceP || 0, W.fenceOn ? 1 : 0, dt * 1.5); W.posts.forEach(([x, z], i) => { tM.compose(tP.set(x, heightAt(x, z) + .65 * fp - .65, z), tQ.set(0, 0, 0, 1), tS.set(1, Math.max(.01, fp), 1)); W.fence.setMatrixAt(i, tM); }); W.fence.count = W.posts.length; W.fence.instanceMatrix.needsUpdate = true;
  W.hayPos.forEach(([x, z], i) => { tM.compose(tP.set(x, heightAt(x, z) + .6, z), tQ.set(0, 0, 0, 1), tS.set(1, 1, 1)); W.hay.setMatrixAt(i, tM); }); W.hay.count = W.hayPos.length; W.hay.instanceMatrix.needsUpdate = true;
  W.flash.intensity *= .8;
  // wolves: trot around the herd edge; when they have prey they chase it and catch it
  wolves.forEach((w, i) => {
    let tx, tz, sp;
    if (w.prey && w.prey.alive) { tx = w.prey.root.position.x; tz = w.prey.root.position.z; sp = 4.4; if (Math.hypot(tx - w.x, tz - w.z) < 1.2) { w.prey.down(); w.prey = null; } }
    else { w.prey = null; w.t += dt * .12; tx = Math.cos(w.t + i * 1.6) * (MEADOW.r + 3); tz = Math.sin(w.t + i * 1.6) * (MEADOW.r + 3) * .85; sp = 1.8; }
    const a = Math.atan2(tx - w.x, tz - w.z); w.a = a; const d = Math.hypot(tx - w.x, tz - w.z); if (d > .3) { w.x += Math.sin(a) * sp * dt; w.z += Math.cos(a) * sp * dt; }
    tM.compose(tP.set(w.x, heightAt(w.x, w.z) + Math.abs(Math.sin(t * 8 + i)) * .05, w.z), tQ.setFromEuler(tE.set(0, a - Math.PI / 2, 0)), tS.setScalar(1)); IM.wolf.setMatrixAt(i, tM);
  });
  IM.wolf.count = wolves.length; IM.wolf.instanceMatrix.needsUpdate = true;
  W.blizzard.userData.on = snow > .5 && W.blizzard.userData.on ? 1 : W.blizzard.userData.on;
  step(W.blizzard, dt, () => [camera.position.x - 30 + R() * 60, 14 + R() * 6, camera.position.z - 40 + R() * 40], () => [5 + R() * 4, -5, R()], 4);
  // reindeer
  deer = deer.filter(d => d.state !== 'dead'); let n = 0;
  for (const d of deer) {
    if (d.mother && d.mother.alive && d.state !== 'walk' && R() < .01) { const m = d.mother.root.position; d.goto(m.x + 1, m.z + .5, 1.2); }
    d.tick(dt, t);
    for (const pp of W.people || []) if (pp.visible) { const p = d.root.position, dx = p.x - pp.position.x, dz = p.z - pp.position.z, dd = Math.hypot(dx, dz); if (dd < 1.8 && dd > .01) { p.x = pp.position.x + dx / dd * 1.8; p.z = pp.position.z + dz / dd * 1.8; } }   /* reindeer never walk through people */
    if (n >= MAXR) continue; d.root.updateMatrixWorld(true);
    IM.body.setMatrixAt(n, d.body.matrixWorld); IM.antler.setMatrixAt(n * 2, d.antL.matrixWorld); IM.antler.setMatrixAt(n * 2 + 1, d.antR.matrixWorld);
    d.legs.forEach((L2, k) => { IM.leg.setMatrixAt(n * 4 + k, L2.hip.matrixWorld); IM.shin.setMatrixAt(n * 4 + k, L2.knee.matrixWorld); });
    const p = d.root.position; tM.compose(tP.set(p.x, p.y + .04, p.z), tQ.set(0, 0, 0, 1), tS.setScalar(d.root.scale.x * (d.state === 'down' ? 1.4 : 1))); IM.shadow.setMatrixAt(n, tM); n++;
  }
  IM.body.count = IM.shadow.count = n; IM.antler.count = n * 2; IM.leg.count = IM.shin.count = n * 4; for (const m of [IM.body, IM.shadow, IM.antler, IM.leg, IM.shin]) m.instanceMatrix.needsUpdate = true;
  const now = performance.now(); if (now > shotUntil) shot = 'herd';
  if (now > userUntil) { const [p, tg] = SHOTS[shot]; camera.position.lerp(tP.set(...p), dt * 1); controls.target.lerp(tV.set(...tg), dt * 1.2); }
  controls.update(); renderer.render(scene, camera);
}
function step(P, dt, src, vel, life) { const u = P.userData, pos = P.geometry.attributes.position; for (let i = 0; i < u.n; i++) { u.life[i] -= dt; if (u.life[i] <= 0) { if (u.on) { const s = src(), v = vel(); pos.setXYZ(i, ...s); u.v.set(v, i * 3); u.life[i] = life * (.4 + R()); } else pos.setY(i, -99); continue; } pos.setXYZ(i, pos.getX(i) + u.v[i * 3] * dt, pos.getY(i) + u.v[i * 3 + 1] * dt, pos.getZ(i) + u.v[i * 3 + 2] * dt); } pos.needsUpdate = true; }

window.WORLDS = window.WORLDS || {};
window.WORLDS.island = { mount, unmount, update, moment, reset, preload() {}, setShot, look(p, t) { userUntil = performance.now() + 1e9; camera.position.set(...p); controls.target.set(...t); }, _dbg: () => ({ deer: deer.length, wolves: wolves.length, per }) };
