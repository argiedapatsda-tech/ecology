// RANGER FILES — CASE 03 as a live 3D world. The elephants act out exactly what happens in the simulation
// and what the team chooses: they graze, drink, have calves, raid the rice field at night, flee firecrackers,
// collapse in a drought or fire, and cross the overpass when it is built.
// Same interface as the camera feeds: mount(view) · update(S, ctx) · moment({act, caption, ...}) · unmount()
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const DOT_TEX = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();   /* soft round particles */

const R = Math.random, lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// ---------------- the map (metres) ----------------
// highway along z at x = 0 · west forest x < -7 (small) · east forest x > 7 (big) · rice field + village south-west · overpass at z = -16
const ROAD_Z = [-70, 70], PADDY = { x0: -38, x1: -14, z0: 16, z1: 30 }, BRIDGE_Z = -16;
const WEST = { x0: -36, x1: -12, z0: -15, z1: 8 }, EAST = { x0: 14, x1: 42, z0: -17, z1: 10 };
const WC = [-24, -4, 11], EC = [28, -4, 13];   // meadows (centre x, z, radius) where the herds live
const PONDS = [{ x: -27, z: -9, r: 2.8 }, { x: -18, z: 3, r: 2 }, { x: 31, z: -8, r: 3.4 }];
function bridgeY(x) { const ax = Math.abs(x); return ax < 15 ? 6.8 : ax < 28 ? 6.8 * (28 - ax) / 13 : 0; }
function heightAt(x, z) {
  let h = Math.sin(x * .045) * 1.8 + Math.cos(z * .06) * 1.4 + Math.sin((x + z) * .11) * .5;
  const road = Math.max(0, 1 - Math.abs(x) / 12); h *= 1 - road;
  for (const C of [[-24, -4, 11], [28, -4, 13]]) { const d = Math.hypot(x - C[0], z - C[1]) / C[2]; if (d < 1.3) h *= Math.min(1, Math.max(.25, d - .3)); }   // gentle meadows                                  // flat road corridor
  if (x > PADDY.x0 - 4 && x < PADDY.x1 + 4 && z > PADDY.z0 - 4 && z < PADDY.z1 + 14) h = Math.min(h, 0) * .2 - .1; // flat paddy + village
  if (x < -50 || x > 58) h += Math.pow(Math.abs(x) - 50, 1.2) * .5;                                  // hills at the edges
  return h;
}

let renderer, scene, camera, controls, root, host, capEl, clock, raf, ready = null, alive = false;
let ELE = null;          // part geometries + materials
let IM = {};             // instanced meshes per part
let agents = [];         // elephants
let world = {};          // everything else (trees, road, paddy …)
let S0 = null, CTX = { flags: {}, ctl: {} }, night = 0, nightTo = 0, dry = 0, dryTo = 0, burn = 0, flood = 0, floodTo = 0;
let shot = 'overview', shotUntil = 0, userUntil = 0, buildP = 0, roadW = 8, roadWTo = 8, crossT = 0;
const MAX = 70;

// =====================================================================================
async function load() {
  const gltf = await new GLTFLoader().loadAsync('media/models/elephant.glb');
  const g = {}; gltf.scene.traverse(o => { if (o.isMesh) { o.geometry.computeVertexNormals(); g[o.name] = o.geometry; } });
  console.log('ele parts', Object.keys(g).join(','), Object.keys(g.body ? g.body.attributes : {}).join(','));
  const skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .93, metalness: 0, side: THREE.DoubleSide });
  // trunk: 8 ringed, tapering segments built here (each 0.22 m, pivot at the top)
  const trunk = [];
  for (let i = 0; i < 8; i++) {
    const r0 = .18 - i * .016, r1 = r0 - .016, gg = new THREE.CylinderGeometry(r1, r0, .3, 12, 6, true); gg.translate(0, -.13, 0);   // segments overlap so the trunk reads as one
    const p = gg.attributes.position, col = [];
    for (let k = 0; k < p.count; k++) { const y = p.getY(k), s = 1 + .06 * Math.max(0, Math.sin(y * 90)); p.setX(k, p.getX(k) * s); p.setZ(k, p.getZ(k) * s); const c = .15 + .012 * Math.sin(y * 90), pink = i < 2 ? 1 : 0; col.push(c * (1 + .45 * pink), c * (.93 + .2 * pink), c * (.84 + .2 * pink)); }   // linear grey-brown, pinkish at the base
    gg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); gg.computeVertexNormals(); trunk.push(gg);
  }
  const tip = new THREE.SphereGeometry(.055, 8, 6); tip.setAttribute('color', new THREE.Float32BufferAttribute(new Array(tip.attributes.position.count * 3).fill(.12), 3));
  ELE = { g, trunk, tip, skin };
}
function makeIM(geo, n, mat) { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; scene.add(m); return m; }
function buildElephantMeshes() {
  const { g, trunk, tip, skin } = ELE;
  IM = { body: makeIM(g.body, MAX, skin), legF: makeIM(g.legF, MAX * 2, skin), legH: makeIM(g.legH, MAX * 2, skin), shin: makeIM(g.shin, MAX * 4, skin), ear: makeIM(g.ear, MAX * 2, skin), tail: makeIM(g.tail, MAX, skin), tip: makeIM(tip, MAX, skin), trunk: trunk.map(t => makeIM(t, MAX, skin)) };
  const sh = new THREE.CircleGeometry(1, 20); sh.rotateX(-Math.PI / 2);
  IM.shadow = makeIM(sh, MAX, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .32, depthWrite: false }));
}

