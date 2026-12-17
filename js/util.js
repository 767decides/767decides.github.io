/* Small helpers: formatting, party lookups, and per-seat result maths. */
import { S } from './state.js?v=1217021103';

export const SEATS = 21, MAJ = 11, BASE = "2019";
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
export const fmt = n => Number(n || 0).toLocaleString('en-US');
/* A candidate can wear their own colours instead of the party's: constituencies.json "skin": {"IND": "madras"}.
   color = solid colour for text and small marks; bg = what bars and photo rings are painted with. */
export const MADRAS = 'repeating-linear-gradient(90deg,rgba(0,122,61,.8) 0 4px,transparent 4px 11px,rgba(200,16,46,.75) 11px 15px,transparent 15px 22px),repeating-linear-gradient(0deg,#f2b705 0 7px,#e8641b 7px 11px,#c8102e 11px 15px,#f2b705 15px 22px)';
const SKINS = {madras: {color: 'var(--madras)', light: 'var(--madras-l)', bg: MADRAS, lead: `linear-gradient(rgba(255,255,255,.5),rgba(255,255,255,.5)),${MADRAS}`, pat: 'madras'}};
export const P = (k, c) => {
  const p = S.parties[k] || {name: k, short: k, color: '#888', light: '#ccc'};
  const s = c && c.skin && SKINS[c.skin[k]];
  return s ? {...p, ...s} : {...p, bg: p.color};
};
export const WORDS = ['no','one','two','three','four','five','six','seven','eight','nine','ten'];
export const wd = n => WORDS[n] ?? String(n);
export const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
export const build = over => S.seats.map(b => ({status: 'waiting', ...JSON.parse(JSON.stringify(b)), votes: {}, ...JSON.parse(JSON.stringify(over[b.id] || {}))}));
export const done = c => c.status === 'declared' || c.status === 'unopposed';
export const COUNTING = ['counting', 'projected', 'likely', 'close'];
export const isCount = c => COUNTING.includes(c.status);
export const stat = c => c.status === 'unopposed' ? 'Elected unopposed' : c.status === 'declared' ? (c.called ? `Called ${tm(c.called)}` : 'Declared') : isCount(c) ? (+c.rep > 0 ? `${+c.rep}% counted` : "Counting") : 'Waiting for results';
/* Automatic projection while counting. Neutral, published rules (see README):
   Projected  - the leader's margin is bigger than every vote still to count could close:
                 registered voters minus votes counted (when registered voters are known), or
                 the votes still expected from the ballot boxes not yet in (needs at least 20% of boxes); or
              - at least 75% of boxes counted and the leader is 10 or more points ahead.
   Likely     - at least 25% of boxes counted and the leader is 5 or more points ahead.
   A status typed in the Sheet always wins: projected, likely, or "too close" (never auto-projects). */
