// RANGER FILES — CASE 06 "Return of the Wolves": Yellowstone's Lamar Valley. Elk (bulls with antlers, cows, calves)
// browse the river willows down when there are no wolves; released wolf packs chase and catch elk, elk then avoid the open
// riverbanks and the willows grow back (trophic cascade). Hunters at the park border, ranchers + cattle, hay stations, hard winter.
import { makeWorld, THREE, R, lerp, sleep } from './world-kit.js';
const RIVER = x => Math.sin(x * .05) * 6 + 4, WIL = [], RANCH = [44, 30], BORDER = 36, MAXE = 120;
function gy(x, z) { const d = Math.abs(z - RIVER(x)); return Math.min(3, d * d * .006) + Math.sin(x * .07) * .8 + Math.cos(z * .09) * .7 - (d < 3 ? .5 : 0) + Math.max(0, Math.abs(z) - 30) * .4; }
class Elk {
  constructor(x, z, kind) { this.x = x; this.z = z; this.kind = kind; this.a = R() * 6.28; this.speed = 0; this.want = 0; this.state = 'idle'; this.timer = R() * 3; this.phase = R() * 6; this.dead = 0; this.s = kind === 'calf' ? .55 : kind === 'bull' ? 1.05 : .92;
    this.root = new THREE.Object3D(); this.roll = new THREE.Object3D(); this.root.add(this.roll); this.body = new THREE.Object3D(); this.roll.add(this.body);
    const mk = (pa, x, y, z) => { const o = new THREE.Object3D(); o.position.set(x, y, z); pa.add(o); return o; };
    this.legs = [[.55, .18], [.55, -.18], [-.6, .18], [-.6, -.18]].map(([x, z], i) => { const hip = mk(this.body, x, 1.28, z); return { hip, knee: mk(hip, 0, -.55, 0), off: [0, .5, .25, .75][i] }; });
    this.antL = mk(this.body, 1.1, 2.08, .06); this.antR = mk(this.body, 1.1, 2.08, -.06); this.antR.scale.z = -1; this.root.scale.setScalar(this.s); }
  get alive() { return !this.dead; }
  goto(x, z, sp, then = 'idle') { this.tx = x; this.tz = z; this.want = sp; this.state = 'go'; this.then = then; }
  kill() { if (!this.dead) { this.dead = .001; this.tx = null; } }
}
makeWorld({
  name: 'wolves', models: 'media/models/yellowstone.glb', sky: 0xa9c4d8, fog: [70, 200], start: 'valley', autoShots: ['valley', 'river'],
  shots: { valley: [[-40, 26, 50], [5, 0, 2]], river: [[-14, 7, 22], [0, 1, 6]], ranch: [[30, 7, 16], [44, 1, 29]], border: [[22, 9, 10], [36, 1, -6]], crates: [[-18, 6, -10], [-8, 1, -20]], close: [[-6, 4, 14], [2, 1, 4]] },
  build(K) {
    const { scene, W } = K;
    const g = new THREE.PlaneGeometry(220, 160, 140, 100); g.rotateX(-Math.PI / 2); const p = g.attributes.position, c = new Float32Array(p.count * 3); W.base = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, gy(x, z)); const col = new THREE.Color(0x9a9a5a).lerp(new THREE.Color(0x7a8a4a), (Math.sin(x * .2) + 1) * .3); W.base.set([col.r, col.g, col.b], i * 3); }
    c.set(W.base); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.computeVertexNormals(); W.land = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(W.land);
    const rv = []; for (let x = -110; x <= 110; x += 2) rv.push(new THREE.Vector3(x, gy(x, RIVER(x)) + .08, RIVER(x)));
    W.river = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rv), 200, 1.6, 6), new THREE.MeshStandardMaterial({ color: 0x4f7a92, roughness: .15 })); W.river.scale.y = .08; W.river.position.y = .4; scene.add(W.river);
    // willows along the river (height = willow recovery), pines and aspens on the slopes
    for (let x = -60; x < 60; x += .9) for (const side of [-1, 1]) if (R() < .8) WIL.push({ x: x + R(), z: RIVER(x) + side * (2 + R() * 3), r: R(), s: .7 + R() * .6 });
    const wg = new THREE.IcosahedronGeometry(1, 1); wg.scale(1, 1.2, 1); wg.translate(0, 1.1, 0); W.wil = K.inst(wg, WIL.length, new THREE.MeshLambertMaterial({ color: 0x7a9a3e }));
    const pine = K.inst(new THREE.ConeGeometry(1.4, 6, 7).translate(0, 3, 0), 260, new THREE.MeshLambertMaterial({ color: 0x2f4a2a })); let k = 0;
    for (let i = 0; i < 260; i++) { const x = (R() - .5) * 200, z = (R() < .5 ? -1 : 1) * (28 + R() * 40); if (Math.hypot(x - RANCH[0], z - RANCH[1]) < 22 || (x > 20 && x < 50 && z > 8 && z < 40)) continue; K.place(pine, k++, x, gy(x, z), z, 0, .8 + R() * .7); } pine.count = k;
    // ranch: fence line, barn, cattle; border sign; hay stations; release crates
    const barn = new THREE.Mesh(new THREE.BoxGeometry(8, 5, 6), new THREE.MeshLambertMaterial({ color: 0x8a2d22 })); barn.position.set(RANCH[0] + 6, 2.5, RANCH[1] + 6); scene.add(barn);
    W.cows = []; W.cIM = K.inst(K.G.cow, 12); for (let i = 0; i < 10; i++) W.cows.push({ x: RANCH[0] - 6 + R() * 12, z: RANCH[1] - 4 + R() * 8, a: R() * 6, dead: 0 });
    const fm = new THREE.MeshLambertMaterial({ color: 0x6e5a3e }); for (let x = 25; x < 70; x += 2.5) { const p2 = new THREE.Mesh(new THREE.BoxGeometry(.15, 1.4, .15), fm); p2.position.set(x, gy(x, 22) + .7, 22); scene.add(p2); }
    W.hay = K.inst(new THREE.CylinderGeometry(.7, .7, 1.2, 12).rotateZ(Math.PI / 2), 10, new THREE.MeshLambertMaterial({ color: 0xc9a45a }));
    W.crates = [0, 1, 2].map(i => { const c2 = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 2), new THREE.MeshLambertMaterial({ color: 0x8a7a5a })); c2.position.set(-12 + i * 3, gy(-12 + i * 3, -20) + .6, -20); c2.visible = false; scene.add(c2); return c2; });
    W.enc = K.inst(new THREE.BoxGeometry(.12, 1.6, .12), 400, new THREE.MeshLambertMaterial({ color: 0x8a7a5a }));
    W.elk = []; W.wolf = [];
    W.ebody = K.inst(K.G.elkbody, MAXE); W.eleg = K.inst(K.G.elkleg, MAXE * 4); W.eshin = K.inst(K.G.elkshin, MAXE * 4); W.eant = K.inst(K.G.elkantler, MAXE * 2); W.wIM = K.inst(K.G.wolf, 40);
    W.snow = 0; W.antN = 0; W.flash = new THREE.PointLight(0xffd080, 0, 20); scene.add(W.flash);
  },
  update(K, S, ctx) {
    const W = K.W, per = Math.max(1, Math.ceil(S.E / MAXE)), want = Math.min(MAXE, Math.round(S.E / per));
    K.note(`Each elk you see = ${per} real elk · each wolf = 4 wolves`);
    const live = W.elk.filter(e => e.alive);
    for (let i = live.length; i < want; i++) { const x = -40 + R() * 80; W.elk.push(new Elk(x, RIVER(x) + (R() - .5) * 20, R() < .3 ? 'bull' : R() < .3 ? 'calf' : 'cow')); }
    if (live.length > want) { const v = live.sort(() => R() - .5).slice(0, live.length - want); v.forEach(e => { const w = W.wolf.find(w => !w.prey && !w.dead); if (w && R() < .7) w.prey = e; else { e.kill(); K.mark(e.x, gy(e.x, e.z), e.z, 1.3); } }); }
    const wantW = Math.round((S.Wo || 0) / 4);
    while (W.wolf.filter(w => !w.dead).length < wantW) W.wolf.push({ x: -10 + R() * 6, z: -18 + R() * 4, a: R() * 6, t: R() * 9, dead: 0, pack: W.wolf.length % 3 });
    const lw = W.wolf.filter(w => !w.dead); if (lw.length > wantW) lw.slice(0, lw.length - wantW).forEach(w => { w.dead = .001; K.mark(w.x, gy(w.x, w.z), w.z, .8); });
    if (ctx.ctl && ctx.ctl.hunt && ctx.phase !== 'observe' && !W.acting) [0, 1].forEach(i => K.person(i, BORDER + 2, gy(BORDER + 2, -4 + i * 3), -4 + i * 3, -Math.PI / 2, 'gun'));
    W.fear = (S.Wo || 0) > 10; W.V = S.V; W.fenceOn = !!(ctx.ctl && ctx.ctl.fence) && ctx.phase !== 'observe'; W.hayOn = !!(ctx.ctl && ctx.ctl.feed) && ctx.phase !== 'observe';
  },
  reset(K) { K.W.elk = []; K.W.wolf = []; },
  acts: {
    async release(K, s, dur) { K.setShot('crates', dur); const W = K.W; W.crates.forEach(c => c.visible = true); await sleep(1500); for (let i = 0; i < 6; i++) W.wolf.push({ x: -12 + (i % 3) * 3, z: -18, a: R() * 6, t: 0, dead: 0, pack: i % 3, burst: 2 }); await sleep(dur - 1500); W.crates.forEach(c => c.visible = false); },
    async chase(K, s, dur) { K.setShot('close', dur); const W = K.W; if (!W.wolf.length) for (let i = 0; i < 4; i++) W.wolf.push({ x: -20 + i, z: 0, a: 0, t: 0, dead: 0, pack: 0 }); const v = W.elk.filter(e => e.alive && e.kind !== 'bull').slice(0, 2); W.wolf.filter(w => !w.dead).slice(0, 4).forEach((w, i) => { w.prey = v[i % 2]; w.x = v[0] ? v[0].x - 14 : 0; w.z = v[0] ? v[0].z : 0; }); await sleep(dur); },
    async hunt(K, s, dur) { K.setShot('border', dur); const W = K.W; [0, 1].forEach(i => K.person(i, BORDER + 2, gy(BORDER + 2, -4 + i * 2), -4 + i * 2, -Math.PI / 2, 'gun')); const v = W.elk.filter(e => e.alive).sort((a, b) => b.x - a.x).slice(0, 2); v.forEach(e => e.goto(BORDER - 4, -4 + R() * 3, 1.2, 'hold')); await sleep(2500); v.forEach((e, i) => setTimeout(() => { W.flash.position.set(BORDER + 2, 2, -3); W.flash.intensity = 80; e.kill(); K.mark(e.x, gy(e.x, e.z), e.z, 1.3); }, i * 900)); await sleep(dur - 2500); },
    async fence(K, s, dur) { K.setShot('river', dur); K.W.fenceOn = true; await sleep(dur); },
    async feed(K, s, dur) { K.setShot('valley', dur); const W = K.W; W.hayOn = true; W.elk.filter(e => e.alive).forEach((e, i) => { const h = [-20 + (i % 5) * 9, 18]; e.goto(h[0] + (R() - .5) * 3, h[1] + (R() - .5) * 3, 1.4, 'graze'); }); await sleep(dur); },
    async raid(K, s, dur) { K.setShot('ranch', dur); const W = K.W; const pack = W.wolf.filter(w => !w.dead).slice(0, 3); if (!pack.length) for (let i = 0; i < 3; i++) pack.push(W.wolf[W.wolf.push({ x: 30, z: 26, a: 0, t: 0, dead: 0, pack: 1 }) - 1]); pack.forEach(w => { w.x = RANCH[0] - 14; w.z = RANCH[1] - 8; w.cow = W.cows.find(c => !c.dead); }); await sleep(dur); pack.forEach(w => w.cow = null); },
    async pay(K, s, dur) { K.setShot('ranch', dur); K.person(0, RANCH[0], gy(RANCH[0], RANCH[1] - 6), RANCH[1] - 6, 0, 'basket'); K.person(1, RANCH[0] + 2, gy(RANCH[0] + 2, RANCH[1] - 6), RANCH[1] - 6, Math.PI); await sleep(dur); },
    async shoot(K, s, dur) { K.setShot('ranch', dur); const W = K.W; [0, 1].forEach(i => K.person(i, RANCH[0] - 2 + i * 3, gy(RANCH[0], RANCH[1] - 10), RANCH[1] - 10, Math.PI, 'gun')); const v = W.wolf.filter(w => !w.dead).slice(0, 3); v.forEach(w => { w.x = RANCH[0] - 8 + R() * 6; w.z = RANCH[1] - 16 + R() * 4; w.hold = 1; }); await sleep(2000); v.forEach((w, i) => setTimeout(() => { W.flash.position.set(RANCH[0], 2, RANCH[1] - 10); W.flash.intensity = 80; w.dead = .001; K.mark(w.x, gy(w.x, w.z), w.z, .8); }, i * 700)); await sleep(dur - 2000); v.forEach(w => w.hold = 0); },
    async winter(K, s, dur) { K.setShot('valley', dur); const W = K.W; W.snowTo = 1; K.env.nightTo = .3; const v = W.elk.filter(e => e.alive && e.kind !== 'bull').slice(0, 8); await sleep(2500); K.focus(v.map(e => new THREE.Vector3(e.x, gy(e.x, e.z), e.z)), dur - 2500, 18); v.forEach((e, i) => setTimeout(() => { e.kill(); K.mark(e.x, gy(e.x, e.z), e.z, 1.3); }, i * 300)); await sleep(dur - 2500); W.snowTo = 0; },
    async nowolves(K, s, dur) { const away = K.W.wolf.filter(w => !w.dead).map(w => [w, w.x, w.z]); away.forEach(([w]) => { w.x = -80; w.z = -80; }); setTimeout(() => away.forEach(([w, x, z]) => { w.x = x; w.z = z; }), dur);   /* this scene shows a valley WITHOUT wolves */ K.setShot('river', dur); K.W.elk.filter(e => e.alive).slice(0, 25).forEach(e => { const x = -10 + R() * 20; e.goto(x, RIVER(x) + (R() - .5) * 5, 1.2, 'graze'); }); await sleep(dur); },
    async crowd(K, s, dur) { K.setShot('valley', dur); await sleep(dur); },
    async cascade(K, s, dur) { K.setShot('river', dur); const W = K.W; for (let i = 0; i < 3; i++) W.wolf.push({ x: -8 + i * 2, z: RIVER(-8) + 2, a: 0, t: 0, dead: 0, pack: 0, temp: 1 }); W.fear = true; W.elk.filter(e => e.alive && Math.abs(e.z - RIVER(e.x)) < 10).forEach(e => e.goto(e.x, RIVER(e.x) + (e.z > RIVER(e.x) ? 18 : -18), 3.4, 'idle')); W.Vshow = 1; await sleep(dur); W.Vshow = 0; W.wolf = W.wolf.filter(w => !w.temp); },
    async win(K, s, dur) { K.setShot('river', dur); K.W.Vshow = 1; await sleep(dur); K.W.Vshow = 0; },
    async lose(K, s, dur) { K.setShot('river', dur); await sleep(dur); }
  },
  tick(K, dt, t) {
    const W = K.W, V = W.Vshow ? lerp(W.V || .3, 1, .6) : (W.V !== undefined ? W.V : .3);
    W.snow = lerp(W.snow, W.snowTo || 0, dt * 1.5);
    if ((t * 3 | 0) !== W.gt) { W.gt = t * 3 | 0; const col = W.land.geometry.attributes.color, sn = new THREE.Color(0xeef2f6); for (let i = 0; i < col.count; i++) { const c = new THREE.Color(W.base[i * 3], W.base[i * 3 + 1], W.base[i * 3 + 2]).lerp(sn, W.snow); col.setXYZ(i, c.r, c.g, c.b); } col.needsUpdate = true; }
    // willows: height = recovery; inside fences they stay tall
    let wi = 0; for (const w of WIL) { const fenced = W.fenceOn && w.r < .35; const h = fenced ? Math.max(V, .8) : V; K.place(W.wil, wi++, w.x, gy(w.x, w.z), w.z, w.r * 6, [w.s * (.4 + h * .6), w.s * (.15 + h * 1.1), w.s * (.4 + h * .6)]); } W.wil.count = wi; W.wil.instanceMatrix.needsUpdate = true;
    let ei = 0; for (const w of WIL) if (W.fenceOn && w.r < .35 && ei < 396) { for (const [dx, dz] of [[1.3, 0], [-1.3, 0]]) K.place(W.enc, ei++, w.x + dx, gy(w.x + dx, w.z) + .8, w.z + dz, 0, 1); } W.enc.count = ei; W.enc.instanceMatrix.needsUpdate = true;
    W.hay.count = W.hayOn ? 5 : 0; for (let i = 0; i < 5; i++) K.place(W.hay, i, -20 + i * 9, gy(-20 + i * 9, 18) + .7, 18, 0, 1);
    // elk: graze; without wolves they love the riverbanks (browsing willows); with wolves they keep away from the river
    let n = 0;
    for (const e of W.elk) {
      if (e.dead) { e.dead += dt; if (e.dead > 25) { e.gone = 1; continue; } const k = Math.min(1, e.dead / 1.2); e.roll.rotation.x = k * 1.5; e.roll.position.y = -k * 1.2; }
      else {
        if (e.state === 'go' && e.tx !== undefined && e.tx !== null) { const dx = e.tx - e.x, dz = e.tz - e.z, d = Math.hypot(dx, dz); if (d < .6) { e.state = e.then; e.tx = null; e.timer = 2 + R() * 4; } else { let dh = Math.atan2(dx, dz) - e.a; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); e.a += dh * Math.min(1, dt * 3); e.speed = lerp(e.speed, e.want, dt * 3); } }
        else { e.speed = lerp(e.speed, 0, dt * 3); e.timer -= dt; if (e.timer < 0 && e.state !== 'hold') { if (R() < .5) { e.state = 'graze'; e.timer = 3 + R() * 4; } else { const x = Math.max(-50, Math.min(BORDER - 3, e.x + (R() - .5) * 20)), off = W.fear ? (R() < .5 ? -1 : 1) * (10 + R() * 12) : (R() - .5) * 10; e.goto(x, RIVER(x) + off, .9 + R() * .6); } } }
        e.x += Math.sin(e.a) * e.speed * dt; e.z += Math.cos(e.a) * e.speed * dt;
      }
      e.root.position.set(e.x, gy(e.x, e.z), e.z); e.root.rotation.y = e.a - Math.PI / 2; e.phase += dt * (1.5 + e.speed * 2.6);
      const wk = Math.min(1, e.speed / 1.2); for (const L of e.legs) { const s = Math.sin(e.phase + L.off * 6.283); L.hip.rotation.z = s * .45 * wk; L.knee.rotation.z = -Math.max(0, Math.cos(e.phase + L.off * 6.283)) * .6 * wk; }
      e.body.rotation.z = lerp(e.body.rotation.z, e.state === 'graze' && !e.dead ? -.25 : 0, dt * 3);
      if (n < MAXE) { e.root.updateMatrixWorld(true); W.ebody.setMatrixAt(n, e.body.matrixWorld); e.legs.forEach((L, k) => { W.eleg.setMatrixAt(n * 4 + k, L.hip.matrixWorld); W.eshin.setMatrixAt(n * 4 + k, L.knee.matrixWorld); }); if (e.kind === 'bull') { W.eant.setMatrixAt(W.antN, e.antL.matrixWorld); W.eant.setMatrixAt(W.antN + 1, e.antR.matrixWorld); W.antN += 2; } n++; }
    }
    W.elk = W.elk.filter(e => !e.gone); W.ebody.count = n; W.eleg.count = W.eshin.count = n * 4; W.eant.count = W.antN || 0; W.antN = 0; for (const m of [W.ebody, W.eleg, W.eshin, W.eant]) m.instanceMatrix.needsUpdate = true;
    // wolves: packs trot through the valley; with prey they chase (fast) and catch it
    let wn = 0;
    for (const w of W.wolf) {
      if (w.dead) { w.dead += dt; if (w.dead > 20) { w.gone = 1; continue; } }
      else if (!w.hold) {
        let tx, tz, sp;
        if (w.cow && !w.cow.dead) { tx = w.cow.x; tz = w.cow.z; sp = 7; if (Math.hypot(tx - w.x, tz - w.z) < 1.4) { w.cow.dead = 1; K.mark(w.cow.x, gy(w.cow.x, w.cow.z), w.cow.z, 1.3); w.cow = null; } }
        else if (w.prey && w.prey.alive) { tx = w.prey.x; tz = w.prey.z; sp = 8.5; if (!w.prey.fled) { w.prey.fled = 1; w.prey.goto(w.prey.x + (R() - .5) * 30, w.prey.z + (R() - .5) * 30, 5, 'idle'); } if (Math.hypot(tx - w.x, tz - w.z) < 1.5) { w.prey.kill(); K.mark(w.prey.x, gy(w.prey.x, w.prey.z), w.prey.z, 1.3); w.prey = null; } }
        else { w.prey = null; w.t += dt * .08; const cx = Math.cos(w.pack * 2.1) * 25, cz = Math.sin(w.pack * 2.1) * 12; tx = cx + Math.cos(w.t + w.x * .01) * 10; tz = cz + Math.sin(w.t * 1.3) * 8; sp = w.burst ? 6 : 2.2; if (w.burst) w.burst = Math.max(0, w.burst - dt); }
        const a = Math.atan2(tx - w.x, tz - w.z); w.a = a; if (Math.hypot(tx - w.x, tz - w.z) > .5) { w.x += Math.sin(a) * sp * dt; w.z += Math.cos(a) * sp * dt; }
      }
      K.place(W.wIM, wn++, w.x, gy(w.x, w.z) + (w.dead ? 0 : Math.abs(Math.sin(t * 9 + w.x)) * .06), w.z, w.a - Math.PI / 2, 1.15, w.dead ? 1.5 : 0, 0);
    }
    W.wolf = W.wolf.filter(w => !w.gone); W.wIM.count = wn; W.wIM.instanceMatrix.needsUpdate = true;
    let ci = 0; for (const c of W.cows) { K.place(W.cIM, ci++, c.x, gy(c.x, c.z), c.z, c.a, 1, c.dead ? 1.5 : 0, 0); } W.cIM.count = ci; W.cIM.instanceMatrix.needsUpdate = true;
    W.flash.intensity *= .8;
  }
});
