// RANGER FILES — teacher Mission Control: make a class code, watch the board fill, START every team at once,
// follow each team live, Hall of Rangers on the projector, worksheet answers (print / save as PDF), end class (photos deleted).
const PIN = 'ranger';          // local preview password (the online version uses a real teacher login)
const IMGURL = k => `url(img/${k}.jpg)`;
let CODE = null, META = {}, FILES_ = {}, TEAMS = {}, PHOTOS = {}, ANS = {}, LOG = {}, seenLog = new Set(), firstLog = true, prevAway = {};
const P = p => `sessions/${CODE}/${p}`;
const LS = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
DB.onConnection(on => $('net').classList.toggle('on', !on));

// ---------------- gate ----------------
$('pin').addEventListener('keydown', e => { if (e.key === 'Enter') unlock(); });
function unlock() {
  if ($('pin').value !== PIN && !LS.get('rf:teacher')) { $('pinErr').textContent = 'Wrong password.'; sfx('bad'); return; }
  LS.set('rf:teacher', 1); $('pinErr').textContent = ''; $('pin').style.display = 'none';
  const now = LS.get('rf:openNow'); if (now) { LS.set('rf:openNow', null); openClass(now); return; }
  const last = LS.get('rf:tcode');
  $('gateBtns').innerHTML = `<button class="btn" onclick="newClass()">START A NEW CLASS ${ic('play')}</button>` + (last ? `<button class="btn ghost" onclick="openClass('${last}')">Back to class ${last}</button>` : '');
}
$('gateBtns').innerHTML = `<button class="btn" onclick="unlock()">ENTER ${ic('play')}</button>`;
if (LS.get('rf:teacher')) unlock();

async function newClass() {
  const fromMc = !!CODE;
  const old = LS.get('rf:tcode');   // starting a new class ends the previous one and deletes its team photos
  if (old) { await DB.remove(`sessions/${old}/photos`); await DB.update(`sessions/${old}/meta`, { state: 'ended', endedAt: DB.now() }); }
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let c;
  do { c = Array.from({ length: 5 }, () => A[Math.random() * A.length | 0]).join(''); } while (await DB.get(`sessions/${c}/meta`));
  await DB.set(`sessions/${c}/meta`, { state: 'lobby', created: DB.now() }); sfx('join'); LS.set('rf:tcode', c); if (fromMc) { LS.set('rf:openNow', c); location.reload(); return; } openClass(c);
}
async function openClass(c) {
  const m = await DB.get(`sessions/${c}/meta`); if (!m) { toast('That class no longer exists.'); return; }
  CODE = c; LS.set('rf:tcode', c); go('mc'); $('joinCode').textContent = c;
  if (DB.mode === 'online') { $('joinUrl').textContent = (location.host + location.pathname.replace(/\/(teacher(\.html)?)?$/, '')).replace(/\/$/, ''); } else try { const inf = await (await fetch('/db/info')).json(); const host = location.hostname === 'localhost' && inf.ips[0] ? inf.ips[0] + ':' + inf.port : location.host; $('joinUrl').textContent = host; } catch (e) { $('joinUrl').textContent = location.host; }
  DB.on(P('meta'), v => { META = v || {}; renderAll(); if (v && v.state === 'running' && v.startAt && v.startAt > DB.now()) showCd(v.startAt); });
  DB.on(P('files'), v => { FILES_ = v || {}; renderAll(); });
  DB.on(P('teams'), v => { TEAMS = v || {}; checkAway(); renderAll(); });
  DB.on(P('photos'), v => { PHOTOS = v || {}; renderAll(); });
  DB.on(P('answers'), v => { ANS = v || {}; if ($('vWs').classList.contains('on')) renderWs(); });
  DB.on(P('log'), v => { LOG = v || {}; onLog(); });
}
function tab(b) { document.querySelectorAll('.tab').forEach(x => x.classList.toggle('on', x === b)); document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === b.dataset.v)); sfx('click'); if (b.dataset.v === 'vWs') renderWs(); if (b.dataset.v === 'vHall') renderHall(); }