export const RULES = {autoProject: false, minBoxes: 20, bigBoxes: 75, bigLead: 10, likelyBoxes: 25, likelyLead: 5};
export const tm = t => { if (!t) return ''; const [h, m] = String(t).split(':').map(Number); return `${(h % 12) || 12}:${String(m || 0).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
export const stripe = (k, c) => P(k, c).lead || `repeating-linear-gradient(45deg,${P(k, c).color} 0 3px,${P(k, c).light} 3px 7px)`;
export const CHECK = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" class="wtick" role="img" aria-label="Winner"><circle cx="12" cy="12" r="11" fill="currentColor"/><path d="m7 12.5 3.5 3.5 7-8"/></svg>';
export const top19 = c => { const e = Object.entries(c.p19 || {}).sort((a, b) => b[1] - a[1]); return e.length && e[0][1] > 0 ? e[0][0] : null; };
/* 2022: share of the seat's vote for party k, or a note. UWP boycotted 2022; six seats were unopposed. */
export const sh22 = (c, k) => { const p = c.p22; if (!p) return null; const t = Object.values(p).reduce((a, b) => a + b, 0); return t && p[k] ? p[k] / t * 100 : null; };
// A candidate's own record (constituencies.json "record") wins over the party-level line.
export const rec = (c, k, y) => (c && c.record && c.record[k] && c.record[k][y]) || '';
export const y22 = (c, k) => rec(c, k, 'y22') || (k === 'UWP' && !(c.p22 && c.p22.UWP) ? 'Boycotted 2022 election' : k === 'IND' ? 'Did not stand in 2022' : c.u22 ? (c.w22 === k ? 'Won unopposed in 2022' : 'No contest in 2022') : sh22(c, k) != null ? `${sh22(c, k).toFixed(1)}% in 2022` : 'Did not stand in 2022');
export const res22 = c => { if (c.u22) return `${P(c.w22).short} unopposed`; const e = Object.entries(c.p22 || {}).sort((a, b) => b[1] - a[1]); return e.length ? `${P(e[0][0]).short} won by ${fmt(e[0][1] - (e[1] ? e[1][1] : 0))} votes` : 'N/A'; };
export const tint = (hex, t) => { const n = parseInt(String(hex).slice(1), 16); const ch = s => Math.round(((n >> s) & 255) + (255 - ((n >> s) & 255)) * t); return `rgb(${ch(16)},${ch(8)},${ch(0)})`; };
export const surname = n => String(n || '').replace(/[“"][^”"]*[”"]|\(.*?\)/g, ' ').trim().split(/\s+/).pop().toLowerCase();
export const PROJ = '<span class="projb">Projected</span>';
export const LIKELY = '<span class="projb lk">Likely</span>';
export const CLOSE = '<span class="projb cl">Too close to call</span>';
export const callBadge = (r, k) => r.lead !== k ? '' : r.proj ? ' ' + PROJ : r.likely ? ' ' + LIKELY : '';
export function chg(c, r) {
  const prev = top19(c);
  if (!r.lead || !prev) return {k: '', t: ''};
  const a = esc(P(r.lead).short), b = esc(P(prev).short);
  if (r.lead === prev) return {k: 'hold', t: r.won ? `${a} hold` : `${a} leads, would hold`};
  return {k: 'gain', t: r.won ? `${a} gain from ${b}` : `${a} leads, would gain from ${b}`};
}
/* two-party swing between DLP and UWP since 2019, in points; k is the party it moved towards */
export function swing(c) {
  const p = c.p19 || {}, v = c.votes || {};
  const t0 = (p.DLP || 0) + (p.UWP || 0), t1 = (v.DLP || 0) + (v.UWP || 0);
  if (!t0 || !t1 || !(v.DLP > 0) || !(v.UWP > 0)) return null;
  const d = ((v.UWP || 0) / t1 - (p.UWP || 0) / t0) * 100;
  return {k: d >= 0 ? 'UWP' : 'DLP', v: d};
}
export function res(c) {
  const keys = [...new Set([...Object.keys(c.cand || {}), ...Object.keys(c.votes || {})])];
  const rows = keys.map(k => ({k, v: +(c.votes || {})[k] || 0})).sort((a, b) => b.v - a.v);
  const tot = rows.reduce((s, r) => s + r.v, 0);
  if (c.status === 'unopposed' && rows.length) return {rows, tot, lead: rows[0].k, margin: 0, mp: 100, won: rows[0].k, unopp: true};
  // A tie is not a lead (Jo): when the top two are level, nobody leads, holds or gains, and no call is made.
  const tie = rows.length > 1 && rows[0].v > 0 && rows[0].v === rows[1].v;
  const lead = rows[0] && rows[0].v > 0 && !tie ? rows[0].k : null;
  const margin = rows.length > 1 ? rows[0].v - rows[1].v : (rows[0]?.v || 0);
  const mp = tot ? margin / tot * 100 : 0, pcIn = Math.max(0, Math.min(100, +c.rep || 0));
  // Sanity check (Jo): the boxes-counted figure can't run far ahead of the votes. Expect at least 80% of the usual
  // turnout (average of the 2014 and 2019 totals); with fewer votes than that, treat the count as that far along.
  const past = [c.p19, c.p14].map(o => o ? Object.values(o).reduce((a, b) => a + (+b || 0), 0) : 0).filter(Boolean);
  const expect = past.length ? .8 * past.reduce((a, b) => a + b, 0) / past.length : 0;
  const pc = expect && c.status === 'counting' ? Math.min(pcIn, tot / expect * 100) : pcIn;
  let call = c.status === 'projected' ? 'projected' : c.status === 'likely' ? 'likely' : c.status === 'close' ? 'close' : '';
  let auto = false;
  if (c.status === 'counting' && lead && tot) {
    const left = [];
    if (+c.reg > 0) left.push(Math.max(0, +c.reg - tot));
    if (pc >= RULES.minBoxes && pc < 100) left.push(tot * (100 - pc) / pc);
    // Jo: no automatic projections. When the rule is met the seat shows Likely; Projected needs status "projected" (Jo's yes).
    if ((left.length && margin > Math.min(...left)) || (pc >= RULES.bigBoxes && mp >= RULES.bigLead)) call = RULES.autoProject ? 'projected' : 'likely';
    else if (pc >= RULES.likelyBoxes && mp >= RULES.likelyLead) call = 'likely';
    auto = !!call;
  }
  return {rows, tot, lead, margin, mp, won: c.status === 'declared' && lead, proj: call === 'projected' && lead, likely: call === 'likely' && lead, close: call === 'close' || tie, tie, auto};
}
export const hm = d => d.toLocaleTimeString('en-US', {hour: 'numeric', minute: '2-digit'});
export const norm = x => String(x || '').toLowerCase().replace(/[^a-z0-9]/g, '');
export const num = x => { const v = parseFloat(String(x || '').replace(/[^0-9.]/g, '')); return isNaN(v) ? 0 : v; };
export function hhmm(x) {
  const m = String(x || '').trim().match(/^(\d{1,2})[:.](\d{2})\s*([ap])?/i); if (!m) return '';
  let h = +m[1]; const ap = (m[3] || '').toLowerCase();
  if (ap === 'p' && h < 12) h += 12; if (ap === 'a' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${m[2]}`;
}

