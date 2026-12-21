/* Entry point: page controls, demo mode, and start-up. */
import { S, loadData } from './state.js?v=1221193345';
import { esc, build, whenSeen, hold, trackChanges, slug, seatFromHash, findPlace, suggest, P, pollClock } from './util.js?v=1221193345';
import { drawMap } from './map.js?v=1221193345';
import { drawScore, drawKey, drawRaces, drawFeed, drawPanel, drawTable, drawHistory, resetPanel } from './render.js?v=1221193345';
import { loadSheet, loadJson, sheetLink } from './sheet.js?v=1221193345';
import { pauseOffscreen } from './perf.js?v=1221193345';
import { drawStats } from './stats.js?v=1221193345';
pauseOffscreen();

// The results desk box and the demo button only show with ?admin in the address (e.g. https://767decides.com/?admin).
const ADMIN = new URLSearchParams(location.search).has('admin');
if (ADMIN) document.getElementById('update').hidden = false;

function drawNotice() {
  const n = document.getElementById('notice'), sf = document.getElementById('sfoot'), fn = document.getElementById('fnote');
  n.hidden = false;
  if (S.MODE === 'demo') {
    n.innerHTML = '<span><b>Demo numbers, not real results.</b> These made-up counts only show how the page will look on election night.</span><button class="ghost" id="mode">Back to real candidates</button>';
    sf.textContent = 'Showing demo numbers, not real results.';
    fn.textContent = 'The vote counts currently shown are demo numbers for previewing the design, not results.';
  } else if (S.MODE === 'live') {
    // Jo (16 Dec): no "refreshes itself" notice; the box shows only if the results can't be reached
    n.hidden = !S.sheetErr;
    n.innerHTML = S.sheetErr ? `<span><b>Could not reach the results sheet</b> at ${esc(S.sheetErr)}. Showing the last numbers received. Trying again shortly.</span>` : '';
    sf.textContent = 'Unofficial results, refreshed automatically.';
    fn.textContent = 'Results are unofficial and are updated as each constituency reports. Official results are published by the Electoral Office.';
  } else {
    n.innerHTML = `<span><b>No results yet.</b> Candidates are the official Electoral Office nominations for ${S.electionDay}.</span>${ADMIN ? '<button class="ghost" id="mode">Preview with demo numbers</button>' : ''}`;
    sf.textContent = 'No votes have been counted yet. 2019 and 2022 results are real.';
    fn.textContent = 'No votes have been counted yet.';
  }
  const b = document.getElementById('mode');
  drawClock();
  if (b) b.addEventListener('click', () => { S.MODE = S.MODE === 'demo' ? 'start' : 'demo'; S.DATA = build(S.MODE === 'demo' ? S.demo : {}); S.UPDATED = S.MODE === 'demo' ? 'Demo, 9:40 PM' : 'Awaiting results'; ta.value = dump(); all(); });
}

