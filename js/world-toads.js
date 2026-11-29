// RANGER FILES — CASE 08 "The Toad Army": Queensland sugarcane country. Cane toads hop everywhere and lay long black egg strings in
// the ponds; native quolls hunt at night, and a quoll that bites a toad dies from the poison. Toad-busting volunteers with torches,
// low pond fences, tadpole traps, quolls taught to avoid toads (toad-sausage), children carrying toads to new towns, cyclone rain.
import { makeWorld, Critter, THREE, R, lerp, sleep } from './world-kit.js';
const PONDS = [[-10, 6, 4], [8, -6, 5], [14, 12, 3]], CANE = [];
function gy(x, z) { let h = Math.sin(x * .1) * .4 + Math.cos(z * .12) * .3; for (const [px, pz, r] of PONDS) { const d = Math.hypot(x - px, z - pz); if (d < r + 1) h = Math.min(h, -.35 * (1 - d / (r + 1)) * 2); } return h; }
const inPond = (x, z) => PONDS.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r);
makeWorld({
  name: 'toads', models: 'media/models/toads.glb', sky: 0xb8cfdc, nightSky: 0x101a2a, fog: [30, 110], start: 'field', autoShots: ['field', 'pond'], minDist: .3,
  shots: { field: [[-20, 12, 26], [0, 0, 2]], pond: [[-4.5, 2.2, 11], [-10, -.2, 6]], close: [[-2, 1.2, 4], [0, 0, 0]], road: [[22, 12, 37], [28, .5, 23]], night: [[-6, 3, 10], [-2, .2, 2]] },
  build(K) {
    const { scene, W } = K;
    const g = new THREE.PlaneGeometry(140, 110, 120, 90); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, gy(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x8a7a4a })));
    W.pondM = PONDS.map(([x, z, r]) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshStandardMaterial({ color: 0x4f6f5a, roughness: .1, transparent: true, opacity: .85 })); m.rotation.x = -Math.PI / 2; m.position.set(x, -.12, z); scene.add(m); return m; });
    // sugarcane rows around the field
    for (let x = -50; x < 50; x += 1.2) for (let z = -40; z < 40; z += 1.4) { if (Math.abs(x) < 26 && Math.abs(z) < 22) continue; CANE.push([x + R() * .3, z + R() * .3, 2.2 + R() * 1.2]); }
    const cane = K.inst(new THREE.CylinderGeometry(.04, .05, 1, 5).translate(0, .5, 0), CANE.length * 3, new THREE.MeshLambertMaterial({ color: 0x7a9a3a })); let k = 0;
    for (const [x, z, h] of CANE) for (let j = 0; j < 3; j++) K.place(cane, k++, x + (j - 1) * .12, gy(x, z), z, 0, [1, h, 1], (R() - .5) * .15, (R() - .5) * .15); cane.count = k;
    // pond fences (low mesh), tadpole traps, egg strings, tadpoles
    W.fences = PONDS.map(([x, z, r]) => { const f = new THREE.Mesh(new THREE.CylinderGeometry(r + .6, r + .6, .5, 36, 1, true), new THREE.MeshBasicMaterial({ color: 0xd0d0c8, wireframe: true, transparent: true, opacity: .55 })); f.position.set(x, .2, z); f.visible = false; scene.add(f); return f; });
    W.trapM = K.inst(new THREE.BoxGeometry(.5, .3, .35), 12, new THREE.MeshLambertMaterial({ color: 0x2a6fbf }));
    W.eggs = K.inst(new THREE.SphereGeometry(.025, 6, 4), 2400, new THREE.MeshBasicMaterial({ color: 0x111111 })); W.strings = [];
    W.tad = K.inst(new THREE.SphereGeometry(.04, 6, 4).scale(1.6, .7, 1), 300, new THREE.MeshLambertMaterial({ color: 0x1a1a1a }));
    W.toads = []; W.tIM = K.inst(K.G.toad, 160, K.mat()); W.quolls = []; W.qIM = K.inst(K.G.quoll, 14, K.mat());
    W.car = new THREE.Group(); const cb = new THREE.Mesh(new THREE.BoxGeometry(2, 1.2, 4), new THREE.MeshLambertMaterial({ color: 0xd9a03a })); cb.position.y = .8; W.car.add(cb); W.car.position.set(28, 0, 40); scene.add(W.car);
    W.torch = new THREE.PointLight(0xfff0c0, 0, 10); scene.add(W.torch); W.sausage = new THREE.Mesh(new THREE.CapsuleGeometry(.03, .1, 4, 6), new THREE.MeshLambertMaterial({ color: 0x8a3a2a })); W.sausage.visible = false; scene.add(W.sausage);
  },
  update(K, S, ctx) {
    const W = K.W, per = Math.max(1, Math.ceil(S.T / 150)), want = Math.min(150, Math.round(S.T / per));
    K.note(`Each toad you see = ${per.toLocaleString()} toads · toads shown 3× life size`);
    const lt = W.toads.filter(t => t.alive); for (let i = lt.length; i < want; i++) { const [px, pz] = PONDS[R() * 3 | 0]; W.toads.push(new Critter(px + (R() - .5) * 14, 0, pz + (R() - .5) * 14, { s: 3, mode: 'hop' })); }
    if (lt.length > want) lt.slice(0, lt.length - want).forEach(t => { t.kill(); });
    const wq = Math.round(S.Q * 10), lq = W.quolls.filter(q => !q.dead);
    for (let i = lq.length; i < wq; i++) W.quolls.push({ x: (R() - .5) * 30, z: (R() - .5) * 24, a: R() * 6, t: R() * 9, dead: 0, wise: !!(ctx.ctl && ctx.ctl.teach && ctx.phase !== 'observe') });
    if (lq.length > wq) lq.slice(0, lq.length - wq).forEach(q => { const toad = W.toads.find(t => t.alive); if (toad) { q.bite = toad; } else { q.dead = .001; K.mark(q.x, gy(q.x, q.z), q.z, .5); } });
    W.fenceOn = !!(ctx.ctl && ctx.ctl.ponds) && ctx.phase !== 'observe'; W.fences.forEach(f => f.visible = W.fenceOn);
    W.trapOn = !!(ctx.ctl && ctx.ctl.trap) && ctx.phase !== 'observe'; if (ctx.ctl && ctx.ctl.teach && ctx.phase !== 'observe') W.quolls.forEach(q => q.wise = true);
    const nStr = Math.min(30, Math.round(want / 5 * (W.fenceOn ? .3 : 1))); while (W.strings.length < nStr) { const pi = R() * 3 | 0, [px, pz, r] = PONDS[pi], a = R() * 6.28, rr = r * (.4 + R() * .5); W.strings.push({ x: px + Math.cos(a) * rr, z: pz + Math.sin(a) * rr, a: R() * 6, len: 60 + R() * 40 }); } while (W.strings.length > nStr) W.strings.pop();
  },
  reset(K) { K.W.toads = []; K.W.quolls = []; },
  acts: {
    async boom(K, s, dur) { K.setShot('pond', dur); const W = K.W; for (let i = 0; i < 8; i++) W.strings.push({ x: -10 + (R() - .5) * 5, z: 6 + (R() - .5) * 5, a: R() * 6, len: 90 }); for (let i = 0; i < 40; i++) W.toads.push(new Critter(-10 + (R() - .5) * 8, 0, 6 + (R() - .5) * 8, { s: 1.4, mode: 'hop', grow: 1 })); await sleep(dur); },
    async poison(K, s, dur) { K.setShot('night', dur); K.env.nightTo = .7; const W = K.W; let q = W.quolls.find(x => !x.dead); if (!q) { q = { x: -6, z: 2, a: 0, t: 0, dead: 0 }; W.quolls.push(q); } q.wise = false; let toad = W.toads.find(t => t.alive); if (!toad) { toad = new Critter(-2, 0, 2, { s: 3, mode: 'hop' }); W.toads.push(toad); } toad.x = -2; toad.z = 2; toad.state = 'hold'; q.x = -6; q.z = 2.5; q.bite = toad; await sleep(dur); },
    async bust(K, s, dur) { K.setShot('night', dur); K.env.nightTo = .8; const W = K.W; const ps = [0, 1, 2].map(i => K.person(i, -6 + i * 3, gy(-6 + i * 3, 4), 4, Math.PI, 'basket')); W.torch.position.set(-3, 1.6, 3); W.torch.intensity = 40; const t0 = performance.now(); ps.forEach((p, i) => K.walk(p, -2 + i * 3, -4, dur * .9, gy)); while (performance.now() - t0 < dur) { for (const p of ps) W.toads.filter(t => t.alive && Math.hypot(t.x - p.position.x, t.z - p.position.z) < 2.5).slice(0, 2).forEach(t => { t.kill(); t.picked = 1; }); W.torch.position.set(ps[1].position.x, 1.6, ps[1].position.z); await sleep(300); } W.torch.intensity = 0; },
    async fencepond(K, s, dur) { K.setShot('pond', dur); const W = K.W; W.fenceOn = true; W.fences.forEach(f => f.visible = true); W.toads.filter(t => t.alive).slice(0, 12).forEach((t, i) => { t.x = -10 + Math.cos(i) * 7; t.z = 6 + Math.sin(i) * 7; t.goto(-10, 6, 1.2, 'hold'); t.bounce = 1; }); await sleep(dur); W.toads.forEach(t => { if (t.state === 'hold') t.state = 'idle'; }); },
    async teach(K, s, dur) { K.setShot('close', dur); K.env.nightTo = .5; const W = K.W; let q = W.quolls.find(x => !x.dead); if (!q) { q = { x: -3, z: 0, a: 0, t: 0, dead: 0 }; W.quolls.push(q); } q.x = -2.5; q.z = 0; q.wise = false; W.sausage.visible = true; W.sausage.position.set(-.8, gy(-.8, 0) + .05, 0); q.lesson = 1; await sleep(dur * .45); W.sausage.visible = false; q.lesson = 2; const toad = W.toads.find(t => t.alive) || W.toads[W.toads.push(new Critter(1, 0, .5, { s: 3, mode: 'hop' })) - 1]; toad.x = .8; toad.z = .4; toad.state = 'hold'; await sleep(dur * .55); q.wise = true; q.lesson = 0; },
    async tadtrap(K, s, dur) { K.setShot('pond', dur); K.W.trapOn = true; await sleep(dur); },
    async pets(K, s, dur) { K.setShot('road', dur); const W = K.W; K.person(0, 26, gy(26, 24), 24, Math.PI / 2, 'basket', 0xe04a6a); K.person(1, 27.5, gy(27.5, 24.5), 24.5, Math.PI / 2, 'basket', 0x3a8ad0); W.car.position.set(30, 0, 22); await sleep(dur); },
    async school(K, s, dur) { K.setShot('road', dur); K.person(0, 26, gy(26, 24), 24, Math.PI, 'basket', 0xe04a6a); K.person(1, 24, gy(24, 23), 23, 0); await sleep(dur); },
    async spread(K, s, dur) { K.setShot('road', dur); const W = K.W; W.car.position.set(30, 0, 22); const t0 = performance.now(); while (performance.now() - t0 < dur) { W.car.position.z -= .15; await sleep(30); } W.car.position.set(28, 0, 40); },
    async wet(K, s, dur) { K.setShot('field', dur); K.env.rainTo = 1; K.W.flood = 1; for (let i = 0; i < 12; i++) K.W.strings.push({ x: (R() - .5) * 30, z: (R() - .5) * 24, a: R() * 6, len: 80 }); await sleep(dur); K.W.flood = 0; },
    async win(K, s, dur) { K.setShot('field', dur); await sleep(dur); },
    async lose(K, s, dur) { K.setShot('night', dur); K.env.nightTo = .6; K.W.quolls.forEach(q => { if (!q.dead) { q.dead = .001; K.mark(q.x, gy(q.x, q.z), q.z, .5); } }); await sleep(dur); }
  },
  tick(K, dt, t) {
    const W = K.W;
    W.pondM.forEach((m, i) => { const sc = W.flood ? 1.6 : 1; m.scale.x = m.scale.y = lerp(m.scale.x, sc, dt); });
    // toads: short hops, sit, gulp insects; the fence stops them at the pond edge
    let ti = 0;
    for (const tt of W.toads) {
      if (tt.dead) { tt.dead += dt; if (tt.dead > (tt.picked ? .3 : 4)) { tt.gone = 1; continue; } }
      else { if (tt.grow) tt.s = Math.min(3, tt.s + dt * .1); tt.tick(dt, c => [c.x + (R() - .5) * 6, c.z + (R() - .5) * 6, .7]); if (W.fenceOn) for (const [px, pz, r] of PONDS) { const d = Math.hypot(tt.x - px, tt.z - pz); if (d < r + .8) { tt.x = px + (tt.x - px) / d * (r + .8); tt.z = pz + (tt.z - pz) / d * (r + .8); } } }
      const hop = tt.speed > .1 ? Math.abs(Math.sin(tt.t * 7)) * .15 : 0; if (ti < 160) K.place(W.tIM, ti++, tt.x, Math.max(gy(tt.x, tt.z), inPond(tt.x, tt.z) ? -.12 : -9) + hop, tt.z, tt.a - Math.PI / 2, tt.s, tt.dead ? 3 : 0, 0);
    }
    W.toads = W.toads.filter(x => !x.gone); W.tIM.count = ti; W.tIM.instanceMatrix.needsUpdate = true;
    // egg strings: long black necklaces in the water; tadpoles wriggle (traps catch them)
    let ei = 0; for (const sg of W.strings) for (let j = 0; j < sg.len && ei < 2400; j++) { const a = sg.a + Math.sin(j * .08) * .8; K.place(W.eggs, ei++, sg.x + Math.cos(a) * j * .035, -.1, sg.z + Math.sin(a) * j * .035, 0, 1); } W.eggs.count = ei; W.eggs.instanceMatrix.needsUpdate = true;
    let di = 0; const nTad = Math.min(300, W.strings.length * 10 * (W.trapOn ? .4 : 1)); for (let j = 0; j < nTad; j++) { const [px, pz, r] = PONDS[j % 3], a = j * 2.4 + t * (.3 + (j % 5) * .1), rr = r * ((j * 37 % 100) / 120); K.place(W.tad, di++, px + Math.cos(a) * rr, -.14, pz + Math.sin(a) * rr, -a, 1); } W.tad.count = di; W.tad.instanceMatrix.needsUpdate = true;
    let ri = 0; if (W.trapOn) for (const [px, pz, r] of PONDS) for (let j = 0; j < 3; j++) K.place(W.trapM, ri++, px + Math.cos(j * 2.1) * r * .6, -.05, pz + Math.sin(j * 2.1) * r * .6, j, 1); W.trapM.count = ri; W.trapM.instanceMatrix.needsUpdate = true;
    // quolls: prowl; a naive quoll bites a toad and dies (convulses, collapses); a taught quoll sniffs and turns away
    let qi = 0;
    for (const q of W.quolls) {
      if (q.dead) { q.dead += dt; if (q.dead > 20) { q.gone = 1; continue; } }
      else {
        let tx, tz, sp;
        if (q.lesson === 1) { tx = W.sausage.position.x; tz = W.sausage.position.z; sp = 1.2; if (Math.hypot(tx - q.x, tz - q.z) < .35) { q.sick = 2.5; } }
        else if (q.bite && q.bite.alive || q.lesson === 2) { const tg = q.bite || W.toads.find(t => t.alive); tx = tg ? tg.x : q.x; tz = tg ? tg.z : q.z; sp = 1.6; const d = Math.hypot(tx - q.x, tz - q.z);
          if (d < .5) { if (q.wise || q.lesson === 2) { q.a += Math.PI; q.bite = null; q.lesson = 0; q.turn = 1.5; } else { q.bite = null; q.convulse = 2.4; } } }
        else { q.t += dt * .15; tx = Math.cos(q.t + q.x) * 14; tz = Math.sin(q.t * 1.3) * 10; sp = 1.3; }
        if (q.convulse) { q.convulse -= dt; q.a += Math.sin(t * 25) * .3; if (q.convulse <= 0) { q.dead = .001; K.mark(q.x, gy(q.x, q.z), q.z, .5); } }
        else if (q.sick) { q.sick -= dt; q.a += Math.sin(t * 10) * .05; if (q.sick <= 0) q.sick = 0; }
        else if (q.turn) { q.turn -= dt; q.x += Math.sin(q.a) * 2 * dt; q.z += Math.cos(q.a) * 2 * dt; if (q.turn < 0) q.turn = 0; }
        else { const a = Math.atan2(tx - q.x, tz - q.z); q.a = a; if (Math.hypot(tx - q.x, tz - q.z) > .3) { q.x += Math.sin(a) * sp * dt; q.z += Math.cos(a) * sp * dt; } }
      }
      K.place(W.qIM, qi++, q.x, gy(q.x, q.z), q.z, q.a - Math.PI / 2, 1.3, q.dead ? 1.5 : q.sick ? .2 : 0, 0);
    }
    W.quolls = W.quolls.filter(x => !x.gone); W.qIM.count = qi; W.qIM.instanceMatrix.needsUpdate = true;
  }
});
