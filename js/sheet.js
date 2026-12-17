/* Reads live results from the Google Sheet (published as CSV) set in config.js. */
import { S } from './state.js?v=1217071823';
import { hm, norm, num, hhmm } from './util.js?v=1217071823';
import { all, ta, dump } from './main.js?v=1217071823';

export function parseCSV(t) {
  const out = []; let row = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) { if (ch === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true;
    else if (ch === ',') { row.push(f); f = ''; }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && t[i + 1] === '\n') i++; row.push(f); out.push(row); row = []; f = ''; }
    else f += ch;
  }
  if (f || row.length) { row.push(f); out.push(row); }
  return out.filter(r => r.some(x => x.trim()));
}
export const seen = {};
let lastCsv = '';
/* An ordinary Sheet link (the one from Share, "Anyone with the link can view") is read live through Google's query
   address, so edits show within seconds. A "Publish to web" CSV link still works, but Google can hold it back for minutes. */
export function liveUrl(u) {
  const m = u.match(/docs\.google\.com\/spreadsheets\/d\/([a-zA-Z0-9_-]{20,})/);
  if (!m || /\/d\/e\//.test(u) || /output=csv|\/pub\b/.test(u)) return u;
  const gid = (u.match(/[#&?]gid=(\d+)/) || [])[1];
  return `https://docs.google.com/spreadsheets/d/${m[1]}/gviz/tq?tqx=out:csv&headers=1${gid ? '&gid=' + gid : ''}`;
}
/* Backup Sheet (Jo, 15 Dec): the page reads the Sheet and data/results.json. Once the Sheet has any numbers or a
   called seat it runs the page; while it is blank, results.json does. ?test reads TEST_SHEET_URL instead of SHEET_URL. */
export const sheetLink = () => String((new URLSearchParams(location.search).has('test') ? window.TEST_SHEET_URL : window.SHEET_URL) || '').trim();
let sheetOn = false;
export async function loadSheet() {
  const url = liveUrl(sheetLink()); if (!url) return loadJson();
  try {
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), {cache: 'no-store'});
    if (!r.ok) throw new Error(r.status);
    const csv = await r.text();
    const jc = await jsonMix();
    if (csv === lastCsv && !S.sheetErr && !jc) return sheetOn ? undefined : loadJson(); // nothing changed
    lastCsv = csv;
    const rows = parseCSV(csv);
    const head = rows.shift().map(h => h.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_'));
    const recs = rows.map(r => Object.fromEntries(head.map((h, i) => [h, (r[i] || '').trim()])));
    const over = {};
    for (const b of S.seats) {
      const x = recs.find(o => (o.code && o.code.toUpperCase() === b.id) || norm(o.constituency) === norm(b.name));
      if (!x) continue;
      const cand = {}, votes = {}, photo = {};
      for (const k of Object.keys(S.parties)) {
        const nm = x[k.toLowerCase() + '_candidate'] || '', v = num(x[k.toLowerCase() + '_votes']);
        if (!nm && !(b.cand || {})[k]) continue; // no candidate for this party here (e.g. no UWP in Salybia): ignore stray numbers
        if (nm) cand[k] = nm;
        const ph = x[k.toLowerCase() + '_photo'] || '';
        if (/^https:\/\//i.test(ph)) photo[k] = ph;
        if (nm || v) votes[k] = v;
      }
      const st = norm(x.status), anyV = Object.values(votes).some(v => v > 0);
      const st0 = st.includes('unopp') ? 'unopposed' : st.includes('proj') ? 'projected' : st.includes('likely') ? 'likely' : /close|tooclose/.test(st) ? 'close' : /declar|called|final|won|done/.test(st) ? 'declared' : (st.includes('count') || anyV) ? 'counting' : 'waiting';
      // A call needs votes to name the winner (Jo, 16 Dec: "Mahaut projected winner: candidate ()")
      let status = st0 !== 'unopposed' && !anyV && ['projected', 'declared', 'likely', 'close'].includes(st0) ? 'waiting' : st0;
      let called = hhmm(x.called_time);
      if (status === 'declared' && !called) called = seen[b.id] || (seen[b.id] = hhmm(hm(new Date())));
      over[b.id] = {status, votes, rep: num(x.counted_percent), ...(num(x.registered_voters) > 0 ? {reg: num(x.registered_voters)} : {}), called, ...(Object.keys(cand).length ? {cand} : {}), ...(Object.keys(photo).length ? {photo} : {})};
    }
    const used = Object.values(over).some(o => Object.values(o.votes).some(v => v > 0) || !['waiting', 'unopposed', 'counting'].includes(o.status));
    if (!used) { if (sheetOn) { sheetOn = false; lastJson = ''; } return loadJson(); }
    if (!sheetOn) { sheetOn = true; S.FEED = null; }
    lastJson = '';
    for (const b of S.seats) { const o = over[b.id], blank = !o || (o.status === 'waiting' && !Object.values(o.votes).some(v => v > 0)); if (blank && mixOver[b.id]) over[b.id] = mixOver[b.id]; }
    S.DATA = S.seats.map(b => ({...JSON.parse(JSON.stringify(b)), status: b.status || 'waiting', votes: {}, ...(over[b.id] || {})}));
    S.MODE = 'live'; S.sheetLoads = (S.sheetLoads || 0) + 1;
    S.sheetErr = ''; S.UPDATED = 'Updated ' + hm(new Date());
    if (document.activeElement !== ta) ta.value = dump();
  } catch (e) { S.sheetErr = hm(new Date()); if (!sheetOn) return loadJson(); }
  all();
}

/* Results pushed to data/results.json (the results desk's backup to the Sheet). Used when config.js has no Sheet link. */
let lastJson = '';
// Test runs (Jo): 767decides.com/?test reads data/results-test.json, so practice numbers never reach the public page
export const TEST = new URLSearchParams(location.search).has('test');
if (TEST) document.addEventListener('DOMContentLoaded', () => { const b = document.createElement('div'); b.className = 'testbar'; b.textContent = 'TEST RUN: practice numbers, not real results. The public page is not affected.'; document.body.prepend(b); });
const STAT = ['waiting', 'counting', 'projected', 'likely', 'close', 'declared', 'unopposed'];
export async function loadJson() {
  try {
    const r = await fetch((TEST ? 'data/results-test.json' : 'data/results.json') + '?t=' + Date.now(), {cache: 'no-store'});
    if (!r.ok) throw new Error(r.status);
    const txt = await r.text();
    if (txt === lastJson) return; // nothing new: leave the page as it is
    lastJson = txt;
    const j = JSON.parse(txt), over = jsonOver(j);
    const any = Object.keys(over).length > 0;
    if (any || S.MODE === 'live') {
      S.DATA = S.seats.map(b => ({...JSON.parse(JSON.stringify(b)), status: b.status || 'waiting', votes: {}, ...(over[b.id] || {})}));
      S.MODE = 'live'; S.sheetLoads = (S.sheetLoads || 0) + 1; S.FEED = Array.isArray(j.feed) ? j.feed : null;
      S.UPDATED = j.updated ? 'Updated ' + j.updated : 'Updated ' + hm(new Date());
      if (document.activeElement !== ta) ta.value = dump();
      all();
    }
  } catch (e) { /* keep showing what we have; try again next time */ }
}

/* Seats from data/results.json, as overrides by seat code */
function jsonOver(j) {
  const seats = j.seats || {}, over = {};
  for (const b of S.seats) {
    const x = seats[b.id]; if (!x) continue;
    const votes = {}; for (const [k, v] of Object.entries(x.votes || {})) if (S.parties[k] && (b.cand || {})[k]) votes[k] = num(v);
    let status = norm(x.status); if (status === 'done') status = 'declared'; if (status === 'tooclose') status = 'close';
    if (!STAT.includes(status)) status = Object.values(votes).some(v => v > 0) ? 'counting' : 'waiting';
    over[b.id] = {status, votes, rep: status === 'declared' ? 100 : num(x.rep), ...(num(x.reg) > 0 ? {reg: num(x.reg)} : {}), called: hhmm(x.called || '')};
  }
  return over;
}
/* Election night (Jo, 16 Dec): the Sheet and the pushed results work together. A seat the Sheet leaves blank uses results.json. */
let mixTxt = '', mixOver = {};
async function jsonMix() {
  try {
    const r = await fetch((TEST ? 'data/results-test.json' : 'data/results.json') + '?t=' + Date.now(), {cache: 'no-store'});
    if (!r.ok) return false;
    const txt = await r.text(); if (txt === mixTxt) return false;
    mixTxt = txt; mixOver = jsonOver(JSON.parse(txt)); return true;
  } catch (e) { return false; }
}
