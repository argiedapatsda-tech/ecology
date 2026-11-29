// RANGER FILES — "ranger camera feeds": the live view of a case.
// A scene (js/scenes.js) says which real clip or photo each camera shows for the current simulation state.
// Media spec: 'v:key' = media/key.mp4 (looping real footage) · 'p:key' = img/key.jpg (slow camera drift)
// Options on a feed: {m, rate, night, dry (0..1), fx:'rain'|'embers'|'smoke'|'heat'|'snow', note}
(function () {
  const el = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.appendChild(e); return e; };
  const VID = {};   // one <video> per clip, reused
  function video(key) {
    if (VID[key]) return VID[key];
    const v = el('video', 'fm'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', '');
    v.preload = 'auto'; v.src = 'media/' + key + '.mp4'; VID[key] = v; return v;
  }
  function mediaNode(spec) {
    const [kind, key] = spec.m.split(':');
    if (kind === 'v') { const v = video(key); v.playbackRate = spec.rate || 1; return v; }
    const d = el('div', 'fm ph'); d.style.backgroundImage = `url(img/${key}.jpg)`; return d;
  }
  const poster = m => { const [k, key] = m.split(':'); return k === 'v' ? `media/posters/${key}.jpg` : `img/${key}.jpg`; };
  const filt = s => { const dry = s.dry || 0; let f = `saturate(${1 - .75 * dry}) sepia(${.5 * dry}) brightness(${1 - .25 * dry})`; if (s.night) f += ' brightness(.55) hue-rotate(195deg) saturate(.7) contrast(1.15)'; return f; };

  let root, mainBox, layerA, layerB, front, fxCan, thumbs, camLbl, noteEl, momentBox, scene, cams = [], cur = {}, focus = null, manualUntil = 0, fxKind = null, parts = [], raf;
  function mount(view, sc) {
    unmount(); scene = sc; cur = {}; focus = sc.cams[0].id;
    root = el('div', 'feeds', view);
    mainBox = el('div', 'fmain', root); layerA = el('div', 'flayer', mainBox); layerB = el('div', 'flayer', mainBox); front = layerA;
    fxCan = el('canvas', 'ffx', mainBox);
    camLbl = el('div', 'fcam', root); noteEl = el('div', 'fnote', root);
    thumbs = el('div', 'fthumbs', root);
    momentBox = el('div', 'fmoment', root);
    loop();
  }
  function unmount() { cancelAnimationFrame(raf); if (root) root.remove(); root = null; Object.values(VID).forEach(v => v.pause()); }

  // ---- called every simulation step ----
  function update(S, ctx) {
    if (!root) return;
    const want = {}; cams = scene.cams.filter(c => !c.when || c.when(S, ctx));
    cams.forEach(c => { want[c.id] = scene.pick(c.id, S, ctx); });
    // the director: jump to a camera whose picture just changed a lot
    let jump = null;
    for (const c of cams) { const a = cur[c.id], b = want[c.id]; if (a && b && (a.m !== b.m) && b.hot) jump = c.id; if (!a && b && b.hot) jump = c.id; }
    cur = want;
    if (!cams.find(c => c.id === focus)) focus = cams[0].id;
    if (jump && performance.now() > manualUntil) focus = jump;
    renderThumbs(); show(cur[focus], cams.find(c => c.id === focus));
  }
  function setFocus(id) { focus = id; manualUntil = performance.now() + 9000; renderThumbs(); show(cur[id], cams.find(c => c.id === id)); }
  let shown = null;
  function show(spec, cam) {
    if (!spec) return;
    camLbl.innerHTML = `<i></i>CAM ${scene.cams.indexOf(cam) + 1} · ${cam.label.toUpperCase()}`;
    noteEl.textContent = spec.note || ''; noteEl.style.display = spec.note ? '' : 'none';
    setFx(spec.fx);
    const sig = spec.m + '|' + (spec.rate || 1);
    if (shown === sig + focus) { front.style.filter = filt(spec); return; }
    shown = sig + focus;
    const back = front === layerA ? layerB : layerA, n = mediaNode(spec);
    back.innerHTML = ''; back.appendChild(n); back.style.filter = filt(spec);
    if (n.tagName === 'VIDEO') { try { n.currentTime = 0; } catch (e) {} n.play().catch(() => {}); }
    back.classList.add('on'); front.classList.remove('on');
    const old = front; front = back;
    setTimeout(() => { if (old !== front) { const ov = old.querySelector('video'); if (ov && ov !== n) ov.pause(); } }, 900);
  }
  function renderThumbs() {
    thumbs.innerHTML = cams.map((c, i) => `<button class="fth ${c.id === focus ? 'on' : ''} ${cur[c.id] && cur[c.id].alarm ? 'alarm' : ''}" data-id="${c.id}" style="background-image:url(${poster(cur[c.id].m)});filter:${filt(cur[c.id])}"><span>${scene.cams.indexOf(c) + 1} · ${c.label}</span></button>`).join('');
    thumbs.querySelectorAll('.fth').forEach(b => b.onclick = () => setFocus(b.dataset.id));
  }

  // ---- a short full-picture "moment": what happened because of a choice or a disaster ----
  function moment({ m, caption, tone = 'bad', tag, dur = 5200, night, rate, fx }) {
    return new Promise(res => {
      if (!root) return res();
      const spec = { m, night, rate }; const n = mediaNode(spec);
      momentBox.innerHTML = ''; const media = el('div', 'mmedia', momentBox); media.appendChild(n); media.style.filter = filt(spec);
      const cap = el('div', 'mcap ' + tone, momentBox);
      cap.innerHTML = `<span class="mtag">${tag || (tone === 'good' ? 'Good move' : tone === 'info' ? 'Field camera' : 'Consequence')}</span><b>${caption}</b><i class="mbar"><i></i></i>`;
      momentBox.classList.add('on'); if (n.tagName === 'VIDEO') { n.loop = false; try { n.currentTime = 0; } catch (e) {} n.play().catch(() => {}); }
      setFx(fx || null, true);
      const bar = cap.querySelector('.mbar i'); bar.style.transition = `transform ${dur}ms linear`; requestAnimationFrame(() => requestAnimationFrame(() => bar.style.transform = 'scaleX(1)'));
      let done = false; const end = () => { if (done) return; done = true; momentBox.classList.remove('on'); if (n.tagName === 'VIDEO') { n.loop = true; } setTimeout(() => { momentBox.innerHTML = ''; }, 500); setFx(cur[focus] && cur[focus].fx); res(); };
      momentBox.onclick = end; setTimeout(end, dur);
    });
  }

  // ---- weather / disaster particles drawn over the picture ----
  let fxOnMoment = false;
  function setFx(kind, onMoment) { fxOnMoment = !!onMoment; if (kind === fxKind) return; fxKind = kind; parts = []; }
  function loop() {
    raf = requestAnimationFrame(loop); if (!fxCan) return;
    const host = fxOnMoment ? momentBox : mainBox, r = host.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    if (fxCan.parentNode !== host) host.appendChild(fxCan);
    if (fxCan.width !== Math.round(r.width * d)) { fxCan.width = Math.round(r.width * d); fxCan.height = Math.round(r.height * d); }
    const c = fxCan.getContext('2d'), W = fxCan.width, H = fxCan.height; c.clearRect(0, 0, W, H);
    if (!fxKind) return;
    const want = { rain: 220, embers: 90, smoke: 26, snow: 160, heat: 0 }[fxKind] || 0;
    while (parts.length < want) parts.push(spawn(fxKind, W, H, true));
    if (fxKind === 'heat') { const g = c.createRadialGradient(W * .8, -H * .1, 10, W * .8, -H * .1, W * .9); g.addColorStop(0, 'rgba(255,220,140,.55)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(0, 0, W, H); return; }
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.life--;
      if (fxKind === 'rain') { c.strokeStyle = 'rgba(200,215,230,.35)'; c.lineWidth = 1.2 * d; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * 2, p.y - p.vy * 2); c.stroke(); }
      if (fxKind === 'snow') { c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(p.x, p.y, p.s * d, 0, 7); c.fill(); p.vx += (Math.random() - .5) * .1; }
      if (fxKind === 'embers') { c.fillStyle = `rgba(255,${120 + p.s * 40 | 0},40,${Math.min(1, p.life / 40)})`; c.shadowColor = '#ff7a20'; c.shadowBlur = 8 * d; c.beginPath(); c.arc(p.x, p.y, p.s * d, 0, 7); c.fill(); c.shadowBlur = 0; p.vx += (Math.random() - .5) * .25; }
      if (fxKind === 'smoke') { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * d * 40); g.addColorStop(0, `rgba(70,66,62,${.22 * Math.min(1, p.life / 120)})`); g.addColorStop(1, 'rgba(70,66,62,0)'); c.fillStyle = g; c.fillRect(p.x - p.s * d * 40, p.y - p.s * d * 40, p.s * d * 80, p.s * d * 80); p.s += .004; }
      if (p.life <= 0 || p.y > H + 20 || p.y < -200) Object.assign(p, spawn(fxKind, W, H, false));
    }
  }
  function spawn(k, W, H, first) {
    const R = Math.random;
    if (k === 'rain') return { x: R() * W * 1.2, y: first ? R() * H : -20, vx: -2, vy: 14 + R() * 8, life: 999 };
    if (k === 'snow') return { x: R() * W, y: first ? R() * H : -10, vx: 0, vy: .6 + R() * 1.4, s: 1 + R() * 2.2, life: 9999 };
    if (k === 'embers') return { x: R() * W, y: first ? H * (.4 + R() * .6) : H + 10, vx: 0, vy: -(1 + R() * 2.5), s: .8 + R() * 2, life: 120 + R() * 200 };
    if (k === 'smoke') return { x: R() * W, y: first ? R() * H : H + 60, vx: .3 + R() * .5, vy: -(.3 + R() * .6), s: 1 + R() * 2, life: 300 + R() * 300 };
    return { x: 0, y: 0, vx: 0, vy: 0, life: 9999 };
  }
  window.FEEDS = { mount, unmount, update, moment, setFocus, preload: keys => keys.forEach(k => video(k).load()) };
})();