export function pick(id) { S.sel = id; drawMap(); drawPanel(); drawTable(); }
// Select a seat and glide down to its head-to-head panel, clear of the sticky top bar.
// Smooth-scroll an element to just below the sticky top bar.
function stickyTop() {
  let top = 0;
  for (const q of ['.mast', 'aside']) { const b = document.querySelector(q); if (b && getComputedStyle(b).position === 'sticky') { const r = b.getBoundingClientRect(); if (r.width > innerWidth / 2) top = Math.max(top, (parseFloat(getComputedStyle(b).top) || 0) + r.height); } }
  return top;
}
function glide(el, done) {
  if (!el || !el.getBoundingClientRect) return done && done();
  const y = el.getBoundingClientRect().top + scrollY - stickyTop() - 12;
  roll(Math.min(Math.max(0, y), document.documentElement.scrollHeight - innerHeight), done);
}
// Our own eased scroll, so it rolls the same way in every browser and inside embeds (the browser's smooth scroll is often skipped).
// Takes 0.6 to 0.9 s depending on distance; a wheel, touch or key press by the reader stops it.
let rolling = 0, rollEnd = null;
function roll(to, done) {
  cancelAnimationFrame(rolling); if (rollEnd) rollEnd();
  const root = document.documentElement, from = scrollY, dist = to - from;
  if (Math.abs(dist) < 2) { root.style.scrollBehavior = 'auto'; scrollTo(0, to); root.style.scrollBehavior = ''; if (done) done(); return; }
  const dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 350 : Math.min(900, 600 + Math.abs(dist) / 6), t0 = performance.now();
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  let ended = false;
  const stop = () => { if (ended) return; ended = true; cancelAnimationFrame(rolling); root.style.scrollBehavior = ''; off(); hold.release(); if (done) done(); };
  const off = () => ['wheel', 'touchstart', 'keydown'].forEach(e => removeEventListener(e, stop));
  ['wheel', 'touchstart', 'keydown'].forEach(e => addEventListener(e, stop, {passive: true}));
  root.style.scrollBehavior = 'auto';
  hold.on = true;
  const step = now => {
    const t = Math.min(1, (now - t0) / dur);
    scrollTo(0, from + dist * ease(t));
    if (t < 1) rolling = requestAnimationFrame(step); else stop();
  };
  rollEnd = stop;
  rolling = requestAnimationFrame(step);
}
/* The seat result opens as a pop-up over the page. Back to map, the dimmed backdrop or Esc closes it. */
const seatBox = document.getElementById('seat');
let lastFocus = null;
export function openSeat() {
  if (seatBox.classList.contains('pop')) return;
  lastFocus = document.activeElement;
  seatBox.hidden = false; seatBox.classList.add('pop'); document.documentElement.classList.add('modal');
  seatBox.scrollTop = 0;
  requestAnimationFrame(() => document.getElementById('panel').focus({preventScroll: true}));
}
function closeSeat() {
  if (typeof scue !== 'undefined' && scue) scue.hidden = true;
  if (!seatBox.classList.contains('pop')) return false;
  seatBox.classList.add('out');
  setTimeout(() => { seatBox.classList.remove('pop', 'out'); seatBox.hidden = true; document.documentElement.classList.remove('modal'); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 220);
  if (lastFocus && lastFocus.focus) lastFocus.focus({preventScroll: true});
  return true;
}
seatBox.addEventListener('click', e => { if (e.target === seatBox) backToMap(); });
addEventListener('keydown', e => { if (e.key === 'Escape' && seatBox.classList.contains('pop')) backToMap(); });
export function show(id) {
  if (!seatBox.classList.contains('pop')) resetPanel(); // numbers count up every time the pop-up opens
  pick(id); openSeat();
  seatCue();
  const c = S.DATA.find(x => x.id === id); if (c) history.replaceState(null, '', '#' + slug(c.name)); // the address now links to this seat
}

/* Polling day countdown: shown above the results until the first votes come in. */
let clockPhase = '';
function drawClock() {
  const box = document.getElementById('clock'), k = pollClock(), any = S.DATA.some(c => c.status !== 'waiting' && c.status !== 'unopposed') || S.MODE === 'demo';
  if (!box) return;
  if (!k || any) { box.hidden = true; return; }
  box.hidden = false; box.className = 'clock ' + k.phase; box.innerHTML = k.html;
  if (clockPhase && clockPhase !== k.phase) drawScore(); // headline moves on when polls open and close
  clockPhase = k.phase;
}
setInterval(drawClock, 1000);
// Back to the map, with the seat just viewed briefly highlighted.
export function backToMap() {
  closeSeat();
  const mc = document.getElementById('map-card').getBoundingClientRect();
  if (mc.bottom < 80 || mc.top > innerHeight - 80) glide(document.getElementById('map-card')); // only roll if the map is off screen
  history.replaceState(null, '', location.pathname + location.search);
  const cell = document.querySelectorAll(`#map .c[data-id="${S.sel}"]`);
  cell.forEach(g => { g.classList.remove('flash'); void g.getBoundingClientRect(); g.classList.add('flash'); setTimeout(() => g.classList.remove('flash'), 2200); });
}
document.getElementById('panel').addEventListener('click', async e => {
  if (e.target.closest('[data-back]')) return backToMap();
  if (e.target.closest('[data-v26]')) { document.querySelector('#views button[data-v=winner]').click(); drawPanel(); return; }
  const cp = e.target.closest('[data-copy]'); if (!cp) return;
  const url = cp.dataset.copy, label = cp.querySelector('span');
  try { await navigator.clipboard.writeText(url); label.textContent = 'Link copied'; }
  catch { prompt('Copy this link:', url); return; }
  cp.classList.add('done'); setTimeout(() => { label.textContent = 'Copy link'; cp.classList.remove('done'); }, 2000);
});
export function all() {
  trackChanges(S.DATA, S.MODE, (S.sheetLoads || 0) > 1); // the first Sheet read only sets the starting point
  drawNotice(); drawScore(); drawKey(); drawMap(); drawPanel(); drawTable(); drawRaces(); drawFeed(); drawHistory(); drawStats(); }

document.getElementById('statsbody')?.addEventListener('click', e => { const a = e.target.closest('a[data-id]'); if (!a) return; e.preventDefault(); show(a.dataset.id); });
document.getElementById('govb')?.addEventListener('click', e => { if (e.target.closest('.gstat')) { e.preventDefault(); glide(document.getElementById('stats')); return; } if (!e.target.closest('.gmap')) return; const w = document.querySelector('#views button[data-v=winner]'); if (w && w.getAttribute('aria-pressed') !== 'true') w.click(); glide(document.getElementById('map-card')); });
document.getElementById('oldmap')?.addEventListener('click', e => { if (e.target.closest('button')) document.querySelector('#views button[data-v=winner]').click(); });
document.getElementById('views').addEventListener('click', e => {
  const b = e.target.closest('button[data-v]'); if (!b) return;
  S.VIEW = b.dataset.v;
  document.querySelectorAll('#views button').forEach(x => x.setAttribute('aria-pressed', x === b));
  drawKey(); drawMap(); vdesc();
});
// One plain sentence under the tabs saying what the chosen map shows (Jo)
const VDESC = {
  stations: 'Polling stations: one dot per village, in the colour of the candidate who won its stations. Bigger dots mean more votes. Tap or hover a dot for its numbers. Positions are approximate.',
  winner: '2026 final results: each seat in the colour of the party that won it. Click a seat to see the candidates and their votes.',
  flips: 'Flips: seats that changed hands since 2019 are coloured by the party that took them. Grey seats stayed with the same party.',
  margin: 'Margin: how far ahead the leader is. The deeper the colour, the bigger the lead; pale seats are close.',
  swing: 'Swing: how much each seat moved since 2019. Coloured by the party that gained ground, comparing only DLP and UWP votes. Deeper colour means a bigger move.',
  turnout: 'Turnout: the share of registered voters who cast a ballot. The stronger the colour, the higher the turnout.',
};
function vdesc() {
  const el = document.getElementById('vdesc'); if (!el) return;
  const y = /^y(\d{4})$/.exec(S.VIEW);
  el.textContent = y ? `Who won in ${y[1]}: each seat in the colour of the party that won it that year. Click a seat to see the candidates and their votes.` : (VDESC[S.VIEW] || '');
}
vdesc();
for (const box of ['races', 'feed', 'byes']) document.getElementById(box)?.addEventListener('click', e => {
  const b = e.target.closest('[data-id]'); if (!b) return;
  show(b.dataset.id);
});
const tb = document.querySelector('#tbl tbody');
tb.addEventListener('click', e => { const tr = e.target.closest('tr[data-id]'); if (tr) show(tr.dataset.id); });
tb.addEventListener('keydown', e => { const tr = e.target.closest('tr[data-id]'); if (tr && e.key === 'Enter') show(tr.dataset.id); });
document.getElementById('q').addEventListener('input', drawTable);
document.getElementById('f').addEventListener('change', drawTable);

export const ta = document.getElementById('json'), msg = document.getElementById('msg');
export const dump = () => '[\n' + S.DATA.map(c => '  ' + JSON.stringify(c)).join(',\n') + '\n]';
document.getElementById('apply').addEventListener('click', () => {
  try {
    const d = JSON.parse(ta.value);
    if (!Array.isArray(d)) throw new Error('The data must be a list in square brackets.');
    for (const c of d) if (!c.id || !c.name || typeof c.votes !== 'object') throw new Error('Each constituency needs id, name and votes.');
    S.DATA = d; all(); msg.textContent = 'Applied. The page now shows your numbers.';
  } catch (e) { msg.textContent = 'Could not read that: ' + e.message; }
});
document.getElementById('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(ta.value); msg.textContent = 'Copied.'; }
  catch { ta.select(); msg.textContent = 'Select all and copy the text above.'; }
});
document.getElementById('reset').addEventListener('click', () => { S.DATA = build(S.MODE === 'demo' ? S.demo : {}); ta.value = dump(); all(); msg.textContent = 'Reset.'; });

