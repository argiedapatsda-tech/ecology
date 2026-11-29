// RANGER FILES — shared toolkit for the 3D case worlds (renderer, camera director, captions, people, particles, moments).
// A case world = makeWorld({ name, models, sky, shots, build(K), update(K, S, ctx), acts: { name: async (K, spec, dur) => {} }, tick(K, dt, t), reset(K) })
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
const DOT_TEX = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t; })();   /* soft round particles */
export { THREE };
export const R = Math.random, lerp = THREE.MathUtils.lerp, sleep = ms => new Promise(r => setTimeout(r, ms));
const cache = {};
async function loadModels(url) {
  if (!url) return {}; if (cache[url]) return cache[url];
  const g = await new GLTFLoader().loadAsync(url), out = {}; g.scene.traverse(o => { if (o.isMesh) { o.geometry.computeVertexNormals(); out[o.name] = o.geometry; } });
  return cache[url] = out;
}
export function makeWorld(cfg) {
  const K = { THREE, R, lerp, sleep, G: {}, W: {}, S: null, ctx: { flags: {}, ctl: {} }, env: { night: 0, nightTo: 0, rain: 0, rainTo: 0, murk: 0, murkTo: 0 } };
  let renderer, root, capEl, noteEl, clock, raf, shot = cfg.start || Object.keys(cfg.shots)[0], shotUntil = 0, userUntil = 0;
  const tM = new THREE.Matrix4(), tQ = new THREE.Quaternion(), tS = new THREE.Vector3(), tP = new THREE.Vector3(), tV = new THREE.Vector3(), tE = new THREE.Euler(), sky0 = new THREE.Color(cfg.sky || 0xa9c7d6), cNight = new THREE.Color(cfg.nightSky || 0x142443), cRain = new THREE.Color(0x56606c), tSky = new THREE.Color();
  Object.assign(K, { tM, tQ, tS, tP, tV, tE });
  K.mat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: THREE.DoubleSide, ...o });
  K.inst = (geo, n, material) => { const m = new THREE.InstancedMesh(geo, material || K.mat(), n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; K.scene.add(m); return m; };
  K.place = (im, i, x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => { tE.set(rx, ry, rz, 'YXZ'); tM.compose(tP.set(x, y, z), tQ.setFromEuler(tE), typeof s === 'number' ? tS.setScalar(s) : tS.set(s[0], s[1], s[2])); im.setMatrixAt(i, tM); };
  K.particles = (n, color, size, opacity = 1, blending = THREE.NormalBlending) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(-999), 3)); const p = new THREE.Points(g, new THREE.PointsMaterial({ map: DOT_TEX, alphaTest: .02, color, size, transparent: true, opacity, depthWrite: false, blending })); p.frustumCulled = false; p.userData = { n, v: new Float32Array(n * 3), life: new Float32Array(n), on: 0 }; K.scene.add(p); return p; };
  K.stepP = (P, dt, src, vel, life) => { const u = P.userData, pos = P.geometry.attributes.position; for (let i = 0; i < u.n; i++) { u.life[i] -= dt; if (u.life[i] <= 0) { if (u.on) { const s = src(), v = vel(); pos.setXYZ(i, s[0], s[1], s[2]); u.v.set(v, i * 3); u.life[i] = life * (.4 + R()); } else pos.setY(i, -999); continue; } pos.setXYZ(i, pos.getX(i) + u.v[i * 3] * dt, pos.getY(i) + u.v[i * 3 + 1] * dt, pos.getZ(i) + u.v[i * 3 + 2] * dt); } pos.needsUpdate = true; };
  K.burst = (P, x, y, z, n = 20, spd = 1) => { const u = P.userData, pos = P.geometry.attributes.position; for (let k = 0; k < n; k++) { const i = (u.ptr = ((u.ptr || 0) + 1) % u.n); pos.setXYZ(i, x, y, z); u.v.set([(R() - .5) * spd, R() * spd, (R() - .5) * spd], i * 3); u.life[i] = .8; } };
  // people: simple figures with a conical hat; kit = 'spray' | 'basket' | 'gun' | 'diver' | 'stick'
  K.people = [];
  K.person = (i, x, y, z, face = 0, kit = '', color) => {
    let p = K.people[i];
    if (!p) { p = new THREE.Group(); const b = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .75, 4, 8), new THREE.MeshLambertMaterial({ color: color || [0x2f4f6f, 0x8e3b2f, 0x5a5a5a, 0x2e6b4f, 0x6b4f2e, 0x3a3a6a][i % 6] })); b.position.y = .75; p.add(b);
      const h = new THREE.Mesh(new THREE.SphereGeometry(.15, 10, 8), new THREE.MeshLambertMaterial({ color: 0x8d5a3b })); h.position.y = 1.42; p.add(h);
      const hat = new THREE.Mesh(new THREE.ConeGeometry(.34, .2, 12), new THREE.MeshLambertMaterial({ color: 0xc9a96a })); hat.position.y = 1.6; p.add(hat);
      const kits = { spray: [new THREE.BoxGeometry(.28, .38, .16), 0xc0392b, [-.16, 1, 0]], basket: [new THREE.CylinderGeometry(.2, .15, .25, 10), 0xa57b45, [.2, .6, .2]], gun: [new THREE.CylinderGeometry(.03, .03, 1.1), 0x222222, [.35, 1.2, 0]], diver: [new THREE.CylinderGeometry(.12, .12, .5, 10), 0xe0b020, [-.18, 1.05, 0]], stick: [new THREE.CylinderGeometry(.02, .02, 1.6), 0x6b4f2e, [.3, .8, 0]] };
      p.userData.kits = {}; for (const k in kits) { const [g, c, pos] = kits[k]; const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: c })); m.position.set(...pos); if (k === 'gun') m.rotation.z = Math.PI / 2.3; m.visible = false; p.add(m); p.userData.kits[k] = m; }
      p.userData.hat = hat; K.scene.add(p); K.people[i] = p; }
    p.visible = true; p.position.set(x, y, z); p.rotation.set(0, face, 0); for (const k in p.userData.kits) p.userData.kits[k].visible = k === kit; p.userData.hat.visible = kit !== 'diver'; return p;
  };
  K.walk = async (p, x, z, ms, yf) => { const x0 = p.position.x, z0 = p.position.z, t0 = performance.now(); p.rotation.y = Math.atan2(x - x0, z - z0); while (performance.now() - t0 < ms) { const k = (performance.now() - t0) / ms; p.position.x = lerp(x0, x, k); p.position.z = lerp(z0, z, k); if (yf) p.position.y = yf(p.position.x, p.position.z); await sleep(30); } };
  K.hidePeople = () => K.people.forEach(p => p && (p.visible = false));
  // a scuba diver: horizontal body, mask, yellow tank, kicking fins, injection gun; K.swim(d, x, y, z, ms) moves it (camera follows)
  K.divers = [];
  K.diver = (i, x, y, z) => {
    let d = K.divers[i];
    if (!d) { d = new THREE.Group(); const suit = new THREE.MeshLambertMaterial({ color: 0x1c1f24 }), skin = new THREE.MeshLambertMaterial({ color: 0x8d5a3b });
      const torso = new THREE.Mesh(new THREE.CapsuleGeometry(.2, .55, 4, 10), suit); torso.rotation.z = Math.PI / 2; d.add(torso);
      const head = new THREE.Mesh(new THREE.SphereGeometry(.15, 12, 10), suit); head.position.set(.5, .05, 0); d.add(head);
      const mask = new THREE.Mesh(new THREE.BoxGeometry(.06, .1, .2), new THREE.MeshStandardMaterial({ color: 0x5ab4e0, roughness: .1, metalness: .3 })); mask.position.set(.63, .07, 0); d.add(mask);
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .6, 12), new THREE.MeshLambertMaterial({ color: 0xf2c418 })); tank.rotation.z = Math.PI / 2; tank.position.set(-.02, .24, 0); d.add(tank);
      const legs = [-1, 1].map(sd => { const hip = new THREE.Group(); hip.position.set(-.38, -.02, .09 * sd); const leg = new THREE.Mesh(new THREE.CapsuleGeometry(.07, .5, 4, 8), suit); leg.rotation.z = Math.PI / 2; leg.position.x = -.3; hip.add(leg); const fin = new THREE.Mesh(new THREE.BoxGeometry(.4, .02, .18), new THREE.MeshLambertMaterial({ color: 0x2a7fd0 })); fin.position.x = -.72; hip.add(fin); d.add(hip); return hip; });
      const arm = new THREE.Group(); arm.position.set(.3, -.08, .15); const fore = new THREE.Mesh(new THREE.CapsuleGeometry(.05, .38, 4, 8), suit); fore.rotation.z = Math.PI / 2 + .25; fore.position.x = .2; arm.add(fore);
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, .45, 8), new THREE.MeshLambertMaterial({ color: 0xb0b8c0 })); gun.rotation.z = Math.PI / 2 + .25; gun.position.set(.55, -.08, 0); arm.add(gun);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(.05, 8, 6), skin); hand.position.set(.42, -.05, 0); arm.add(hand); d.add(arm);
      d.userData = { legs, arm, t: 0 }; K.scene.add(d); K.divers[i] = d; if (!K.bubbles) K.bubbles = K.particles(300, 0xeaf6ff, .07, .8); }
    d.visible = true; d.position.set(x, y, z); return d;
  };
  K.swim = async (d, x, y, z, ms, follow = true) => { const p0 = d.position.clone(), t0 = performance.now(); d.rotation.y = -Math.atan2(z - p0.z, x - p0.x); while (performance.now() - t0 < ms) { const k = (performance.now() - t0) / ms, e = k * k * (3 - 2 * k); d.position.set(lerp(p0.x, x, e), lerp(p0.y, y, e), lerp(p0.z, z, e)); if (follow) K.focus([d.position], 1200, 4.5, .45); await sleep(30); } };
  K.inject = async d => { const a = d.userData.arm; for (let k = 0; k < 10; k++) { a.rotation.z = -Math.sin(k / 9 * Math.PI) * .5; await sleep(40); } a.rotation.z = 0; };
  K.hideDivers = () => K.divers.forEach(d => d && (d.visible = false));
  // red ring where an animal died
  K.marks = [];
  K.mark = (x, y, z, r = 1) => { const m = new THREE.Mesh(new THREE.RingGeometry(r * .85, r, 24), new THREE.MeshBasicMaterial({ color: 0xff3b2f, transparent: true, opacity: .75, depthWrite: false, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + .05, z); m.userData.t = 0; K.scene.add(m); K.marks.push(m); };
  // camera
  K.setShot = (n, ms = 7000) => { shot = n; shotUntil = performance.now() + ms; userUntil = 0; };
  K.focus = (pts, ms, dist = 8, h = .7) => { if (!pts.length) return; const c = new THREE.Vector3(); pts.forEach(p => c.add(p)); c.divideScalar(pts.length); cfg.shots.focus = [[c.x - dist * .35, c.y + dist * h, c.z + dist * .75], [c.x, c.y, c.z]]; K.setShot('focus', ms); };
  K.shotAt = (pos, target, ms) => { cfg.shots.custom = [pos, target]; K.setShot('custom', ms); };
  K.note = t => { if (noteEl) { noteEl.textContent = t || ''; noteEl.style.display = t ? '' : 'none'; } };

  async function mount(view) {
    unmount(); K.G = await loadModels(cfg.models);
    root = document.createElement('div'); root.className = 'world3d'; view.appendChild(root);
    renderer = new THREE.WebGLRenderer({ antialias: true }); renderer.setPixelRatio(Math.min(2, devicePixelRatio)); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; root.appendChild(renderer.domElement);
    K.scene = new THREE.Scene(); K.scene.background = sky0.clone(); K.scene.fog = new THREE.Fog(sky0.clone(), ...(cfg.fog || [40, 160]));
    K.camera = new THREE.PerspectiveCamera(cfg.fov || 45, 1, cfg.near || .05, 600); const s0 = cfg.shots[shot]; K.camera.position.set(...s0[0]);
    K.controls = new OrbitControls(K.camera, renderer.domElement); K.controls.enableDamping = true; K.controls.maxPolarAngle = cfg.maxPolar || 1.48; K.controls.minDistance = cfg.minDist || .5; K.controls.maxDistance = cfg.maxDist || 150; K.controls.target.set(...s0[1]);
    K.controls.addEventListener('start', () => { userUntil = performance.now() + 9000; });
    K.hemi = new THREE.HemisphereLight(0xe6f2ff, 0x5a5236, 1.15); K.sun = new THREE.DirectionalLight(0xfff0d0, 2.2); K.sun.position.set(-20, 30, 15); K.scene.add(K.hemi, K.sun);
    capEl = document.createElement('div'); capEl.className = 'wcap'; root.appendChild(capEl); noteEl = document.createElement('div'); noteEl.className = 'wnote'; noteEl.style.display = 'none'; root.appendChild(noteEl);
    K.people = []; K.divers = []; K.bubbles = null; K.marks = []; K.W = {}; K.rainP = K.particles(1500, 0xc8d8e8, cfg.rainSize || .12, .7);
    cfg.build(K); clock = new THREE.Clock(); Object.assign(K.env, { night: 0, nightTo: 0, rain: 0, rainTo: 0, murk: 0, murkTo: 0 });
    new ResizeObserver(resize).observe(root); resize(); loop(); if (K.S) update(K.S, K.ctx);
  }
  function resize() { if (!renderer) return; const r = root.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%'; K.camera.aspect = r.width / Math.max(1, r.height); K.camera.updateProjectionMatrix(); }
  function unmount() { cancelAnimationFrame(raf); if (renderer) { renderer.dispose(); renderer.forceContextLoss && renderer.forceContextLoss(); } if (root) root.remove(); root = renderer = null; }
  function update(S, ctx) { K.S = S; K.ctx = ctx; if (!renderer) return; cfg.update(K, S, ctx); }
  function reset() { K.marks.forEach(m => K.scene.remove(m)); K.marks = []; if (cfg.reset) cfg.reset(K); }
  async function moment(spec) {
    if (!renderer) return; const { act, tone = 'bad', tag, dur = 6500 } = spec, caption = spec.captionFn ? spec.captionFn(K.ctx.ctl || {}, K.S) : spec.caption; K.W.acting = 1;
    capEl.className = 'wcap on ' + tone; capEl.innerHTML = `<span class="mtag">${tag || (tone === 'good' ? 'Good move' : tone === 'info' ? 'Ranger camera' : 'What happens')}</span><b>${caption || ''}</b>`;
    const fn = cfg.acts[act]; if (fn) await fn.call(cfg.acts, K, spec, dur); else await sleep(dur);
    capEl.className = 'wcap'; K.W.acting = 0; if (!spec.keepEnv) { K.env.nightTo = 0; K.env.rainTo = 0; K.env.murkTo = 0; } K.hidePeople(); if (cfg.afterAct) cfg.afterAct(K, act);
  }
  function loop() {
    raf = requestAnimationFrame(loop); if (!renderer) return;
    const dt = Math.min(.05, clock.getDelta()), t = clock.elapsedTime, e = K.env;
    e.night = lerp(e.night, e.nightTo, dt * 1.8); e.rain = lerp(e.rain, e.rainTo, dt * 2); e.murk = lerp(e.murk, e.murkTo, dt * 1.2);
    tSky.copy(sky0).lerp(cRain, e.rain * .6).lerp(cNight, e.night); if (cfg.murkColor) tSky.lerp(cfg.murkColor, e.murk);
    K.scene.background.copy(tSky); K.scene.fog.color.copy(tSky); K.hemi.intensity = lerp(1.15, .5, Math.max(e.night, e.rain * .5)); K.sun.intensity = lerp(2.2, .5, Math.max(e.night, e.rain * .6));
    K.rainP.userData.on = e.rain > .3 ? 1 : 0; K.stepP(K.rainP, dt, () => [K.camera.position.x - 25 + R() * 50, K.camera.position.y + 6 + R() * 6, K.camera.position.z - 30 + R() * 30], () => [-.8, -14, 0], 1.2);
    K.divers.forEach(d => { if (!d || !d.visible) return; d.userData.t += dt; d.userData.legs.forEach((h, j) => h.rotation.y = Math.sin(d.userData.t * 6 + j * Math.PI) * .35); if (K.bubbles && R() < .3) K.burst(K.bubbles, d.position.x + Math.cos(d.rotation.y) * .6, d.position.y + .15, d.position.z - Math.sin(d.rotation.y) * .6, 2, .25); });
    if (K.bubbles) K.stepP(K.bubbles, dt, () => [0, -999, 0], () => [0, 0, 0], 1);
    K.marks = K.marks.filter(m => { m.userData.t += dt; m.material.opacity = Math.max(0, .75 - m.userData.t * .05); if (m.material.opacity <= 0) { K.scene.remove(m); return false; } return true; });
    cfg.tick(K, dt, t);
    const now = performance.now(); if (now > shotUntil && cfg.autoShots) { K.autoT = (K.autoT || 0) + dt; if (K.autoT > 10) { K.autoT = 0; const a = cfg.autoShots; shot = a[(a.indexOf(shot) + 1) % a.length] || a[0]; } } else if (now > shotUntil) shot = cfg.start || shot;
    if (now > userUntil) { const [p, tg] = cfg.shots[shot] || cfg.shots[cfg.start]; K.camera.position.lerp(tP.set(...p), dt * 1.1); K.controls.target.lerp(tV.set(...tg), dt * 1.3); }
    K.controls.update(); renderer.render(K.scene, K.camera);
  }
  const api = { mount, unmount, update, moment, reset, preload() {}, setShot: (n, ms) => K.setShot(n, ms), look(p, t) { userUntil = performance.now() + 1e9; K.camera.position.set(...p); K.controls.target.set(...t); }, _K: K };
  window.WORLDS = window.WORLDS || {}; window.WORLDS[cfg.name] = api; return api;
}
// a simple animal: one mesh, procedural motion (walk bob, hop, swim wiggle, fly)
export class Critter {
  constructor(x, y, z, o = {}) { Object.assign(this, { x, y, z, a: R() * 6.28, speed: 0, want: 0, state: 'idle', timer: R() * 3, s: o.s || 1, t: R() * 10, dead: 0, tx: null, tz: null, mode: o.mode || 'walk' }, o); }
  get alive() { return !this.dead; }
  goto(x, z, sp, then = 'idle') { this.tx = x; this.tz = z; this.want = sp; this.state = 'go'; this.then = then; }
  kill() { if (!this.dead) { this.dead = .001; this.tx = null; } }
  tick(dt, area, groundY) {
    this.t += dt;
    if (this.dead) { this.dead += dt; return; }
    if (this.state === 'go' && this.tx !== null) { const dx = this.tx - this.x, dz = this.tz - this.z, d = Math.hypot(dx, dz); if (d < .3) { this.state = this.then; this.tx = null; this.timer = 1 + R() * 3; } else { let dh = Math.atan2(dx, dz) - this.a; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); this.a += dh * Math.min(1, dt * 4); this.speed = lerp(this.speed, this.want, dt * 3); } }
    else { this.speed = lerp(this.speed, 0, dt * 3); this.timer -= dt; if (this.timer < 0 && this.state !== 'hold' && area) { const p = area(this); if (p) this.goto(p[0], p[1], p[2] || 1); else { this.state = 'idle'; this.timer = 2 + R() * 3; } } }
    this.x += Math.sin(this.a) * this.speed * dt; this.z += Math.cos(this.a) * this.speed * dt; if (groundY) this.y = groundY(this.x, this.z);
  }
}
