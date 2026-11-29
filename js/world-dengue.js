// RANGER FILES — CASE 05 "Rainy Season Outbreak": a Bangkok soi. Rain fills jars, tyres and pots; wrigglers hatch in the
// water and grow into Aedes mosquitoes; residents empty containers, guppies eat larvae, larvicide kills them, the fogging
// truck kills only flying adults; sick people lie down when dengue cases rise. Mosquitoes and larvae are drawn enlarged.
import { makeWorld, Critter, THREE, R, lerp, sleep } from './world-kit.js';
const JARS = [[-5, 3], [-5, -2], [-5, -7], [5, 4], [5, -1], [5, -6], [-1.2, 1.2]], POTS = [[-4.2, 6], [4.2, 7], [-4.4, -4], [4.3, -3.5]], TYRE = [0, -15], HERO = [-1.2, 1.2];
makeWorld({
  name: 'dengue', models: 'media/models/dengue.glb', sky: 0xb4c6d0, fog: [20, 70], fov: 50, start: 'street', autoShots: ['street', 'jar'], minDist: .2,
  shots: { street: [[0, 4.5, 14], [0, 1, -3]], jar: [[-1.2, 1.55, 2.25], [-1.2, .25, 1.2]], tyres: [[4, 3.2, -8], [0, .3, -15]], truck: [[6.5, 3.2, 11], [0, 1, -3]], houses: [[0, 3, 10], [0, .8, -2]], sky: [[0, 2, 12], [0, 3, 0]] },
  build(K) {
    const { scene, W } = K;
    const road = new THREE.Mesh(new THREE.PlaneGeometry(9, 50), new THREE.MeshLambertMaterial({ color: 0x5b5b58 })); road.rotation.x = -Math.PI / 2; scene.add(road);
    const walk = new THREE.MeshLambertMaterial({ color: 0x9a948a }); for (const x of [-5.5, 5.5]) { const w = new THREE.Mesh(new THREE.BoxGeometry(3, .15, 50), walk); w.position.set(x, .07, 0); scene.add(w); }
    // shophouses with shutters and colours
    const cols = [0xd9c7a6, 0xb5c4b1, 0xe2b48a, 0xc9b4c9, 0xa9bcc9, 0xe6d58a];
    for (let i = 0; i < 9; i++) for (const side of [-1, 1]) { const h = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(4, 7 + (i % 3), 4.5), new THREE.MeshLambertMaterial({ color: cols[(i + (side > 0 ? 3 : 0)) % 6] })); b.position.y = (7 + i % 3) / 2; h.add(b);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 2.4), new THREE.MeshLambertMaterial({ color: 0x8a8f94 })); sh.position.set(-side * 2.01, 1.3, 0); sh.rotation.y = -side * Math.PI / 2; h.add(sh);
      const aw = new THREE.Mesh(new THREE.BoxGeometry(1.2, .08, 4.2), new THREE.MeshLambertMaterial({ color: 0x3f6f8f })); aw.position.set(-side * 2.5, 2.8, 0); h.add(aw); h.position.set(side * 9, 0, 12 - i * 4.6); scene.add(h); }
    const temple = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 1), new THREE.MeshLambertMaterial({ color: 0xe8e0d0 })); temple.position.set(0, 1.5, -19); scene.add(temple);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(4, 3, 4), new THREE.MeshLambertMaterial({ color: 0xc0392b })); roof.position.set(0, 4.5, -21); roof.rotation.y = Math.PI / 4; scene.add(roof);
    // containers: big glazed water jars (ong), flower pots, tyre pile — each has a water surface whose level shows breeding water
    const jarG = new THREE.LatheGeometry([[0, 0], [.32, .02], [.42, .3], [.46, .6], [.38, .9], [.3, .98], [.32, 1.02]].map(([x, y]) => new THREE.Vector2(x, y)), 20);
    W.water = [];
    JARS.forEach(([x, z], ji) => { const hero = ji === JARS.length - 1; const j = new THREE.Mesh(hero ? new THREE.CylinderGeometry(.75, .6, .55, 28, 1, true) : jarG, new THREE.MeshStandardMaterial({ color: 0x5a3a24, roughness: .3, side: THREE.DoubleSide })); j.position.set(x, hero ? .28 : .15, z); scene.add(j); if (hero) { const bt = new THREE.Mesh(new THREE.CircleGeometry(.6, 24), new THREE.MeshLambertMaterial({ color: 0x3a2a1c })); bt.rotation.x = -Math.PI / 2; bt.position.set(x, .02, z); scene.add(bt); } const w = new THREE.Mesh(new THREE.CircleGeometry(hero ? .72 : .38, 24), new THREE.MeshStandardMaterial({ color: 0x5f7f78, roughness: .05, transparent: true, opacity: .75 })); if (hero) { w.material.opacity = .42; w.material.color.set(0x7fa39a); } w.rotation.x = -Math.PI / 2; w.position.set(x, .4, z); w.userData = hero ? { x, z, lo: .08, hi: .5, r: .72 } : { x, z, lo: .3, hi: 1.05, r: .38 }; scene.add(w); W.water.push(w); });
    POTS.forEach(([x, z]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(.22, .16, .3, 12, 1, true), new THREE.MeshLambertMaterial({ color: 0xb5562a, side: THREE.DoubleSide })); p.position.set(x, .3, z); scene.add(p); const w = new THREE.Mesh(new THREE.CircleGeometry(.2, 14), new THREE.MeshStandardMaterial({ color: 0x5f7f78, roughness: .05 })); w.rotation.x = -Math.PI / 2; w.position.set(x, .2, z); w.userData = { x, z, lo: .17, hi: .43, r: .2 }; scene.add(w); W.water.push(w); });
    W.tyres = new THREE.Group(); const tm = new THREE.MeshLambertMaterial({ color: 0x1c1c1c });
    for (let i = 0; i < 26; i++) { const t = new THREE.Mesh(new THREE.TorusGeometry(.42, .17, 8, 18), tm); t.rotation.x = Math.PI / 2 + (R() - .5) * .5; t.position.set(TYRE[0] - 3 + (i % 7) * 1, .17 + (i / 7 | 0) * .3, TYRE[1] + (i % 3) * .7); W.tyres.add(t); }
    scene.add(W.tyres);
    // mosquitoes (enlarged), larvae in the hero jar, guppies
    W.mos = []; W.mIM = K.inst(K.G.mosquito, 180, K.mat({ roughness: .5 }));
    W.lar = []; W.lIM = K.inst(K.G.larva, 60, K.mat()); W.fish = []; W.fIM = K.inst(K.G.guppy, 8, K.mat({ roughness: .4 }));
    // the fogging truck + smoke, sick people, abate sand
    W.truck = new THREE.Group(); const tb = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 3.6), new THREE.MeshLambertMaterial({ color: 0xffffff })); tb.position.y = 1.1; W.truck.add(tb); const cab = new THREE.Mesh(new THREE.BoxGeometry(2, 1.3, 1.4), new THREE.MeshLambertMaterial({ color: 0x2f6fa0 })); cab.position.set(0, 1, 2.4); W.truck.add(cab); W.truck.position.set(0, 0, 30); scene.add(W.truck);
    W.smoke = K.particles(900, 0xe8e8e8, .9, .35); W.sandP = K.particles(200, 0xe8d8a0, .03, 1); W.splash = K.particles(300, 0x9ab8c8, .06, .8);
    W.sick = []; W.mats = [];
    for (let i = 0; i < 10; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(.9, .05, 2), new THREE.MeshLambertMaterial({ color: [0xb03030, 0x3050a0, 0xd0a030][i % 3] })); const x = (i % 2 ? 1 : -1) * 6.2, z = 10 - (i >> 1) * 4.4; m.position.set(x, .18, z); const body = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .9, 4, 8), new THREE.MeshLambertMaterial({ color: 0x8a5a3b })); body.rotation.x = Math.PI / 2; body.position.y = .2; m.add(body); const blanket = new THREE.Mesh(new THREE.BoxGeometry(.6, .12, .9), new THREE.MeshLambertMaterial({ color: 0xe0e0e0 })); blanket.position.set(0, .3, -.2); m.add(blanket); m.visible = false; scene.add(m); W.mats.push(m); }
    W.lev = .5;
  },
  update(K, S, ctx) {
    const W = K.W; K.note('Mosquitoes and larvae shown about 30× life size');
    const want = Math.min(180, Math.round(S.M * .35)), live = W.mos.filter(m => m.alive);
    for (let i = live.length; i < want; i++) { const src = W.water[R() * W.water.length | 0].userData; W.mos.push(new Critter(src.x, 1, src.z, { s: .6, mode: 'fly', h: .6 + R() * 2 })); }
    if (live.length > want) live.slice(0, live.length - want).forEach(m => m.kill());
    W.lev = Math.min(1, S.C); K.env.rainTo = (ENGINE.CASES.dengue.rain(S.t) > .5 ? .7 : 0) + (S.flood ? .3 : 0);
    W.tyres.visible = !!S.tyres;
    const nl = Math.min(60, Math.round(S.C * (S.M * .4 + 8)) * ((ctx.ctl && ctx.ctl.fish && ctx.phase !== 'observe') ? .3 : 1) | 0);
    while (W.lar.length < nl) W.lar.push({ a: R() * 6.28, r: R() * .3, y: R(), t: R() * 9, dead: 0 }); while (W.lar.length > nl) W.lar.pop();
    W.fishOn = !!(ctx.ctl && ctx.ctl.fish) && ctx.phase !== 'observe';
    if (ctx.ctl && ctx.ctl.fog && ctx.phase !== 'observe' && W.lastFog !== S.t && !W.acting) { W.lastFog = S.t; W.truck.position.z = -16; W.smoke.userData.on = 1; (async () => { for (let i = 0; i < 120; i++) { W.truck.position.z += .3; W.mos.filter(m => m.alive && Math.abs(m.z - W.truck.position.z) < 3).forEach(m => m.kill()); await sleep(40); } W.smoke.userData.on = 0; W.truck.position.z = 30; })(); }
    const sick = Math.min(10, Math.round((S.cases || 0) / 40)); W.mats.forEach((m, i) => m.visible = i < sick); W.sickN = sick;
  },
  reset(K) { K.W.mos = []; },
  acts: {
    async rain(K, s, dur) { K.setShot('jar', dur); K.env.rainTo = 1; K.W.lev = 1; for (let i = 0; i < 25; i++) K.W.lar.push({ a: R() * 6.28, r: R() * .3, y: R(), t: R() * 9, dead: 0, hatch: 1 }); await sleep(dur); },
    async tyres(K, s, dur) { K.setShot('tyres', dur); K.env.rainTo = .8; K.W.tyres.visible = true; for (let i = 0; i < 30; i++) K.W.mos.push(new Critter(TYRE[0] + (R() - .5) * 6, .4, TYRE[1], { s: .6, mode: 'fly', h: .3 + R() * 1.5 })); await sleep(dur); },
    async clear(K, s, dur) { K.setShot('tyres', dur); const W = K.W, ps = [0, 1, 2].map(i => K.person(i, TYRE[0] - 3 + i * 2, 0, TYRE[1] + 2, Math.PI)); const t0 = performance.now(); while (performance.now() - t0 < dur) { const k = (performance.now() - t0) / dur; W.tyres.children.forEach((t, i) => t.visible = i / W.tyres.children.length > k * 1.2); await sleep(100); } W.tyres.visible = false; W.tyres.children.forEach(t => t.visible = true); },
    async leave(K, s, dur) { K.setShot('tyres', dur); K.env.rainTo = 1; K.W.tyres.visible = true; for (let i = 0; i < 50; i++) K.W.mos.push(new Critter(TYRE[0] + (R() - .5) * 6, .4, TYRE[1], { s: .6, mode: 'fly', h: .3 + R() * 2 })); await sleep(dur); },
    async flood(K, s, dur) { K.setShot('street', dur); K.env.rainTo = 1; K.W.flood = 1; K.W.lev = 1;
      if (!K.W.street) { K.W.street = new THREE.Mesh(new THREE.PlaneGeometry(9, 44), new THREE.MeshStandardMaterial({ color: 0x5f6a5a, roughness: .08, metalness: .1, transparent: true, opacity: .72 })); K.W.street.rotation.x = -Math.PI / 2; K.scene.add(K.W.street); }
      const st = K.W.street; st.visible = true; (async () => { for (let i = 0; i <= 40; i++) { st.position.y = .02 + i * .004; await sleep(dur / 60); } })(); for (let i = 0; i < 40; i++) K.W.mos.push(new Critter((R() - .5) * 8, .3, (R() - .5) * 20, { s: .6, mode: 'fly', h: .3 + R() * 2 })); await sleep(dur); K.W.flood = 0; if (K.W.street) K.W.street.visible = false; },
    async fogtruck(K, s, dur) { K.setShot('truck', dur); const W = K.W; W.truck.position.z = -16; W.truck.rotation.y = 0; W.smoke.userData.on = 1; const t0 = performance.now(); K.person(0, -5, 0, 6, 0); K.person(1, 5.4, 0, 3, Math.PI); while (performance.now() - t0 < dur) { W.truck.position.z += .1; W.mos.filter(m => m.alive && Math.abs(m.z - W.truck.position.z) < 4).forEach(m => m.kill()); await sleep(30); } W.smoke.userData.on = 0; W.truck.position.z = 30; },
    async fog(K, s, dur) { return this.fogtruck(K, s, dur); },
    async explain(K, s, dur) { return this.empty(K, s, dur); },
    async empty(K, s, dur) { K.setShot('houses', dur); const W = K.W; const tip = JARS.slice(0, 5); tip.forEach(([x, z], i) => K.person(i, x + (x < 0 ? .7 : -.7), .15, z, x < 0 ? -Math.PI / 2 : Math.PI / 2, 'basket')); await sleep(1200); W.water.forEach(w => { w.userData.empty = 1; K.burst(W.splash, w.userData.x, .5, w.userData.z, 15, 2); }); W.lar.forEach(l => l.dead = .01); await sleep(dur - 1200); W.water.forEach(w => w.userData.empty = 0); },
    async lazy(K, s, dur) { K.setShot('jar', dur); K.W.lev = 1; for (let i = 0; i < 20; i++) K.W.lar.push({ a: R() * 6.28, r: R() * .3, y: R(), t: R() * 9, dead: 0 }); await sleep(dur * .6); for (let i = 0; i < 12; i++) K.W.mos.push(new Critter(HERO[0], 1.1, HERO[1], { s: .6, mode: 'fly', h: 1 + R() })); await sleep(dur * .4); },
    async fish(K, s, dur) { K.setShot('jar', dur); K.W.fishOn = true; while (K.W.fish.length < 4) K.W.fish.push({ a: R() * 6, r: .15 + R() * .15, y: .5, t: R() * 9 }); await sleep(dur); },
    async sand(K, s, dur) { K.setShot('jar', dur); const W = K.W; for (let i = 0; i < 40; i++) K.burst(W.sandP, HERO[0] + (R() - .5) * .3, 1.2, HERO[1] + (R() - .5) * .3, 2, .3); await sleep(1500); W.lar.forEach(l => l.dead = .01); await sleep(dur - 1500); },
    async fogfail(K, s, dur) { await this.fogtruck(K, s, dur * .5); K.setShot('jar', dur * .5); for (let i = 0; i < 10; i++) K.W.mos.push(new Critter(HERO[0], 1.1, HERO[1], { s: .6, mode: 'fly', h: 1 + R() })); await sleep(dur * .5); },
    async win(K, s, dur) { K.setShot('street', dur); K.env.rainTo = 0; await sleep(dur); },
    async lose(K, s, dur) { K.setShot('houses', dur); K.W.mats.forEach(m => m.visible = true); await sleep(dur); }
  },
  tick(K, dt, t) {
    const W = K.W;
    // water levels in every container
    W.water.forEach(w => { const u = w.userData, lv = u.empty ? 0 : (W.flood ? 1 : W.lev); w.position.y = lerp(w.position.y, u.lo + (u.hi - u.lo) * lv, dt * 1.5); w.visible = lv > .05 || w.position.y > u.lo + .03; });
    // larvae wriggle in the hero jar (S-shaped jerks), guppies hunt them
    const hw = W.water[JARS.length - 1]; let li = 0;
    for (const l of W.lar) { if (l.dead) { l.dead += dt; if (l.dead > 2) continue; } l.t += dt; const wig = Math.sin(l.t * 14) * .5; l.a += dt * (.3 + Math.sin(l.t) * .5); const y = hw.position.y - .012 - (Math.sin(l.t * .5) > .8 ? .12 : 0);   /* wrigglers hang under the surface to breathe through their siphon, sometimes dive */ K.place(W.lIM, li++, HERO[0] + Math.cos(l.a) * l.r * 2, l.dead ? .1 : Math.max(.1, y), HERO[1] + Math.sin(l.a) * l.r * 2, l.a, .45, 0, l.dead ? 1.6 : .9 + wig * .6); }
    W.lar = W.lar.filter(l => !l.dead || l.dead <= 2); W.lIM.count = li; W.lIM.instanceMatrix.needsUpdate = true;
    let fi = 0; if (W.fishOn) { while (W.fish.length < 4) W.fish.push({ a: R() * 6, r: .15 + R() * .15, t: R() * 9 }); for (const f of W.fish) { f.a += dt * 1.4; f.t += dt; K.place(W.fIM, fi++, HERO[0] + Math.cos(f.a) * f.r * 2.2, Math.max(.12, hw.position.y - .1), HERO[1] + Math.sin(f.a) * f.r * 2.2, -f.a, .9, 0, Math.sin(f.t * 10) * .2); const prey = W.lar.find(l => !l.dead && Math.abs(Math.cos(l.a) * l.r - Math.cos(f.a) * f.r) < .06); if (prey && R() < .05) prey.dead = .01; } }
    W.fIM.count = fi; W.fIM.instanceMatrix.needsUpdate = true;
    // adult mosquitoes: zig-zag flight around the street, rest on walls, land on people
    let mi = 0;
    for (const m of W.mos) {
      if (m.dead) { m.dead += dt; m.y = Math.max(.05, m.y - dt * 1.5); if (m.dead > 3) { m.gone = 1; continue; } }
      else { m.t += dt; m.tick(dt, () => [(R() - .5) * 9, (R() - .5) * 24, .8 + R()]); m.y = lerp(m.y, m.h + Math.sin(m.t * 3) * .3, dt * 2); }
      if (mi < 180) K.place(W.mIM, mi++, m.x + Math.sin(m.t * 7) * .05, m.y, m.z, m.a - Math.PI / 2, m.s, m.dead ? 3 : 0, 0);
    }
    W.mos = W.mos.filter(m => !m.gone); W.mIM.count = mi; W.mIM.instanceMatrix.needsUpdate = true;
    K.stepP(W.smoke, dt, () => [W.truck.position.x + (R() - .5), 1.5, W.truck.position.z - 2], () => [(R() - .5) * 3, .3 + R() * .6, -1 - R()], 4);
    K.stepP(W.sandP, dt, () => [0, -999, 0], () => [0, -1, 0], 1); K.stepP(W.splash, dt, () => [0, -999, 0], () => [0, 0, 0], 1);
  }
});
