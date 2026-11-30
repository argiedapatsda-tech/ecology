// RANGER FILES — team iPad page: join → names → reserve a case file (+ team photo) → wait for START → play the case.
const IMGURL = k => `url(img/${k}.jpg)`;
const VIEW = () => (SC && SC.world && window.WORLDS && window.WORLDS[SC.world]) || FEEDS;   // each case has its own 3D world   // 3D world or camera feeds
let CODE = null, TID = null, NAMES = [], MYFILE = null, PHOTO = null, META = {}, FILESTATE = {}, TEAMS = {}, PHOTOS = {};
let unsubBoard = [], started = false, REG = false;
// sessionStorage: only a RELOAD of the same tab rejoins; a new tab (or another student) always starts at the code screen
const LS = { get: k => { try { return JSON.parse(sessionStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const P = p => `sessions/${CODE}/${p}`;
DB.onConnection(on => $('net').classList.toggle('on', !on));

// ---------------- join ----------------
$('code').addEventListener('keydown', e => { if (e.key === 'Enter') joinCode(); });
async function joinCode(auto) {
  const c = (auto || $('code').value).trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!c) { $('joinErr').textContent = 'Type the code from the board.'; return; }
  $('joinBtn').disabled = true; $('joinErr').textContent = '';
  const meta = await DB.get(`sessions/${c}/meta`); $('joinBtn').disabled = false;
  if (!meta) { if (!auto) $('joinErr').textContent = 'No class with this code. Check the board.'; sfx('bad'); return; }
  if (meta.state === 'ended') { if (!auto) $('joinErr').textContent = 'This class has already ended.'; return; }
  CODE = c; LS.set('rf:last', c); sfx('join');
  const me = LS.get('rf:' + c);
  if (me && me.tid) { TID = me.tid; const t = await DB.get(P('teams/' + TID)); if (t) { REG = true; NAMES = t.names || []; MYFILE = t.file || null; PHOTO = await DB.get(P('photos/' + TID)); META = meta; FILESTATE = (await DB.get(P('files'))) || {}; TEAMS = (await DB.get(P('teams'))) || {}; listenSession(); return route(); } }
  if (auto) { CODE = null; return; }   // only a team that already typed its names jumps ahead after a reload
  TID = 't' + Math.random().toString(36).slice(2, 9); LS.set('rf:' + c, { tid: TID });
  listenSession(); go('names'); setTimeout(() => $('n0').focus(), 200);
}
function route() {
  if (META.state === 'ended') return go('ended');
  if (MYFILE && FILESTATE[MYFILE] === TID) { if (META.state === 'running') return startMission(META.startAt); return toWait(); }
  if (!NAMES.length) return go('names');
  toBoard();
}
function listenSession() {
  DB.on(P('meta'), m => {
    META = m || {};
    if (!m || m.state === 'ended') { started = true; VIEW().unmount(); running = false; closeModal(); return go('ended'); }
    if (m.state === 'running' && MYFILE && FILESTATE[MYFILE] === TID && !started) startMission(m.startAt);
  });
  DB.on(P('files'), f => {
    FILESTATE = f || {};
    if (MYFILE && FILESTATE[MYFILE] !== TID && !started) {   // teacher released our file
      MYFILE = null; DB.update(P('teams/' + TID), { file: null });
      if ($('wait').classList.contains('on')) { toast('Your teacher moved your team. Choose a file again.'); toBoard(); }
    }
    if ($('board').classList.contains('on')) renderBoard();
  });
  DB.on(P('photos'), p => { PHOTOS = p || {}; if ($('board').classList.contains('on')) renderBoard(); });
  DB.on(P('teams'), t => { TEAMS = t || {}; if ($('board').classList.contains('on')) renderBoard(); if (t && !t[TID] && REG && !started) { /* removed by teacher */ LS.set('rf:' + CODE, null); location.reload(); } });
}
// Rejoin automatically after a reload (Safari sometimes reloads a page)
(async () => { const last = LS.get('rf:last'); if (last && LS.get('rf:' + last)) { await DB.get(`sessions/${last}/meta`) && joinCode(last); } })();

// ---------------- names ----------------
async function saveNames() {
  NAMES = [0, 1, 2].map(i => $('n' + i).value.trim()).filter(Boolean);
  if (NAMES.length < 2) { $('nameErr').textContent = 'Type at least two names (three if your whole team is here).'; sfx('bad'); return; }
  $('nameErr').textContent = '';
  await DB.set(P('teams/' + TID), { names: NAMES, joined: DB.now(), file: null }); REG = true; sfx('join'); toBoard();
}

// ---------------- case board ----------------
function toBoard() { go('board'); $('boardTeam').textContent = NAMES.join(' · '); renderBoard(); }
function teamPhoto(tid, cls = '') { const ph = PHOTOS[tid]; const t = TEAMS[tid] || {}; return ph ? `<img class="${cls}" src="${ph}" alt="">` : BADGE(initialsOf(t.names)); }
function renderBoard() {
  $('files').innerHTML = FILES.map(f => {
    const by = FILESTATE[f.id], mine = by === TID, taken = by && !mine, t = TEAMS[by] || {};
    return `<button class="fcard ${f.ready ? '' : 'locked'} ${mine ? 'mine' : ''} ${taken ? 'taken' : ''}" onclick="pickFile('${f.id}')">
      ${f.ready ? '' : '<span class="soon">STAGE 2</span>'}
      <div class="ph" style="background-image:${IMGURL(f.img)}"></div>
      ${by ? `<span class="rstamp">${mine ? 'OURS' : 'RESERVED'}</span><div class="polaroid">${teamPhoto(by)}<span>${esc((t.names || []).join(', '))}</span></div>` : ''}
      <div class="bd"><span class="code">${f.code}</span><h3>${f.title}</h3><span class="place">${f.place}</span><span class="curve">${f.curve}</span></div></button>`;
  }).join('');
}
function pickFile(id) {
  const f = FILE(id), by = FILESTATE[id];
  if (!f.ready) { toast('This case opens in stage 2.'); return sfx('bad'); }
  if (by && by !== TID) { toast('Another ranger team has reserved this file.'); return sfx('bad'); }
  if (by === TID) return (TEAMS[TID] || {}).photoDone ? toWait() : openReserve(id, true);
  openReserve(id, false);
}
function openReserve(id, already) {
  const f = FILE(id); sfx('click'); go('reserve'); $('resBg').style.backgroundImage = IMGURL(f.img);
  $('resCode').textContent = f.code + ' · ' + f.curve; $('resTitle').textContent = f.title; $('resPlace').textContent = f.place; $('resErr').textContent = '';
  $('resStep1').style.display = already ? 'none' : ''; $('resStep2').style.display = already ? '' : 'none';
  $('resStep1').dataset.id = id; if (already) startCam();
}
async function reserve() {
  const id = $('resStep1').dataset.id;
  const r = await DB.claim(P('files/' + id), TID);
  if (!r.ok) { $('resErr').textContent = 'Too late! Another team just took this file.'; sfx('bad'); return; }
  if (MYFILE && MYFILE !== id) await DB.remove(P('files/' + MYFILE));
  MYFILE = id; await DB.update(P('teams/' + TID), { file: id }); LS.set('rf:' + CODE, { tid: TID });
  stamp('RESERVED', '#f2b544'); sfx('good');
  $('resStep1').style.display = 'none'; $('resStep2').style.display = ''; startCam();
}
async function releaseFile() { if (MYFILE) { await DB.remove(P('files/' + MYFILE)); await DB.update(P('teams/' + TID), { file: null }); MYFILE = null; } toBoard(); }

// ---------------- team photo ----------------
let camStream = null, shot = null;
async function startCam() {
  shot = null; $('camN').textContent = ''; $('camC').style.display = 'none'; $('camV').style.display = '';
  $('camBtns').innerHTML = `<button class="btn" onclick="snap()">${ic('camera')} TAKE OUR PHOTO</button><button class="btn ghost" onclick="useBadge()">Use a ranger badge instead</button>`;
  try {
    camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    $('camV').srcObject = camStream;
  } catch (e) {
    $('camBox').insertAdjacentHTML('beforeend', '<div class="cnum" style="font-size:22px;padding:30px;text-align:center;font-family:var(--sans)">The camera is not available.<br>Use a ranger badge instead.</div>');
    $('camBtns').innerHTML = `<button class="btn" onclick="useBadge()">USE A RANGER BADGE ${ic('play')}</button>`;
  }
}
function stopCam() { if (camStream) camStream.getTracks().forEach(t => t.stop()); camStream = null; }
async function snap() {
  $('camBtns').innerHTML = '';
  for (const n of ['3', '2', '1']) { $('camN').textContent = n; sfx('tick'); await sleep(850); }
  $('camN').textContent = ''; sfx('shutter'); const f = $('camF'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  const v = $('camV'), c = $('camC'), W = 480, H = 360; c.width = W; c.height = H; const x = c.getContext('2d');
  const vw = v.videoWidth || 640, vh = v.videoHeight || 480, s = Math.max(W / vw, H / vh);
  x.save(); x.translate(W, 0); x.scale(-1, 1); x.drawImage(v, (W - vw * s) / 2, (H - vh * s) / 2, vw * s, vh * s); x.restore();
  shot = c.toDataURL('image/jpeg', .72); c.style.display = ''; v.style.display = 'none';
  $('camBtns').innerHTML = `<button class="btn ghost" onclick="startCam()">Retake</button><button class="btn" onclick="savePhoto()">USE THIS PHOTO ${ic('check')}</button>`;
}
async function savePhoto() { stopCam(); PHOTO = shot; await DB.set(P('photos/' + TID), shot); await DB.update(P('teams/' + TID), { photoDone: true }); sfx('good'); toWait(); }
async function useBadge() { stopCam(); PHOTO = null; await DB.remove(P('photos/' + TID)); await DB.update(P('teams/' + TID), { photoDone: true }); toWait(); }

// ---------------- waiting room ----------------
function toWait() {
  const f = FILE(MYFILE); go('wait'); $('waitBg').style.backgroundImage = IMGURL(f.img);
  $('idcard').innerHTML = `<div class="top2"><span>RANGER ID</span><span>${f.code}</span></div>${teamPhoto(TID)}<h3>${f.title}</h3><div class="nm">${NAMES.map((n, i) => `<b>${['Chief ranger', 'Data analyst', 'Field scout'][i]}:</b> ${esc(n)}`).join('<br>')}</div>`;
  if (META.state === 'running') startMission(META.startAt);
}
async function startMission(startAt) {
  if (started) return; started = true; stopCam(); closeModal();
  unsubBoard.forEach(u => u()); const id = MYFILE;
  if (startAt && startAt - DB.now() > 300) {
    $('bigcd').classList.add('on');
    while (true) { const left = Math.ceil((startAt - DB.now()) / 1000); if (left <= 0) break; if ($('bigcdN').textContent !== String(left)) { $('bigcdN').textContent = left; sfx('tick'); } await sleep(100); }
    $('bigcdN').textContent = 'GO'; sfx('go'); await sleep(700); $('bigcd').classList.remove('on');
  }
  openCase(id);
}

// ---------------- leaving the page ----------------
document.addEventListener('visibilitychange', () => {
  if (!CODE || !TID || !NAMES.length) return;
  if (document.hidden) { DB.update(P('teams/' + TID), { away: true, awayAt: DB.now() }); DB.push(P('log'), { tid: TID, kind: 'left', at: DB.now() }); }
  else { DB.update(P('teams/' + TID), { away: false }); toast('Welcome back. Your teacher could see that you left this page.'); }
});

// ---------------- live status for the teacher ----------------
let lastRep = 0, repTimer = null, repData = {};
function report(o, now) { Object.assign(repData, o); const go2 = () => { lastRep = Date.now(); DB.update(P('teams/' + TID + '/status'), { ...repData, at: DB.now() }); };
  clearTimeout(repTimer); if (now || Date.now() - lastRep > 1200) go2(); else repTimer = setTimeout(go2, 1200); }
function saveAnswer(key, val) { DB.set(P(`answers/${TID}/${key}`), { ...val, at: DB.now() }); }

// =====================================================================================
//                                   THE CASE
// =====================================================================================
let won = false, CID = null, C = null, INFO = null, SC = null, ctl = {}, S = null, hist = null, series = null, attempts = [], fired = {}, speed = 1, phase = '', tries = 0, fails = 0, qR = 0, qN = 0, predPick = null, lastPred = null, running = false, flags = {}, qIndex = 0, westMax = 0;
const PHASE = { brief: 'Case file', observe: 'History replay', plan: 'Plan your moves', run: 'Live', result: 'Results', debrief: 'Debrief' };
function setPhase(p) { phase = p; if (INFO && $('gLegend')) setTimeout(() => { $('gLegend').innerHTML = legendHtml(false); saysLast = ''; graphSays(); }, 0); $('cPhase').textContent = PHASE[p] || p; $('cPhase').classList.toggle('live', p === 'run' || p === 'observe'); report({ phase: p, tries }, true); }
const ctxNow = () => ({ phase, ctl, flags, t: S ? S.t : 0 });
function feedUpdate() { if (SC && S) VIEW().update(S, ctxNow()); }
async function moment(spec, extra) { if (!SC || !spec) return; if (spec.captionFn) spec = { ...spec, caption: spec.captionFn(ctl, S, flags) }; if (spec.flags) Object.assign(flags, spec.flags); if (spec.flag) flags[spec.flag[0]] = S.t + spec.flag[1]; await VIEW().moment({ ...spec, ...(extra || {}) }); feedUpdate(); }

function openCase(id) {
  won = false; CID = id; C = ENGINE.CASES[id]; INFO = CI[id]; SC = (window.SCENES || {})[id] || null; ctl = {}; attempts = []; tries = 0; fails = 0; qR = 0; qN = 0; hist = null; lastPred = null; speed = 1; flags = {}; qIndex = 0;
  $('cCode').textContent = INFO.code; $('cTitle').textContent = INFO.title; $('cTries').style.display = 'none';
  $('cTeam').innerHTML = `${teamPhoto(TID)}<span>${esc(NAMES.join(' · '))}</span>`;
  $('vUnit').textContent = INFO.mainUnit; $('gNote').textContent = '';
  go('case'); $('case').classList.toggle('is3d', !!(SC && SC.world)); S = C.init({}); westMax = 0;
  if (SC) { $('view').classList.remove('nofeeds'); $('viewBg').style.display = 'none'; $('dots').style.display = 'none'; $('vLegend').style.display = 'none'; VIEW().mount($('view'), SC); VIEW().preload(SC.preload || []); }
  else { $('view').classList.add('nofeeds'); $('viewBg').style.display = ''; $('dots').style.display = ''; $('vLegend').style.display = '';
    $('viewBg').style.backgroundImage = IMGURL(INFO.img === 'apsnail' ? 'paddy' : INFO.img === 'elecross' ? 'forestbg' : INFO.img); }
  sizeAll(); series = freshSeries(); dots = []; drawAll(); renderGauges(); legend(); renderLive(false); feedUpdate();
  report({ file: id, phase: 'brief', t: 0, steps: C.steps, main: C.view(S).main, tries: 0, solved: false }, true);
  setPhase('brief'); dock('<div class="status"><div class="msg">Field scout: read the case file aloud…</div></div>');
  briefing();
}
function freshSeries() { return { main: [C.view(S).main], food: [C.view(S).food], other: [C.view(S).pred], ev: [] }; }

async function briefing() {
  const lines = INFO.brief; let html = ''; let skip = false;
  modal({ photo: INFO.hero, tag: INFO.code, alert: false, body: `<div class="typed" id="typed"></div><div class="foot" id="bFoot" style="visibility:hidden"><button class="btn" id="bGo">WATCH WHAT HAPPENED ${ic('play')}</button></div>` });
  $('mCard').onclick = () => { skip = true; };
  for (const L of lines) { let p = ''; for (const ch of L) { if (!$('typed')) return; if (skip) { p = L; break; } p += ch; $('typed').innerHTML = html + `<p>${p}<span class="caret"></span></p>`; if (ch !== ' ') sfx('type'); await sleep(22); } html += `<p>${p}</p>`; $('typed').innerHTML = html; if (!skip) await sleep(380); }
  $('mCard').onclick = null; $('bFoot').style.visibility = 'visible';
  $('bGo').onclick = () => { closeModal(); observe(); };
}

async function simulate(mode) {
  running = true; fired = {}; flags = mode === 'observe' ? {} : Object.assign({}, flags.fence ? { fence: 1 } : {}); S = C.init(mode === 'observe' ? (C.histCtl || {}) : ctl); series = freshSeries(); dots = []; drawAll(); renderGauges(); if (VIEW().reset) VIEW().reset(); feedUpdate();
  const R = mode === 'observe' ? ENGINE.rng(CID === 'herd' ? 6 : 1) : Math.random;
  const base = CID === 'paddy' ? 1500 : 850;
  while (S.t < C.steps && running) {
    for (const a of C.alerts) {
      if (a.event && a.warn && a.at !== undefined && S.t === a.at - 1 && !fired['w' + a.id]) { fired['w' + a.id] = 1; sfx('alarm'); toast(`${ic('alert')} <b>Warning:</b> ${a.warn}`, false, 7000); }
      if (fired[a.id]) continue; const hit = a.at !== undefined ? S.t === a.at : (a.when && a.when(S)); if (!hit) continue;
      if (a.skip && a.skip(S, mode === 'observe' ? (C.histCtl || {}) : ctl)) { fired[a.id] = 1; continue; }   /* e.g. no wolves released -> no wolf attack on the ranch */
      if (a.event) { fired[a.id] = 1; await eventCard(a); a.fx(S); const ea = SC && SC.alerts && SC.alerts[a.id]; if (ea && ea.story) await moment(ea.story, { tag: 'Disaster · ' + when() }); }
      else if (mode === 'mission') { fired[a.id] = 1; await alertCard(a); }
    }
    if (!running) return;
    const before = C.view(S).main, info = C.step(S, mode === 'observe' ? (C.histCtl || {}) : ctl, R) || {};
    series.main.push(C.view(S).main); series.food.push(C.view(S).food); series.other.push(C.view(S).pred);
    if (info.ev && info.ev.length) { const e = info.ev[0]; series.ev.push([S.t, e.name]); hitFx(); toast(`${ic('alert')} <b>${e.name}!</b> ${e.why || ''} West herd −${e.lostA}, east herd −${e.lostB}.`, false, 8000); if (SC && SC.events[e.name]) await moment(SC.events[e.name], { tag: 'Disaster · ' + when(), n: Math.min(e.lostA, 6) }); }
    if (CID === 'island' && info.drop > 0.35) { series.ev.push([S.t, 'starvation']); hitFx(); toast(`${ic('alert')} <b>Mass starvation.</b> ${fmt(info.starve)} reindeer died this year.`); }
    if (CID === 'island' && SC && info.drop > 0.35 && !(fired.winter && S.t === 20)) await moment(SC.starve, { caption: `Mass starvation: ${fmt(info.starve)} reindeer die this year. The lichen is gone.`, real: info.starve });
    if (CID === 'island' && SC && info.ship > 0 && !flags.shipSeen) { flags.shipSeen = 1; await moment(SC.shipout); }
    if (CID === 'paddy' && S.t % 4 === 0) { const h = S.harvest[S.harvest.length - 1]; series.ev.push([S.t, 'harvest ' + h + '%']); toast(`<b>Harvest ${S.t / 4}:</b> ${h}% of a full crop`, h >= 70, 3000); sfx(h >= 70 ? 'good' : 'bad'); if (SC && SC.harvest) await moment(SC.harvest, { caption: `Harvest ${S.t / 4}: the farmer cuts ${h}% of a full crop.${h < 70 ? ' The snails ate the rest.' : ''}`, tone: h >= 70 ? 'good' : 'bad', dur: 4500 }); }
    if (CID === 'island' && info.kill > 0 && S.W > 0 && S.t === 1) toast('The wolves have started hunting.', true);
    sfx('step'); feedUpdate();
    await tweenStep(before, C.view(S).main, base / speed * 0.7);
    danger(mode === 'mission' && (CID === 'herd' ? S.A > 0 && S.A < 8 : CID === 'island' ? (S.L < 0.3 || S.N < 120 && S.t > 3) : S.Rc < 0.4));
    report({ t: S.t, steps: C.steps, main: C.view(S).main, mode, series: series.main.map(v => Math.round(v * 10) / 10), alert: mode === 'mission' && $('flash').classList.contains('danger') });
    await sleep(base / speed * 0.3);
  }
  danger(false); running = false;
}
let shownN = 0;
function tweenStep(a, b, dur) { return new Promise(res => { const t0 = performance.now(); (function f(t) { const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); shownN = a + (b - a) * e; renderLive(k < 1); if (k < 1 && running) requestAnimationFrame(f); else { shownN = b; renderLive(false); res(); } })(t0); }); }

async function observe() {
  setPhase('observe'); $('gNote').textContent = INFO.observeNote;
  dock(`<div class="status"><div class="msg"><b>${INFO.observeNote}.</b> Watch the cameras and the graph closely.<small>Data analyst: what shape is the line making?</small><div class="prog"><i id="prog"></i></div></div><button class="btn ghost" onclick="toggleSpeed(this)">${ic('ff')} FAST</button></div>`);
  speed = 1; await simulate('observe'); if (phase !== 'observe') return;
  hist = { main: series.main.slice(), food: series.food.slice(), other: series.other.slice(), ev: series.ev.slice() };
  drawAll();
  await infoCard({ tag: 'History', title: 'What happened?', body: `<p>${INFO.afterHistory}</p><p style="color:var(--mut);font-size:15px">The grey line on the graph stays as a record of this history.</p>`, btn: 'START THE INVESTIGATION', photo: INFO.hero });
  for (const q of INFO.observeQs) await question(q, 'Investigation');
  await infoCard({ tag: 'Your mission', title: 'Your mission', body: `<p>${INFO.mission}</p><div class="checks">${C.goals(C.init({})).map(g => `<div class="check ok" style="opacity:1;border-color:var(--line)"><span class="st" style="background:none;border-color:var(--amb);color:var(--amb)">${ic('target')}</span>${g.txt}</div>`).join('')}</div>${intelHtml()}`, btn: 'PLAN YOUR MOVES', photo: INFO.img });
  plan();
}

function intelHtml() { const L = (window.INTEL || {})[CID]; if (!L) return '';
  return `<div class="intel"><div class="ih">${ic('alert')} Field intel: what can happen here</div><ul>${L.map(x => `<li>${x.t}</li>`).join('')}</ul><div class="in">Read this before you plan. Any of these can happen during your mission.</div></div>`; }
function showIntel() { sfx('click'); infoCard({ tag: 'Field intel', title: 'What can happen here', body: intelHtml(), btn: 'BACK TO PLANNING' }); }
function cost() { return C.controls.reduce((a, c) => a + (ctl[c.id] || 0) * c.cost, 0); }
function plan() {
  setPhase('plan'); danger(false); C.controls.forEach(c => { if (ctl[c.id] === undefined) ctl[c.id] = 0; });
  flags = {}; S = C.init(ctl); series = freshSeries(); dots = []; drawAll(); renderGauges(); $('gNote').textContent = ''; if (VIEW().reset) VIEW().reset(); feedUpdate();
  if (tries) { $('cTries').style.display = ''; $('cTries').innerHTML = `Attempt <b>${tries + 1}</b>`; }
  renderPlan();
  if (!tries && !window._guideSeen) { window._guideSeen = 1; setTimeout(graphGuide, 400); }
}
function renderPlan() {
  const left = C.budget - cost();
  const cards = C.controls.map(c => { const v = ctl[c.id] || 0, canUp = left >= c.cost;
    const input = c.kind === 'toggle'
      ? `<button class="tog ${v ? 'on' : ''}" ${!v && !canUp ? 'disabled' : ''} onclick="setCtl('${c.id}',${v ? 0 : 1})" aria-label="${c.name}"></button>`
      : `<button class="sbtn" ${v <= 0 ? 'disabled' : ''} onclick="setCtl('${c.id}',${v - 1})">−</button><button class="sbtn" ${v >= c.max || !canUp ? 'disabled' : ''} onclick="setCtl('${c.id}',${v + 1})">+</button>`;
    return `<div class="ctl ${v ? 'on' : ''}"><div class="h">${ic(c.icon)}${c.name}</div><div class="tip">${c.tip}</div><div class="row"><span class="val">${c.fmt(v)}</span>${input}</div><div class="cost">${c.cost} point${c.cost > 1 ? 's' : ''}${c.kind === 'step' ? ' per step' : ''}</div></div>`; }).join('');
  dock(`<div class="dockrow"><div class="ctls">${cards}</div><div class="side"><div class="eyebrow" style="font-size:11px">Ranger points · ${left} left</div><div class="pts">${Array.from({ length: C.budget }, (_, i) => `<span class="${i < cost() ? 'used' : ''}"></span>`).join('')}</div>
    <button class="btn ghost" style="padding:8px 10px;font-size:13px;justify-content:center" onclick="showIntel()">${ic('alert')} Field intel</button>
    <button class="btn" style="margin-top:auto;justify-content:center" onclick="predict()">LOCK IN PLAN ${ic('check')}</button></div></div>`);
  S = C.init(ctl); shownN = C.view(S).main; series = freshSeries(); renderLive(false); syncDots(true);
}
function toggleSpeed(b) { speed = speed === 1 ? 2.5 : 1; b.innerHTML = speed > 1 ? ic('play') + ' NORMAL' : ic('ff') + ' FAST'; sfx('click'); }
function setCtl(id, v) { ctl[id] = v; sfx('click'); renderPlan(); }
async function showAnswer() { await infoCard({ tag: 'Hint', title: 'A plan that works', body: `<p>${INFO.answerTxt}</p>`, btn: 'USE THIS PLAN' }); Object.keys(ctl).forEach(k => ctl[k] = 0); Object.assign(ctl, INFO.answer); renderPlan(); }

const CURVES = { j: ['Keeps rising (J)', 'M5 62 C 60 60, 85 45, 115 6'], s: ['Levels off (S)', 'M5 62 C 40 60, 50 14, 115 12'], boom: ['Boom then crash', 'M5 62 C 40 55, 55 4, 70 8 S 85 58, 115 56'], decline: ['Goes down', 'M5 14 C 40 18, 70 40, 115 62'], cycle: ['Rises and falls again (cycle)', 'M5 50 C 15 10, 25 10, 35 50 S 55 90, 65 50 S 85 10, 95 50 S 110 70, 115 55'] };
function predict() {
  predPick = null; sfx('click');
  modal({ tag: 'Prediction', photo: null, body: `<div class="eyebrow">Before you run it · worksheet</div><h2>Predict the graph</h2><p><b>Step 1 ·</b> What will the <b>${INFO.mainName}</b> line look like with your plan? The whole team must agree.</p>
    <div class="preds">${Object.keys(CURVES).map(k => `<button class="pred" data-k="${k}"><svg viewBox="0 0 120 70"><path d="M5 66H118M5 66V2" stroke="rgba(255,255,255,.25)" fill="none"/><path d="${CURVES[k][1]}" stroke="#f2b544" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>${CURVES[k][0]}</button>`).join('')}</div>
    <p style="margin:14px 0 6px;font-size:16px"><b>Step 2 · Why?</b> Explain your prediction in one sentence.</p><textarea class="field" id="predWhy" maxlength="240" placeholder="We think the line will… because…"></textarea>
    <div class="err" id="predErr" style="min-height:0"></div>
    <div class="foot"><button class="btn ghost" onclick="closeModal();renderPlan()">${ic('back')} Change plan</button><button class="btn red" id="goRun">RUN SIMULATION ${ic('play')}</button></div>` });
  document.querySelectorAll('.pred').forEach(b => b.onclick = () => { document.querySelectorAll('.pred').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); predPick = b.dataset.k; $('predErr').textContent = ''; sfx('click'); });
  $('goRun').onclick = () => {
    if (!predPick) { $('predErr').textContent = 'Step 1: tap one of the four graphs first.'; return sfx('bad'); }
    if ($('predWhy').value.trim().length < 5) { $('predErr').textContent = 'Step 2: write one sentence in the Why? box, then press RUN.'; $('predWhy').focus(); return sfx('bad'); }
    saveAnswer(`predict_${tries + 1}`, { stage: 'Prediction', q: 'Attempt ' + (tries + 1) + ': predict the graph', pick: CURVES[predPick][0], reason: $('predWhy').value.trim(), plan: planText() }); closeModal(); run(); };
}
const planText = () => C.controls.filter(c => ctl[c.id]).map(c => c.name + (c.kind === 'step' ? ' (' + c.fmt(ctl[c.id]) + ')' : '')).join(', ') || 'No action';

async function run() {
  tries++; setPhase('run'); $('cTries').style.display = ''; $('cTries').innerHTML = `Attempt <b>${tries}</b>`;
  dock(`<div class="status"><div class="msg"><b>Simulation running.</b> Stay alert: emergencies can happen at any time.<small>Field scout: watch the cameras and the timer. Data analyst: does the graph match your prediction?</small><div class="prog"><i id="prog"></i></div></div><button class="btn ghost" onclick="toggleSpeed(this)">${ic('ff')} FAST</button></div>`);
  speed = 1;
  if (SC && SC.planShots) { const shots = C.controls.filter(c => ctl[c.id] && SC.planShots[c.id]).map(c => SC.planShots[c.id]).slice(0, 3); for (const s of shots) await moment(s, { tag: 'Your plan', dur: 3200 }); }
  await countdown3(); await simulate('mission'); if (phase !== 'run') return;
  attempts.push(series.main.slice());
  result();
}
async function countdown3() { for (const n of ['3', '2', '1']) { toast(`<span style="font-family:var(--mono);font-size:30px">${n}</span>`, true, 600); sfx('tick'); await sleep(650); } }

function when() { return CID === 'paddy' ? 'Month ' + S.t : 'Year ' + (C.year0 + S.t); }
function phHtml(spec) { // picture for a modal: real clip or photo
  if (!spec) return ''; const [k, key] = spec.m.split(':'); const f = spec.night ? 'filter:brightness(.55) hue-rotate(195deg) saturate(.7) contrast(1.15)' : '';
  return k === 'v' ? `<video src="media/${key}.mp4" autoplay muted loop playsinline style="${f}"></video>` : `<div style="position:absolute;inset:0;background:url(img/${key}.jpg) center/cover;${f}"></div>`;
}
async function alertCard(a) {
  const sa0 = SC && SC.alerts && SC.alerts[a.id];
  if (sa0 && sa0.story && sa0.story.act) await moment(sa0.story, { tag: 'Emergency · ' + when() });
  return new Promise(res => {
    sfx('alarm'); hitFx(); let left = 20, done = false;
    const opts = shuffle(a.opts.map((o, i) => ({ ...o, i }))), sa = SC && SC.alerts && SC.alerts[a.id];
    if (sa && sa.story && sa.story.act && !a._shown) { a._shown = 1; }
    modal({ alert: true, tag: 'Emergency', photo: sa ? null : INFO.photos[a.id], media: sa && sa.story && sa.story.m ? sa.story : null, body: `<span class="cd" id="cd">20</span><div class="eyebrow" style="color:var(--red)">${ic('alert')} Emergency · ${when()}</div><h2>${a.title}</h2><p>${a.storyFence && ctl.fence ? a.storyFence : a.story}</p><div class="q">What do you do?</div><div class="opts" id="aOpts">${opts.map((o, k) => `<button class="opt" data-i="${o.i}"><span class="l">${'ABCD'[k]}</span>${o.t}</button>`).join('')}</div>` });
    report({ alert: true, emergency: a.title }, true);
    const t = setInterval(() => { if (done) return; left--; if ($('cd')) $('cd').textContent = left; if (left <= 5) sfx('tick'); if (left <= 0) { pick(a.timeout, true); } }, 1000);
    function pick(i, late) {   // SUSPENSE: choose -> watch what happens -> only then the verdict
      if (done) return; done = true; clearInterval(t); a.opts[i].fx(S); sfx(late ? 'bad' : 'click');
      { const af = sa && sa.after || [], gi = af.findIndex(x => x && x.tone === 'good'); saveAnswer(`em_${a.id}_${tries}`, { stage: 'Emergency', q: a.title + ' (attempt ' + tries + ')', pick: a.opts[i].t + (late ? ' (too slow)' : ''), ...(gi >= 0 ? { ok: i === gi, correct: a.opts[gi].t } : {}) }); }
      document.querySelectorAll('#aOpts .opt').forEach(b => { if (+b.dataset.i === i) b.classList.add('chosen'); b.style.pointerEvents = 'none'; });
      setTimeout(async () => {
        closeModal(); renderGauges(); report({ emergency: null });
        const sc = sa && sa.after[i];
        if (sc) await moment({ ...sc, caption: (late ? 'Too slow! The chief ranger had to decide: ' : 'You chose: ') + a.opts[i].t + '. Watch what happens\u2026', tone: 'info' }, { tag: 'Your decision · ' + when(), dur: sc.dur || 7000 });
        const good = sc ? sc.tone === 'good' : null;
        modal({ alert: false, tag: 'Result', photo: null, body: `<div class="eyebrow">${ic('alert')} ${a.title} · ${when()}</div><div class="bigword" style="font-size:38px;color:${good === null ? 'var(--amb)' : good ? 'var(--teal)' : 'var(--coral)'}">${good === null ? 'What happened' : good ? 'Good call' : 'That backfired'}</div><p><b>You chose:</b> ${a.opts[i].t}${late ? ' (too slow)' : ''}</p><div class="why on">${sc && sc.caption ? sc.caption + '<br>' : ''}<b>Why it matters:</b> ${a.after[i]}</div><div class="foot"><button class="btn" id="aGo">CONTINUE ${ic('play')}</button></div>` });
        sfx(good === false ? 'bad' : 'good'); $('aGo').onclick = () => { closeModal(); res(); };
      }, 700);
    }
    document.querySelectorAll('#aOpts .opt').forEach(b => b.onclick = () => pick(+b.dataset.i, false));
  });
}
function eventCard(a) { return new Promise(res => { sfx('alarm'); hitFx();
  modal({ alert: true, tag: 'Warning', photo: SC && SC.world ? null : INFO.photos[a.id], body: `<div class="eyebrow" style="color:var(--red)">${ic('alert')} ${when()} · No choice</div><h2>${a.title}</h2><p>${a.story}</p>${a.why ? `<p style="font-size:15px"><b>Why did this happen?</b> ${a.why}</p><p style="font-size:14px;opacity:.8"><b>Ecology link:</b> weather disasters are <b>density-independent</b> factors: they hit a small population as hard as a big one, and your plan cannot stop them, only help the population recover.</p>` : ''}<div class="foot"><button class="btn red" id="eGo">BRACE FOR IMPACT</button></div>` });
  $('eGo').onclick = () => { closeModal(); series.ev.push([S.t + 1, a.title.toLowerCase().split(':')[0]]); res(); }; }); }

function question(q, label) {
  return new Promise(res => {
    const opts = shuffle(q.opts.map((t, i) => ({ t, ok: i === 0 }))); const key = (label === 'Debrief' ? 'deb' : 'inv') + '_' + (++qIndex);
    modal({ tag: label, photo: null, side: true, body: `<div class="eyebrow">${label} · look at the graph</div><div class="q" style="font-size:21px">${q.q}</div><div class="opts" id="qOpts">${opts.map((o, i) => `<button class="opt" data-ok="${o.ok ? 1 : 0}"><span class="l">${'ABCD'[i]}</span>${o.t}</button>`).join('')}</div><div class="why" id="qWhy"></div><div class="foot" id="qFoot" style="display:none"><button class="btn" id="qGo">NEXT ${ic('play')}</button></div>` });
    document.querySelectorAll('#qOpts .opt').forEach(b => b.onclick = async () => {   // SUSPENSE: answer -> watch it in the field -> then correct / not quite
      const ok = b.dataset.ok === '1'; qN++; if (ok) qR++; sfx('click');
      saveAnswer(key, { stage: label, q: q.q, pick: b.textContent.slice(1).trim(), correct: q.opts[0], ok });
      $('qOpts').classList.add('done'); b.classList.add('chosen');
      const m = SC && SC.qMedia && SC.qMedia[q.q];
      if (m) { await sleep(600); closeModal(); await moment({ ...m, caption: 'Your answer: \u201c' + b.textContent.slice(1).trim() + '\u201d. Watch the field\u2026', tone: 'info' }, { tag: 'Check your answer', dur: 5500 });
        modal({ tag: label, photo: null, side: true, body: `<div class="eyebrow">${label}</div><div class="q" style="font-size:19px">${q.q}</div><div class="opts done" id="qOpts">${opts.map((o, i) => `<button class="opt ${o.ok ? 'right' : o.t === b.textContent.slice(1).trim() ? 'wrong' : ''}"><span class="l">${'ABCD'[i]}</span>${o.t}</button>`).join('')}</div><div class="why on"><b>${ok ? 'Correct.' : 'Not quite.'}</b> ${m.caption} ${q.why}</div><div class="foot"><button class="btn" id="qGo">NEXT ${ic('play')}</button></div>` }); }
      else { document.querySelectorAll('#qOpts .opt').forEach(x => { if (x.dataset.ok === '1') x.classList.add('right'); }); if (!ok) b.classList.add('wrong'); $('qWhy').innerHTML = `<b>${ok ? 'Correct.' : 'Not quite.'}</b> ${q.why}`; $('qWhy').classList.add('on'); $('qFoot').style.display = 'flex'; }
      sfx(ok ? 'good' : 'bad'); $('qGo').onclick = () => { closeModal(); res(); };
    });
  });
}
function infoCard({ tag, title, body, btn, photo }) { return new Promise(res => { modal({ tag, photo: photo || null, body: `<div class="eyebrow">${tag}</div><h2>${title}</h2>${body}<div class="foot"><button class="btn" id="iGo">${btn} ${ic('play')}</button></div>` }); $('iGo').onclick = () => { closeModal(); sfx('click'); res(); }; }); }

async function result() {
  setPhase('result'); const goals = C.goals(S), ok = goals.every(g => g.ok), shape = ENGINE.shape(series.main), okShapes = ENGINE.shapes ? ENGINE.shapes(series.main) : [shape], predOk = okShapes.includes(predPick);
  modal({ tag: 'Results', photo: null, body: `<div class="eyebrow">Checking your results…</div><div class="bigword" id="rWord" style="color:var(--mut)">…</div>
    <div class="checks">${goals.map((g, i) => `<div class="check" id="rc${i}"><span class="st"></span>${g.txt}<span class="v">${g.val !== undefined ? g.val : ''}</span></div>`).join('')}
    <div class="check" id="rcp"><span class="st"></span><span>Prediction: you said <b>${CURVES[predPick][0]}</b>. The line: <b>${(okShapes.includes(predPick) ? [predPick] : okShapes).map(k => CURVES[k][0]).join(' / ')}</b>.</span></div></div>
    <p id="rHint" style="display:none"></p><div class="foot" id="rFoot" style="display:none"></div>` });
  for (let i = 0; i < goals.length; i++) { const el = $('rc' + i); el.classList.add('wait'); sfx('tick'); await sleep(900); el.classList.remove('wait'); el.classList.add(goals[i].ok ? 'ok' : 'bad'); el.querySelector('.st').innerHTML = ic(goals[i].ok ? 'check' : 'x'); sfx(goals[i].ok ? 'good' : 'bad'); await sleep(300); }
  const pe = $('rcp'); pe.classList.add('wait'); await sleep(800); pe.classList.remove('wait'); pe.classList.add(predOk ? 'ok' : 'bad'); pe.querySelector('.st').innerHTML = ic(predOk ? 'check' : 'x'); sfx(predOk ? 'good' : 'bad');
  await sleep(400);
  DB.update(P(`answers/${TID}/predict_${tries}`), { ok: predOk, correct: okShapes.map(k => CURVES[k][0]).join(' or ') });
  saveAnswer(`result_${tries}`, { stage: 'Result', q: 'Attempt ' + tries, pick: ok ? 'SOLVED' : 'FAILED', ok, plan: planText(), shape: CURVES[shape][0], predOk });
  DB.push(P('log'), { tid: TID, kind: ok ? 'solved' : 'failed', tries, at: DB.now() });
  report({ last: ok ? 'solved' : 'failed', solved: ok, tries }, true);
  if (ok) {
    won = true; lastPred = predOk; closeModal(); if (SC) await moment(SC.win, { dur: 5200 });
    modal({ tag: 'Results', photo: null, body: `<div class="bigword" style="color:var(--teal)">MISSION COMPLETE</div><p>All goals reached. One last step: the debrief.</p><div class="foot"><button class="btn" id="rGo">DEBRIEF ${ic('play')}</button></div>` });
    stamp('SOLVED', '#4fc3ae'); sfx('win'); $('rGo').onclick = () => { closeModal(); debrief(); };
  } else {
    won = false; lastPred = predOk; fails++; $('rWord').textContent = 'MISSION FAILED'; $('rWord').style.color = 'var(--coral)';
    const bad = goals.findIndex(g => !g.ok);
    closeModal(); if (SC) await moment(SC.lose, { dur: 4600 });
    modal({ tag: 'Results', photo: null, body: `<div style="display:flex;gap:16px;align-items:center"><div class="failsnap">${teamPhoto(TID)}<div class="under"><b>FAILED</b><span>${esc(NAMES.join(', '))}</span></div></div><div><div class="bigword" style="color:var(--coral)">MISSION FAILED</div><p>This was your one chance. The case is closed, but you can still learn from it: look at what went wrong below.</p></div></div><div class="goalchk">${goals.map(g => `<div class="${g.ok ? 'ok' : 'no'}"><b>${g.ok ? '✓' : '✗'}</b><span>${g.txt}${g.val !== undefined ? ` <em>(you got ${g.val})</em>` : ''}${!g.ok && g.why ? `<br><strong>${g.why}</strong>` : ''}</span></div>`).join('')}</div><p><b style="color:var(--amb)">Field tip:</b> ${INFO.hints[bad]}</p><div class="foot"><button class="btn" id="rGo">DEBRIEF ${ic('play')}</button></div>` });
    stamp('FAILED', '#f07b5e'); sfx('lose'); $('rGo').onclick = () => { closeModal(); debrief(); };
  }
}
async function debrief() {
  setPhase('debrief'); for (const q of INFO.debriefQs) await question(q, 'Debrief');
  await new Promise(res => {
    modal({ tag: 'Worksheet', photo: null, body: `<div class="eyebrow">Worksheet · last step</div><h2>Your conclusion</h2>
      <p style="margin:10px 0 6px"><b>1.</b> What was the <b>limiting factor</b> for the ${esc(INFO.mainName)} in your case?</p><textarea class="field" id="w1" maxlength="300"></textarea>
      <p style="margin:12px 0 6px"><b>2.</b> Which of your moves made the biggest difference? Was it <b>density-dependent</b> or <b>density-independent</b>? Explain.</p><textarea class="field" id="w2" maxlength="400"></textarea>
      <div class="foot"><button class="btn" id="wGo" disabled>SUBMIT AND CLOSE THE CASE ${ic('check')}</button></div>` });
    const chk = () => $('wGo').disabled = !($('w1').value.trim().length > 3 && $('w2').value.trim().length > 8); $('w1').oninput = chk; $('w2').oninput = chk;
    $('wGo').onclick = () => { saveAnswer('concl_1', { stage: 'Conclusion', q: 'What was the limiting factor?', pick: $('w1').value.trim() }); saveAnswer('concl_2', { stage: 'Conclusion', q: 'Which move made the biggest difference? Density-dependent or independent?', pick: $('w2').value.trim() }); closeModal(); res(); };
  });
  caseFile();
}
function caseFile() {
  const qOk = qN ? qR / qN : 0, stars = 1 + (lastPred ? 1 : 0) + (qOk >= 0.75 ? 1 : 0), f = FILE(CID);
  report({ phase: 'closed', solved: won, stars, tries, q: `${qR}/${qN}`, plan: planText() }, true);
  DB.push(P('log'), { tid: TID, kind: 'closed', solved: won, stars, at: DB.now() });
  VIEW().unmount(); go('file'); $('fileBg').style.backgroundImage = IMGURL(INFO.img);
  const head = { herd: 'Rangers save the divided herd', island: 'Island herd saved from starvation', paddy: 'Rice saved from the pink egg invasion', dugong: 'Trang dugongs saved', dengue: 'Bangkok beats the dengue season', wolves: 'Wolves bring Yellowstone back', lynx: 'Lynx survive the fur trade', toads: 'Quolls survive the toad army', locust: 'Harvest saved from the swarm', starfish: 'Reef saved from the starfish' }[CID] || 'Case solved';
  const lostHead = { herd: 'West herd lost behind the highway', island: 'Island herd starves', paddy: 'Snails win the rice field', dugong: 'Trang dugongs disappear', dengue: 'Dengue season hits Bangkok hard', wolves: 'Yellowstone plan falls short', lynx: 'Fur trade wipes out the lynx', toads: 'Toad army beats the quolls', locust: 'Swarm eats the harvest', starfish: 'Starfish strip the reef' }[CID] || 'Case failed';
  const d = new Date();
  $('paper').innerHTML = `<div class="mast"><span>${d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</span><b>THE RANGER TIMES</b><span>${f.code} · special edition</span></div>
    <div class="head">${won ? head + '!' : lostHead}</div>
    <div class="cols"><div class="pimg">${teamPhoto(TID)}<div class="cap"><span class="pstamp" style="color:${won ? '#1f7a5c' : '#b03a2e'};border-color:${won ? '#1f7a5c' : '#b03a2e'}">${won ? 'SOLVED' : 'FAILED'}</span>Rangers ${esc(NAMES.join(', '))} after closing ${f.code}, “${INFO.title}”.</div></div>
    <div><p><b>${esc(f.place)}.</b> ${won ? `A team of three rangers solved the case of ${esc(INFO.title.toLowerCase())}. Their winning plan: ${esc(planText().toLowerCase())}.` : `A team of three rangers tried to solve the case of ${esc(INFO.title.toLowerCase())}, but their plan did not reach every goal. Their plan: ${esc(planText().toLowerCase())}. They learned what went wrong for next time.`}</p>
    <p>Before they ran it, the team predicted the graph would show “${CURVES[predPick] ? CURVES[predPick][0].replace(/\s*\(.*\)/, '').toLowerCase() : '?'}”. ${lastPred ? 'They were right.' : 'The real curve surprised them.'} They answered ${qR} of ${qN} investigation questions correctly.</p>
    <canvas id="fileGraph"></canvas></div></div>
    <div class="stats"><div>Mission<b>${won ? 'Solved' : 'Failed'}</b></div><div>Prediction<b>${lastPred ? 'Correct' : 'Missed'}</b></div><div>Stars<b>${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</b></div></div>`;
  $('fileRep').innerHTML = INFO.reporter.map(r => `<li>${r}</li>`).join('');
  const c = $('fileGraph'), dp = devicePixelRatio || 1; c.width = c.offsetWidth * dp; c.height = c.offsetHeight * dp; drawGraph(c, true, false, true);   // offset size: the paper is still animating (scaled)
  stamp('CASE CLOSED', won ? '#f2b544' : '#f07b5e'); sfx(won ? 'win' : 'lose');
  fetch('media/credits.json').then(r => r.json()).then(cr => { $('credits').innerHTML = Object.values(cr).map(x => `${esc(x.title)} — ${esc(x.author)}, ${esc(x.license)}, Wikimedia Commons`).join('<br>') + '<br>Night raid and overpass pictures: AI-generated illustrations (FLUX.1), not real photographs.'; }).catch(() => {});
}

// ---------------- helpers ----------------
function modal({ photo, media, tag, body, alert, side }) { const card = $('mCard'); $('modal').classList.toggle('qside', !!side); const has = photo || media; card.className = 'card' + (has ? '' : ' nophoto') + (alert ? ' alert' : ''); $('mPh').style.display = has ? '' : 'none'; $('mPh').innerHTML = `${media ? phHtml(media) : ''}<span class="tag" id="mTag"></span>`; $('mPh').style.backgroundImage = photo ? IMGURL(photo) : 'none'; $('mTag').textContent = tag || ''; $('mTag').style.color = alert ? 'var(--red)' : 'var(--amb)'; $('mBd').innerHTML = body; $('modal').classList.add('on'); card.style.animation = 'none'; void card.offsetWidth; card.style.animation = ''; }
function closeModal() { $('modal').classList.remove('on'); $('mPh').querySelectorAll('video').forEach(v => v.pause()); }
function dock(h) { $('dock').innerHTML = h; }
function hitFx() { const f = $('flash'); f.classList.add('hit'); setTimeout(() => f.classList.remove('hit'), 450); $('case').classList.remove('shake'); void $('case').offsetWidth; $('case').classList.add('shake'); sfx('hit'); }
let beatT = null;
function danger(on) { $('flash').classList.toggle('danger', on); if (on && !beatT) { beatT = setInterval(() => sfx('beat'), 1100); } if (!on && beatT) { clearInterval(beatT); beatT = null; } }

function bar(p, good) { const col = good === undefined ? (p > .6 ? 'var(--teal)' : p > .35 ? 'var(--amb)' : 'var(--coral)') : good; return `<div class="bar"><i style="transform:scaleX(${Math.max(0, Math.min(1, p))});background:${col}"></i></div>`; }
function renderGauges() { if (!S) return; let h = '';
  if (CID === 'island') { h = `<div class="g"><label><span>Lichen cover</span><b>${Math.round(S.L * 100)}%</b></label>${bar(S.L)}</div><div class="g"><label><span>Food per reindeer</span><b>${S.fLast === undefined || S.fLast > .95 ? 'plenty' : S.fLast > .7 ? 'getting low' : 'starving'}</b></label>${bar(S.fLast === undefined ? 1 : S.fLast)}</div><div class="g"><label><span>Wolves</span><b>${Math.round(S.W)}</b></label>${bar(S.W / 30, 'var(--coral)')}</div>`; }
  if (CID === 'paddy') { h = `<div class="g"><label><span>Rice crop health</span><b>${Math.round(S.Rc * 100)}%</b></label>${bar(S.Rc)}</div><div class="g"><label><span>Frogs</span><b>${Math.round(S.F * 100)}%</b></label>${bar(S.F)}</div><div class="g"><label><span>Ducks</span><b>${S.poisoned ? 'poisoned' : S.D ? S.D + ' flock' + (S.D > 1 ? 's' : '') : 'none'}</b></label>${bar(S.D / 2, '#e8e2d0')}</div>`; }
  if (CID === 'herd') { const f = C.view(S).food; h = `<div class="g"><label><span>East herd</span><b>${S.B}</b></label>${bar(S.B / 80, 'var(--teal)')}</div><div class="g"><label><span>Food in west forest</span><b>${f > .95 ? 'plenty' : f > .7 ? 'getting low' : 'short'}</b></label>${bar(f)}</div><div class="g"><label><span>Overpass</span><b>${S.linked ? 'open' : ctl.corridor && phase !== 'observe' ? 'building…' : 'none'}</b></label>${bar(S.linked ? 1 : ctl.corridor && phase !== 'observe' ? Math.min(1, S.t / 4) : 0, 'var(--teal)')}</div>`; }
  if (CID === 'lynx') { h = `<div class="g"><label><span>Lynx</span><b>${(S.L || 0).toFixed(1)} thousand</b></label>${bar(Math.min(1, (S.L || 0) / 25), 'var(--teal)')}</div><div class="g"><label><span>Pelts sold so far</span><b>${Math.round(S.pelts || 0)} thousand</b></label>${bar(Math.min(1, (S.pelts || 0) / 90), 'var(--coral)')}</div>`; }
  if (!h) { const v = C.view(S); h = `<div class="g"><label><span>${((GUIDE[CID] || {}).second || INFO.foodName).replace(/ %$/, '')}</span><b>${Math.round(Math.max(0, Math.min(1, v.food)) * 100)}%</b></label>${bar(v.food)}</div>` + (INFO.predName ? `<div class="g"><label><span>${INFO.predName[0].toUpperCase() + INFO.predName.slice(1)}</span><b>${fmt(v.pred)}</b></label>${bar(Math.min(1, v.pred / 100), 'var(--coral)')}</div>` : ''); }
  $('gauges').innerHTML = h;
}
function legend() {
  const L = { island: [['#f2b544', 'reindeer'], ['#ff5a4a', 'wolves']], paddy: [['#ffd23a', 'snails'], ['#79d36b', 'frogs'], ['#f4efe2', 'ducks']], herd: [['#f2b544', 'west herd'], ['#4fc3ae', 'east herd']] }[CID] || [['#f2b544', INFO.mainName]];
  $('vLegend').innerHTML = L.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('') + `<span>${INFO.dotLabel}</span>`;
  $('gLegend').innerHTML = legendHtml(false); const G = GUIDE[CID] || {}; if ($('gTitle')) $('gTitle').textContent = G.mainS ? `${G.mainS} and ${G.secondS.toLowerCase()}` : 'Population over time'; saysLast = ''; graphSays();
}

// ---------------- plain-language graph guide (one per case) ----------------
const GUIDE = {
  island: { mainS: 'Reindeer', secondS: 'Lichen', idea: 'More reindeer eat more lichen. When the lichen runs out, the reindeer starve.', main: 'Reindeer', mainTxt: 'how many reindeer live on the island', second: 'Lichen left %', secondTxt: 'how much of the island is still covered in lichen, the reindeer\'s only winter food. 100% = the whole island.' },
  paddy: { mainS: 'Snails', secondS: 'Rice', idea: 'More snails eat more rice. Fewer snails = the rice is safe.', main: 'Snails per m²', mainTxt: 'how many golden apple snails there are in one square metre of your field', second: 'Rice left %', secondTxt: 'how much of the rice crop is still standing. 100% = a perfect field.' },
  herd: { mainS: 'West herd', secondS: 'Food', idea: 'The west herd is stuck in a small forest. When its food runs low, the herd gets smaller.', main: 'West herd', mainTxt: 'how many elephants live in the small WEST forest (the herd you must save)', second: 'Food in west forest %', secondTxt: 'how much food the small west forest still has for its elephants.', other: 'East herd', otherTxt: 'how many elephants live in the big EAST forest across the highway (read it on the left scale too).' },
  dugong: { mainS: 'Dugongs', secondS: 'Seagrass', idea: 'Dugongs only eat seagrass. Less seagrass = fewer dugongs.', main: 'Dugongs', mainTxt: 'how many dugongs live in the bay', second: 'Seagrass %', secondTxt: 'how much of the sea floor is covered in seagrass, the dugongs\' only food.' },
  dengue: { mainS: 'Mosquitoes', secondS: 'Standing water', idea: 'More still water = more places to lay eggs = more mosquitoes.', main: 'Mosquitoes', mainTxt: 'how many mosquitoes there are (the mosquito index: 0 = almost none, 700 = a huge outbreak)', second: 'Standing water %', secondTxt: 'how much still water there is in jars, tyres and pots, where mosquitoes lay their eggs. Rain makes it go up.' },
  wolves: { mainS: 'Elk', secondS: 'Willows', idea: 'More elk eat more willows. Fewer elk = the willows grow back.', main: 'Elk', mainTxt: 'how many elk live in the park', second: 'Willows %', secondTxt: 'how many willow trees are still growing along the river. Elk eat them.' },
  lynx: { mainS: 'Hares', secondS: 'Lynx', idea: 'Lynx eat hares. More hares → more lynx (a bit later). Fewer hares → fewer lynx.', main: 'Hares (millions)', mainTxt: 'how many snowshoe hares there are, in millions', second: 'Lynx (thousands)', secondTxt: 'how many lynx there are, in thousands. Lynx eat hares, so watch this line follow the hare line.' },
  toads: { mainS: 'Cane toads', secondS: 'Quolls', idea: 'More cane toads = more quolls eat them and die. Fewer toads = quolls survive.', main: 'Cane toads', mainTxt: 'how many cane toads live in the valley', second: 'Quolls left %', secondTxt: 'how many of the quolls (small native hunters) are still alive. They die when they eat a poisonous toad.' },
  locust: { mainS: 'Locust swarm', secondS: 'Crops', idea: 'A bigger swarm eats more crops. Smaller swarm = crops are saved.', main: 'Locust swarm', mainTxt: 'how big the locust swarm is (the swarm index: 0 = no swarm)', second: 'Crops left %', secondTxt: 'how much of the farm crops are still in the fields.' },
  starfish: { mainS: 'Starfish', secondS: 'Coral', idea: 'Starfish eat coral. More starfish = less coral.', main: 'Starfish per hectare', mainTxt: 'how many crown-of-thorns starfish there are on each hectare of reef', second: 'Coral %', secondTxt: 'how much living coral is left on the reef. Starfish eat coral.' }
};
function histName() { return CID === 'lynx' ? 'Light trapping' : 'No rangers'; }
function rightTick(g) { return CID === 'lynx' ? Math.round(g * 25 / 4) + 'k' : g * 25 + '%'; }
function graphGuide() {
  const G = GUIDE[CID]; if (!G) return;
  infoCard({ tag: 'How to read the graph', title: 'How to read the graph', btn: 'GOT IT', body: `<div style="font-size:17px;line-height:1.55">
    <p>There are only <b>two lines</b>:</p>
    <p><span style="display:inline-block;width:30px;height:5px;background:#f2b544;vertical-align:middle;margin-right:8px;border-radius:3px"></span><b style="color:#f2b544">${G.mainS}</b> = ${G.mainTxt}.</p>
    <p><span style="display:inline-block;width:30px;height:5px;background:#4fc3ae;vertical-align:middle;margin-right:8px;border-radius:3px"></span><b style="color:#4fc3ae">${G.secondS}</b> = ${G.secondTxt}</p>
    <p style="background:rgba(242,181,68,.1);border-left:4px solid #f2b544;padding:10px 12px;border-radius:6px"><b>What to look for:</b> do the two lines move the same way or opposite ways?<br>${G.idea}</p>
    <p style="color:var(--mut);font-size:14px">The words above the graph tell you if each line is going up or down right now. After your run, a grey dashed line shows what happens with no rangers, so you can compare.</p></div>` });
}
function legendHtml(big) { const G = GUIDE[CID] || {}; return `<span><i style="background:var(--amb)"></i>${G.mainS || INFO.mainName}</span><span><i style="background:var(--teal)"></i>${G.secondS || INFO.foodName}</span>${hist && (big || phase === 'result' || phase === 'debrief') ? '<span><i style="background:#c3cac4"></i>No rangers</span>' : ''}`; }
function renderLive() {
  const v = C.view(S); $('vN').textContent = CID === 'paddy' || (shownN < 100 && shownN % 1) ? shownN.toFixed(1) : fmt(shownN);
  $('vYear').textContent = CID === 'paddy' ? `MONTH ${S.t} · CROP ${Math.min(3, Math.floor(Math.max(0, S.t - 1) / 4) + 1)}` : C.months ? `${C.months[Math.min(11, S.t)].toUpperCase()} · MONTH ${S.t}` : C.unit === 'Month' ? `MONTH ${S.t}` : `${C.unit.toUpperCase()} ${C.year0 + S.t}`;
  if (!SC) { const h = Math.max(0, Math.min(1, v.food)); $('viewBg').style.filter = `saturate(${.25 + .75 * h}) sepia(${(1 - h) * .55}) brightness(${.7 + .3 * h})`; }
  if (CID === 'herd') { const n = Math.round(shownN); westMax = Math.max(westMax, n, 14); $('roster').innerHTML = Array.from({ length: Math.min(40, westMax) }, (_, i) => ELE_SVG.replace('<svg', `<svg class="${i < n ? '' : 'lost'}"`)).join(''); } else $('roster').innerHTML = '';
  renderGauges(); syncDots(); drawAll(true);
  if ($('prog')) $('prog').style.transform = `scaleX(${S.t / C.steps})`;
}

let GW = 0;
function sizeAll() { ['dots', 'graph'].forEach(id => { const c = $(id); if (!c) return; const r = c.getBoundingClientRect(), d = devicePixelRatio || 1; c.width = Math.max(1, r.width * d); c.height = Math.max(1, r.height * d); }); dots = []; if (S) { syncDots(true); drawAll(); } }
window.addEventListener('resize', () => { if ($('case').classList.contains('on')) sizeAll(); });
function drawAll(live) { drawGraph($('graph'), false, live); }
function drawGraph(c, big, live, paper) {
  if (!C || !c.width) return; const ctx = c.getContext('2d'), d = devicePixelRatio || 1, W = c.width, H = c.height; ctx.clearRect(0, 0, W, H);
  // SIMPLE graph: only two lines (the animal + the thing it depends on). Grey "No rangers" line only on the finished result.
  const G = GUIDE[CID] || {}, ink = paper ? '#3a342a' : '#9aa59d', grid = paper ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.07)';
  const GOLD = paper ? '#b8860b' : '#f2b544', TEAL = paper ? '#1f8a78' : '#4fc3ae', GREY = paper ? '#9a9f9b' : 'rgba(195,202,196,.55)';
  const showHist = hist && (big || phase === 'result' || phase === 'debrief');
  ctx.font = `700 ${12.5 * d}px -apple-system,Segoe UI,sans-serif`; const L = 46 * d, Rm = Math.max(70 * d, ...[G.mainS || INFO.mainName, G.secondS || INFO.foodName, 'No rangers', '000 thousand'].map(t => ctx.measureText(t).width + 22 * d)), T = 16 * d, B = 26 * d, pw = W - L - Rm, ph = H - T - B, n = C.steps;
  const cur = series ? series.main.slice() : []; if (live && cur.length) cur[cur.length - 1] = shownN;
  const all = [...cur, ...(showHist ? hist.main : [])];
  let ymax = Math.max(10, ...all) * 1.1; if (CID === 'paddy') ymax = Math.max(ymax, 50);
  { const raw = ymax / 4, mag = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / mag, st = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find(x => x >= m - 1e-9) * mag; ymax = st * 4; }
  const X = i => L + pw * i / n, Y = v => T + ph * (1 - v / ymax), Yp = p => T + ph * (1 - Math.max(0, Math.min(1, p)));
  ctx.font = `${10.5 * d}px -apple-system,Segoe UI,sans-serif`; ctx.lineWidth = 1 * d;
  for (let g = 0; g <= 4; g++) { const v = ymax * g / 4, y = Y(v); ctx.strokeStyle = grid; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(W - Rm, y); ctx.stroke(); ctx.fillStyle = paper ? '#8a6a1a' : 'rgba(242,181,68,.7)'; ctx.textAlign = 'right'; ctx.fillText(CID === 'paddy' ? Math.round(v) : fmt(v), L - 6 * d, y + 4 * d); }
  ctx.fillStyle = ink; ctx.textAlign = 'center'; const stepL = n > 15 ? 5 : n > 8 ? 2 : 1;
  for (let i = 0; i <= n; i += stepL) ctx.fillText(C.unit === 'Month' ? (C.months ? C.months[i % 12] : 'M' + i) : (C.year0 + i), X(i), H - B + 16 * d);
  const line = (arr, col, w, scaleP, dash) => { if (!arr || arr.length < 1) return; ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = w * d; ctx.lineJoin = ctx.lineCap = 'round'; if (dash) ctx.setLineDash(dash.map(x => x * d)); ctx.beginPath(); arr.forEach((v, i) => { const y = scaleP ? Yp(v) : Y(v); i ? ctx.lineTo(X(i), y) : ctx.moveTo(X(i), y); }); ctx.stroke(); ctx.restore(); };
  const dot = (x, y, col) => { ctx.beginPath(); ctx.arc(x, y, 5.5 * d, 0, 7); ctx.fillStyle = col; ctx.fill(); ctx.lineWidth = 2 * d; ctx.strokeStyle = paper ? '#fff' : '#0b0f0d'; ctx.stroke(); };
  if (showHist) line(hist.main, GREY, 2.2, false, [6, 5]);
  if (series && series.food.length) line(series.food, TEAL, 3.4, true);
  if (cur.length) line(cur, GOLD, 3.8, false);
  // name + number at the tip of each line
  const tags = [];
  if (cur.length) { const k = cur.length - 1, v = cur[k]; dot(X(k), Y(v), GOLD); tags.push([X(k), Y(v), GOLD, G.mainS || INFO.mainName, CID === 'paddy' || (v < 100 && v % 1) ? v.toFixed(1) : fmt(v)]); }
  if (series && series.food.length) { const k = series.food.length - 1, v = series.food[k]; dot(X(k), Yp(v), TEAL); tags.push([X(k), Yp(v), TEAL, G.secondS || INFO.foodName, secondVal(v)]); }
  if (showHist && hist.main.length) { const k = hist.main.length - 1; tags.push([X(k), Y(hist.main[k]), paper ? '#6f746f' : '#c3cac4', 'No rangers', '']); }
  const placed = []; tags.forEach(([x, y, col, name, val]) => { const y0 = Math.max(T + 10 * d, Math.min(H - B - 4 * d, y + 4 * d)); let yy = y0; for (const o of [0, 1, -1, 2, -2, 3, -3]) { const c2 = Math.max(T + 10 * d, Math.min(H - B - 4 * d, y0 + o * 28 * d)); if (!placed.some(q => Math.abs(q - c2) < 27 * d)) { yy = c2; break; } } placed.push(yy);
    const xx = x + 10 * d; ctx.textAlign = 'left'; ctx.fillStyle = col; ctx.font = `700 ${12.5 * d}px -apple-system,Segoe UI,sans-serif`; ctx.fillText(name, xx, yy - (val ? 3 * d : 0)); if (val) { ctx.font = `700 ${11.5 * d}px -apple-system,Segoe UI,sans-serif`; ctx.globalAlpha = .85; ctx.fillText(val, xx, yy + 11 * d); ctx.globalAlpha = 1; } });
  if (c.id === 'graph') graphSays();
}
function secondVal(v) { return CID === 'lynx' ? Math.round(Math.max(0, v) * 25) + ' thousand' : Math.round(Math.max(0, Math.min(1, v)) * 100) + '%'; }
function trendOf(arr, frac) { if (!arr || arr.length < 3) return 0; const k = arr.length - 1, whole = !running || phase === 'result' || phase === 'debrief', a = arr[whole ? 0 : Math.max(0, k - 4)], b = arr[k]; const dlt = frac ? b - a : (b - a) / Math.max(1e-6, Math.abs(a), 1); return dlt > (frac ? .02 : .03) ? 1 : dlt < -(frac ? .02 : .03) ? -1 : 0; }
let saysLast = '';
function graphSays() { const el = $('gSays'); if (!el) return; const G = GUIDE[CID] || {};
  const word = t => t > 0 ? '<span class="up">▲ going up</span>' : t < 0 ? '<span class="dn">▼ going down</span>' : '<span class="st">● about the same</span>';
  const has = series && series.main.length >= 3, whole = !running || phase === 'result' || phase === 'debrief';
  const h = (has ? `<div class="now">${whole ? '<span style="color:var(--mut);font-weight:400;margin:0 6px 0 0">From start to end:</span>' : ''}<b style="color:#f2b544">${G.mainS}</b> ${word(trendOf(series.main))}<b style="color:#4fc3ae;margin-left:14px">${G.secondS}</b> ${word(trendOf(series.food, true))}</div>` : '') + `<div class="idea">${G.idea || ''}</div>`;
  if (h !== saysLast) { el.innerHTML = h; saysLast = h; } }

// ---------------- dot view (cases without camera feeds yet) ----------------
let dots = [];
function groupsFor() {
  if (CID === 'herd') return { A: [[.12, .62], [.3, .78], [.22, .5]], B: [[.68, .6], [.84, .76], [.78, .48], [.9, .62]] };
  if (CID === 'paddy') return { main: [[.15, .6], [.35, .8], [.55, .65], [.8, .78], [.65, .9], [.3, .55]], frog: [[.2, .7], [.7, .7], [.45, .88]], duck: [[.5, .72]] };
  return { main: [[.2, .62], [.45, .78], [.65, .58], [.35, .9], [.8, .82]], wolf: [[.5, .7]] };
}
function want() { if (!S) return {};
  if (CID === 'island') return { main: Math.min(320, Math.round(shownN / INFO.dot)), wolf: Math.round(S.W) };
  if (CID === 'paddy') return { main: Math.min(300, Math.round(shownN / INFO.dot)), frog: Math.round(S.F * 18), duck: S.D * 7 };
  return { A: Math.round(shownN), B: S.B }; }
const DOTCOL = { main: [242, 181, 68], A: [242, 181, 68], B: [79, 195, 174], wolf: [255, 90, 74], frog: [121, 211, 107], duck: [244, 239, 226] };
function syncDots(reset) { if (SC) return; const c = $('dots'); if (!c || !c.width) return; const W = c.width, H = c.height, G = groupsFor(), w = want(); if (reset) dots = [];
  Object.keys(w).forEach(kind => { const alive = dots.filter(p => p.k === kind && !p.dying); let n = w[kind] || 0; const spots = (G[kind] || G.main);
    for (let i = alive.length; i < n; i++) { const s = spots[Math.random() * spots.length | 0], a = Math.random() * 6.28, r = Math.random() * W * (kind === 'duck' ? .05 : .1);
      dots.push({ k: kind, hx: s[0] * W, hy: s[1] * H, x: s[0] * W + Math.cos(a) * r, y: s[1] * H + Math.sin(a) * r * .5, vx: 0, vy: 0, born: performance.now(), dying: 0 }); }
    for (let i = alive.length - 1; i >= n; i--) alive[i].dying = performance.now(); }); }
(function anim() { const c = $('dots'); if (c && c.width && !SC && $('case').classList.contains('on')) { const ctx = c.getContext('2d'), W = c.width, H = c.height, d = devicePixelRatio || 1, now = performance.now(); ctx.clearRect(0, 0, W, H);
    if (CID === 'island' && ctl.fence && phase !== 'observe') { const fz = ctl.fence * .1; ctx.strokeStyle = 'rgba(240,240,240,.8)'; ctx.setLineDash([6 * d, 5 * d]); ctx.lineWidth = 2 * d; ctx.strokeRect(W * (1 - fz * 1.6) - 8 * d, H * .42, W * fz * 1.6, H * .55); ctx.setLineDash([]); }
    dots = dots.filter(p => !p.dying || now - p.dying < 900);
    for (const p of dots) { const sp = p.k === 'duck' ? .9 : p.k === 'wolf' ? .7 : .35; p.vx += (Math.random() - .5) * sp * d + (p.hx - p.x) * .0012; p.vy += (Math.random() - .5) * sp * d + (p.hy - p.y) * .0015; p.vx *= .92; p.vy *= .92; p.x += p.vx; p.y += p.vy;
      if (p.k === 'duck') { p.hx += Math.sin(now / 1800) * 0.8 * d; }
      p.y = Math.max(H * .36, Math.min(H - 8 * d, p.y)); p.x = Math.max(6 * d, Math.min(W - 6 * d, p.x));
      const age = now - p.born, a = p.dying ? 1 - (now - p.dying) / 900 : Math.min(1, age / 500), r = (p.k === 'wolf' ? 4.2 : p.k === 'duck' ? 3.6 : p.k === 'frog' ? 3.4 : CID === 'paddy' ? 2.4 : 3.1) * d * (p.dying ? 1 + (now - p.dying) / 400 : 1);
      const col = p.dying ? [255, 80, 60] : DOTCOL[p.k]; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fillStyle = `rgba(${col},${a})`; ctx.shadowColor = `rgba(${col},.9)`; ctx.shadowBlur = 8 * d; ctx.fill(); }
    ctx.shadowBlur = 0; }
  requestAnimationFrame(anim); })();