/* Side/top nav: the tab for the section you are reading is underlined.
   A clicked tab lights up at once and stays lit while the page rolls to it. */
const links = [...document.querySelectorAll('#nav a')], navEl = document.getElementById('nav');
const secs = links.map(l => document.querySelector(l.getAttribute('href')));
let navLock = 0;
function setOn(a) {
  if (!a || a.classList.contains('on')) return;
  links.forEach(l => l.classList.toggle('on', l === a));
  if (navEl.scrollWidth > navEl.clientWidth + 4) { // phone swipe bar: keep the lit tab in view
    const left = a.offsetLeft - (navEl.clientWidth - a.offsetWidth) / 2;
    navEl.scrollTo({left: Math.max(0, left), behavior: 'smooth'});
  }
}
function spy() {
  if (navLock) return;
  const line = stickyTop() + 80; // a section is 'current' once its top passes just under the sticky bar
  let i = 0;
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) i = secs.length - 1; // at the very bottom
  else if (scrollY > 10) {
    // the section that most recently passed the line; side-by-side sections (same top) keep whichever tab is lit
    const tops = secs.map(t => t ? t.getBoundingClientRect().top : Infinity);
    const best = Math.max(...tops.filter(v => v <= line));
    const tied = tops.map((v, n) => Math.abs(v - best) < 4 ? n : -1).filter(n => n >= 0);
    const cur = links.findIndex(l => l.classList.contains('on'));
    i = tied.length ? (tied.includes(cur) ? cur : tied[0]) : 0;
  }
  setOn(links[i]);
}
let spyQueued = false;
addEventListener('scroll', () => { if (!spyQueued) { spyQueued = true; requestAnimationFrame(() => { spyQueued = false; spy(); }); } }, {passive: true});
addEventListener('resize', spy);
links.forEach((l, n) => l.addEventListener('click', e => {
  const t = secs[n]; if (!t) return;
  e.preventDefault();
  setOn(l); navLock = 1;
  history.replaceState(null, '', l.getAttribute('href'));
  glide(t, () => setTimeout(() => { navLock = 0; }, 150));
}));
spy();
/* Search by constituency or village: "Massacre" finds Mahaut. The side bar has one box; phones get one above the seat panel. */
for (const [inp, out, jump] of [['side-q', 'find-hit', false], ['m-q', 'm-hit', true]]) {
  const hint = document.getElementById(out);
  document.getElementById(inp).addEventListener('input', e => {
    const list = suggest(e.target.value), hit = list[0];
    if (!jump) { document.getElementById('q').value = hit ? hit.c.name : e.target.value; drawTable(); }
    if (hit) pick(hit.c.id);
    hint.hidden = !e.target.value.trim();
    // Jo: suggestions as you type, from seat names, codes, villages and candidates, close spellings included
    hint.innerHTML = list.length ? `<div class="sugl" role="listbox">${list.map((x, i) => `<button type="button" role="option" data-id="${esc(x.c.id)}"${i ? '' : ' class="top"'}>${x.kind === 'seat' ? `<b>${esc(x.c.name)}</b><span>Constituency · ${esc(x.c.id)}</span>` : x.kind === 'village' ? `<b>${esc(x.text)}</b><span>Village in ${esc(x.c.name)}</span>` : `<b>${esc(x.text)}</b><span>${esc(P(x.party).short)} candidate · ${esc(x.c.name)}</span>`}</button>`).join('')}</div>` : 'No village, constituency or candidate found. Try another spelling.';
  });
  hint.addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) show(b.dataset.id); });
}
document.getElementById('side-q').addEventListener('keydown', e => { if (e.key === 'Enter') show(S.sel); });

