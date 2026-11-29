// RANGER FILES — CASE 04 "Last Grazers of Trang": an underwater seagrass meadow. Dugongs graze and surface to breathe;
// gill nets trap them, fast boats hit them, mud clouds the water, the heatwave kills the seagrass, divers replant it,
// rangers rescue a stranded calf, a dredger digs the port channel.
import { makeWorld, Critter, THREE, R, lerp, sleep } from './world-kit.js';
const BED = -3.2, SURF = 0, MEADOW = { x0: -24, x1: 20, z0: -16, z1: 14 }, NET = { x: -6, z0: -12, z1: 2 }, BEACH = 26;
const blades = [];
const C_GRASS = new THREE.Color(0x3f8a3a), C_HOT = new THREE.Color(0x9a8a3a), C_DEAD = new THREE.Color(0x8a7650);
function bedY(x, z) { return BED + Math.sin(x * .2) * .15 + Math.cos(z * .25) * .12 + Math.max(0, x - 20) * .6; }
makeWorld({
  name: 'dugong', models: 'media/models/dugong.glb', sky: 0x3f8a96, nightSky: 0x0e2430, murkColor: new THREE.Color(0x6a6a48), fog: [6, 46], fov: 55,
  start: 'meadow', autoShots: ['meadow', 'close'],
  shots: { meadow: [[-16, -1.2, 18], [0, -2.6, -2]], close: [[-6, -1.9, 6], [-2, -2.7, 0]], surface: [[-10, -.5, 10], [0, -.6, -2]], net: [[-1, -1.6, 4], [-6, -2.4, -5]], beach: [[21.5, 1.6, 5.5], [26, .5, 2]], grass: [[8.5, -1.6, 15.5], [13, -3, 9.5]] },
  build(K) {
    const { scene, W } = K;
    scene.fog.near = 6; scene.fog.far = 46;
    const g = new THREE.PlaneGeometry(90, 60, 90, 60); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, bedY(p.getX(i), p.getZ(i))); g.computeVertexNormals();
    W.bed = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xc8b88a })); scene.add(W.bed);
    W.surf = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: 0x8fd0d8, transparent: true, opacity: .35, side: THREE.DoubleSide, roughness: .1 })); W.surf.rotation.x = -Math.PI / 2; W.surf.position.y = SURF; scene.add(W.surf);
    // seagrass blades (instanced), each with a 'r' so the cover fraction decides which are shown
    const bl = new THREE.PlaneGeometry(.06, 1, 1, 3); bl.translate(0, .5, 0);
    for (let i = 0; i < 5200; i++) { const x = MEADOW.x0 + R() * (MEADOW.x1 - MEADOW.x0), z = MEADOW.z0 + R() * (MEADOW.z1 - MEADOW.z0); if (x > 19 || (x > 10.5 && z > 7.5)) continue; /* a bare patch to replant */ blades.push({ x, z, r: R(), a: R() * 6, h: .35 + R() * .4 }); }
    W.grass = K.inst(bl, blades.length + 400, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
    W.d = []; W.dIM = K.inst(K.G.dugong, 80, K.mat({ roughness: .7 }));
    // gill net: a vertical mesh wall with floats
    W.net = new THREE.Group(); const nm = new THREE.Mesh(new THREE.PlaneGeometry(14, 2.6, 28, 6), new THREE.MeshBasicMaterial({ color: 0xdfe6e0, wireframe: true, transparent: true, opacity: .6 })); nm.rotation.y = Math.PI / 2; nm.position.set(NET.x, -1.5, (NET.z0 + NET.z1) / 2); W.net.add(nm);
    for (let z = NET.z0; z <= NET.z1; z += 1.2) { const f = new THREE.Mesh(new THREE.SphereGeometry(.14, 8, 6), new THREE.MeshLambertMaterial({ color: 0xff7a1a })); f.position.set(NET.x, -.05, z); W.net.add(f); }
    scene.add(W.net);
    // boats on the surface
    W.boats = [0, 1, 2].map(i => { const b = new THREE.Group(); const h = new THREE.Mesh(new THREE.BoxGeometry(5, .7, 1.6), new THREE.MeshLambertMaterial({ color: [0x2d5a8a, 0x8a2d2d, 0xe0e0d0][i] })); h.position.y = .1; b.add(h); const c = new THREE.Mesh(new THREE.BoxGeometry(1.4, .9, 1.2), new THREE.MeshLambertMaterial({ color: 0xffffff })); c.position.set(-.6, .8, 0); b.add(c); b.userData = { z: -10 + i * 9, x: -40 + i * 30, v: 9 + i * 3 }; scene.add(b); return b; });
    W.signs = [-14, 6].map(x => { const s = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 1.2, 10), new THREE.MeshLambertMaterial({ color: 0xffd23a })); s.position.set(x, .3, -14); s.visible = false; scene.add(s); return s; });
    // beach + port dredger
    W.dredger = new THREE.Group(); const dh = new THREE.Mesh(new THREE.BoxGeometry(9, 1.4, 4), new THREE.MeshLambertMaterial({ color: 0x8a6a2a })); dh.position.y = .4; W.dredger.add(dh); const arm = new THREE.Mesh(new THREE.BoxGeometry(.4, 4, .4), new THREE.MeshLambertMaterial({ color: 0x333333 })); arm.position.set(4, -1, 0); arm.rotation.z = .5; W.dredger.add(arm); W.dredger.position.set(14, 0, -18); W.dredger.visible = false; scene.add(W.dredger);
    W.mud = K.particles(900, 0x8a7a4a, .5, .4); W.sand = K.particles(300, 0xd8c8a0, .12, .7);
    W.rays = new THREE.Mesh(new THREE.ConeGeometry(14, 30, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .05, side: THREE.DoubleSide, depthWrite: false })); W.rays.position.set(-4, 12, -6); scene.add(W.rays);
    W.calf = null; W.plugs = [];
  },
  update(K, S, ctx) {
    const W = K.W, per = 5, want = Math.min(80, Math.round(S.D / per)); K.note(`Each dugong you see = ${per} real dugongs`);
    const live = W.d.filter(d => d.alive);
    for (let i = live.length; i < want; i++) W.d.push(new Critter(MEADOW.x0 + 4 + R() * 30, BED + .5, MEADOW.z0 + 3 + R() * 22, { s: .8 + R() * .3, mode: 'swim', air: 10 + R() * 20 }));
    if (live.length > want) live.sort(() => R() - .5).slice(0, live.length - want).forEach(d => { d.kill(); K.mark(d.x, bedY(d.x, d.z), d.z, 1.4); });
    W.netOn = !(ctx.ctl && ctx.ctl.nets) || ctx.phase === 'observe'; W.net.visible = W.netOn || !!W.netShow;
    W.signs.forEach(s => s.visible = !!(ctx.ctl && ctx.ctl.boats) && ctx.phase !== 'observe');
    K.env.murkTo = Math.max(0, (S.port ? .55 : 0) + (ctx.ctl && ctx.ctl.clean && ctx.phase !== 'observe' ? 0 : .25));
    W.dredger.visible = !!S.port;
  },
  reset(K) { K.W.d = []; },
  acts: {
    async net(K, s, dur) { K.setShot('net', dur); const W = K.W; W.net.visible = true; const v = W.d.filter(d => d.alive).slice(0, 2); v.forEach((d, i) => { d.x = NET.x - 5; d.z = -6 + i * 2; d.y = -2; d.goto(NET.x, -6 + i * 2, 1.4, 'hold'); }); await sleep(2600); v.forEach(d => { d.tangled = 1; }); await sleep(1600); v.forEach(d => { d.kill(); K.mark(d.x, bedY(d.x, d.z), d.z, 1.4); }); await sleep(dur - 4200); },
    async ban(K, s, dur) {   /* divers swim to the gill net, cut it loose; it is hauled up to the surface and taken away */
      const W = K.W; W.netShow = 1; W.net.visible = true; W.net.position.y = 0; K.setShot('net', dur);
      const a = K.diver(0, NET.x - 6, -1.8, -4), b = K.diver(1, NET.x - 6, -1.8, 1); K.swim(a, NET.x - .7, -1.7, -3, dur * .35, false); await K.swim(b, NET.x - .7, -1.7, 0, dur * .35, false);
      await K.inject(a); W.netLift = 1; K.swim(a, NET.x - .7, -.6, -3, dur * .45, false); await K.swim(b, NET.x - .7, -.6, 0, dur * .45, false);
      await sleep(dur * .2); W.netLift = 0; W.netShow = 0; W.net.visible = false; W.net.position.y = 0; K.hideDivers(); },
    async boat(K, s, dur) { K.setShot('surface', dur); const W = K.W, d = W.d.find(x => x.alive); if (d) { d.x = 0; d.z = -1; d.y = -.6; d.state = 'hold'; d.breath = 99; } const b = W.boats[0]; b.userData.x = -30; b.userData.z = -1; b.userData.v = 14; await sleep(2200); if (d) { d.kill(); K.mark(d.x, bedY(d.x, d.z), d.z, 1.4); } await sleep(dur - 2200); },
    async slow(K, s, dur) { K.setShot('surface', dur); K.W.signs.forEach(x => x.visible = true); K.W.boats.forEach(b => b.userData.slow = 1); const d = K.W.d.find(x => x.alive); if (d) { d.x = 0; d.z = -1; d.y = -.6; } await sleep(dur); },
    async graze(K, s, dur) { K.setShot('close', dur); K.W.d.filter(d => d.alive).forEach(d => d.state = 'graze'); await sleep(dur); },
    async dieoff(K, s, dur) { K.setShot('meadow', dur); K.W.heat = 1; K.env.murkTo = .2; await sleep(dur); K.W.heat = 0; },
    async plant(K, s, dur) { K.setShot('grass', dur); const W = K.W; const a = K.diver(0, 10, -1.6, 9), b = K.diver(1, 16, -1.6, 11); for (let i = 0; i < 50; i++) W.plugs.push({ x: 11 + R() * 4.5, z: 8 + R() * 4, g: 0 }); K.swim(a, 13, -2.3, 9.5, dur * .6, false); await K.swim(b, 14, -2.3, 10.5, dur * .6, false); await sleep(dur * .4); K.hideDivers(); },
    async clean(K, s, dur) { K.setShot('meadow', dur); K.env.murkTo = 0; await sleep(dur); },
    async mud(K, s, dur) { K.setShot('meadow', dur); K.env.murkTo = .7; K.W.mud.userData.on = 1; await sleep(dur); K.W.mud.userData.on = 0; },
    async calf(K, s, dur) { K.setShot('beach', dur); const W = K.W; W.calf = new Critter(BEACH, .6, 2, { s: .45 }); W.calf.state = 'hold'; await sleep(dur); },
    async rescue(K, s, dur) { K.setShot('beach', dur); const W = K.W; if (!W.calf) W.calf = new Critter(BEACH, .6, 2, { s: .45 }); K.person(0, BEACH - 1.5, bedY(BEACH - 1.5, 3), 3, 2.5); K.person(1, BEACH + 1.2, bedY(BEACH + 1.2, 1), 1, -.5); K.person(2, BEACH - .5, bedY(BEACH - .5, .6), .6, 0, 'basket'); await sleep(dur * .5); W.calf.goto(BEACH - 8, 0, 1, 'hold'); await sleep(dur * .5); W.calf = null; },
    async strand(K, s, dur) { K.setShot('beach', dur); const W = K.W; if (!W.calf) W.calf = new Critter(BEACH, .6, 2, { s: .45 }); await sleep(dur * .5); W.calf.kill(); K.mark(BEACH, bedY(BEACH, 2), 2, .9); await sleep(dur * .5); W.calf = null; },
    async port(K, s, dur) { K.setShot('meadow', dur); K.W.dredger.visible = true; K.W.mud.userData.on = 1; K.env.murkTo = .6; await sleep(dur); K.W.mud.userData.on = 0; },
    async moved(K, s, dur) { K.setShot('meadow', dur); K.W.dredger.visible = false; K.env.murkTo = 0; await sleep(dur); },
    async portplan(K, s, dur) { K.setShot('meadow', dur); K.W.dredger.visible = true; await sleep(dur); },
    async calfswim(K, s, dur) { K.setShot('close', dur); const W = K.W, m = W.d.find(d => d.alive); if (m) { const c = new Critter(m.x + 1, m.y, m.z + .8, { s: .4, mode: 'swim', air: 99 }); c.follow = m; W.d.push(c); setTimeout(() => { c.gone = 1; }, dur); } await sleep(dur); },
    async decline(K, s, dur) { K.setShot('meadow', dur); await sleep(dur); },
    async win(K, s, dur) { K.setShot('meadow', dur); K.env.murkTo = 0; await sleep(dur); },
    async lose(K, s, dur) { K.setShot('meadow', dur); K.W.d.filter(d => d.alive).slice(0, 12).forEach(d => { d.kill(); K.mark(d.x, bedY(d.x, d.z), d.z, 1.4); }); await sleep(dur); }
  },
  afterAct(K) { K.W.boats.forEach(b => b.userData.slow = 0); },
  tick(K, dt, t) {
    const W = K.W, S = K.S || { G: 1 }, G = S.G;
    // seagrass: the cover fraction decides how many blades stand; dead ones brown
    let i = 0; for (const b of blades) { const alive = b.r < G, sway = Math.sin(t * 1.4 + b.x * .7) * .25; if (!alive && b.r > G + .25) continue; K.place(W.grass, i, b.x, bedY(b.x, b.z), b.z, b.a, [1, alive ? b.h * (W.heat ? .7 : 1) : b.h * .3, 1], sway, 0); W.grass.setColorAt(i, alive ? (W.heat ? C_HOT : C_GRASS) : C_DEAD); i++; }
    for (const p of W.plugs) { p.g = Math.min(1, p.g + dt * .2); for (let k = 0; k < 4 && i < blades.length + 400; k++) { K.place(W.grass, i, p.x + k * .05, bedY(p.x, p.z), p.z, p.x * 3 + k, [1.4, .55 * p.g, 1], .2, 0); W.grass.setColorAt(i++, C_GRASS); } }
    W.grass.count = i; W.grass.instanceMatrix.needsUpdate = true; if (W.grass.instanceColor) W.grass.instanceColor.needsUpdate = true;
    // dugongs: graze along the seabed, rise to breathe, sink when dead
    let n = 0;
    for (const d of W.d) {
      if (d.dead) { d.dead += dt; d.y = lerp(d.y, bedY(d.x, d.z) + .3, dt); if (d.dead > 25) { d.gone = 1; continue; } }
      else {
        if (d.tangled) { d.a += Math.sin(t * 9) * .2; }
        else {
          d.air -= dt; if (d.air < 0 && d.state !== 'hold') { d.state = 'breathe'; d.want = 1.2; }
          if (d.state === 'breathe') { d.y = lerp(d.y, -.5, dt * .8); if (d.y > -.6) { d.air = 15 + R() * 20; d.state = 'idle'; d.timer = 1; } }
          else if (d.state !== 'hold') d.y = lerp(d.y, bedY(d.x, d.z) + .55, dt * .7);
          if (d.follow) { d.x = lerp(d.x, d.follow.x + .9, dt * 2); d.z = lerp(d.z, d.follow.z + .7, dt * 2); d.y = d.follow.y + .1; d.a = d.follow.a; } else d.tick(dt, c => [lerp(MEADOW.x0 + 3, MEADOW.x1 - 3, R()), lerp(MEADOW.z0 + 3, MEADOW.z1 - 3, R()), .7 + R() * .5]);
          if (W.netOn && d.state === 'go' && Math.abs(d.x - NET.x) < .4 && d.z > NET.z0 && d.z < NET.z1 && R() < .01) d.tangled = 1;
          if (d.speed < .2 && d.state !== 'breathe' && R() < .02) K.burst(W.sand, d.x + Math.sin(d.a) * 1.3, bedY(d.x, d.z) + .1, d.z + Math.cos(d.a) * 1.3, 4, .4);
        }
      }
      if (d.gone) continue;
      const pitch = d.dead ? 0 : d.state === 'breathe' ? -.35 : d.speed < .2 ? .25 : 0;
      K.place(W.dIM, n++, d.x, d.y, d.z, d.a - Math.PI / 2, d.s, d.dead ? 2.6 : 0, pitch + Math.sin(t * 2 + d.x) * .05);
    }
    if (W.calf) { const c = W.calf; c.tick(dt); K.place(W.dIM, n++, c.x, Math.max(-.6, bedY(c.x, c.z)) + .2, c.z, c.a - Math.PI / 2, c.s, c.dead ? 1.5 : 0, 0); }
    W.d = W.d.filter(d => !d.gone); W.dIM.count = n; W.dIM.instanceMatrix.needsUpdate = true;
    // boats: fast unless speed limit zones; they pass over the meadow
    W.boats.forEach(b => { const u = b.userData; u.x += (u.slow || (K.ctx.ctl && K.ctx.ctl.boats && K.ctx.phase !== 'observe') ? 2.5 : u.v) * dt; if (u.x > 40) { u.x = -40; u.z = -12 + R() * 22; } b.position.set(u.x, 0, u.z); b.rotation.y = 0; });
    if (W.netLift) W.net.position.y = lerp(W.net.position.y, 3, dt); else W.net.position.y = lerp(W.net.position.y, 0, dt);
    K.stepP(W.mud, dt, () => [10 + R() * 14, -1 - R() * 2, -18 + R() * 8], () => [-1.5 - R(), (R() - .5) * .2, .8 + R()], 9);
    K.stepP(W.sand, dt, () => [0, -99, 0], () => [0, 0, 0], 1);
    W.rays.material.opacity = .05 * (1 - K.env.murk);
  }
});