/* Candidate faces. A photo is looked for at img/candidates/<SEAT CODE>-<PARTY>.jpg (e.g. RCE-DLP.jpg),
   or at a link given in the Sheet's <PARTY>_photo column. Until a photo loads, initials in party colour show. */
export const initials = n => {
  const w = String(n || '').replace(/^(dr|hon)\.?\s+/i, '').replace(/[“"][^”"]*[”"]|\(.*?\)/g, ' ').split(/\s+/).filter(Boolean);
  return ((w[0] || '')[0] || '') + (w.length > 1 ? w[w.length - 1][0] : '');
};
export const photoOf = (c, k) => (c.photo && c.photo[k]) || `img/candidates/${c.id}-${k}.jpg?v=4`;
export const avatar = (c, k, cls = 'pav') => {
  const named = c.cand && c.cand[k];
  return `<span class="${cls}" style="background:${P(k, c).bg}">${esc(named ? initials(named).toUpperCase() : P(k).short)}${named ? `<img class="cphoto" src="${esc(photoOf(c, k))}" alt="" loading="lazy">` : ''}</span>`;
};

/* Ballot symbols. Set per party in parties.json ("sym") or per candidate in constituencies.json ("sym": {"IND": "house"}).
   The symbol draws itself once, then settles white inside a circle of the candidate's colours. No symbol set: no badge. */
export const SYMS = {
  shoe: 'M3 8v9h18v-1.5c0-1.5-1-2.5-2.5-2.8L14 11.8 11.5 8.5c-.5-.6-1.2-.6-1.7-.1-1.2 1.2-3.3 1.2-4.5 0C4.8 7.9 4 7.6 3 8zM3 15h18M10.6 10.6l1.6-.8M12 12.3l1.6-.7',
  saw: 'M3.5 7.5h4.5v7H3.5zM5.5 9.5h.5M8 8.5l12.5 3v3.5H8M9 15l1 1.6 1-1.6 1 1.6 1-1.6 1 1.6 1-1.6 1 1.6 1-1.6 1 1.6 1-1.6 1 1.6 1-1.6',
  bottle: 'M10.2 3h3.6v3.8c0 .7.3 1.3.8 1.8l.6.6c.5.5.8 1.2.8 1.9V20c0 .6-.4 1-1 1H8c-.6 0-1-.4-1-1v-8.9c0-.7.3-1.4.8-1.9l.6-.6c.5-.5.8-1.1.8-1.8zM7 13.5h10M7 17.5h10',
  house: 'M3.5 11.5 12 4l8.5 7.5M6 9.6V20h12V9.6M10 20v-5.5h4V20'
};
let symN = 0;
export const symOf = (c, k) => (c && c.sym && c.sym[k]) || (S.parties[k] && S.parties[k].sym) || '';
export const symBadge = (c, k) => {
  const s = symOf(c, k); if (!SYMS[s]) return '';
  const p = P(k, c), label = 'Ballot symbol: ' + s;
  if (p.pat === 'madras') { // Jo: a black circle with the symbol itself in madras plaid
    const id = 'md' + (++symN);
    return `<span class="sym mad" style="--sc:${p.color};--sbg:#111" role="img" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><defs><pattern id="${id}" width="6" height="6" patternUnits="userSpaceOnUse"><rect width="6" height="6" fill="#f2b705"/><rect y="2" width="6" height="1.2" fill="#e8641b"/><rect y="3.2" width="6" height="1.2" fill="#c8102e"/><rect width="1.2" height="6" fill="#00a34f" fill-opacity=".85"/><rect x="3" width="1.1" height="6" fill="#c8102e" fill-opacity=".8"/></pattern></defs><path pathLength="1" d="${SYMS[s]}" style="stroke:url(#${id})"/></svg></span>`;
  }
  const light = p.symColor; // a pale circle (yellow) gets a dark symbol
  return `<span class="sym${light ? ' dk' : ''}" style="--sc:${p.symColor || p.color};--sbg:${p.symColor || p.bg}" role="img" aria-label="${label}" title="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path pathLength="1" d="${SYMS[s]}"/></svg></span>`;
};

/* Count-up numbers. cu() marks a number; countUp() rolls every marked number in a block from where it was
   (or from 0 the first time) to its value, easing out over about a second. Formatting (commas, decimals) holds throughout. */
const nf = (v, d) => (+v).toLocaleString('en-US', {minimumFractionDigits: d, maximumFractionDigits: d});
export const cu = (v, d = 0, key = '') => `<span class="cu" data-v="${+v || 0}" data-d="${d}"${key ? ` data-k="${esc(key)}"` : ''}>${nf(+v || 0, d)}</span>`;
/* Run fn once el is at least partly on screen (straight away if it already is). */
const waiters = new Map();
// While the page is rolling to a section, effects that come into view wait until it stops, so you see them play.
export const hold = {on: false, q: [], release() { this.on = false; const q = this.q.splice(0); q.forEach(f => f()); }};
const seenIO = typeof IntersectionObserver === 'function' ? new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return;
  seenIO.unobserve(e.target); const fns = waiters.get(e.target) || []; waiters.delete(e.target); fns.forEach(f => hold.on ? hold.q.push(f) : f());
}), {threshold: .25}) : null;
export function whenSeen(el, fn) {
  if (!seenIO || !el) return fn();
  if (!waiters.has(el)) { waiters.set(el, []); seenIO.observe(el); }
  waiters.get(el).push(fn);
}
// Reduced motion on the device: the same effects, just quicker.
export const quick = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function countUp(root, prev, odo = false) {
  if (!root) return;
  const els = [...root.querySelectorAll('.cu')];
  const jobs = els.map(e => { const to = +e.dataset.v, d = +e.dataset.d, k = e.dataset.k; const from = k && prev && prev.has(k) ? prev.get(k) : 0; if (k && prev) prev.set(k, to); return {e, from, to, d}; })
    .filter(j => j.from !== j.to);
  if (!jobs.length) return;
  if (odo) { jobs.forEach(odometer); return; }
  jobs.forEach(j => { j.e.textContent = nf(j.from, j.d); });
  // each number starts counting when its line comes into view
  jobs.forEach(j => whenSeen(j.e.parentElement || root, () => {
    const t0 = performance.now(), dur = quick() ? 1200 : 2400, ease = t => 1 - Math.pow(1 - t, 5); // ease-out quint: creeps into place
    const step = now => {
      const t = Math.min(1, (now - t0) / dur);
      if (j.e.isConnected) j.e.textContent = nf(j.from + (j.to - j.from) * ease(t), j.d);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }));
}

/* Gas-pump / odometer roll (Jo): every digit has its own window and spins down to its final figure.
   The right-hand digits spin the most; commas and the decimal point stay put. */
function odometer(j) {
  const e = j.e, fin = nf(j.to, j.d), raw = nf(j.from, j.d);
  const start = raw.padStart(fin.length, ' ').slice(-fin.length); // line the old number up under the new one
  const nDigits = [...fin].filter(ch => /\d/.test(ch)).length;
  let rank = nDigits; // counts down to 1 at the rightmost digit
  const cols = [];
  e.classList.add('odo'); e.setAttribute('aria-label', fin);
  e.innerHTML = [...fin].map((ch, i) => {
    if (!/\d/.test(ch)) return `<span class="odc" aria-hidden="true">${ch}</span>`;
    const r = rank--, to = +ch, fromCh = start[i], from = /\d/.test(fromCh) ? +fromCh : -1;
    const turns = Math.max(0, 4 - r) ; // rightmost 3 extra turns, then 2, 1, 0
    const strip = from < 0 ? [' '] : [String(from)];
    let d = from < 0 ? 0 : from, steps = turns * 10 + ((to - (from < 0 ? 0 : from) + 10) % 10) + (from < 0 ? 1 : 0);
    if (from < 0) strip.push('0'), steps--, d = 0;
    for (let n = 0; n < steps; n++) { d = (d + 1) % 10; strip.push(String(d)); }
    cols.push(strip.length - 1);
    return `<span class="od" aria-hidden="true"><span class="ods">${strip.map(x => `<i>${x === ' ' ? '&nbsp;' : x}</i>`).join('')}</span></span>`;
  }).join('');
  const strips = [...e.querySelectorAll('.ods')];
  whenSeen(e, () => {
    const dur = quick() ? 1200 : 2400;
    strips.forEach((st, n) => {
      const a = st.animate([{transform: 'translateY(0)'}, {transform: `translateY(-${cols[n] * 1.15}em)`}], {duration: dur, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'forwards'});
      if (n === strips.length - 1) a.onfinish = () => { if (e.isConnected) { e.textContent = fin; } };
    });
  });
}

/* Bars grow with the numbers: each bar eases from its old width (or 0 the first time) to its new one.
   key(el, i) names a bar so it is matched across redraws. Squares (the path-to-majority grid) pop in when they change. */
export function growBars(els, prev, key = (e, i) => i) {
  els.forEach((e, i) => {
    const k = key(e, i), to = e.style.width;
    if (!to) return;
    const from = prev.has(k) ? prev.get(k) : '0%';
    prev.set(k, to);
    if (from === to || !e.animate) return;
    const a = e.animate([{width: from}, {width: to}], {duration: quick() ? 1200 : 2400, easing: 'cubic-bezier(.22,1,.36,1)'});
    a.pause(); whenSeen(e.parentElement || e, () => a.play()); // held at the start until the bar is on screen
  });
}
export function popSquares(els, prev) {
  let n = 0;
  els.forEach((e, i) => {
    const now = e.style.background, was = prev.get(i);
    prev.set(i, now);
    if (now !== was && e.animate && !now.includes('var(--soft)')) { const a = e.animate([{transform: 'scale(0)', opacity: 0}, {transform: 'scale(1)', opacity: 1}], {duration: 450, delay: 25 * n++, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards'}); a.pause(); whenSeen(e.parentElement, () => a.play()); }
  });
}

/* One icon beside a name (Jo): the ballot symbol, which becomes the winner tick once that candidate is declared
   (filled green circle) or projected to win (green ring). */
export const mark = (c, k, r) => r && r.lead === k && r.won ? ` <span class="ok">${CHECK}</span>`
  : r && r.lead === k && r.proj ? ` <span class="ok projk">${CHECK.replace('aria-label="Winner"', 'aria-label="Projected winner"')}</span>`
  : symBadge(c, k);

/* "Just updated" (Jo): a seat whose numbers or status changed in the last 10 minutes gets a label and a pulsing outline.
   The first load, and switching between demo and real numbers, mark nothing. */
const sigs = {}, changedAt = {}, lastVotes = {}, gains = {}, lastStat = {}; let sigMode = null;
const liveEvents = []; // live feed when results come from a Sheet: [{t:'HH:MM', id, k, d} or {t, id, s:'declared'|'projected'}]
export function trackChanges(data, mode, mark = true) {
  const now = Date.now(), modeChanged = mode !== sigMode, prime = modeChanged || !mark; sigMode = mode;
  data.forEach(c => {
    const sg = JSON.stringify([c.status || 'waiting', Object.entries(c.votes || {}).filter(([, v]) => +v > 0).sort(), +c.rep || 0, c.called || '']);
    if (!prime && sigs[c.id] !== undefined && sigs[c.id] !== sg) {
      changedAt[c.id] = now;
      // votes each candidate gained in this update (Jo: "+220")
      const before = lastVotes[c.id] || {}, g = {};
      for (const [k, v] of Object.entries(c.votes || {})) { const d = (+v || 0) - (+before[k] || 0); if (d) g[k] = d; }
      gains[c.id] = g;
      const d = new Date(now), t = `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
      for (const [k, v] of Object.entries(g)) if (v > 0) liveEvents.push({t, id: c.id, k, d: v});
      if (c.status !== lastStat[c.id] && ['declared', 'projected'].includes(c.status)) liveEvents.push({t, id: c.id, s: c.status});
      if (liveEvents.length > 120) liveEvents.splice(0, liveEvents.length - 120);
    }
    sigs[c.id] = sg; lastVotes[c.id] = {...(c.votes || {})}; lastStat[c.id] = c.status;
  });
  if (modeChanged) { [changedAt, gains].forEach(o => Object.keys(o).forEach(k => delete o[k])); liveEvents.length = 0; }
}
/* Live feed (Jo): "+300 for Cassani Laville (DLP) in Portsmouth". Newest first.
   From data/results.json "feed" when the results desk pushes it (everyone sees the same history), else what this page saw change. */
export function feedEvents() {
  if (S.MODE === 'demo') return demoFeed();
  if (Array.isArray(S.FEED) && S.FEED.length) return [...S.FEED].reverse();
  return [...liveEvents].reverse();
}
function demoFeed() { // a made-up feed so the design can be previewed; labelled as demo like everything else
  const ev = []; let m = 21 * 60 + 40;
  const seats = S.DATA.filter(c => Object.values(c.votes || {}).some(v => v > 0));
  seats.forEach((c, i) => {
    const t = () => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
    if (c.status === 'declared' && i % 2 === 0) ev.push({t: t(), id: c.id, s: 'declared'});
    Object.entries(c.votes).sort((a, b) => b[1] - a[1]).slice(0, 2).forEach(([k, v]) => ev.push({t: t(), id: c.id, k, d: Math.max(12, Math.round(v * (.12 + (i % 5) * .05)))}));
    m -= 1 + (i % 3);
  });
  return ev;
}
export const freshAt = c => c && changedAt[c.id] && Date.now() - changedAt[c.id] < 10 * 60 * 1000 ? changedAt[c.id] : 0;
export const freshTag = c => freshAt(c) ? `<span class="fresh">Updated ${hm(new Date(freshAt(c)))}</span>` : '';
export const gainTag = (c, k) => { const d = freshAt(c) && gains[c.id] && gains[c.id][k]; return d > 0 ? `<small class="gain">+${fmt(d)}</small>` : ''; // Jo (17 Dec): a correction downwards shows no red tag };

/* ---------- Links, sharing and search ---------- */
// Web address name for a seat: "Roseau Central" -> "roseau-central", "Soufrière" -> "soufriere".
export const slug = n => String(n || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
// The seat named in the address (#portsmouth, #roseau-central, #MAH or #seat-MAH), if any.
export function seatFromHash(h = location.hash) {
  let v = ''; try { v = decodeURIComponent(String(h).replace(/^#/, '')).toLowerCase(); } catch { return null; }
  if (!v) return null;
  v = v.replace(/^seat-/, '');
  return S.seats.find(b => slug(b.name) === v || b.id.toLowerCase() === v || slug(b.name).replace(/-/g, '') === v.replace(/-/g, '')) || null;
}
export const siteUrl = () => { const l = document.querySelector('link[rel=canonical]'); return /^https?:/.test(location.protocol) && /(github\.io|767decides\.com)$/.test(location.hostname) ? location.origin + location.pathname : (l ? l.href : location.href.split('#')[0]); };
export const seatUrl = c => siteUrl() + '#' + slug(c.name);
// One plain, factual line about a seat for sharing (no predictions).
export function shareText(c) {
  const r = res(c), who = k => c.cand && c.cand[k] ? `${c.cand[k].replace(/\s+/g, ' ')} (${P(k, c).short})` : P(k, c).short;
  let t;
  if (r.unopp) t = `${who(r.lead)} elected unopposed`;
  else if (!r.tot) t = `Who is standing, and live results from ${S.electionDay}`;
  else if (r.tie) t = `Tied at ${fmt(r.rows[0].v)} votes each with ${+c.rep || 0}% of ballot boxes counted`;
  else if (!r.lead) t = `Tied with ${+c.rep || 0}% of ballot boxes counted`;
  else if (r.won) t = `${who(r.lead)} wins by ${fmt(r.margin)} votes`;
  else t = `${who(r.lead)} ${r.proj ? 'projected to win' : r.likely ? 'likely to win' : 'leads'}${r.proj || r.likely ? ', ahead' : ''} by ${fmt(r.margin)} votes with ${+c.rep || 0}% of ballot boxes counted`;
  return `${c.name}: ${t}.`;
}
export const WA_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg>';
export const LINK_ICON = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>';
export const shareBar = c => `<div class="share"><a class="sbtn wa" href="https://wa.me/?text=${encodeURIComponent(shareText(c) + '\n' + seatUrl(c))}" target="_blank" rel="noopener">${WA_ICON}Share on WhatsApp</a><button class="sbtn" type="button" data-copy="${esc(seatUrl(c))}">${LINK_ICON}<span>Copy link</span></button></div>`;
// Search: a constituency by name or code, or by one of its villages. Returns {c, village} or null.
export function findPlace(q) {
  const v = norm(q); if (!v) return null;
  const byName = S.DATA.find(c => norm(c.name).startsWith(v)) || S.DATA.find(c => norm(c.name).includes(v)) || (v.length <= 3 && S.DATA.find(c => c.id.toLowerCase() === v));
  if (byName) return {c: byName, village: ''};
  if (v.length < 3) return null;
  const vs = Object.entries(S.villages || {}).filter(([k, l]) => Array.isArray(l)).flatMap(([k, l]) => l.map(n => [k, n]));
  const hit = vs.find(([, n]) => norm(n).startsWith(v)) || vs.find(([, n]) => norm(n).includes(v));
  const c = hit && S.DATA.find(x => x.id === hit[0]);
  return c ? {c, village: hit[1]} : null;
}

/* ---------- Polling day clock ---------- */
const at = iso => { const m = String(iso || '').match(/T(\d\d):(\d\d)/); if (!m) return ''; const h = +m[1]; return `${(h % 12) || 12}${+m[2] ? ':' + m[2] : ''} ${h < 12 ? 'AM' : 'PM'}`; };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
export function span(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)), d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), x = s % 60;
  return `${d ? plural(d, 'day') + ' ' : ''}${d || h ? h + ' h ' : ''}${String(m).padStart(d || h ? 2 : 1, '0')} min ${String(x).padStart(2, '0')} s`;
}
// Where polling day stands: {phase: 'before'|'open'|'closed', html}. Null when the polling hours are not set.
export function pollClock(now = Date.now()) {
  const p = S.polls; if (!p || !p.open || !p.close) return null;
  const o = Date.parse(p.open), c = Date.parse(p.close); if (isNaN(o) || isNaN(c)) return null;
  if (now < o) return {phase: 'before', html: `<b>Polls open in <span class="cd">${span(o - now)}</span></b> <span class="cdn">${S.electionDay}, ${at(p.open)} to ${at(p.close)} Dominica time</span>`};
  if (now < c) return {phase: 'open', html: `<b>Polls are open. They close in <span class="cd">${span(c - now)}</span></b> <span class="cdn">at ${at(p.close)} Dominica time</span>`};
  return {phase: 'closed', html: `<b>Polls closed at ${at(p.close)}.</b> <span class="cdn">Waiting for the first results.</span>`};
}

/* ---------- Past elections ---------- */
export const PAST = ['2009', '2014', '2019', '2022'];
const OTHER = {DFP: 'Freedom Party', PDM: 'PDM', DPP: 'DPP'};
export const pname = k => (S.parties[k] && S.parties[k].short) || OTHER[k] || k;
// Winner and margin in a seat in a past year: {k, m, unopp, none}
export function pastRes(c, y) {
  if (y === '2022' && c.u22) return {k: c.w22, unopp: true};
  const v = {'2009': c.p09, '2014': c.p14, '2019': c.p19, '2022': c.p22}[y];
  const e = Object.entries(v || {}).sort((a, b) => b[1] - a[1]);
  if (!e.length) return {none: true};
  return {k: e[0][0], m: e[0][1] - (e[1] ? e[1][1] : 0), top: e.slice(0, 2)};
}
// By-elections held in a seat, newest first, as {y, k, m, top, by}
export const byFor = c => (S.byelections || []).filter(b => b.seat === c.id).map(b => {
  const v = [...(b.votes || [])].sort((x, y) => y.votes - x.votes);
  return v.length ? {y: b.year, by: b, k: v[0].party, m: v[0].votes - (v[1] ? v[1].votes : 0), top: v.slice(0, 2).map(x => [x.party, x.votes])} : {y: b.year, by: b, k: b.winner && b.winner.party, nov: true};
});

// Shares in a seat in a past year: [[party, votes, pct], ...] biggest first
export const VOTES = {'2009': 'p09', '2014': 'p14', '2019': 'p19', '2022': 'p22'};
export function sharesIn(c, y) {
  const v = c[VOTES[y]] || {}, t = Object.values(v).reduce((a, b) => a + b, 0);
  return Object.entries(v).sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, n, t ? n / t * 100 : 0]);
}
export const shareOf = (c, y, k) => { const e = sharesIn(c, y).find(x => x[0] === k); return e ? e[2] : null; };
// National seats and share for a past year, from election.json "history"
export const natl = y => (S.history || []).find(h => h.year === y);

/* Fireworks (Jo: "more pizzazz, like YAY HE WON"): looping shows over a winner's name and over newly declared seats on the map.
   Each burst: a rocket climbs, a flash, a ring of streaks in mixed flag colours, then a ring of twinkling glitter, all drifting down. */
const FWC = ['#fcd116', '#ffffff', '#2fcf7a', '#ff6b3d', '#ff3b5c', '#7fd8ff'];
// [x, y, delay s, size]
const BURSTS = [[-46, -14, 0, 1], [40, -24, .5, 1.15], [0, -40, 1.0, 1.3], [-20, -30, 1.6, .9], [62, -6, 2.1, .85]];
const MAPB = [[-28, -10, 0, 1], [26, -16, .8, 1.1], [0, -30, 1.6, 1.2]];
const col = (b, i) => FWC[(b * 2 + i) % FWC.length];
const ring = (b, d, n, r, cls, tag, off = 0) => Array.from({length: n}, (_, i) => tag(cls, `--a:${i * 360 / n + off}deg;--c:${col(b, i % 3)};--d:${d}s;--r:${r}px`)).join('');
const burstHtml = ([x, y, d, k], b) => `<b style="left:${x}px;top:${y}px;--d:${d}s;--k:${k}"><em class="rk" style="--c:${col(b, 0)}"></em><em class="fl"></em>${ring(b, d, 16, 34 * k, 'st', (c, st) => `<i class="${c}" style="${st}"></i>`)}${ring(b, d, 10, 20 * k, 'gl', (c, st) => `<i class="${c}" style="${st}"></i>`, 18)}</b>`;
export const fireworks = () => `<span class="fw" aria-hidden="true">${BURSTS.map(burstHtml).join('')}</span>`;
export const fwName = html => `<span class="fwrap"><span class="fwtxt">${html}</span>${fireworks()}</span>`;
// SVG version for the map, centred on x, y (lighter: three bursts, streaks and a rocket)
export const fwSvg = (x, y) => `<g class="fwg" transform="translate(${x},${y})" pointer-events="none">${MAPB.map(([bx, by, d, k], b) => `<g transform="translate(${bx},${by - 6})"><g class="fwb" style="--d:${d}s"><rect class="rk" x="-1" y="-4" width="2" height="8" rx="1" style="--c:${col(b, 0)};--d:${d}s"></rect>${ring(b, d, 14, 26 * k, 'st', (c, st) => `<rect class="${c}" x="-4" y="-1.1" width="8" height="2.2" rx="1.1" style="${st}"></rect>`)}</g></g>`).join('')}</g>`;

/* Search suggestions (Jo): constituency names, codes (MAH), villages and candidates, with room for typos.
   Returns up to n {c, kind, text} best first. */
const lev = (a, b) => { const m = a.length, n = b.length; if (!m) return n; if (!n) return m;
  let p = Array.from({length: n + 1}, (_, j) => j);
  for (let i = 1; i <= m; i++) { const q = [i]; for (let j = 1; j <= n; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
  return p[n]; };
export function suggest(q, n = 6) {
  const v = norm(q); if (!v) return [];
  const score = name => { const t = norm(name); if (!t) return 0;
    if (t === v) return 100; if (t.startsWith(v)) return 90 - Math.min(20, t.length - v.length) / 4;
    const words = String(name).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(norm);
    if (words.some(w => w.startsWith(v))) return 80; if (v.length >= 3 && t.includes(v)) return 70;
    if (v.length < 4) return 0;
    const tol = v.length <= 6 ? 1 : 2;
    const d = Math.min(lev(v, t.slice(0, v.length)), ...words.map(w => lev(v, w.slice(0, Math.max(v.length, Math.min(w.length, v.length + 1))))), lev(v, t));
    return d <= tol ? 60 - d * 10 : 0; };
  const out = [];
  for (const c of S.DATA) {
    if (v.length <= 3 && c.id.toLowerCase() === v) out.push({c, kind: 'seat', text: c.name, s: 101});
    const s = score(c.name); if (s) out.push({c, kind: 'seat', text: c.name, s: s + 5});
    for (const [k, nm] of Object.entries(c.cand || {})) { const s2 = score(nm); if (s2) out.push({c, kind: 'cand', text: nm, party: k, s: s2 - 2}); }
  }
  for (const [id, l] of Object.entries(S.villages || {})) { const c = S.DATA.find(x => x.id === id); if (!c || !Array.isArray(l)) continue;
    for (const nm of l) { const s = score(nm); if (s) out.push({c, kind: 'village', text: nm, s}); } }
  out.sort((a, b) => b.s - a.s);
  const seen = new Set();
  return out.filter(x => { if (x.kind === 'village' && norm(x.text) === norm(x.c.name)) return false; const k = x.kind + x.c.id + x.text; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, n);
}