// ---------------- rendering ----------------
const nameOf = tid => ((TEAMS[tid] || {}).names || []).join(', ') || 'Team';
const photoOf = (tid, cls = '') => PHOTOS[tid] ? `<img class="${cls}" src="${PHOTOS[tid]}" alt="">` : BADGE(initialsOf((TEAMS[tid] || {}).names));
const PH = { brief: 'Case file', observe: 'History replay', plan: 'Planning', run: 'Running', result: 'Results', debrief: 'Debrief', closed: 'Case closed' };
function renderAll() {
  if (!CODE) return;
  const running = META.state === 'running';
  const ended = META.state === 'ended';
  $('startBtn').style.display = ended ? 'none' : ''; $('endBtn').style.display = ended ? 'none' : ''; $('newBtn').style.display = ended ? '' : 'none'; $('endedBar').style.display = ended ? '' : 'none';
  $('startBtn').disabled = running || !Object.keys(FILES_).length; $('startBtn').innerHTML = running ? 'MISSION RUNNING' : `START MISSION ${ic('play')}`;
  $('grid').innerHTML = FILES.map(f => {
    const tid = FILES_[f.id], t = TEAMS[tid] || {}, st = t.status || {};
    if (!f.ready) return `<div class="tile locked"><span class="soon">STAGE 2</span><div class="ph" style="background-image:${IMGURL(f.img)}"><span class="code">${f.code}</span></div><h3>${f.title}</h3><div class="open">${f.place}</div></div>`;
    const solved = st.solved && st.phase === 'closed', chip = !running ? (tid ? 'Ready' : '') : (PH[st.phase] || 'Starting');
    return `<button class="tile ${st.alert && running ? 'alarm' : ''} ${t.away ? 'away' : ''}" onclick="teamPanel('${f.id}')">
      <div class="ph" style="background-image:${IMGURL(f.img)}"><span class="code">${f.code}</span></div>${t.away ? '<span class="awayb">LEFT THE PAGE</span>' : ''}${solved ? '<span class="solved">SOLVED</span>' : st.phase === 'closed' ? '<span class="solved" style="border-color:#f07b5e;color:#f07b5e">FAILED</span>' : ''}
      <h3>${f.title}</h3>
      ${tid ? `<div class="who">${photoOf(tid)}<div class="nm">${esc(nameOf(tid))}</div></div>` : '<div class="open">Open · waiting for a team</div>'}
      ${tid ? `<div class="live"><div class="ln"><span class="chip ${st.phase === 'run' ? 'run' : solved ? 'ok' : ''}">${chip}</span><span>${st.tries ? 'Attempt <b>' + st.tries + '</b>' : ''}</span><span>${st.steps ? 'Step <b>' + st.t + '/' + st.steps + '</b>' : ''}</span></div>${st.emergency ? `<div class="ln" style="color:var(--red);margin-top:4px">${ic('alert')} ${esc(st.emergency)}</div>` : ''}<canvas data-tid="${tid}"></canvas></div>` : ''}
    </button>`;
  }).join('');
  document.querySelectorAll('#grid canvas').forEach(c => spark(c, (TEAMS[c.dataset.tid].status || {}).series || []));
  const free = Object.keys(TEAMS).filter(tid => !TEAMS[tid].file);
  $('free').innerHTML = free.length ? `<b>Still choosing:</b> ${free.map(tid => `<span>${esc(nameOf(tid))}</span>`).join('')}` : '';
  $('sTeams').textContent = Object.keys(TEAMS).length; $('sFiles').textContent = Object.keys(FILES_).length;
  $('sSolved').textContent = Object.values(TEAMS).filter(t => t.status && t.status.phase === 'closed' && t.status.solved).length;
  if ($('vHall').classList.contains('on')) renderHall();
}
function spark(c, arr) {
  const r = c.getBoundingClientRect(), d = devicePixelRatio || 1; c.width = r.width * d; c.height = r.height * d; const x = c.getContext('2d');
  if (arr.length < 2) return; const mx = Math.max(1, ...arr), W = c.width, H = c.height;
  x.strokeStyle = '#f2b544'; x.lineWidth = 2 * d; x.beginPath(); arr.forEach((v, i) => { const px = W * i / Math.max(1, arr.length - 1), py = H - 3 * d - (H - 6 * d) * v / mx; i ? x.lineTo(px, py) : x.moveTo(px, py); }); x.stroke();
}
function renderHall() {
  const done = Object.keys(TEAMS).filter(tid => TEAMS[tid].status && TEAMS[tid].status.phase === 'closed');
  $('hall').innerHTML = done.length ? done.map((tid, i) => { const st = TEAMS[tid].status, f = FILE(TEAMS[tid].file) || {}; return `<div class="hpol" style="--r:${(i % 2 ? 1 : -1) * (2 + i % 3)}deg"><span class="st">${'★'.repeat(st.stars || 1)}</span>${photoOf(tid)}<b>${esc(f.title || '')}</b><span>${esc(nameOf(tid))} · ${st.tries} attempt${st.tries > 1 ? 's' : ''}</span></div>`; }).join('') : '<div class="empty">Solved cases will appear here, with each team’s photo.</div>';
}

