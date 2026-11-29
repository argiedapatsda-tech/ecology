// RANGER FILES — CASE 09 "The Swarm": East African farmland at the desert edge. After rain the sand turns green, wingless hoppers
// hatch and march in bands; grown locusts rise into a dark swarm that strips the crops. Scouts, ground spray teams, slow
// locust fungus, spray planes (that also kill bees), a swarm from across the border, cyclone rain.
import { makeWorld, THREE, R, lerp, sleep } from './world-kit.js';
const FARM = { x0: -8, x1: 26, z0: -16, z1: 14 }, DESERT = -20, BORDER = -40, HIVES = [[20, 18], [23, 18.5], [26, 18]], CROPS = [];
function gy(x, z) { return Math.sin(x * .07) * .6 + Math.cos(z * .09) * .5 + (x < DESERT ? Math.sin(x * .3 + z * .2) * .8 : 0); }
const SIDE = { p: [0, 7, 13], t: [0, 0, 0] };
function bandOf(W, test) { const two = test && test({ x: BORDER - 1, z: 0 }) && !test({ x: BORDER + 5, z: 0 }), B = two ? W.band2 : W.band; if (!B) return null; return { x: B.x, z: B.z, z0: B.z - 4.5, z1: B.z + 4.5 }; }
function newHop(b) { const r = Math.sqrt(R()) * 4.2, a = R() * 6.28; return { dx: Math.cos(a) * r * 1.3, dz: Math.sin(a) * r, x: 0, z: 0, t: R() * 9, dead: 0, b }; }
function ensureBand(W, x0, z0, n = 160) { const two = x0 < BORDER; if (W.hop.filter(h => !h.dead && h.b === (two ? 2 : 1)).length > 40) { if (two && !W.band2) W.band2 = { x: x0, z: z0 }; return; } if (two) W.band2 = { x: x0, z: z0 }; else { W.band.x = x0; W.band.z = z0; } for (let i = 0; i < n; i++) { const h = newHop(two ? 2 : 1); const B = two ? W.band2 : W.band; h.x = B.x + h.dx; h.z = B.z + h.dz; W.hop.push(h); } }
// a spray team stands IN FRONT of the band (downwind, east), faces it and walks along its front; only hoppers inside the spray cloud die
async function sprayBand(K, W, test, dur, slow) {
  const b = bandOf(W, test); if (!b) { await sleep(dur); return; }
  W.freeze = true;   // the band stops marching while it is sprayed (hoppers huddle in the spray)
  const front = b.x + 6, zs = [b.z0 - 1, (b.z0 + b.z1) / 2 + 1];
  const ps = zs.map((z, i) => K.person(i, front, gy(front, z), z, -Math.PI / 2, 'spray', slow ? 0x3a7a3a : undefined));
  W.mistSrc = ps; W.mistDir = -1; (slow ? W.fungus : W.mist).userData.on = 1;
  K.shotAt([b.x + 1, 6.5, b.z + 13], [b.x + 1, 0, b.z], dur);   /* filmed from the side: the team on the right sprays left into the band */
  const t0 = performance.now(), span = Math.max(4, b.z1 - b.z0 + 2);
  while (performance.now() - t0 < dur) {
    const k = (performance.now() - t0) / dur;
    ps.forEach((p, i) => { p.position.z = zs[i] + Math.sin(k * Math.PI * 2 + i) * span * .35; p.position.x = front - k * 5; p.position.y = gy(p.position.x, p.position.z); });
    for (const p of ps) W.hop.filter(h => !h.dead && h.x < p.position.x + 1.5 && h.x > p.position.x - 4.5 && Math.abs(h.z - p.position.z) < 1.8 && (!test || test(h))).forEach(h => { if (slow) { if (!h.sick) h.sick = 2 + R() * 3; } else if (R() < .25) h.dead = .001; });
    await sleep(120);
  }
  W.mist.userData.on = 0; W.fungus.userData.on = 0; W.freeze = false;
}
makeWorld({
  name: 'locust', models: 'media/models/locust.glb', sky: 0xd8c8a8, fog: [50, 150], start: 'farm', autoShots: ['farm', 'band'], minDist: .3,
  shots: { side: [[0, 7, 13], [0, 0, 0]], farm: [[-30, 16, 34], [4, 1, 0]], band: [[-20, 2.6, 8], [-26, .2, 2]], crop: [[2, 2.4, 12], [8, .5, 4]], border: [[-30, 8, 18], [-42, .5, 0]], sky: [[-10, 4, 26], [2, 8, 0]], skyborder: [[-16, 6, 26], [-40, 7, 0]], hives: [[14, 4, 26], [22, .5, 17]] },
  build(K) {
    const { scene, W } = K;
    const g = new THREE.PlaneGeometry(200, 140, 140, 100); g.rotateX(-Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3); W.dry = new Float32Array(p.count * 3); W.green = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, gy(x, z)); const d = new THREE.Color(x < DESERT ? 0xd8b880 : 0xb09a6a), gr = new THREE.Color(x < DESERT ? 0x9aa860 : 0x7a9a4a); W.dry.set([d.r, d.g, d.b], i * 3); W.green.set([gr.r, gr.g, gr.b], i * 3); }
    c.set(W.dry); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); W.land = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(W.land);
    // maize/sorghum plots: stalks with leaves; health shows how much is eaten
    for (let x = FARM.x0; x < FARM.x1; x += .9) for (let z = FARM.z0; z < FARM.z1; z += .9) CROPS.push({ x: x + R() * .3, z: z + R() * .3, r: R() });
    W.crop = K.inst(new THREE.ConeGeometry(.28, 1.8, 5).translate(0, .9, 0), CROPS.length, new THREE.MeshLambertMaterial({ color: 0xffffff }));
    // huts, acacia trees, border posts, beehives
    for (let i = 0; i < 6; i++) { const h = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 1.8, 14), new THREE.MeshLambertMaterial({ color: 0x9a6a3a })); b.position.y = .9; h.add(b); const r2 = new THREE.Mesh(new THREE.ConeGeometry(2.1, 1.6, 14), new THREE.MeshLambertMaterial({ color: 0xc9a45a })); r2.position.y = 2.6; h.add(r2); h.position.set(30 + (i % 3) * 5, 0, -6 + (i >> 1) * 6); scene.add(h); }
    const acacia = K.inst(new THREE.CylinderGeometry(2.4, 2.8, .6, 10).translate(0, 4, 0), 40, new THREE.MeshLambertMaterial({ color: 0x4a6a2a })); for (let i = 0; i < 40; i++) { const x = -60 + R() * 120, z = (R() < .5 ? -1 : 1) * (20 + R() * 30); K.place(acacia, i, x, gy(x, z), z, 0, .7 + R() * .5); } acacia.count = 40;
    for (let z = -30; z < 30; z += 4) { const post = new THREE.Mesh(new THREE.BoxGeometry(.2, 1.6, .2), new THREE.MeshLambertMaterial({ color: 0xffffff })); post.position.set(BORDER, gy(BORDER, z) + .8, z); scene.add(post); }
    HIVES.forEach(([x, z]) => { const hv = new THREE.Mesh(new THREE.BoxGeometry(.8, .7, .6), new THREE.MeshLambertMaterial({ color: 0xe0c060 })); hv.position.set(x, gy(x, z) + .35, z); scene.add(hv); });
    W.bees = K.particles(120, 0x222200, .08, 1); W.bees.userData.on = 1; W.beeLife = 1;
    // locusts: hopper bands on the ground + adult swarm (instanced models near, a cloud of points far)
    W.hop = []; W.band = { x: DESERT - 8, z: 0 }; W.band2 = null; W.hIM = K.inst(K.G.locust, 500, K.mat()); W.fly = []; W.fIM = K.inst(K.G.locust, 500, K.mat());
    W.cloud = K.particles(8000, 0x24190a, .75, .95); W.cloud.userData.on = 0;
    W.mist = K.particles(900, 0xffffff, .5, .65); W.fungus = K.particles(600, 0xcfe4ff, .5, .65);
    W.plane = new THREE.Group(); const fu = new THREE.Mesh(new THREE.BoxGeometry(5, .8, .9), new THREE.MeshLambertMaterial({ color: 0xe8e8e8 })); W.plane.add(fu); const wi = new THREE.Mesh(new THREE.BoxGeometry(1.2, .12, 9), new THREE.MeshLambertMaterial({ color: 0xe8b030 })); W.plane.add(wi); W.plane.position.set(0, -50, 0); scene.add(W.plane);
    W.health = 1; W.greenK = 0;
  },
  update(K, S, ctx) {
    const W = K.W; K.note('Locusts shown 3× life size; the swarm cloud = millions of locusts');
    W.health = S.Cr; W.X = S.X; W.greenTo = S.t >= 1 && S.t <= 4 ? 1 : .2; const hopper = S.X < 30;
    const nh = hopper ? Math.min(500, Math.round(S.X * 25)) : 0, nf = hopper ? 0 : Math.min(500, Math.round(S.X * 2));
    while (W.hop.filter(h => !h.dead && h.b === 1).length < nh) W.hop.push(newHop(1));
    const lh = W.hop.filter(h => !h.dead && h.b === 1); if (lh.length > nh) lh.slice(0, lh.length - nh).forEach(h => h.dead = .001);
    while (W.fly.filter(f => !f.dead).length < nf) W.fly.push({ x: FARM.x0 + R() * 30, y: 2 + R() * 8, z: FARM.z0 + R() * 26, a: R() * 6, t: R() * 9, dead: 0 });
    const lf = W.fly.filter(f => !f.dead); if (lf.length > nf) lf.slice(0, lf.length - nf).forEach(f => f.dead = .001);
    W.cloud.userData.on = hopper ? 0 : 1; W.cloudN = Math.min(1, .35 + S.X / 200); if (S.bees !== undefined) W.beeLife = S.bees;
  },
  reset(K) { K.W.hop = []; K.W.fly = []; K.W.band = { x: DESERT - 8, z: 0 }; K.W.band2 = null; },
  acts: {
    async green(K, s, dur) { K.env.rainTo = 1; K.W.greenTo = 1; K.W.band.x = DESERT - 8; for (let i = 0; i < 200; i++) { const h = newHop(1); h.small = 1; K.W.hop.push(h); } K.focus([new THREE.Vector3(K.W.band.x, 0, K.W.band.z)], dur, 11, .5); await sleep(dur); },
    async stripped(K, s, dur) { K.setShot('crop', dur); K.W.health = .05; K.W.fly.forEach((f, i) => { if (i % 2) f.dead = .001; }); await sleep(dur); },
    async scout(K, s, dur) { const W = K.W; ensureBand(W, DESERT - 4, 0); const b = bandOf(W); const p = K.person(0, b.x + 3.5, gy(b.x + 3.5, b.z + 2.5), b.z + 2.5, 0, 'stick'); p.rotation.y = Math.atan2(b.x - p.position.x, b.z - p.position.z); K.focus([new THREE.Vector3(b.x + 2, 0, b.z)], dur, 11, .5); W.freeze = true; await sleep(dur); W.freeze = false; },
    async groundspray(K, s, dur) { const W = K.W; ensureBand(W, DESERT - 4, 0); await sprayBand(K, W, null, dur, false); },
    async fungus(K, s, dur) { const W = K.W; ensureBand(W, DESERT - 4, 0); await sprayBand(K, W, null, dur, true); },
    async plane(K, s, dur) {
      const W = K.W; if (W.fly.filter(f => !f.dead).length < 100) for (let i = 0; i < 200; i++) W.fly.push({ x: FARM.x0 + R() * 30, y: 2 + R() * 8, z: FARM.z0 + R() * 26, a: R() * 6, t: R() * 9, dead: 0 });
      W.cloud.userData.on = 1; K.setShot('sky', dur * .6); W.planeT = 0; W.planeZ = 0; const t0 = performance.now();
      while (performance.now() - t0 < dur * .6) { const px = W.plane.position.x; K.shotAt([px - 10, 17, 20], [px + 3, 8, 0], 500);   /* camera follows the spray plane */ W.fly.filter(f => !f.dead && Math.abs(f.x - px) < 3 && Math.abs(f.z - W.planeZ) < 6).forEach(f => { if (R() < .3) f.dead = .001; }); await sleep(100); }
      K.setShot('hives', dur * .4); W.beeLife = .3; await sleep(dur * .4); W.planeT = null; W.plane.position.y = -50;
    },
    async border(K, s, dur) { const W = K.W; ensureBand(W, BORDER - 8, 0, 200); const b = bandOf(W, h => h.x < BORDER + 2); K.focus([new THREE.Vector3(b.x, 0, b.z)], dur, 14, .5); await sleep(dur); },
    async help(K, s, dur) { const W = K.W; ensureBand(W, BORDER - 8, 0, 200); await sprayBand(K, W, h => h.x < BORDER + 2, dur, false); },
    async invade(K, s, dur) { K.setShot('skyborder', dur); const W = K.W; W.hop.filter(h => h.b === 2).forEach(h => h.dead = .001); W.cloud.userData.on = 1; for (let i = 0; i < 250; i++) W.fly.push({ x: BORDER - 10 - R() * 20, y: 3 + R() * 8, z: -10 + R() * 20, a: 0, t: R() * 9, dead: 0, invade: 1 }); await sleep(dur); },
    async cyclone(K, s, dur) { K.setShot('farm', dur); K.env.rainTo = 1; K.env.nightTo = .3; K.W.greenTo = 1; await sleep(dur); },
    async win(K, s, dur) { K.setShot('crop', dur); K.W.health = Math.max(K.W.health, .8); await sleep(dur); },
    async lose(K, s, dur) { K.setShot('crop', dur); K.W.health = .05; await sleep(dur); }
  },
  tick(K, dt, t) {
    const W = K.W;
    W.greenK = lerp(W.greenK, W.greenTo || 0, dt * .8);
    if ((t * 2 | 0) !== W.gt) { W.gt = t * 2 | 0; const col = W.land.geometry.attributes.color; for (let i = 0; i < col.count * 3; i++) col.array[i] = W.dry[i] + (W.green[i] - W.dry[i]) * W.greenK; col.needsUpdate = true; }
    // crops: green and tall when healthy, cut down and brown where eaten
    let ci = 0; for (const c of CROPS) { const ok = c.r < W.health; K.place(W.crop, ci, c.x, gy(c.x, c.z), c.z, c.r * 6, ok ? [1, 1, 1] : [.6, .2, .6]); W.crop.setColorAt(ci++, ok ? C_CROP : C_STRIP); } W.crop.count = ci; W.crop.instanceMatrix.needsUpdate = true; if (W.crop.instanceColor) W.crop.instanceColor.needsUpdate = true;
    // hopper band: marches together across the ground toward the farm
    if (!W.freeze) { W.band.x += .7 * dt; if (W.band.x > FARM.x0 - 4) W.band.x = DESERT - 12; if (W.band2) W.band2.x = Math.min(BORDER - 4, W.band2.x + .5 * dt); }
    let hi = 0; for (const h of W.hop) { const B = h.b === 2 ? (W.band2 || W.band) : W.band; if (h.dead) { h.dead += dt; if (h.dead > 1.4) { h.gone = 1; continue; } } else { if (h.sick) { h.sick -= dt; if (h.sick <= 0) h.dead = .001; } h.t += dt; h.dx += Math.sin(h.t * 2.3) * .05 * dt; h.x = B.x + h.dx; h.z = B.z + h.dz + Math.sin(h.t * 3) * .05; }
      const hop = h.dead ? 0 : Math.max(0, Math.sin(h.t * 6)) * .12; if (hi < 500) { K.place(W.hIM, hi, h.x, gy(h.x, h.z) + .03 + hop, h.z, 0, h.small ? 1.6 : 2.6, h.dead ? 3 : 0, 0); W.hIM.setColorAt(hi++, h.dead ? C_DEADL : h.sick ? C_SICKL : C_LIVEL); } }
    W.hop = W.hop.filter(h => !h.gone); W.hIM.count = hi; W.hIM.instanceMatrix.needsUpdate = true; if (W.hIM.instanceColor) W.hIM.instanceColor.needsUpdate = true;
    // flying swarm: swirls over the farm, dips to eat; invaders stream in from the border
    let fi = 0; for (const f of W.fly) { if (f.dead) { f.dead += dt; f.y = Math.max(gy(f.x, f.z), f.y - dt * 5); if (f.dead > 3) { f.gone = 1; continue; } } else { f.t += dt; if (f.invade) { f.x += 6 * dt; if (f.x > FARM.x0) f.invade = 0; } else { f.a += dt * (.4 + Math.sin(f.t) * .3); f.x += Math.cos(f.a) * 3 * dt; f.z += Math.sin(f.a) * 3 * dt; f.x = Math.max(FARM.x0 - 6, Math.min(FARM.x1 + 4, f.x)); f.z = Math.max(FARM.z0 - 4, Math.min(FARM.z1 + 4, f.z)); } f.y = lerp(f.y, 1 + (Math.sin(f.t * .5) + 1) * 4, dt); }
      if (fi < 500) K.place(W.fIM, fi++, f.x, f.y, f.z, -f.a, 4, f.dead ? 3 : 0, Math.sin(f.t * 30) * .3); }
    W.fly = W.fly.filter(f => !f.gone); W.fIM.count = fi; W.fIM.instanceMatrix.needsUpdate = true;
    const n = Math.max(W.cloudN || .5, W.fly.length ? .6 : 0), inv = W.fly.find(f => f.invade); K.stepP(W.cloud, dt, () => R() < n ? (inv ? [inv.x - 8 + R() * 16, 2 + R() * 10, -12 + R() * 24] : [FARM.x0 + R() * 34, 1 + R() * 12, FARM.z0 + R() * 30]) : [0, -999, 0], () => [(R() - .5) * 4, (R() - .5) * 2, (R() - .5) * 4], 3);
    // sprays
    const src = W.mistSrc || []; K.stepP(W.mist, dt, () => { const p = src[R() * src.length | 0]; return p ? [p.position.x - .6 - R() * 1.5, .5 + R() * .6, p.position.z + (R() - .5) * 2.2] : [0, -999, 0]; }, () => [-1.4 - R(), -.2, (R() - .5) * .4], 2.2);
    K.stepP(W.fungus, dt, () => { const p = src[R() * src.length | 0]; return p ? [p.position.x - .6 - R() * 1.5, .5 + R() * .6, p.position.z + (R() - .5) * 2.2] : [0, -999, 0]; }, () => [-1.4 - R(), -.2, (R() - .5) * .4], 2.2);
    if (W.planeT !== null && W.planeT !== undefined) { W.planeT += dt; W.plane.position.set(FARM.x0 - 14 + W.planeT * 12, 11, W.planeZ || 0); for (let q = 0; q < 6; q++) K.burst(W.mist, W.plane.position.x - 1, 10.4, (W.planeZ || 0) + (R() - .5) * 9, 1, 1.5); }
    K.stepP(W.bees, dt, () => { const h = HIVES[R() * 3 | 0]; return R() < W.beeLife ? [h[0] + (R() - .5) * 3, .5 + R() * 1.5, h[1] + (R() - .5) * 3] : [0, -999, 0]; }, () => [(R() - .5) * 2, (R() - .5), (R() - .5) * 2], 1.5);
  }
});
const C_LIVEL = new THREE.Color(1, 1, 1), C_DEADL = new THREE.Color(.18, .13, .08), C_SICKL = new THREE.Color(1, .45, .35), C_CROP = new THREE.Color(0x6f9a3a), C_STRIP = new THREE.Color(0x8a7046);