// ---------------- one elephant (a rig of empty objects; the instanced meshes copy its matrices) ----------------
class Ele {
  constructor(side, x, z, calf) {
    this.side = side; this.calf = !!calf; this.age = calf ? 0 : 1; this.state = 'idle'; this.timer = R() * 3; this.speed = 0; this.phase = R() * 6;
    this.root = new THREE.Object3D(); this.root.position.set(x, heightAt(x, z), z); this.heading = R() * 6.28; this.root.rotation.y = this.heading - Math.PI / 2;
    this.roll = new THREE.Object3D(); this.root.add(this.roll);           // lying down rotates this
    this.body = new THREE.Object3D(); this.roll.add(this.body);
    const mk = (parent, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); parent.add(o); return o; };
    this.legs = [[.75, .42, 'F'], [.75, -.42, 'F'], [-.75, .42, 'H'], [-.75, -.42, 'H']].map(([x, z, k], i) => { const hip = mk(this.body, x, 1.75, z); const knee = mk(hip, 0, -.7, 0); return { hip, knee, k, off: [.25, .75, 0, .5][i] }; });
    this.earL = mk(this.body, 1.32, 2.62, .44); this.earR = mk(this.body, 1.32, 2.62, -.44); this.earR.scale.z = -1;
    this.trunk = []; let p = mk(this.body, 1.95, 2.02, 0); for (let i = 0; i < 8; i++) { this.trunk.push(p); p = mk(p, 0, -.24, 0); } this.tip = p;
    this.tail = mk(this.body, -1.38, 2.25, 0);
    this.size = calf ? .4 : .9 + R() * .15; this.root.scale.setScalar(this.size);
    this.target = null; this.mother = null; this.sink = 0; this.flee = false; this.label = null;
  }
  goto(x, z, speed = 1.6, then = 'idle') { this.target = new THREE.Vector3(x, 0, z); this.want = speed; this.state = 'walk'; this.then = then; }
  down() { if (this.state === 'down' || this.state === 'dead' || this.state === 'dying') return; this.state = 'dying'; this.timer = 0; this.target = null; this.flee = false; }
  get alive() { return this.state !== 'down' && this.state !== 'dead' && this.state !== 'dying'; }
  tick(dt, t) {
    const pos = this.root.position;
    if (this.calf && this.age < 1) { this.age = Math.min(1, this.age + dt * .012); this.root.scale.setScalar(lerp(.4, .95, this.age * this.age)); }
    if (this.state === 'dying') {   // weak: staggers, head and trunk droop, then the knees buckle
      this.timer += dt; this.speed = .25; this.heading += Math.sin(t * 2.2 + this.phase) * dt * .6;
      this.root.position.x += Math.sin(this.heading) * this.speed * dt; this.root.position.z += Math.cos(this.heading) * this.speed * dt; this.root.position.y = heightAt(this.root.position.x, this.root.position.z);
      this.root.rotation.y = this.heading - Math.PI / 2; this.phase += dt * 1.1; this.legPose(.4, 0);
      this.roll.rotation.x = Math.sin(t * 3 + this.phase) * .06 * Math.min(1, this.timer); this.body.rotation.z = -Math.min(.25, this.timer * .1);
      this.trunk.forEach(s => s.rotation.z = .04); this.earL.rotation.y = this.earR.rotation.y = -.05;
      if (this.timer > 2.6) { this.state = 'down'; this.timer = 0; }
      return;
    }
    if (this.state === 'down') {   // collapses on its side and lies still
      this.timer += dt; const k = Math.min(1, this.timer / 1.4), e = k * k;
      this.roll.rotation.x = e * 1.5; this.roll.position.y = -e * 1.15; this.body.rotation.z = -.25 * (1 - k); this.speed = 0;
      if (this.timer > 28) { this.sink += dt * .2; this.root.position.y -= dt * .2; if (this.sink > 1.6) this.state = 'dead'; }
      this.legPose(0, 0); return;
    }
    if (this.mother && this.mother.alive && !this.crossing && this.mother.side === this.side && this.state !== 'walk') { const m = this.mother.root.position, d = pos.distanceTo(m); if (d > 3.5) this.goto(m.x + (R() - .5) * 2, m.z + (R() - .5) * 2, 1.9); }
    if (this.state === 'walk' && this.target) {
      const dx = this.target.x - pos.x, dz = this.target.z - pos.z, dist = Math.hypot(dx, dz);
      if (dist < .8) { this.target = null; this.state = this.then; this.timer = 2 + R() * 5; }
      else { const want = Math.atan2(dx, dz); let dh = want - this.heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.heading += dh * Math.min(1, dt * 2.2); this.speed = lerp(this.speed, this.want, dt * 2); }
    } else { this.speed = lerp(this.speed, 0, dt * 3); this.timer -= dt; if (this.timer < 0 && this.state !== 'hold') this.wander(); }
    pos.x += Math.sin(this.heading) * this.speed * dt; pos.z += Math.cos(this.heading) * this.speed * dt;
    pos.y = this.crossing && Math.abs(pos.z - BRIDGE_Z) < 5 && Math.abs(pos.x) < 28 ? Math.max(heightAt(pos.x, pos.z), bridgeY(pos.x)) : heightAt(pos.x, pos.z);
    if (world.fenceOn && !this.crossing) {   // RULE: the crop fence is a barrier — no elephant enters the fenced rice field
      const x0 = PADDY.x0 - 1.6, x1 = PADDY.x1 + 1.6, z0 = PADDY.z0 - 1.6, z1 = PADDY.z1 + 1.6;
      if (pos.x > x0 && pos.x < x1 && pos.z > z0 && pos.z < z1) { const d = [pos.x - x0, x1 - pos.x, pos.z - z0, z1 - pos.z], m = Math.min(...d); if (m === d[0]) pos.x = x0; else if (m === d[1]) pos.x = x1; else if (m === d[2]) pos.z = z0; else pos.z = z1; this.target = null; if (this.state === 'walk' || this.state === 'graze') { this.state = 'idle'; this.timer = .6; } this.blocked = (this.blocked || 0) + 1; }
    }
    if (!this.crossing) {   // RULE: no elephant ever walks onto the highway at ground level; it turns back into its own forest
      const lim = (world.roadHalf || 4) + 2.5;
      if (this.side === 'W' && pos.x > -lim) { pos.x = -lim; this.heading = -Math.PI / 2 + (R() - .5) * .6; this.target = null; if (this.state === 'walk') { this.state = 'idle'; this.timer = 1 + R() * 2; } }
      if (this.side === 'E' && pos.x < lim) { pos.x = lim; this.heading = Math.PI / 2 + (R() - .5) * .6; this.target = null; if (this.state === 'walk') { this.state = 'idle'; this.timer = 1 + R() * 2; } }
    }
    this.root.rotation.y = this.heading - Math.PI / 2;   // model faces +x
    // walk cycle: lateral sequence (LH, LF, RH, RF), never a gallop
    this.phase += dt * (1.2 + this.speed * 1.6);
    this.legPose(Math.min(1, this.speed / 1.6), this.speed > 3.2 ? 1 : 0);
    const graze = this.state === 'graze' || this.state === 'drink' ? 1 : 0;
    this.body.position.y = Math.sin(this.phase * 2) * .03 * Math.min(1, this.speed);
    // trunk: hangs and sways when walking, curls down to the ground when grazing or drinking, lifts when fleeing
    for (let i = 0; i < 8; i++) {
      const s = Math.sin(t * 1.3 + i * .5 + this.phase * .2) * .05;
      const rest = i === 0 ? .12 : .035, eat = i < 4 ? .1 : .16 + Math.sin(t * 2 + i) * .05, up = i === 0 ? .55 : .13;
      this.trunk[i].rotation.z = this.flee ? up : rest * (1 - graze) + eat * graze + s * (1 - graze);
    }
    this.body.rotation.z = graze * -.05;
    const flap = this.flee ? .9 : .15 + Math.sin(t * .9 + this.phase) * .12;
    this.earL.rotation.y = -flap; this.earR.rotation.y = -flap;
    this.tail.rotation.z = Math.sin(t * 2 + this.phase) * .15; this.tail.rotation.x = Math.sin(t * 1.4) * .1;
  }
  legPose(walk, run) {
    for (const L of this.legs) {
      const a = Math.sin(this.phase + L.off * Math.PI * 2);
      L.hip.rotation.z = a * (.28 + run * .1) * walk;
      L.knee.rotation.z = -Math.max(0, Math.cos(this.phase + L.off * Math.PI * 2)) * (L.k === 'F' ? -.35 : .35) * walk;
    }
  }
  wander() {
    const H = this.side === 'W' ? WEST : EAST;
    if (S0 && CTX.flags.drought > S0.t || R() < .25) { const pd = PONDS.filter(p => (this.side === 'W') === (p.x < 0)); const p = pd[R() * pd.length | 0]; if (p && world.ponds[PONDS.indexOf(p)].scale.x > .3) return this.goto(p.x + (R() - .5) * p.r * 1.4, p.z + p.r * (R() < .5 ? 1 : -1) * .9, 1.4, 'drink'); }
    if (R() < .45) { this.state = 'graze'; this.timer = 3 + R() * 6; return; }
    const C = this.side === 'W' ? WC : EC, a = R() * 6.28, r = Math.sqrt(R()) * C[2] * .8;   // herds stay together in their meadow
    this.goto(C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, 1.1 + R() * .6);
  }
}