// ---------------- live alerts: left the page, solved, failed ----------------
function checkAway() { for (const tid in TEAMS) { const a = !!TEAMS[tid].away; if (a && !prevAway[tid]) { toast(`${ic('alert')} <b>${esc(nameOf(tid))}</b> left the page`); sfx('alarm'); } prevAway[tid] = a; } }
function onLog() {
  const items = Object.entries(LOG).sort((a, b) => a[1].at - b[1].at);
  $('log').innerHTML = items.map(([k, e]) => `${new Date(e.at).toLocaleTimeString()} · ${esc(nameOf(e.tid))} · ${({ left: 'left the page', solved: 'SOLVED attempt ' + e.tries, failed: 'FAILED the case', closed: 'closed the case ' + '★'.repeat(e.stars || 1) })[e.kind] || e.kind}`).reverse().join('<br>') || 'Nothing yet.';
  for (const [k, e] of items) {
    if (seenLog.has(k)) continue; seenLog.add(k); if (firstLog) continue;
    if (e.kind === 'closed' && e.solved !== false) celebrate(e.tid);
    if (e.kind === 'failed') toast(`<b>${esc(nameOf(e.tid))}</b> failed the case. They go to the debrief.`);
  }
  firstLog = false;
}
const HEAD = { herd: 'Rangers save the divided herd', island: 'Island herd saved from starvation', paddy: 'Rice saved from the pink egg invasion', dugong: 'Trang dugongs saved', dengue: 'Bangkok beats the dengue season', wolves: 'Wolves bring Yellowstone back', lynx: 'Lynx survive the fur trade', toads: 'Quolls survive the toad army', locust: 'Harvest saved from the swarm', starfish: 'Reef saved from the starfish' };
function celebrate(tid) {
  const t = TEAMS[tid] || {}, f = FILE(t.file) || {};
  $('cele').innerHTML = `<div class="pol">${photoOf(tid)}<div class="under"><span class="s" style="color:#1f7a5c;border-color:#1f7a5c">SOLVED</span><span class="nmz">${esc(nameOf(tid))}</span></div></div><h2>${HEAD[t.file] || 'Case solved'}!</h2><p>${esc(f.code || '')} · ${esc(f.title || '')}</p>`;
  $('cele').classList.add('on'); sfx('win'); clearTimeout(celebrate.t); celebrate.t = setTimeout(() => $('cele').classList.remove('on'), 7000);
}

// ---------------- start / end ----------------
async function startAll() {
  const n = Object.keys(FILES_).length, free = Object.keys(TEAMS).filter(tid => !TEAMS[tid].file).length;
  if (free && !confirm(`${free} team(s) have not chosen a file yet. Start anyway?`)) return;
  await DB.update(P('meta'), { state: 'running', startAt: DB.now() + 6000 }); sfx('go');
}
async function showCd(at) {
  $('bigcd').classList.add('on');
  while (true) { const left = Math.ceil((at - DB.now()) / 1000); if (left <= 0) break; if ($('bigcdN').textContent !== String(left)) { $('bigcdN').textContent = left; sfx('tick'); } await sleep(100); }
  $('bigcdN').textContent = 'GO'; sfx('go'); await sleep(800); $('bigcd').classList.remove('on'); $('bigcdN').textContent = '';
}
async function endClass() {   // stops the activity for students; the teacher keeps every result on screen
  if (!confirm('End the activity for all teams? You will still see every result, photo and worksheet here. A new class only starts when you press "New class".')) return;
  await DB.update(P('meta'), { state: 'ended', endedAt: DB.now() }); toast('Class ended. All results stay here until you press New class.', true);
}
async function newClassFromMc() {
  if (!confirm('Start a new class? This class closes for good and its team photos are deleted. (Print or save the worksheet answers first if you need them.)')) return;
  await newClass();
}

