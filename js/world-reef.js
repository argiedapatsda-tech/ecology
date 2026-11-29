// RANGER FILES — CASE 10 "Crown of Thorns": a coral reef. Spiny crown-of-thorns starfish crawl over the corals leaving white
// feeding scars; farm fertiliser run-off feeds a green plankton bloom (starfish larvae food); divers inject starfish; triton snails
// and fish eat young starfish; a marine heatwave bleaches the coral white.
import { makeWorld, Critter, THREE, R, lerp, sleep } from './world-kit.js';
const CORALS = [], SHORE = 34;
function by(x, z) { return -6 + Math.sin(x * .15) * 1.2 + Math.cos(z * .13) * 1 + Math.min(7.4, Math.max(0, x - 20) * .55); }
makeWorld({
  name: 'starfish', models: 'media/models/reef.glb', sky: 0x2f7f9a, nightSky: 0x0b2030, murkColor: new THREE.Color(0x5f8a4a), fog: [8, 50], fov: 55, start: 'reef', autoShots: ['reef', 'close'],
  shots: { reef: [[-14, -1.5, 16], [0, -5.5, 0]], close: [[-3, -3.6, 5], [0, -5.6, 1]], shore: [[20, 4, 20], [40, 1.5, 2]], divers: [[-5, -3, 6], [-1, -5.2, 0]], wide: [[-22, 1, 22], [0, -5, -2]] },
  build(K) {
    const { scene, W } = K;
    const g = new THREE.PlaneGeometry(120, 90, 100, 70); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, by(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xd8c8a0 })));
    W.surf = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshStandardMaterial({ color: 0x9ad8e8, transparent: true, opacity: .3, side: THREE.DoubleSide })); W.surf.rotation.x = -Math.PI / 2; scene.add(W.surf);
    // coast: sugarcane farm on the shore, a river mouth
    const farm = new THREE.Mesh(new THREE.BoxGeometry(30, 1, 60), new THREE.MeshLambertMaterial({ color: 0x7a9a3a })); farm.position.set(SHORE + 18, 1.6, 0); scene.add(farm); const rows = K.inst(new THREE.ConeGeometry(.3, 2.4, 5).translate(0, 1.2, 0), 900, new THREE.MeshLambertMaterial({ color: 0x8ab04a })); let ri = 0; for (let x = SHORE + 6; x < SHORE + 32; x += 1.1) for (let z = -28; z < 28; z += 2) K.place(rows, ri++, x, 2.1, z, 0, 1); rows.count = ri;
    W.tractor = new THREE.Group(); const tb = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.6, 1.6), new THREE.MeshLambertMaterial({ color: 0xc0392b })); tb.position.y = 1; W.tractor.add(tb); W.tractor.position.set(SHORE + 4, 2.1, 6); scene.add(W.tractor);
    // corals: branching, table, brain — alive (coloured), eaten (white scar), dead (grey-green algae)
    const types = ['branch', 'table', 'brain'];
    for (let i = 0; i < 950; i++) { const x = -26 + R() * 42, z = -20 + R() * 38, rt = R(); CORALS.push({ x, z, t: rt < .55 ? 'branch' : rt < .8 ? 'table' : 'brain', r: R(), s: 1.1 + R() * 1.4, a: R() * 6 }); }
    W.cIM = {}; for (const t of types) W.cIM[t] = K.inst(K.G[t], CORALS.length, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }));
    W.sf = []; W.sIM = K.inst(K.G.starfish, 100, K.mat({ roughness: .6 })); W.tri = []; W.tIM = K.inst(K.G.triton, 10, K.mat({ roughness: .4 }));
    W.fish = Array.from({ length: 40 }, () => ({ x: (R() - .5) * 30, y: -3 - R() * 2, z: (R() - .5) * 30, a: R() * 6, sp: .8 + R() })); W.fIM = K.inst(K.G.fish, 40, K.mat({ roughness: .4 }));
    W.plankton = K.particles(2500, 0x9adf7a, .12, .7); W.plume = K.particles(1200, 0x8a7a40, .9, .35); W.inject = K.particles(150, 0xffffff, .1, 1);
    W.Co = .75; W.bleach = 0;
  },
  update(K, S, ctx) {
    const W = K.W, per = Math.max(1, Math.ceil(S.Sf / 90)), want = Math.min(90, Math.round(S.Sf / per));
    K.note(`Each starfish you see = ${per} starfish per hectare`);
    const ls = W.sf.filter(s => s.alive); for (let i = ls.length; i < want; i++) { const c = CORALS[R() * CORALS.length | 0]; W.sf.push(new Critter(c.x, 0, c.z, { s: 1 + R() * .3, mode: 'crawl' })); }
    if (ls.length > want) ls.slice(0, ls.length - want).forEach(s => s.kill());
    W.Co = S.Co; W.plankton.userData.on = (S.farm > 0 || !(ctx.ctl && ctx.ctl.runoff) || ctx.phase === 'observe') ? 1 : 0; K.env.murkTo = W.plankton.userData.on ? .35 : 0;
    W.diverOn = !!(ctx.ctl && ctx.ctl.divers) && ctx.phase !== 'observe'; if (W.patrol === undefined) W.patrol = true;
    const nt = ctx.ctl && ctx.ctl.triton && ctx.phase !== 'observe' ? 6 : 1; while (W.tri.length < nt) W.tri.push(new Critter((R() - .5) * 30, 0, (R() - .5) * 30, { s: 1.4 })); while (W.tri.length > nt) W.tri.pop();
  },
  reset(K) { K.W.sf = []; },
  acts: {
    async eat(K, s, dur) { K.setShot('close', dur); const W = K.W; const c = CORALS.filter(c => c.t === 'table').sort((a, b) => Math.hypot(a.x, a.z - 1) - Math.hypot(b.x, b.z - 1))[0]; for (let i = 0; i < 3; i++) { const st = new Critter(c.x + (i - 1) * .5, 0, c.z + (i % 2) * .4, { s: 1.15, mode: 'crawl' }); st.top = .4 * c.s; st.state = 'hold'; W.sf.push(st); } c.scar = 1; K.focus([new THREE.Vector3(c.x, by(c.x, c.z) + .4 * c.s, c.z)], dur, 4, .6); await sleep(dur); },
    async bloom(K, s, dur) { K.setShot('reef', dur); K.W.plankton.userData.on = 1; K.env.murkTo = .7; for (let i = 0; i < 30; i++) { const c = CORALS[R() * CORALS.length | 0]; K.W.sf.push(new Critter(c.x, 0, c.z, { s: .25, mode: 'crawl', grow: 1 })); } await sleep(dur); },
    async farm(K, s, dur) { K.setShot('shore', dur); K.env.rainTo = 1; const W = K.W; W.plume.userData.on = 1; const t0 = performance.now(); while (performance.now() - t0 < dur) { W.tractor.position.z = 6 - (performance.now() - t0) / dur * 14; await sleep(40); } W.plume.userData.on = 0; },
    async buffer(K, s, dur) { K.setShot('shore', dur); K.person(0, SHORE + 6, 2, 2, -Math.PI / 2); K.person(1, SHORE + 7, 2, 4, Math.PI); await sleep(dur); },
    async runoff(K, s, dur) { K.setShot('wide', dur); const W = K.W; W.plume.userData.on = 1; W.plankton.userData.on = 1; K.env.murkTo = .8; await sleep(dur); W.plume.userData.on = 0; },
    async divers(K, s, dur) {   // a diver swims from starfish to starfish and injects each one: it shrivels, pales and dies
      const W = K.W; W.patrol = false;
      if (W.sf.filter(x => x.alive).length < 3) for (let i = 0; i < 3; i++) { const c = CORALS.filter(c => c.t === 'table')[i]; W.sf.push(new Critter(c.x, 0, c.z, { s: 1.1, top: .4 * c.s })); }
      const v = W.sf.filter(x => x.alive).sort((a, b) => Math.hypot(a.x + 6, a.z) - Math.hypot(b.x + 6, b.z)).slice(0, 3);
      const d = K.diver(0, v[0].x - 6, by(v[0].x, v[0].z) + 3, v[0].z + 2); const t0 = performance.now();
      for (const st of v) { const y = by(st.x, st.z) + (st.top || .55) + .55; await K.swim(d, st.x - .85, y, st.z, 1600); await K.inject(d); K.burst(W.inject, st.x, y - .4, st.z, 40, .7); st.kill(); await sleep(700); }
      const left = dur - (performance.now() - t0); if (left > 0) await sleep(left); K.hideDivers(); W.patrol = true;
    },
    async triton(K, s, dur) { K.setShot('close', dur); const W = K.W; const t = W.tri[0] || W.tri[W.tri.push(new Critter(0, 0, 0, { s: 1.4 })) - 1]; const st = new Critter(t.x + 2, 0, t.z, { s: .35 }); W.sf.push(st); t.x = -1; t.z = 1; st.x = 1; st.z = 1; t.goto(1, 1, .4, 'hold'); await sleep(dur * .7); st.kill(); await sleep(dur * .3); },
    async heat(K, s, dur) { K.setShot('reef', dur); K.W.bleach = 1; K.env.murkTo = 0; await sleep(dur); K.W.bleach = 0; },
    async crash(K, s, dur) { K.setShot('wide', dur); K.W.Co = .05; K.W.sf.forEach((x, i) => { if (i % 3) x.kill(); }); await sleep(dur); },
    async win(K, s, dur) { K.setShot('reef', dur); await sleep(dur); },
    async lose(K, s, dur) { K.setShot('wide', dur); K.W.Co = .03; await sleep(dur); }
  },
  tick(K, dt, t) {
    const W = K.W, alive = Math.min(1, (W.Co || .6) / .8), above = K.camera.position.y > -.2;
    K.scene.fog.near = above ? 50 : 8; K.scene.fog.far = above ? 220 : 50; if (above) { K.scene.background.set(0x9cc8e0); K.scene.fog.color.set(0x9cc8e0); }
    // corals: living share coloured; recently eaten = white scar; dead = grey-green; heatwave bleaches
    const cnt = { branch: 0, table: 0, brain: 0 };
    for (const c of CORALS) { const im = W.cIM[c.t], i = cnt[c.t]++, ok = c.r < alive && !c.scar; K.place(im, i, c.x, by(c.x, c.z), c.z, c.a, ok ? c.s : c.s * .92);
      im.setColorAt(i, W.bleach && ok ? C_BLEACH : ok ? C_LIVE[c.t] : c.r < alive + .12 || c.scar ? C_SCAR : C_DEAD); }
    W.bl = lerp(W.bl || 0, W.bleach ? 1 : 0, dt * 1.2); for (const tp in W.cIM) { const m = W.cIM[tp].material; if (m.emissive) m.emissive.setRGB(.62 * W.bl, .62 * W.bl, .6 * W.bl); }   /* bleaching: the coral itself turns pale white (vertex colours can't be whitened by tint alone) */
    for (const tp in W.cIM) { W.cIM[tp].count = cnt[tp]; W.cIM[tp].instanceMatrix.needsUpdate = true; if (W.cIM[tp].instanceColor) W.cIM[tp].instanceColor.needsUpdate = true; }
    // starfish: crawl slowly from coral to coral, arms ripple; injected ones shrivel and fade
    let si = 0; for (const s of W.sf) { if (s.dead) { s.dead += dt; if (s.dead > 6) { s.gone = 1; continue; } } else { if (s.grow) s.s = Math.min(.9, s.s + dt * .02); s.tick(dt, () => { const c = CORALS[R() * CORALS.length | 0]; return [c.x, c.z, .15 + R() * .1]; }); }
      const sh = s.dead ? Math.max(.2, 1 - s.dead / 4) : 1; if (si < 100) K.place(W.sIM, si++, s.x, by(s.x, s.z) + (s.top || .55), s.z, s.t * .05 + s.a, [s.s * sh, s.s * (s.dead ? .4 : 1), s.s * sh], 0, Math.sin(s.t * 2) * .03); }
    for (let k = 0, q = 0; k < W.sf.length && q < 100; k++) { const sf = W.sf[k]; if (sf.gone) continue; W.sIM.setColorAt(q++, sf.dead ? C_SCAR : C_WHITE1); } if (W.sIM.instanceColor) W.sIM.instanceColor.needsUpdate = true;
    W.sf = W.sf.filter(s => !s.gone); W.sIM.count = si; W.sIM.instanceMatrix.needsUpdate = true;
    let ti = 0; for (const tr of W.tri) { tr.tick(dt, () => [(R() - .5) * 30, (R() - .5) * 30, .2]); K.place(W.tIM, ti++, tr.x, by(tr.x, tr.z) + .1, tr.z, tr.a - Math.PI / 2, tr.s); } W.tIM.count = ti; W.tIM.instanceMatrix.needsUpdate = true;
    let fi = 0; for (const f of W.fish) { f.a += dt * .3 * Math.sin(t * .2 + f.sp); f.x += Math.cos(f.a) * f.sp * dt; f.z += Math.sin(f.a) * f.sp * dt; if (Math.hypot(f.x, f.z) > 22) f.a += Math.PI; K.place(W.fIM, fi++, f.x, f.y + Math.sin(t + f.x) * .2, f.z, -f.a, 1.6, 0, Math.sin(t * 8 + f.x) * .15); } W.fIM.count = fi; W.fIM.instanceMatrix.needsUpdate = true;
    if (W.diverOn && W.patrol && !W.busy) { W.busy = 1; (async () => { const st = W.sf.find(x => x.alive); if (st) { const y = by(st.x, st.z) + (st.top || .55) + .55, d = K.diver(1, st.x - 5, y + 1.5, st.z + 3); await K.swim(d, st.x - .85, y, st.z, 2600, false); await K.inject(d); K.burst(W.inject, st.x, y - .4, st.z, 30, .6); st.kill(); await sleep(800); d.visible = false; } await sleep(1500); W.busy = 0; })(); }
    K.stepP(W.plankton, dt, () => [-30 + R() * 50, -1 - R() * 5, -24 + R() * 44], () => [(R() - .5) * .2, (R() - .5) * .1, (R() - .5) * .2], 6);
    K.stepP(W.plume, dt, () => [SHORE - 2 + R() * 3, -.3 - R(), -4 + R() * 8], () => [-2 - R() * 2, -.15, (R() - .5)], 10);
    K.stepP(W.inject, dt, () => [0, -999, 0], () => [0, 0, 0], 1);
  }
});
const C_WHITE1 = new THREE.Color(1, 1, 1), C_LIVE = { branch: new THREE.Color(0xe08a70), table: new THREE.Color(0x9aa860), brain: new THREE.Color(0xc0a050) }, C_SCAR = new THREE.Color(0xf2f2ea), C_DEAD = new THREE.Color(0x6a7a5a), C_BLEACH = new THREE.Color(0xfafaf6);