// =====================================================================================
function buildWorld() {
  scene.background = new THREE.Color(0x9cc3d8); scene.fog = new THREE.Fog(0x9cc3d8, 60, 170);
  world.hemi = new THREE.HemisphereLight(0xdcefff, 0x4a5a32, 1.1); scene.add(world.hemi);
  world.sun = new THREE.DirectionalLight(0xfff1d6, 2.2); world.sun.position.set(-40, 60, 30); scene.add(world.sun);
  // ground with vertex colours (forest floor, road shoulders, paddy water)
  const gg = new THREE.PlaneGeometry(190, 140, 190, 140); gg.rotateX(-Math.PI / 2);
  const p = gg.attributes.position, cols = new Float32Array(p.count * 3), base = new Float32Array(p.count * 3), dryC = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i); p.setY(i, heightAt(x, z));
    let c = new THREE.Color(0x3f5b2a).lerp(new THREE.Color(0x55703a), (Math.sin(x * .3) * Math.cos(z * .27) + 1) * .3);
    if (Math.abs(x) < 11) c = new THREE.Color(0x6d6a4f);
    if (x > PADDY.x0 && x < PADDY.x1 && z > PADDY.z0 && z < PADDY.z1) c = new THREE.Color(0x4d6a55);
    if (z > PADDY.z1 && z < PADDY.z1 + 13 && x < -10 && x > -52) c = new THREE.Color(0x7a6a4c);
    base.set([c.r, c.g, c.b], i * 3); const d = c.clone().lerp(new THREE.Color(0x8a7246), .7); dryC.set([d.r, d.g, d.b], i * 3);
  }
  cols.set(base); gg.setAttribute('color', new THREE.BufferAttribute(cols, 3)); gg.computeVertexNormals();
  world.ground = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true })); world.ground.userData = { base, dryC }; scene.add(world.ground);
  // road (widens to 8 lanes) + lane marks
  world.road = new THREE.Mesh(new THREE.BoxGeometry(1, .12, ROAD_Z[1] - ROAD_Z[0]), new THREE.MeshLambertMaterial({ color: 0x2e3033 })); world.road.position.y = .05; scene.add(world.road);
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(.18, .02, 2.4), new THREE.MeshBasicMaterial({ color: 0xf2e6a8 }), 120); let k = 0;
  for (let z = ROAD_Z[0]; z < ROAD_Z[1]; z += 6) for (const xx of [-1, 1]) { const m = new THREE.Matrix4().makeTranslation(xx * 2, .13, z); dash.setMatrixAt(k++, m); }
  dash.count = k; world.dash = dash; scene.add(dash);
  // traffic
  const carG = new THREE.BoxGeometry(1.6, 1.4, 4.2); carG.translate(0, .8, 0); const truckG = new THREE.BoxGeometry(1.8, 3, 9);   /* narrower than a lane (2 m), so vehicles in side-by-side lanes never overlap */ truckG.translate(0, 1.6, 0);
  world.cars = new THREE.InstancedMesh(carG, new THREE.MeshLambertMaterial({ color: 0xffffff }), 24); world.trucks = new THREE.InstancedMesh(truckG, new THREE.MeshLambertMaterial({ color: 0xffffff }), 12);
  const pal = [0xc0392b, 0xecf0f1, 0x2c3e50, 0x7f8c8d, 0x2980b9, 0xe6b33e]; for (let i = 0; i < 24; i++) world.cars.setColorAt(i, new THREE.Color(pal[i % pal.length])); for (let i = 0; i < 12; i++) world.trucks.setColorAt(i, new THREE.Color(i % 2 ? 0xd35400 : 0xbdc3c7));
  world.traffic = Array.from({ length: 22 }, (_, i) => ({ truck: i >= 14, lane: i % 8, z: R() * 140 - 70, v: 9 + R() * 6 })); scene.add(world.cars, world.trucks);
  world.lights = new THREE.InstancedMesh(new THREE.SphereGeometry(.22, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff3c4, transparent: true, opacity: 0 }), 72); scene.add(world.lights);
  // trees: trunks + lumpy canopies (instanced). West forest = the small forest, its density shows the food left.
  const trunkG = new THREE.CylinderGeometry(.25, .4, 5, 6); trunkG.translate(0, 2.5, 0);
  const canG = new THREE.IcosahedronGeometry(2.6, 1); const cp = canG.attributes.position; for (let i = 0; i < cp.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(cp, i); v.multiplyScalar(1 + (Math.sin(v.x * 3) * Math.cos(v.z * 2.6) + Math.sin(v.y * 4)) * .1); v.y *= .8; cp.setXYZ(i, v.x, v.y, v.z); } canG.translate(0, 6, 0); canG.computeVertexNormals();
  const trees = [];
  const open = (x, z) => Math.hypot(x - WC[0], z - WC[1]) < WC[2] + 1 || Math.hypot(x - EC[0], z - EC[1]) < EC[2] + 1 || (Math.abs(z - BRIDGE_Z) < 5 && Math.abs(x) < 26) || (x > PADDY.x0 - 3 && x < PADDY.x1 + 3 && z > PADDY.z0 - 3 && z < PADDY.z1 + 14);
  const plant = (box, n, side) => { for (let i = 0; i < n * 3 && trees.filter(t => t.box === box).length < n; i++) { const x = box.x0 + R() * (box.x1 - box.x0), z = box.z0 + R() * (box.z1 - box.z0); if (open(x, z)) continue; trees.push({ x, z, s: .7 + R() * .6, side, r: R(), box }); } };
  plant({ x0: -58, x1: -9, z0: -45, z1: 9 }, 140, 'W'); plant({ x0: 9, x1: 72, z0: -50, z1: 40 }, 230, 'E');   // nothing between the camera and the action
  world.trees = trees;
  world.trunks = new THREE.InstancedMesh(trunkG, new THREE.MeshLambertMaterial({ color: 0x4a3626 }), trees.length);
  world.canopy = new THREE.InstancedMesh(canG, new THREE.MeshLambertMaterial({ color: 0xffffff }), trees.length);
  scene.add(world.trunks, world.canopy); placeTrees(1, 0, 0);
  // ponds (water holes)
  world.ponds = PONDS.map(pd => { const m = new THREE.Mesh(new THREE.CircleGeometry(pd.r, 28), new THREE.MeshLambertMaterial({ color: 0x4f7f8c, transparent: true, opacity: .9 })); m.rotation.x = -Math.PI / 2; m.position.set(pd.x, heightAt(pd.x, pd.z) + .08, pd.z); scene.add(m); return m; });
  // rice field: instanced tufts; health shows trampling / eating
  const tuft = new THREE.ConeGeometry(.18, .9, 5); tuft.translate(0, .45, 0); world.rice = [];
  for (let x = PADDY.x0 + .5; x < PADDY.x1; x += 1.0) for (let z = PADDY.z0 + .5; z < PADDY.z1; z += 1.0) world.rice.push({ x: x + (R() - .5) * .3, z: z + (R() - .5) * .3, h: 1 });
  world.riceIM = new THREE.InstancedMesh(tuft, new THREE.MeshLambertMaterial({ color: 0xffffff }), world.rice.length); scene.add(world.riceIM);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(PADDY.x1 - PADDY.x0, PADDY.z1 - PADDY.z0), new THREE.MeshLambertMaterial({ color: 0x5d7d72, transparent: true, opacity: .55 })); water.rotation.x = -Math.PI / 2; water.position.set((PADDY.x0 + PADDY.x1) / 2, .02, (PADDY.z0 + PADDY.z1) / 2); scene.add(water);
  // village huts on stilts
  for (let i = 0; i < 6; i++) { const hx = -48 + i * 6.2, hz = PADDY.z1 + 6 + (i % 2) * 3; const hut = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(4, 2.2, 3.4), new THREE.MeshLambertMaterial({ color: 0x8b6b43 })); box.position.y = 2.6; hut.add(box);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.8, 4), new THREE.MeshLambertMaterial({ color: 0x6b3a26 })); roof.rotation.y = Math.PI / 4; roof.position.y = 4.6; roof.scale.z = .85; hut.add(roof);
    for (const [sx, sz] of [[-1.6, -1.3], [1.6, -1.3], [-1.6, 1.3], [1.6, 1.3]]) { const st = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 1.6, 5), box.material); st.position.set(sx, .8, sz); hut.add(st); }
    hut.position.set(hx, 0, hz); scene.add(hut); }
  // crop fence (rises when chosen)
  const posts = []; const add = (x, z) => posts.push([x, z]);
  for (let x = PADDY.x0 - 1; x <= PADDY.x1 + 1; x += 2) { add(x, PADDY.z0 - 1); } for (let z = PADDY.z0 - 1; z <= PADDY.z1; z += 2) { add(PADDY.x1 + 1, z); add(PADDY.x0 - 1, z); }
  world.fence = new THREE.InstancedMesh(new THREE.BoxGeometry(.15, 1.6, .15), new THREE.MeshLambertMaterial({ color: 0x6e5a3e }), posts.length); world.fence.userData.posts = posts; scene.add(world.fence);
  const wire = []; for (let i = 0; i < posts.length - 1; i++) { const [a, b] = [posts[i], posts[i + 1]]; if (Math.hypot(a[0] - b[0], a[1] - b[1]) < 2.5) for (const y of [.6, 1.2]) wire.push(a[0], y, a[1], b[0], y, b[1]); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); world.wire = new THREE.LineSegments(wg, new THREE.LineBasicMaterial({ color: 0xcfcfcf })); scene.add(world.wire);
  // overpass: a forest bridge over the highway (grows while being built)
  const br = new THREE.Group(); const deckM = new THREE.MeshLambertMaterial({ color: 0x9a968c }), grassM = new THREE.MeshLambertMaterial({ color: 0x4e7a34 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(30, 1, 9), deckM); deck.position.y = 6; br.add(deck);
  const grass = new THREE.Mesh(new THREE.BoxGeometry(30, .3, 8.6), grassM); grass.position.y = 6.65; br.add(grass);
  br.userData.pil = [-1, 1].map(sx => { const pil = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6, 7), deckM); pil.position.set(sx * 6, 3, 0); br.add(pil); return pil; });   /* pillars always stand OUTSIDE the road edges (moved in tick) */
  for (const sx of [-1, 1]) { const ramp = new THREE.Mesh(new THREE.BoxGeometry(14, .4, 9), grassM); ramp.position.set(sx * 21.5, 3.1, 0); ramp.rotation.z = sx * -.42; br.add(ramp); }
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.IcosahedronGeometry(.9 + R() * .5, 0), new THREE.MeshLambertMaterial({ color: 0x3f6a2c })); b.position.set(-12 + i * 3, 7.2, (i % 2 ? 3.4 : -3.4)); br.add(b); }
  br.position.z = BRIDGE_Z; world.bridge = br; br.visible = false; scene.add(br);
  // ranger jeep, people (farmers / protesters), fire, firecrackers, rain, moon
  world.jeep = new THREE.Group(); const jb = new THREE.Mesh(new THREE.BoxGeometry(2, 1.3, 3.8), new THREE.MeshLambertMaterial({ color: 0x3d5a2a })); jb.position.y = 1; world.jeep.add(jb);
  const jt = new THREE.Mesh(new THREE.BoxGeometry(1.8, .8, 1.8), new THREE.MeshLambertMaterial({ color: 0x2a3d1d })); jt.position.set(0, 2, -.4); world.jeep.add(jt); world.jeep.visible = false; scene.add(world.jeep);
  world.people = Array.from({ length: 10 }, () => { const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(.28, .9, 4, 8), new THREE.MeshLambertMaterial({ color: [0x2f4f6f, 0x8e3b2f, 0x5a5a5a, 0x2e6b4f][R() * 4 | 0] })); b.position.y = .9; g.add(b);
    const h = new THREE.Mesh(new THREE.SphereGeometry(.22, 10, 8), new THREE.MeshLambertMaterial({ color: 0x8d5a3b })); h.position.y = 1.75; g.add(h); const hat = new THREE.Mesh(new THREE.ConeGeometry(.42, .25, 10), new THREE.MeshLambertMaterial({ color: 0xc9a96a })); hat.position.y = 1.98; g.add(hat);
    const torch = new THREE.PointLight(0xffc070, 0, 9); torch.position.set(.3, 1.3, .3); g.add(torch); g.userData.torch = torch; g.visible = false; scene.add(g); return g; });
  world.fire = makeParticles(900, 0xff7a1a, 3.2, THREE.AdditiveBlending); world.fireLight = new THREE.PointLight(0xff6a20, 0, 60); world.fireLight.position.set(-26, 6, -6); world.smoke = makeParticles(160, 0x4a4542, 7, THREE.NormalBlending, .35); world.fire.material.opacity = .5;
  world.burst = makeParticles(400, 0xffd27a, .9, THREE.AdditiveBlending); world.rain = makeParticles(900, 0xaac4d8, .25, THREE.NormalBlending, .6);
  world.flash = new THREE.PointLight(0xffb060, 0, 40); scene.add(world.flash, world.fireLight);
  world.floodW = new THREE.Mesh(new THREE.PlaneGeometry(190, 140), new THREE.MeshStandardMaterial({ color: 0x55686a, roughness: .15, metalness: .2, transparent: true, opacity: .8 })); world.floodW.rotation.x = -Math.PI / 2; world.floodW.position.y = -3; scene.add(world.floodW);
  world.moon = new THREE.Mesh(new THREE.SphereGeometry(4, 16, 12), new THREE.MeshBasicMaterial({ color: 0xf4f1e0, transparent: true, opacity: 0 })); world.moon.position.set(-60, 70, -120); scene.add(world.moon);
  world.marks = []; // red rings where elephants died
}
function makeParticles(n, color, size, blending, opacity = 1) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(-999), 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT_TEX, alphaTest: .02, color, size, transparent: true, opacity, depthWrite: false, blending, sizeAttenuation: true })); m.frustumCulled = false;
  m.userData = { n, v: new Float32Array(n * 3), life: new Float32Array(n), on: 0, area: null }; scene.add(m); return m;
}
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpC = new THREE.Color();
function placeTrees(foodW, dryK, burnK) {
  const { trees, trunks, canopy } = world;
  const cp = camera.position, tg = controls.target, dx = tg.x - cp.x, dz = tg.z - cp.z, L2 = dx * dx + dz * dz || 1;
  trees.forEach((t, i) => {
    let s = t.s;
    { const k = Math.max(0, Math.min(1, ((t.x - cp.x) * dx + (t.z - cp.z) * dz) / L2)), px = cp.x + dx * k - t.x, pz = cp.z + dz * k - t.z; if (k < .92 && px * px + pz * pz < 30) s *= .0001; }   /* hide trees blocking the view */ if (t.side === 'W' && t.r > Math.max(.3, foodW) + .25) s *= .0001;   // fewer trees in the west when food runs short
    tmpM.compose(tmpP.set(t.x, heightAt(t.x, t.z), t.z), tmpQ.setFromEuler(new THREE.Euler(0, t.r * 6, 0)), tmpS.setScalar(s)); trunks.setMatrixAt(i, tmpM); canopy.setMatrixAt(i, tmpM);
    tmpC.set(0x2f5a23).lerp(new THREE.Color(0x3c6e2a), t.r).lerp(new THREE.Color(0x9a7a3a), dryK * (.5 + t.r * .5));
    if (t.side === 'W' && burnK > 0 && t.r < burnK) tmpC.set(0x1c1714);
    canopy.setColorAt(i, tmpC);
  });
  trunks.instanceMatrix.needsUpdate = canopy.instanceMatrix.needsUpdate = true; if (canopy.instanceColor) canopy.instanceColor.needsUpdate = true;
}

