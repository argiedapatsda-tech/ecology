// RANGER FILES — shared helpers: icons, sound effects (no sound files needed), small UI effects.
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ic = n => `<svg class="i"><use href="#i-${n}"/></svg>`;
const fmt = n => Math.round(n).toLocaleString();
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }
function go(id) { document.querySelectorAll('.screen').forEach(s => s.classList.remove('on')); $(id).classList.add('on'); }
function toggleFS() { const d = document, el = d.documentElement; if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) f.call(el); } setTimeout(() => window.dispatchEvent(new Event('resize')), 400); }
const ELE_SVG = '<svg viewBox="0 0 40 30"><path d="M6 25V15c0-6 5-10 12-10h6c6 0 10 4 11 9l1 4c.4 2-1 3-2 2l-1-2v8h-4v-5h-1v5h-4v-5h-8v5H12v-5h-2v5z"/></svg>';
const BADGE = initials => `<div class="badge">${esc(initials)}</div>`;
const initialsOf = names => (names || []).filter(Boolean).map(n => n.trim()[0] || '').join('').toUpperCase().slice(0, 3) || 'RF';

document.addEventListener('DOMContentLoaded', () => {
  document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute"><defs>
<symbol id="i-full" viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></symbol>
<symbol id="i-sound" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></symbol>
<symbol id="i-mute" viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="m17 9 5 6M22 9l-5 6"/></symbol>
<symbol id="i-crown" viewBox="0 0 24 24"><path d="M3 18h18M4 15 3 7l5 4 4-6 4 6 5-4-1 8z"/></symbol>
<symbol id="i-chart" viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="m7 15 4-5 3 3 6-7"/></symbol>
<symbol id="i-eye" viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></symbol>
<symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/></symbol>
<symbol id="i-mic" viewBox="0 0 24 24"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></symbol>
<symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></symbol>
<symbol id="i-x" viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></symbol>
<symbol id="i-star" viewBox="0 0 24 24"><path d="m12 3 2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.8 6.6 19.7l1.1-6.1L3.2 9.4l6.1-.8z" fill="currentColor" stroke="none"/></symbol>
<symbol id="i-play" viewBox="0 0 24 24"><path d="M7 4v16l13-8z" fill="currentColor"/></symbol>
<symbol id="i-ff" viewBox="0 0 24 24"><path d="M3 5v14l9-7zM12 5v14l9-7z" fill="currentColor"/></symbol>
<symbol id="i-back" viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></symbol>
<symbol id="i-alert" viewBox="0 0 24 24"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/></symbol>
<symbol id="i-target" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></symbol>
<symbol id="i-wolf" viewBox="0 0 24 24"><circle cx="6" cy="9" r="2"/><circle cx="10" cy="5.5" r="2"/><circle cx="14" cy="5.5" r="2"/><circle cx="18" cy="9" r="2"/><path d="M12 11c-3 0-6 4.5-6 7 0 1.6 1.4 2.5 3 2 1.3-.4 2-.8 3-.8s1.7.4 3 .8c1.6.5 3-.4 3-2 0-2.5-3-7-6-7z"/></symbol>
<symbol id="i-fence" viewBox="0 0 24 24"><path d="M5 21V6l2-3 2 3v15M15 21V6l2-3 2 3v15M3 10h18M3 16h18"/></symbol>
<symbol id="i-ship" viewBox="0 0 24 24"><path d="M3 15h18l-3 5H6z"/><path d="M6 15V9h12v6M12 9V4M9 6h6"/></symbol>
<symbol id="i-duck" viewBox="0 0 24 24"><path d="M8 7a3 3 0 1 1 5.2 2L14 11c3 0 7-1 7-1 0 5-3.5 9-9 9-4 0-7-2.5-7-6 0-1.5.8-2.5 2-3"/><path d="M8 7H4.5L6 8.5"/></symbol>
<symbol id="i-hand" viewBox="0 0 24 24"><path d="M18 11V6a2 2 0 0 0-4 0M14 10V4a2 2 0 0 0-4 0v2M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15"/></symbol>
<symbol id="i-spray" viewBox="0 0 24 24"><rect x="5" y="10" width="9" height="11" rx="2"/><path d="M8 10V7h3v3M11 7h3l2-2M18 4h.01M20 7h.01M18 9h.01M21 3h.01"/></symbol>
<symbol id="i-drop" viewBox="0 0 24 24"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/></symbol>
<symbol id="i-bridge" viewBox="0 0 24 24"><path d="M2 18h20M4 18v-6M20 18v-6M2 12h20"/><path d="M4 12c2-4 14-4 16 0"/><path d="M9 12v-2M15 12v-2"/></symbol>
<symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/></symbol>
<symbol id="i-camera" viewBox="0 0 24 24"><path d="M3 8h4l2-3h6l2 3h4v12H3z"/><circle cx="12" cy="13" r="4"/></symbol>
<symbol id="i-users" viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.5-4 3-6 6.5-6s6 2 6.5 6"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14c3 0 5 1.8 5.5 5"/></symbol>
<symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></symbol>
<symbol id="i-print" viewBox="0 0 24 24"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2"/><rect x="6" y="14" width="12" height="7"/></symbol>
<symbol id="i-trash" viewBox="0 0 24 24"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 14h10l1-14M9 7V4h6v3"/></symbol>
<symbol id="i-exit" viewBox="0 0 24 24"><path d="M14 4h6v16h-6M10 8l-4 4 4 4M6 12h10"/></symbol>
<symbol id="i-file" viewBox="0 0 24 24"><path d="M3 6h7l2 2h9v12H3z"/></symbol>
</defs></svg>`);
});

// ---------------- sound (WebAudio) ----------------
let AC = null, SOUND = true;
function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
function tone(f, d, type = 'sine', v = .15, when = 0, slide) { if (!SOUND) return; const a = ac(); if (!a) return; const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(a.destination); o.start(t); o.stop(t + d + .05); }
function sfx(k) {
  if (!SOUND) return;
  if (k === 'click') tone(660, .06, 'triangle', .08);
  if (k === 'type') tone(1400 + Math.random() * 300, .015, 'square', .015);
  if (k === 'tick') tone(1000, .05, 'square', .05);
  if (k === 'alarm') { for (let i = 0; i < 3; i++) { tone(880, .22, 'sawtooth', .07, i * .5); tone(660, .22, 'sawtooth', .07, i * .5 + .25); } }
  if (k === 'hit') { tone(140, .5, 'sawtooth', .18, 0, 50); tone(90, .6, 'sine', .25, 0, 40); }
  if (k === 'beat') { tone(60, .12, 'sine', .35); tone(55, .14, 'sine', .28, .18); }
  if (k === 'good') { [523, 659, 784].forEach((f, i) => tone(f, .18, 'triangle', .1, i * .09)); }
  if (k === 'bad') { tone(330, .25, 'triangle', .12); tone(247, .4, 'triangle', .12, .2); }
  if (k === 'win') { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, .22, 'triangle', .12, i * .12)); }
  if (k === 'lose') { [392, 330, 262, 196].forEach((f, i) => tone(f, .35, 'sawtooth', .06, i * .22)); }
  if (k === 'stamp') { tone(80, .25, 'square', .25, 0, 40); }
  if (k === 'step') tone(240, .04, 'sine', .05);
  if (k === 'shutter') { tone(2400, .03, 'square', .08); tone(600, .08, 'triangle', .08, .04); }
  if (k === 'join') { [392, 523, 659].forEach((f, i) => tone(f, .14, 'triangle', .09, i * .07)); }
  if (k === 'go') { tone(1046, .6, 'triangle', .14); tone(523, .6, 'triangle', .1); }
}
function toggleSound() { SOUND = !SOUND; $('sndBtn').innerHTML = ic(SOUND ? 'sound' : 'mute'); if (SOUND) { ac(); sfx('click'); } }
document.addEventListener('pointerdown', () => ac(), { once: true });
function toast(t, good, ms = 2600) { const x = $('toast'); x.innerHTML = t; x.className = good ? 'good on' : 'on'; clearTimeout(x._t); x._t = setTimeout(() => x.className = good ? 'good' : '', ms); }
function stamp(t, col) { const s = $('stamp'); s.textContent = t; s.style.color = col; s.style.borderColor = col; s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); sfx('stamp'); }