/* A candidate photo that isn't there yet just leaves the initials showing */
document.addEventListener('error', e => { if (e.target.classList && e.target.classList.contains('cphoto')) e.target.remove(); }, true);

/* ---------- start ---------- */
try {
  await loadData();
} catch (e) {
  document.getElementById('hed').textContent = 'The results data could not be loaded';
  document.getElementById('dek').textContent = location.protocol === 'file:' ? 'This page has to be opened from a web server, not by double-clicking the file. See README.md.' : 'Please refresh the page.';
  throw e;
}
S.DATA = build({});
ta.value = dump();
if (sheetLink()) {
  S.MODE = 'live'; S.UPDATED = 'Connecting to results…';
  all(); loadSheet();
  setInterval(loadSheet, Math.max(15, +window.REFRESH_SECONDS || 45) * 1000);
} else {
  // No Sheet link: read data/results.json, which the results desk updates through GitHub.
  all(); loadJson();
  setInterval(loadJson, Math.max(15, +window.REFRESH_SECONDS || 45) * 1000);
}

/* A link to one seat (e.g. …github.io/#portsmouth) opens that seat's result. */
function openFromHash(first) {
  const b = seatFromHash(); if (!b) return;
  if (first) setTimeout(() => show(b.id), 300); else show(b.id);
}
openFromHash(true);
addEventListener('hashchange', () => openFromHash(false));