// ---------------- the camera director ----------------
const SHOTS = {
  overview: [new THREE.Vector3(-46, 42, 46), new THREE.Vector3(-8, 0, -4)],
  west: [new THREE.Vector3(-40, 24, 22), new THREE.Vector3(-23, 0, -5)],
  paddy: [new THREE.Vector3(-20, 22, 52), new THREE.Vector3(-27, 0, 20)],
  road: [new THREE.Vector3(14, 16, 18), new THREE.Vector3(-4, 0, -4)],
  bridge: [new THREE.Vector3(-16, 20, 16), new THREE.Vector3(2, 4, BRIDGE_Z)],
  east: [new THREE.Vector3(16, 22, 26), new THREE.Vector3(28, 0, -4)],
  pond: [new THREE.Vector3(-14, 16, 10), new THREE.Vector3(-26, 0, -8)]
};
function setShot(name, ms = 7000) { shot = name; shotUntil = performance.now() + ms; userUntil = 0; }
function focusOn(list, ms, dist = 20) {   // camera moves in on these elephants (never closer than 20: whole scene visible, above the canopy)
  dist = Math.max(dist, 20);
  if (!list.length) return; const c = new THREE.Vector3(); list.forEach(a => c.add(a.root.position)); c.divideScalar(list.length);
  SHOTS.focus = [new THREE.Vector3(c.x - dist * .3, c.y + dist * 1.1, c.z + dist * .6), new THREE.Vector3(c.x, c.y + .8, c.z)]; setShot('focus', ms);   // steep, above the canopy
}