// ---------------- one team ----------------
function teamPanel(fid) {
  const tid = FILES_[fid], f = FILE(fid); if (!tid) return;
  const t = TEAMS[tid] || {};
  $('tmBd').innerHTML = `<div class="eyebrow">${f.code} · ${f.title}</div><div style="display:flex;gap:14px;align-items:center;margin:12px 0"><div style="width:150px">${photoOf(tid)}</div><div style="font-size:17px;line-height:1.5">${(t.names || []).map(esc).join('<br>')}</div></div>
    <div class="foot" style="justify-content:flex-start"><button class="btn ghost sm" onclick="release('${fid}')">Free this file</button><button class="btn ghost sm" onclick="removeTeam('${tid}')">${ic('trash')} Remove team</button><button class="btn sm" onclick="$('tmodal').classList.remove('on')">Close</button></div>`;
  $('tmodal').classList.add('on');
}
async function release(fid) { const tid = FILES_[fid]; await DB.remove(P('files/' + fid)); if (tid) await DB.update(P('teams/' + tid), { file: null }); $('tmodal').classList.remove('on'); }
async function removeTeam(tid) { if (!confirm('Remove this team? Their iPad goes back to the start.')) return; const t = TEAMS[tid] || {}; if (t.file) await DB.remove(P('files/' + t.file)); await DB.remove(P('photos/' + tid)); await DB.remove(P('teams/' + tid)); $('tmodal').classList.remove('on'); }

// ---------------- worksheet answers ----------------
function renderWs() {
  const tids = Object.keys(TEAMS).filter(tid => ANS[tid]);
  $('ws').innerHTML = tids.length ? tids.map(tid => {
    const t = TEAMS[tid], f = FILE(t.file) || {}, rows = Object.values(ANS[tid]).sort((a, b) => a.at - b.at);
    return `<div class="ws"><h3>${photoOf(tid)}<span>${esc(f.code || '')} · ${esc(f.title || '')}</span></h3><div class="meta">Rangers: ${esc((t.names || []).join(', '))} · Class ${CODE} · ${new Date().toLocaleDateString('en-GB')}</div>
      <table><tr><th style="width:14%">Part</th><th style="width:36%">Question</th><th>Team answer</th><th style="width:9%">Mark</th></tr>
      ${rows.map(r => `<tr><td>${esc(r.stage)}</td><td>${esc(r.q)}</td><td>${esc(r.pick || '')}${r.reason ? '<br><i>Why: ' + esc(r.reason) + '</i>' : ''}${r.plan ? '<br><small>Plan: ' + esc(r.plan) + '</small>' : ''}${r.ok === false && r.correct ? '<br><small>Correct: ' + esc(r.correct) + '</small>' : ''}</td><td class="${r.ok === true ? 'ok' : r.ok === false ? 'no' : ''}">${r.ok === true ? '✓' : r.ok === false ? '✗' : ''}</td></tr>`).join('')}</table></div>`;
  }).join('') : '<div class="empty">Answers appear here as the teams work.</div>';
}

// online: answer keys are not on the website (students could open them)
document.addEventListener('DOMContentLoaded', () => { if (window.DB && DB.mode === 'online') { document.querySelectorAll('a[href*="Answer-Key"], a[href*="ANSWER-KEY"]').forEach(a => a.remove()); const n = document.getElementById('keyNote'); if (n) n.style.display = ''; } });
if (document.readyState !== 'loading' && window.DB && DB.mode === 'online') { document.querySelectorAll('a[href*="Answer-Key"], a[href*="ANSWER-KEY"]').forEach(a => a.remove()); const n = document.getElementById('keyNote'); if (n) n.style.display = ''; }

// copy buttons: link, code, or a ready-to-send message with both (works on github.io https and localhost)
async function copyJoin(what, btn) {
  const host = $('joinUrl').textContent.trim(), url = (/^(localhost|\d)/.test(host) ? 'http://' : 'https://') + host, code = $('joinCode').textContent.trim();
  const text = what === 'url' ? url : what === 'code' ? code : `Ranger Files: open ${url} and type the class code ${code}`;
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
    const t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { ok = document.execCommand('copy'); } catch (e2) {} t.remove(); }
  const old = btn.textContent; btn.textContent = ok ? 'Copied ✓' : 'Select & copy'; btn.classList.toggle('done', ok); setTimeout(() => { btn.textContent = old; btn.classList.remove('done'); }, 1800);
  toast(ok ? 'Copied: ' + text : 'Could not copy automatically', ok);
}
