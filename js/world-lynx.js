// RANGER FILES — CASE 07 "The Hunter and the Hare": a snowy northern forest. White snowshoe hares bound around eating willow
// shrubs; lynx stalk and pounce; numbers rise and fall in turn. Trappers set trap lines, the trading post piles up pelts,
// dense spruce refuges hide hares, a closed-trapping sign, a forest fire.
import { makeWorld, Critter, THREE, R, lerp, sleep } from './world-kit.js';
const REF = { x: -18, z: -10, r: 8 }, POST = [22, 14], SHRUBS = [];
function gy(x, z) { return Math.sin(x * .08) * 1.1 + Math.cos(z * .07) * .9; }
makeWorld({
  name: 'lynx', models: 'media/models/lynx.glb', sky: 0xc9d6e2, fog: [40, 120], start: 'forest', autoShots: ['forest', 'close'],
  shots: { forest: [[-26, 18, 34], [0, 0, 0]], close: [[-6, 3.5, 9], [0, .3, 2]], refuge: [[-13, 27, 7], [-18, 0, -10]], post: [[14, 5, 6], [22, 1, 14]], traps: [[4, 4, 16], [10, .3, 6]], fire: [[27, 21, 6], [8, 1, -20]] },
  build(K) {
    const { scene, W } = K;
    const g = new THREE.PlaneGeometry(160, 120, 100, 80); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, gy(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xeef2f6 })));
    // spruce forest (dark), the refuge is a very dense patch; willow shrubs = hare food
    const sp = K.inst(new THREE.ConeGeometry(1.2, 6, 7).translate(0, 3, 0), 600, new THREE.MeshLambertMaterial({ color: 0x2c4430 })); let k = 0;
    for (let i = 0; i < 380; i++) { const a = R() * 6.28, d = 24 + R() * 40, x = Math.cos(a) * d, z = Math.sin(a) * d * .8; if (Math.hypot(x - POST[0], z - POST[1]) < 14) continue; K.place(sp, k++, x, gy(x, z), z, 0, .7 + R() * .7); }
    W.refuge = []; for (let i = 0; i < 200; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * REF.r; W.refuge.push([REF.x + Math.cos(a) * d, REF.z + Math.sin(a) * d, .5 + R() * .6]); }
    W.sp = sp; W.spBase = k;
    for (let i = 0; i < 240; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 22; SHRUBS.push({ x: Math.cos(a) * d, z: Math.sin(a) * d * .8, r: R(), s: .35 + R() * .35 }); }
    const sg = new THREE.ConeGeometry(.5, 1.1, 6, 1, true); sg.translate(0, .55, 0); W.shrub = K.inst(sg, SHRUBS.length, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    // trading post, trap line, closed sign
    const post = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, 5), new THREE.MeshLambertMaterial({ color: 0x6b4a2e })); post.position.set(POST[0], 1.6 + gy(POST[0], POST[1]), POST[1]); scene.add(post);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(4.6, 1.8, 4), new THREE.MeshLambertMaterial({ color: 0xeef2f6 })); rf.position.set(POST[0], 4.1 + gy(POST[0], POST[1]), POST[1]); rf.rotation.y = Math.PI / 4; scene.add(rf);
    W.pelts = K.inst(new THREE.BoxGeometry(.9, .06, .6), 80, new THREE.MeshLambertMaterial({ color: 0xb8a48a }));
    W.traps = K.inst(new THREE.BoxGeometry(.5, .25, .35), 20, new THREE.MeshLambertMaterial({ color: 0x5a4a3a })); W.trapPos = Array.from({ length: 12 }, (_, i) => [2 + i * 1.8, 6 + Math.sin(i) * 3]);
    W.sign = new THREE.Group(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.6), new THREE.MeshLambertMaterial({ color: 0x5a4a3a })); pole.position.y = .8; W.sign.add(pole); const board = new THREE.Mesh(new THREE.BoxGeometry(1.2, .6, .05), new THREE.MeshLambertMaterial({ color: 0xc0392b })); board.position.y = 1.5; W.sign.add(board); W.sign.position.set(6, gy(6, 8), 9); W.sign.visible = false; scene.add(W.sign);
    W.hares = []; W.lynx = []; W.hIM = K.inst(K.G.hare, 160, K.mat({ roughness: .95 })); W.lIM = K.inst(K.G.lynx, 40, K.mat());
    W.fire = K.particles(900, 0xff6a14, 3.2, .9); W.fire.material.opacity = .42; W.fire.material.size *= .6; W.smoke = K.particles(150, 0x55504a, 5, .3); W.burn = 0; W.fireL = new THREE.PointLight(0xff6a20, 0, 40); W.fireL.position.set(8, 5, -20); scene.add(W.fireL);
    W.nPelts = 0;
  },
  update(K, S, ctx) {
    const W = K.W, wantH = Math.min(160, Math.round(S.H)), wantL = Math.min(40, Math.round(S.L * 1.2));
    K.note('Each hare you see = 1 million hares · each lynx = about 800 lynx');
    const lh = W.hares.filter(h => h.alive); for (let i = lh.length; i < wantH; i++) { const a = R() * 6.28, d = Math.sqrt(R()) * 20; W.hares.push(new Critter(Math.cos(a) * d, 0, Math.sin(a) * d * .8, { s: 1.2, mode: 'hop', baby: lh.length > 4 })); }
    if (lh.length > wantH) { const v = lh.sort(() => R() - .5).slice(0, lh.length - wantH); v.forEach(h => { const ly = W.lynx.find(l => !l.dead && !l.prey); if (ly && R() < .6) ly.prey = h; else { h.kill(); K.mark(h.x, gy(h.x, h.z), h.z, .4); } }); }
    const ll = W.lynx.filter(l => !l.dead); for (let i = ll.length; i < wantL; i++) { const a = R() * 6.28, d = 10 + R() * 12; W.lynx.push({ x: Math.cos(a) * d, z: Math.sin(a) * d * .8, a: 0, t: R() * 9, dead: 0, prey: null }); }
    if (ll.length > wantL) ll.slice(0, ll.length - wantL).forEach(l => { l.dead = .001; K.mark(l.x, gy(l.x, l.z), l.z, .6); });
    W.trapsOn = ctx.phase !== 'observe' && (ctx.ctl.quota || 0) < 3 || ctx.phase === 'observe';
    W.refugeOn = ctx.phase !== 'observe' && (ctx.ctl.refuge || 0) > 0; W.sign.visible = ctx.phase !== 'observe' && !!ctx.ctl.closed && S.L < 4;
    W.nPelts = Math.min(80, Math.round((S.pelts || 0) / 2)); W.food = Math.max(.15, 1 - S.H / 200);
  },
  reset(K) { K.W.hares = []; K.W.lynx = []; },
  acts: {
    async boom(K, s, dur) { K.setShot('close', dur); const W = K.W; for (let i = 0; i < 30; i++) { const m = W.hares.find(h => h.alive) || { x: 0, z: 0 }; W.hares.push(new Critter(m.x + (R() - .5) * 2, 0, m.z + (R() - .5) * 2, { s: .6, mode: 'hop', grow: 1 })); } await sleep(dur); },
    async lag(K, s, dur) { K.setShot('forest', dur); const W = K.W; for (let i = 0; i < 6; i++) W.lynx.push({ x: (R() - .5) * 20, z: (R() - .5) * 16, a: 0, t: R() * 9, dead: 0, kitten: 1 }); await sleep(dur); },
    async hunt(K, s, dur) { K.setShot('close', dur); const W = K.W; const h = W.hares.filter(x => x.alive).sort((a, b) => Math.hypot(a.x, a.z - 2) - Math.hypot(b.x, b.z - 2)).slice(0, 2); const l = W.lynx.filter(x => !x.dead).slice(0, 2); if (!l.length) l.push(W.lynx[W.lynx.push({ x: -6, z: 2, a: 0, t: 0, dead: 0 }) - 1]); l.forEach((x, i) => { x.x = h[i % h.length].x - 5; x.z = h[i % h.length].z; x.prey = h[i % h.length]; }); await sleep(dur); },
    async nolynx(K, s, dur) { K.setShot('forest', dur); K.W.lynx.forEach(l => l.hide = 1); for (let i = 0; i < 40; i++) K.W.hares.push(new Critter((R() - .5) * 36, 0, (R() - .5) * 28, { s: 1.2, mode: 'hop' })); K.W.food = .1; await sleep(dur); K.W.lynx.forEach(l => l.hide = 0); },
    async traps(K, s, dur) { K.setShot('traps', dur); const W = K.W; K.person(0, 2, gy(2, 8), 8, Math.PI / 2, 'basket'); K.walk(K.people[0], 20, 8, dur * .9, gy); const v = W.lynx.filter(l => !l.dead).slice(0, 2); v.forEach((l, i) => { const tp = W.trapPos[3 + i * 4]; l.x = tp[0] - 4; l.z = tp[1]; l.goal = tp; }); await sleep(2800); v.forEach(l => { l.dead = .001; K.mark(l.x, gy(l.x, l.z), l.z, .6); }); await sleep(dur - 2800); },
    async greedy(K, s, dur) { K.setShot('traps', dur); const W = K.W; [0, 1, 2].forEach(i => K.person(i, 2 + i * 6, gy(2 + i * 6, 7), 7, Math.PI / 2, 'basket')); const v = W.lynx.filter(l => !l.dead).slice(0, Math.ceil(W.lynx.length * .5)); v.forEach((l, i) => { l.x = 3 + (i % 5) * 2.4 + R(); l.z = 4 + (i / 5 | 0) * 1.6 + R() * .5; });   /* the trapped lynx are shown at the trap line, in view */ await sleep(1500); v.forEach((l, i) => setTimeout(() => { l.dead = .001; K.mark(l.x, gy(l.x, l.z), l.z, .6); }, i * 250)); W.nPelts = Math.min(80, W.nPelts + 30); await sleep(dur - 1500); },
    async keep(K, s, dur) { K.setShot('post', dur); K.person(0, POST[0] - 3, gy(POST[0] - 3, POST[1] - 4), POST[1] - 4, 0, 'basket'); await sleep(dur); },
    async traders(K, s, dur) { K.setShot('post', dur); K.person(0, POST[0] - 2, gy(POST[0] - 2, POST[1] - 4), POST[1] - 4, 0); K.person(1, POST[0] + 1, gy(POST[0] + 1, POST[1] - 4), POST[1] - 4, Math.PI); await sleep(dur); },
    async refuge(K, s, dur) { K.setShot('refuge', dur); const W = K.W; W.refugeOn = true; W.hares.filter(h => h.alive).slice(0, 20).forEach(h => h.goto(REF.x + (R() - .5) * 8, REF.z + (R() - .5) * 8, 3, 'hold')); const l = W.lynx.find(x => !x.dead); if (l) { l.x = REF.x + 12; l.z = REF.z; l.circle = 1; } await sleep(dur); if (l) l.circle = 0; W.hares.forEach(h => { if (h.state === 'hold') h.state = 'idle'; }); },
    async closed(K, s, dur) { K.setShot('traps', dur); K.W.sign.visible = true; K.person(0, 8, gy(8, 9), 9.5, Math.PI); await K.walk(K.people[0], 20, 20, dur * .8, gy); },
    async fire(K, s, dur) { K.setShot('fire', dur); const W = K.W; W.fire.userData.on = 1; W.smoke.userData.on = 1; K.env.nightTo = .4; W.hares.filter(h => h.alive).forEach(h => { h.goto(h.x + 10, h.z + 20, 5, 'idle'); h.flee = 1; }); const v = W.hares.filter(h => h.alive).slice(0, 10); v.forEach((h, i) => { h.x = 2 + (i % 5) * 2.2; h.z = -12 - (i / 5 | 0) * 2.5; h.goto(h.x + 3, h.z + 6, 1, 'hold'); }); await sleep(2500); K.focus(v.map(h => new THREE.Vector3(h.x, 0, h.z)), dur - 2500, 14); v.forEach((h, i) => setTimeout(() => { h.kill(); K.mark(h.x, gy(h.x, h.z), h.z, .4); }, i * 150)); W.burn = 1; await sleep(dur - 2500); W.fire.userData.on = 0; W.smoke.userData.on = 0; },
    async win(K, s, dur) { K.setShot('forest', dur); await sleep(dur); },
    async lose(K, s, dur) { K.setShot('traps', dur); K.W.lynx.forEach(l => { if (!l.dead) { l.dead = .001; K.mark(l.x, gy(l.x, l.z), l.z, .6); } }); await sleep(dur); }
  },
  tick(K, dt, t) {
    const W = K.W;
    // refuge: dense spruce patch
    let k = W.spBase; if (W.refugeOn) for (const [x, z, s] of W.refuge) K.place(W.sp, k++, x, gy(x, z), z, 0, s); W.sp.count = k; W.sp.instanceMatrix.needsUpdate = true;
    // shrubs: the more hares, the more are bitten down to stems
    let si = 0; for (const s of SHRUBS) { const left = s.r < (W.food || .8); K.place(W.shrub, si, s.x, gy(s.x, s.z), s.z, s.r * 6, left ? s.s : [s.s * .5, s.s * .25, s.s * .5]); W.shrub.setColorAt(si++, left ? C_SHRUB : C_STEM); } W.shrub.count = si; W.shrub.instanceMatrix.needsUpdate = true; if (W.shrub.instanceColor) W.shrub.instanceColor.needsUpdate = true;
    // hares: bound (hop), nibble shrubs, flee lynx; babies grow
    let hi = 0;
    for (const h of W.hares) {
      if (h.dead) { h.dead += dt; if (h.dead > 18) { h.gone = 1; continue; } }
      else { if (h.grow) h.s = Math.min(1.2, h.s + dt * .02); h.tick(dt, c => { const a = R() * 6.28, d = Math.sqrt(R()) * 22; return [Math.cos(a) * d, Math.sin(a) * d * .8, 1.5 + R() * 1.5]; }); }
      const hop = h.speed > .3 ? Math.abs(Math.sin(h.t * 9)) * .25 * Math.min(1, h.speed / 2) : 0;
      if (hi < 160) K.place(W.hIM, hi++, h.x, gy(h.x, h.z) + hop, h.z, h.a - Math.PI / 2, h.s, h.dead ? 1.5 : 0, h.speed > .3 ? Math.sin(h.t * 9) * .2 : 0);
    }
    W.hares = W.hares.filter(h => !h.gone); W.hIM.count = hi; W.hIM.instanceMatrix.needsUpdate = true;
    // lynx: patrol slowly, stalk, then pounce
    let li = 0;
    for (const l of W.lynx) {
      if (l.hide) continue;
      if (l.dead) { l.dead += dt; if (l.dead > 18) { l.gone = 1; continue; } }
      else {
        let tx, tz, sp;
        if (l.goal) { tx = l.goal[0]; tz = l.goal[1]; sp = 1.5; }
        else if (l.circle) { l.t += dt * .6; tx = REF.x + Math.cos(l.t) * (REF.r + 2); tz = REF.z + Math.sin(l.t) * (REF.r + 2); sp = 2; }
        else if (l.prey && l.prey.alive) { tx = l.prey.x; tz = l.prey.z; const d = Math.hypot(tx - l.x, tz - l.z); sp = d < 6 ? 7 : 1.2; if (d < 6 && !l.prey.flee) { l.prey.flee = 1; l.prey.goto(l.prey.x + (R() - .5) * 20, l.prey.z + (R() - .5) * 20, 4.5, 'idle'); } if (d < .6) { l.prey.kill(); K.mark(l.prey.x, gy(l.prey.x, l.prey.z), l.prey.z, .4); l.prey = null; } }
        else { l.prey = null; l.t += dt * .1; tx = Math.cos(l.t + l.x * .1) * 16; tz = Math.sin(l.t * 1.2) * 12; sp = 1.1; }
        const a = Math.atan2(tx - l.x, tz - l.z); l.a = a; if (Math.hypot(tx - l.x, tz - l.z) > .3) { l.x += Math.sin(a) * sp * dt; l.z += Math.cos(a) * sp * dt; }
      }
      K.place(W.lIM, li++, l.x, gy(l.x, l.z), l.z, l.a - Math.PI / 2, l.kitten ? .6 : 1.3, l.dead ? 1.5 : 0, 0);
    }
    W.lynx = W.lynx.filter(l => !l.gone); W.lIM.count = li; W.lIM.instanceMatrix.needsUpdate = true;
    // traps along the line, pelts piled at the trading post
    let ti = 0; if (W.trapsOn) for (const [x, z] of W.trapPos) K.place(W.traps, ti++, x, gy(x, z) + .12, z, 0, 1); W.traps.count = ti; W.traps.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < W.nPelts; i++) K.place(W.pelts, i, POST[0] - 2.4 + (i % 4) * 1.1, gy(POST[0], POST[1] - 3) + .05 + (i / 8 | 0) * .07, POST[1] - 3.4 + ((i >> 2) % 2) * .7, (i % 3) * .2, 1); W.pelts.count = W.nPelts; W.pelts.instanceMatrix.needsUpdate = true;
    K.stepP(W.fire, dt, () => [-4 + R() * 24, R() * 2, -30 + R() * 22], () => [(R() - .5) * .5, 2 + R() * 3, (R() - .5) * .5], 1.1);
    K.stepP(W.smoke, dt, () => [-4 + R() * 24, 4 + R() * 3, -30 + R() * 22], () => [.6, 1.4 + R(), .3], 6);
    W.fireL.intensity = lerp(W.fireL.intensity, W.fire.userData.on ? 800 : 0, dt * 3);
  }
});
const C_SHRUB = new THREE.Color(0x8a5a3a), C_STEM = new THREE.Color(0x5a4636);   /* red-brown willow twigs in winter */