// =====================================================================================
async function mount(view, sc) {
  unmount(); host = view; alive = true;
  if (!ready) ready = load(); await ready; if (!alive) return;
  const el = document.createElement('div'); el.className = 'world3d'; view.appendChild(el); root = el;
  renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  el.appendChild(renderer.domElement);
  scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(42, 1, .5, 400); camera.position.copy(SHOTS.overview[0]);
  controls = new OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.maxPolarAngle = 1.45; controls.minDistance = 8; controls.maxDistance = 140; controls.target.copy(SHOTS.overview[1]);
  controls.addEventListener('start', () => { userUntil = performance.now() + 9000; });
  capEl = document.createElement('div'); capEl.className = 'wcap'; el.appendChild(capEl);
  agents = []; world = {}; buildWorld(); buildElephantMeshes(); clock = new THREE.Clock();
  night = nightTo = 0; dry = dryTo = 0; burn = 0; flood = floodTo = -3; roadW = roadWTo = 8; buildP = 0; shot = 'overview';
  new ResizeObserver(resize).observe(el); resize(); loop();
  if (S0) update(S0, CTX);
}
function resize() { if (!renderer) return; const r = root.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; camera.aspect = r.width / Math.max(1, r.height); camera.updateProjectionMatrix(); }
function unmount() { alive = false; cancelAnimationFrame(raf); if (renderer) { renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); } if (root) root.remove(); root = renderer = null; }