/* Tick and ballot-symbol draw-ins start when they reach the screen, wherever they were drawn (panel, hover card, lists). */
const armDraw = n => { if (n.nodeType !== 1) return; [...(n.matches('.sym, svg.wtick') ? [n] : []), ...n.querySelectorAll('.sym, svg.wtick')].forEach(el => whenSeen(el, () => el.classList.add('go'))); };
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(armDraw))).observe(document.body, {childList: true, subtree: true});
armDraw(document.body);

// "By-elections" in the Who won in row opens them in a pop-up (Jo)
const bdlg = document.getElementById('byedlg');
document.getElementById('byebtn')?.addEventListener('click', () => {
  if (!bdlg) return;
  document.getElementById('byes2').innerHTML = document.getElementById('byes')?.innerHTML || '';
  bdlg.showModal(); document.documentElement.classList.add('modal');
});
bdlg?.addEventListener('close', () => document.documentElement.classList.remove('modal'));
bdlg?.addEventListener('click', e => {
  if (e.target === bdlg || e.target.closest('.bdx,.bdclose')) { bdlg.close(); return; }
  const b = e.target.closest('[data-id]'); if (b) { bdlg.close(); show(b.dataset.id); }
});

/* Self-update (Jo saw old files after fixes): every minute, check data/version.json. When a newer
   version of the site is out, reload, unless a pop-up is open, then wait until it closes. */
const MYV = new URL(import.meta.url).searchParams.get('v');
async function checkVersion() {
  try {
    const r = await fetch('data/version.json?t=' + Date.now(), {cache: 'no-store'}); if (!r.ok) return;
    const {v} = await r.json();
    if (MYV && v && v !== MYV && !document.documentElement.classList.contains('modal')) location.reload();
  } catch (e) { /* offline: try again next time */ }
}
setInterval(checkVersion, 60000);

/* Seat pop-up (Jo): a pill at the bottom that says there is more below (polling stations, past results) until you scroll to it */
let scue;
function seatCue() {
  if (!scue) {
    scue = document.createElement('button'); scue.type = 'button'; scue.className = 'stmore scue'; document.body.appendChild(scue);
    scue.addEventListener('click', () => { const t = seatBox.querySelector('.pst') || seatBox.querySelector('.pfoot'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
    seatBox.addEventListener('scroll', upd, { passive: true });
  }
  setTimeout(upd, 450);
  function upd() {
    const open = seatBox.classList.contains('pop'), st = seatBox.querySelector('.pst');
    const t = st || seatBox.querySelector('.pfoot');
    const below = t && t.getBoundingClientRect().top > innerHeight - 60;
    scue.hidden = !(open && below);
    if (!scue.hidden) scue.innerHTML = `Scroll down for ${st ? 'results by polling station' : 'more'} <span aria-hidden="true">↓</span>`;
  }
  scue.upd = upd;
}