// reconcile the herds with the simulation numbers
function update(S, ctx) {
  if (!renderer) { S0 = S; CTX = ctx; return; }
  S0 = S; CTX = ctx; const f = ctx.flags || {}, c = ctx.ctl || {};
  const wantW = Math.min(30, S.A), wantE = Math.min(34, Math.round(S.B * .6));
  reconcile('W', wantW); reconcile('E', wantE); afterReconcile();
  if (!(f.fire > S.t)) burn = Math.max(0, burn - .15);   // the forest grows back over the years
  dryTo = f.drought > S.t ? 1 : Math.max(0, .5 - (S.KA / Math.max(1, S.A) / 1.4) * .5);
  roadWTo = S.widen ? 16 : 8;
  world.bridge.visible = !!(c.corridor && ctx.phase !== 'observe');
  world.jeep.visible = !!(c.patrol && ctx.phase !== 'observe');
  world.ponds.forEach((p, i) => { const big = c.water && ctx.phase !== 'observe' && i < 2 ? 1.55 : 1; p.userData.want = big * (f.drought > S.t ? .35 : 1); });
  world.fenceOn = !!(c.fence || f.fence) && ctx.phase !== 'observe';
  if (S.linked && performance.now() > crossT) { crossT = performance.now() + 4000; crossBridge(R() < .5 ? 'W' : 'E'); }
}
function reset() {   // a new run: fresh herds, no leftover deaths, burnt forest regrown
  agents = []; world.marks.forEach(m => scene.remove(m)); world.marks = []; burn = 0; dry = dryTo = 0; night = nightTo = 0; world.rice.forEach(r => r.h = 1); fresh = true;
}
let fresh = true;
function reconcile(side, want) {
  const live = agents.filter(a => a.side === side && a.alive && !a.crossing);
  if (live.length < want) {
    for (let i = live.length; i < want; i++) {
      const moms = live.filter(a => !a.calf || a.age > .8);
      if (!fresh && moms.length && agents.length > 4) { const m = moms[R() * moms.length | 0]; const e = new Ele(side, m.root.position.x + 1.5, m.root.position.z + 1, true); e.mother = m; agents.push(e); }   // a calf is born beside its mother
      else { const C = side === 'W' ? WC : EC, a = R() * 6.28, r = Math.sqrt(R()) * C[2] * .8; agents.push(new Ele(side, C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, R() < .2)); }
    }
  } else if (live.length > want) { live.sort(() => R() - .5).slice(0, live.length - want).forEach(a => kill(a)); }
}
function afterReconcile() { fresh = false; }
function kill(a) { a.down(); const ring = new THREE.Mesh(new THREE.RingGeometry(1.7, 2, 24), new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: .7, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.copy(a.root.position).setY(a.root.position.y + .15); ring.userData.t = 0; scene.add(ring); world.marks.push(ring); }
function crossBridge(side, fast) {
  const pool = agents.filter(a => a.side === side && a.alive && !a.calf && !a.crossing); if (!pool.length) return;
  const a = pool[R() * pool.length | 0], dir = side === 'W' ? 1 : -1; a.crossing = true; a.state = 'hold';
  agents.filter(c => c.mother === a && c.alive && c.side === side).forEach((c, k) => {   // her calf crosses WITH her, over the bridge
    c.crossing = true; c.state = 'hold'; const off = .9 + k * .7; const cp = [[dir * -29, BRIDGE_Z + off], [dir * -15, BRIDGE_Z + off], [dir * 15, BRIDGE_Z + off], [dir * 29, BRIDGE_Z + off], [dir * 34, BRIDGE_Z + 8 + off]]; let j = 0;
    if (fast) { c.root.position.set(dir * -32, 0, BRIDGE_Z + off); c.heading = a.heading; }
    (function nx() { if (j >= cp.length) { c.crossing = false; c.side = side === 'W' ? 'E' : 'W'; c.state = 'idle'; return; } const [x, z] = cp[j++]; c.goto(x, z, fast ? 2.8 : 1.8, 'hold'); const w = setInterval(() => { if (c.state !== 'walk') { clearInterval(w); nx(); } }, 200); })();
  });
  if (fast) { a.root.position.set(dir * -31, 0, BRIDGE_Z + 2); a.heading = dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
  const path = [[dir * -29, BRIDGE_Z], [dir * -15, BRIDGE_Z], [dir * 15, BRIDGE_Z], [dir * 29, BRIDGE_Z], [dir * 34, BRIDGE_Z + 8]]; let i = 0;
  (function next() { if (i >= path.length) { a.crossing = false; a.side = side === 'W' ? 'E' : 'W'; a.state = 'idle'; return; } const [x, z] = path[i++]; a.goto(x, z, fast ? 2.8 : 1.8, 'hold'); const w = setInterval(() => { if (a.state !== 'walk') { clearInterval(w); next(); } }, 200); })();
}

// =====================================================================================
// MOMENTS: scripted scenes for every event and choice. Each returns when it has been shown.
const westAlive = () => agents.filter(a => a.side === 'W' && a.alive && !a.crossing);
async function moment(spec) {
  if (!renderer) return; const { act, tone = 'bad', tag, dur = 6500 } = spec, caption = spec.fenceCaption && world.fenceOn ? spec.fenceCaption : spec.captionFn ? spec.captionFn(CTX.ctl || {}) : spec.caption;
  capEl.className = 'wcap on ' + tone; capEl.innerHTML = `<span class="mtag">${tag || (tone === 'good' ? 'Good move' : tone === 'info' ? 'Ranger camera' : 'What happens')}</span><b>${caption || ''}</b>`;
  const fn = ACTS[act]; if (fn) await fn(spec, dur); else await sleep(dur);
  capEl.className = 'wcap'; if (act !== 'lose') nightTo = 0;
}
const ACTS = {
  async raid(s, dur) {       // night: elephants leave the forest and trample the rice
    nightTo = 1; setShot('paddy', dur + 1500); const raiders = westAlive().filter(a => !a.crossing).slice(0, 6);
    if (world.fenceOn) { raiders.forEach((a, i) => { a.root.position.set(-34 + i * 3.4, 0, PADDY.z0 - 9 - R() * 2); a.heading = 0; a.goto(-35 + i * 3.6, PADDY.z0 - 1.8, 2.4, 'hold'); }); await sleep(dur * .55); raiders.forEach(a => { a.flee = false; a.heading = Math.PI; a.goto(WC[0] + (R() - .5) * 12, WC[1] + (R() - .5) * 8, 1.6, 'idle'); }); await sleep(dur * .45); return; }
    raiders.forEach((a, i) => { a.root.position.set(-34 + i * 3.4, 0, PADDY.z0 - 6 - R() * 3); a.heading = 0; a.flee = false; a.goto(-35 + i * 3.6 + R(), PADDY.z0 + 3 + R() * 8, 2.8, 'graze'); a.raid = true; });
    await sleep(dur); raiders.forEach(a => { a.raid = false; a.state = 'idle'; });
  },
  async pay(s, dur) {        // farmers are paid; they replant, the village calms down
    nightTo = 0; setShot('paddy', dur); showPeople(4, PADDY.x0 + 6, PADDY.z1 + 2, false);
    westAlive().forEach(a => a.raid && (a.raid = false)); const t0 = performance.now();
    while (performance.now() - t0 < dur) { world.rice.forEach(r => r.h = Math.min(1, r.h + .01)); await sleep(60); } hidePeople();
  },
  async firecrackers(s, dur) {   // bangs and flashes; the terrified herd runs back into the forest
    nightTo = 1; setShot('paddy', dur); showPeople(5, -30, PADDY.z1 + 1, true);
    const herd = westAlive().slice(0, 8); herd.forEach((a, i) => { a.root.position.set(-34 + i * 2.6, 0, PADDY.z0 + 3 + R() * 6); a.heading = Math.PI; });
    await sleep(700);
    const t0 = performance.now(); let n = 0;
    herd.forEach(a => { a.flee = true; a.goto(WC[0] + (R() - .5) * 14, WC[1] + (R() - .5) * 10, 4.2, 'idle'); });
    while (performance.now() - t0 < dur - 700) { if (n++ % 6 === 0) burst(-34 + R() * 14, 1.5, PADDY.z1 - 1 - R() * 4); await sleep(90); }
    herd.forEach(a => a.flee = false); hidePeople();
  },
  async snare(s, dur) {      // nobody helped: two elephants are killed
    nightTo = .5; const v = westAlive().filter(a => !a.crossing && !a.calf).slice(0, s.n || 2);
    showPeople(3, -27, 12, true); world.snares = v.map((a, i) => { const r = new THREE.Mesh(new THREE.TorusGeometry(.6, .05, 6, 18), new THREE.MeshBasicMaterial({ color: 0xc8c8c8 })); r.rotation.x = Math.PI / 2; r.position.set(-24 - i * 4, .1, 10); scene.add(r); return r; });
    focusOn(v.length ? v : westAlive().slice(0, 1), dur, 14); v.forEach((a, i) => a.goto(-24 - i * 4, 10, 1.6, 'hold'));
    await sleep(2800); hidePeople(); v.forEach((a, i) => setTimeout(() => kill(a), i * 600)); await sleep(dur - 2800); (world.snares || []).forEach(r => scene.remove(r));
  },
  async traffic(s, dur) { setShot('road', dur); nightTo = .7; const a = westAlive().find(x => !x.calf && !x.crossing); if (a) { a.root.position.set(-16, 0, -4); a.goto(-7.2, -4, 1.4, 'hold'); } await sleep(dur * .65); if (a) { a.heading = -Math.PI / 2; a.goto(-20, -4, 1.3, 'idle'); } await sleep(dur * .35); },
  async protest(s, dur) { nightTo = 0; setShot('road', dur); showPeople(6, -9, 6, false); await sleep(dur); hidePeople(); },
  async widen(s, dur) { setShot('road', dur); nightTo = .8; roadWTo = 16; await sleep(dur); },
  async build(s, dur) { setShot('bridge', dur); world.bridge.visible = true; buildP = 0; const t0 = performance.now(); while (performance.now() - t0 < dur) { buildP = Math.min(1, (performance.now() - t0) / (dur * .8)); await sleep(50); } },
  async patrol(s, dur) {
    setShot('west', dur); world.jeep.visible = true; world.jeepT = .45; const p = world.people[0]; p.visible = true; p.position.set(-14, 0, 2); p.rotation.y = Math.PI / 2; p.userData.torch.intensity = 0;
    await sleep(2400); const t0 = performance.now(); while (performance.now() - t0 < dur - 2400) { p.position.x -= .12; p.position.z -= .05; p.rotation.y = -Math.PI / 2; await sleep(30); } p.visible = false;
  },
  async water(s, dur) { setShot('pond', dur); world.ponds.forEach((p, i) => i < 2 && (p.userData.want = 1.55)); westAlive().slice(0, 6).forEach((a, i) => a.goto(PONDS[0].x + (i - 3) * 1.4, PONDS[0].z + 4.4, 1.5, 'drink')); await sleep(dur); },
  async fence(s, dur) { setShot('paddy', dur); world.fenceOn = true; world.fenceP = 0; const a = westAlive()[0]; if (a) a.goto(-30, PADDY.z0 - 3, 1.5, 'hold'); await sleep(dur); if (a) a.state = 'idle'; },
  async drought(s, dur) {
    setShot('pond', 2200); dryTo = 1; world.ponds.forEach(p => p.userData.want = .3); const v = westAlive().filter(a => !a.crossing && !a.calf).slice(0, s.n || 0);   // weakened adults, big enough to see
    v.forEach((a, i) => { a.root.position.set(PONDS[0].x + (i - v.length / 2) * 2.2, 0, PONDS[0].z + 3.5 + (i % 2) * 1.5); a.heading = Math.PI; a.state = 'hold'; });
    await sleep(1400); if (v.length) { focusOn(v, dur, 10); v.forEach((a, i) => setTimeout(() => kill(a), i * 500)); }
    await sleep(dur - 1400);
  },
  async fire(s, dur) {
    setShot('west', dur); nightTo = .5; world.fire.userData.on = 1; world.smoke.userData.on = 1; const t0 = performance.now();
    const v = westAlive().filter(a => !a.crossing && !a.calf).slice(0, s.n || 0);   // the elephants trapped by the flames
    westAlive().forEach(a => { if (!v.includes(a)) { a.flee = true; a.goto(-13 + R() * 2, -12 + R() * 18, 3.6, 'idle'); } });
    v.forEach((a, i) => { a.root.position.set(-34 + i * 1.8, 0, -8 + (i % 2) * 2); a.flee = true; a.goto(-30 + i * 1.8, -6, 1.2, 'hold'); });
    world.fireAt = v.length ? v.map(a => a.root.position) : null;
    if (v.length) { setTimeout(() => focusOn(v, dur - 1500, 28), 1500); v.forEach((a, i) => setTimeout(() => kill(a), 2600 + i * 450)); }
    while (performance.now() - t0 < dur) { burn = Math.min(1, (performance.now() - t0) / dur * .8); await sleep(80); }
    world.fire.userData.on = 0; world.fireAt = null; agents.forEach(a => a.flee = false); setTimeout(() => world.smoke.userData.on = 0, 2500);   /* smoke clears after the fire */
  },
  async flood(s, dur) { setShot('overview', dur); world.rain.userData.on = 1; floodTo = 1.3; westAlive().forEach(a => a.goto(-33 + R() * 5, -13 + R() * 6, 2.6, 'idle')); const v = westAlive().slice(0, s.n || 0); setTimeout(() => { focusOn(v, dur - 3000, 12); v.forEach((a, i) => setTimeout(() => kill(a), i * 400)); }, 3000); await sleep(dur); world.rain.userData.on = 0; floodTo = -3; },
  async anthrax(s, dur) { setShot('pond', 2000); const v = westAlive().filter(a => !a.crossing).slice(0, Math.max(1, s.n || 1)); v.forEach((a, i) => { a.root.position.set(PONDS[0].x + (i - v.length / 2) * 2, 0, PONDS[0].z + 3.4); a.heading = Math.PI; a.state = 'drink'; a.timer = 99; }); await sleep(1800); focusOn(v, dur, 10); v.forEach((a, i) => setTimeout(() => kill(a), 600 + i * 500)); await sleep(dur - 1800); },
  async small(s, dur) { setShot('west', dur); await sleep(dur); },
  async road(s, dur) { setShot('road', dur); const a = westAlive().find(x => !x.calf && !x.crossing); if (a) { a.root.position.set(-15, 0, -2); focusOn([a], dur, 22); a.goto(-7.2, -2, 1.5, 'hold'); await sleep(dur * .5); a.heading = -Math.PI / 2; a.goto(-24, -2, 1.3, 'idle'); } await sleep(dur * .5); },
  async immigration(s, dur) { setShot('bridge', dur); const was = world.bridge.visible; world.bridge.visible = true; buildP = 1; crossBridge('E', true); await sleep(dur); world.bridge.visible = was || !!(CTX.ctl && CTX.ctl.corridor); },
  async win(s, dur) { nightTo = 0; dryTo = 0; if (!(CTX.ctl && CTX.ctl.corridor)) { setShot('west', dur); await sleep(dur); return; } setShot('bridge', dur); world.bridge.visible = true; buildP = 1; crossBridge('E', true); setTimeout(() => crossBridge('W', true), 900); setTimeout(() => crossBridge('E', true), 1800); setTimeout(() => crossBridge('W', true), 2700); await sleep(dur); },
  async lose(s, dur) { nightTo = .5; setShot('west', dur); westAlive().forEach(a => kill(a)); await sleep(dur); }
};
function showPeople(n, x, z, torches) { world.people.forEach((p, i) => { p.visible = i < n; p.position.set(x + i * 2.2 + R(), 0, z + R() * 1.5); p.rotation.y = Math.PI; p.userData.torch.intensity = torches ? 6 : 0; }); }
function hidePeople() { world.people.forEach(p => p.visible = false); }
function burst(x, y, z) { const P = world.burst, pos = P.geometry.attributes.position, u = P.userData; for (let k = 0; k < 40; k++) { const i = (u.ptr = ((u.ptr || 0) + 1) % u.n); pos.setXYZ(i, x, y, z); u.v.set([(R() - .5) * 14, R() * 10, (R() - .5) * 14], i * 3); u.life[i] = .5 + R() * .4; } world.flash.position.set(x, y + 2, z); world.flash.intensity = 900; }

// =====================================================================================
function loop() {
  raf = requestAnimationFrame(loop); if (!renderer) return;
  const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime;
  // weather & time of day
  night = lerp(night, nightTo, dt * 1.8); dry = lerp(dry, dryTo, dt * .6); flood = lerp(flood, floodTo, dt * (floodTo > flood ? 1.1 : .5)); roadW = lerp(roadW, roadWTo, dt * 1.2);
  const sky = new THREE.Color(0x9cc3d8).lerp(new THREE.Color(0xd8c39a), dry * .5).lerp(new THREE.Color(0x142443), night);
  scene.background.copy(sky); scene.fog.color.copy(sky); world.hemi.intensity = lerp(1.1, .55, night); world.sun.intensity = lerp(2.2, .9, night); world.sun.color.set(night > .5 ? 0x8fa8ff : 0xfff1d6); world.hemi.color.set(night > .5 ? 0x5b6f9a : 0xdcefff);
  world.moon.material.opacity = night; world.lights.material.opacity = night;
  // ground dryness
  if (Math.abs(dry - (world.ground.userData.lastDry || 0)) > .01) { const { base, dryC } = world.ground.userData, col = world.ground.geometry.attributes.color; for (let i = 0; i < col.count * 3; i++) col.array[i] = base[i] + (dryC[i] - base[i]) * dry; col.needsUpdate = true; world.ground.userData.lastDry = dry; }
  const foodW = S0 ? Math.min(1, S0.KA / Math.max(1, S0.A) / 1.4) : 1;
  if ((t * 4 | 0) !== world.treeTick) { world.treeTick = t * 4 | 0; placeTrees(foodW, dry, burn); }
  world.ponds.forEach(p => { const w = p.userData.want || 1; const s = lerp(p.scale.x, w, dt); p.scale.set(s, s, 1); p.material.color.set(0x4f7f8c).lerp(new THREE.Color(0x6b5a3a), dry * .6); });
  world.floodW.position.y = flood; world.floodW.visible = flood > -2;
  // road + traffic
  world.road.scale.x = roadW; world.dash.visible = true; world.roadHalf = roadW / 2;
  const lanes = roadW > 12 ? 8 : 4; let ci = 0, ti = 0, li = 0;
  // vehicles: only the ones on screen drive; each lane is a queue (a faster vehicle slows behind the one ahead, never passes through it)
  const maxT = S0 && S0.widen || roadWTo > 12 ? 8 : 3, maxC = roadWTo > 12 ? 14 : 7; let nT = 0, nC = 0;
  const active = world.traffic.filter(c => c.truck ? nT++ < maxT : nC++ < maxC);
  const byLane = {}; for (const c of active) { const ln = c.lane % lanes; (byLane[ln] = byLane[ln] || []).push(c); }
  for (const [ln, q] of Object.entries(byLane)) {
    const dir = +ln < lanes / 2 ? 1 : -1, x = (+ln - lanes / 2 + .5) * (roadW / lanes);
    q.sort((a, b) => dir * (b.z - a.z));   // the leader (furthest ahead) first
    for (let k = 0; k < q.length; k++) {
      const c = q[k]; let v = c.v * (S0 && S0.widen ? 1.4 : 1);
      if (k > 0) { const lead = q[k - 1], gap = dir * (lead.z - c.z) - ((lead.truck ? 4.6 : 2.2) + (c.truck ? 4.6 : 2.2) + 2.5); if (gap < 6) v = Math.min(v, Math.max(0, (lead.vNow || 0) * (gap / 6))); }
      c.vNow = v; c.z += dir * v * dt;
      if (k > 0) { const lead = q[k - 1], minD = (lead.truck ? 4.6 : 2.2) + (c.truck ? 4.6 : 2.2) + 1; if (dir * (lead.z - c.z) < minD) c.z = lead.z - dir * minD; }
      c.x = x;
    }
    // wrap around only when no vehicle is near the far end of the lane
    for (const c of q) if (dir * c.z > 72) { const back = -dir * 72; if (!q.some(o => o !== c && Math.abs(o.z - back) < 9)) c.z = back; }
  }
  for (const c of active) {
    const dir = (c.lane % lanes) < lanes / 2 ? 1 : -1, x = c.x;
    tmpM.compose(tmpP.set(x, .1, c.z), tmpQ.set(0, 0, 0, 1), tmpS.set(1, 1, 1));
    if (c.truck) world.trucks.setMatrixAt(ti++, tmpM); else world.cars.setMatrixAt(ci++, tmpM);
    for (const s2 of [-.6, .6]) { tmpM.makeTranslation(x + s2, .9, c.z + dir * (c.truck ? 4.6 : 2.2)); if (li < 72) world.lights.setMatrixAt(li++, tmpM); }
  }
  world.cars.count = ci; world.trucks.count = ti; world.lights.count = li; [world.cars, world.trucks, world.lights].forEach(m => m.instanceMatrix.needsUpdate = true);
  // bridge build-up
  world.bridge.userData.pil.forEach((p, i) => p.position.x = (i ? 1 : -1) * (roadW / 2 + 1.4));
  if (world.bridge.visible) { const p = CTX.phase === 'observe' ? 0 : (S0 && S0.linked ? 1 : Math.max(buildP, S0 ? Math.min(1, S0.t / 4) : 0)); world.bridge.scale.set(Math.max(.05, p), Math.max(.05, p), 1); }
  // fence rise
  const fp = world.fenceP = lerp(world.fenceP || 0, world.fenceOn ? 1 : 0, dt * 1.5); const posts = world.fence.userData.posts;
  posts.forEach(([x, z], i) => { tmpM.compose(tmpP.set(x, .8 * fp - .8 * (1 - fp), z), tmpQ.set(0, 0, 0, 1), tmpS.set(1, Math.max(.01, fp), 1)); world.fence.setMatrixAt(i, tmpM); }); world.fence.instanceMatrix.needsUpdate = true; world.wire.visible = fp > .8;
  // jeep patrol loop along the west forest edge
  if (world.jeep.visible) { world.jeepT = (world.jeepT || 0) + dt * .08; const a = world.jeepT * Math.PI * 2; const x = WC[0] + Math.cos(a) * 14, z = WC[1] + Math.sin(a) * 13; world.jeep.position.set(x, heightAt(x, z), z); world.jeep.rotation.y = -a; }
  // rice: trampled where elephants walk, eaten when the herd raids
  for (const a of agents) if (a.alive && a.root.position.z > PADDY.z0 - 1 && a.root.position.x < PADDY.x1 + 1) for (const r of world.rice) { const d = Math.hypot(r.x - a.root.position.x, r.z - a.root.position.z); if (d < 2.6) r.h = Math.max(.08, r.h - dt * (a.state === 'graze' ? 1.4 : .7)); }
  world.rice.forEach((r, i) => { tmpM.compose(tmpP.set(r.x, 0, r.z), tmpQ.setFromEuler(new THREE.Euler(r.h < .5 ? .9 * (1 - r.h) : 0, i, 0)), tmpS.set(1, Math.max(.2, r.h), 1)); world.riceIM.setMatrixAt(i, tmpM); world.riceIM.setColorAt(i, tmpC.set(0x5f9a35).lerp(new THREE.Color(0x8a7a3c), 1 - r.h).lerp(new THREE.Color(0xa58a45), dry * .5)); });
  world.riceIM.instanceMatrix.needsUpdate = true; if (world.riceIM.instanceColor) world.riceIM.instanceColor.needsUpdate = true;
  // particles
  stepParticles(world.fire, dt, () => { if (world.fireAt && R() < .45) { const p = world.fireAt[R() * world.fireAt.length | 0]; return [p.x + (R() - .5) * 5, p.y + R() * 1.5, p.z + (R() - .5) * 5]; } return [-44 + R() * 30, R() * 2, -26 + R() * 38]; }, () => [(R() - .5) * .6, 2 + R() * 3, (R() - .5) * .6], 1.2);
  stepParticles(world.smoke, dt, () => [-44 + R() * 30, 4 + R() * 3, -26 + R() * 38], () => [.6 + R(), 1.4 + R(), .3], 6);
  stepParticles(world.rain, dt, () => [-70 + R() * 140, 30 + R() * 10, -60 + R() * 110], () => [-2, -32, 0], 1.4);
  stepBurst(dt); world.flash.intensity *= .86; world.fireLight.intensity = lerp(world.fireLight.intensity, world.fire.userData.on ? 900 + Math.sin(t * 13) * 200 : 0, dt * 3);
  world.marks = world.marks.filter(m => { m.userData.t += dt; m.material.opacity = Math.max(0, .7 - m.userData.t * .14); if (m.material.opacity <= 0) { scene.remove(m); return false; } return true; });
  // elephants
  agents = agents.filter(a => a.state !== 'dead');
  let n = 0;
  for (const a of agents) { a.tick(dt, t); if (n >= MAX) continue; a.root.updateMatrixWorld(true); writeEle(a, n++); }
  for (const k of ['body', 'tail', 'tip', 'shadow']) IM[k].count = n; IM.trunk.forEach(m => m.count = n); IM.ear.count = n * 2; IM.legF.count = n * 2; IM.legH.count = n * 2; IM.shin.count = n * 4;
  for (const m of [IM.body, IM.tail, IM.tip, IM.shadow, IM.ear, IM.legF, IM.legH, IM.shin, ...IM.trunk]) m.instanceMatrix.needsUpdate = true;
  // camera
  const now = performance.now(); if (now > shotUntil) shot = 'overview';
  if (now > userUntil) { const [p, tg] = SHOTS[shot]; const wob = shot === 'overview' ? new THREE.Vector3(Math.sin(t * .05) * 8, 0, 0) : new THREE.Vector3(); camera.position.lerp(tmpP.copy(p).add(wob), dt * .9); controls.target.lerp(tg, dt * 1.2); }
  controls.update(); renderer.render(scene, camera);
}
function writeEle(a, n) {
  IM.body.setMatrixAt(n, a.body.matrixWorld); IM.tail.setMatrixAt(n, a.tail.matrixWorld); IM.tip.setMatrixAt(n, a.tip.matrixWorld);
  IM.ear.setMatrixAt(n * 2, a.earL.matrixWorld); IM.ear.setMatrixAt(n * 2 + 1, a.earR.matrixWorld);
  a.trunk.forEach((s, i) => IM.trunk[i].setMatrixAt(n, s.matrixWorld));
  let f = 0, h = 0; a.legs.forEach((L, i) => { (L.k === 'F' ? IM.legF : IM.legH).setMatrixAt(n * 2 + (L.k === 'F' ? f++ : h++), L.hip.matrixWorld); IM.shin.setMatrixAt(n * 4 + i, L.knee.matrixWorld); });
  const p = a.root.position, sc = a.root.scale.x * (a.state === 'down' ? 2.2 : 1.6); tmpM.compose(tmpP.set(p.x, p.y + .06, p.z), tmpQ.set(0, 0, 0, 1), tmpS.set(sc, 1, sc * (a.state === 'down' ? 1 : 1.3))); IM.shadow.setMatrixAt(n, tmpM);
}
function stepParticles(P, dt, spawn, vel, life) {
  const u = P.userData, pos = P.geometry.attributes.position;
  for (let i = 0; i < u.n; i++) {
    u.life[i] -= dt;
    if (u.life[i] <= 0) { if (u.on) { const s = spawn(), v = vel(); pos.setXYZ(i, s[0], s[1], s[2]); u.v.set(v, i * 3); u.life[i] = life * (.5 + R()); } else pos.setY(i, -999); continue; }
    pos.setXYZ(i, pos.getX(i) + u.v[i * 3] * dt, pos.getY(i) + u.v[i * 3 + 1] * dt, pos.getZ(i) + u.v[i * 3 + 2] * dt);
  }
  pos.needsUpdate = true;
}
function stepBurst(dt) { const P = world.burst, u = P.userData, pos = P.geometry.attributes.position; for (let i = 0; i < u.n; i++) { if (u.life[i] <= 0) { pos.setY(i, -999); continue; } u.life[i] -= dt; u.v[i * 3 + 1] -= 12 * dt; pos.setXYZ(i, pos.getX(i) + u.v[i * 3] * dt, pos.getY(i) + u.v[i * 3 + 1] * dt, pos.getZ(i) + u.v[i * 3 + 2] * dt); } pos.needsUpdate = true; }

window.WORLD = { mount, unmount, update, moment, reset, preload() {}, setShot, _agents: () => agents, _onRoad: () => agents.filter(a => !a.crossing && a.alive && Math.abs(a.root.position.x) < (world.roadHalf || 4) + .5).length, _dbg: () => ({ night, nightTo, shot, cap: capEl && capEl.className }), look(p, t) { userUntil = performance.now() + 1e9; camera.position.set(...p); controls.target.set(...t); } };
window.WORLDS = window.WORLDS || {}; window.WORLDS.herd = window.WORLD;
