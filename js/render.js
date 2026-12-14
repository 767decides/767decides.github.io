/* Draws every results section: headline, seat bar, path to majority, key races, latest calls, seat panel, table. */
import { S } from './state.js';
import { avatar, SEATS, esc, fmt, P, wd, cap, done, stat, tm, stripe, CHECK, top19, chg, swing, res, num, MAJ, BASE, y22, res22, sh22, PROJ, tint, surname, isCount, callBadge, CLOSE, symBadge, cu, countUp, growBars, popSquares } from './util.js';

export function drawScore() {
  const seats = {}, leads = {}, projs = {}, votes = {}, s19 = {}, v19 = {};
  let counted = 0, allVotes = 0, all19 = 0;
  for (const c of S.DATA) {
    const r = res(c);
    for (const x of r.rows) { votes[x.k] = (votes[x.k] || 0) + x.v; allVotes += x.v; }
    for (const [k, v] of Object.entries(c.p19 || {})) { v19[k] = (v19[k] || 0) + v; all19 += v; }
    const t = top19(c); if (t) s19[t] = (s19[t] || 0) + 1;
    if (!r.lead) continue;
    if (r.won) { seats[r.lead] = (seats[r.lead] || 0) + 1; counted++; }
    else if (r.proj) projs[r.lead] = (projs[r.lead] || 0) + 1;
    else leads[r.lead] = (leads[r.lead] || 0) + 1;
  }
  const order = Object.keys(S.parties).filter(k => votes[k] || S.DATA.some(c => c.cand && c.cand[k])).sort((a, b) => ((seats[b] || 0) + (projs[b] || 0) + (leads[b] || 0)) - ((seats[a] || 0) + (projs[a] || 0) + (leads[a] || 0)));
  const A = order[0], B = order[1];
  // Fixed sides for the map and seat bar (Jo): DLP on the left, UWP on the right, everyone else in the strip below.
  const L = order.includes('DLP') ? 'DLP' : A, Rt = order.includes('UWP') ? 'UWP' : B, others = order.filter(k => k !== L && k !== Rt);
  const dl = k => { const d = (seats[k] || 0) - (s19[k] || 0); return d > 0 ? `+${d}` : d < 0 ? `−${-d}` : '±0'; };
  const pct = k => allVotes ? (votes[k] || 0) / allVotes * 100 : 0;
  const pct19 = k => all19 ? (v19[k] || 0) / all19 * 100 : 0;
  const v22 = {}; let all22 = 0, s22 = {};
  for (const c of S.DATA) { for (const [k, v] of Object.entries(c.p22 || {})) { v22[k] = (v22[k] || 0) + v; all22 += v; } if (c.w22) s22[c.w22] = (s22[c.w22] || 0) + 1; }
  const t22 = k => v22[k] || s22[k] ? `2022: ${s22[k] || 0} seats · ${(all22 ? (v22[k] || 0) / all22 * 100 : 0).toFixed(1)}%` : k === 'UWP' ? '2022: Boycotted election' : '2022: Did not stand';
  const win = order.find(k => (seats[k] || 0) >= MAJ);
  const pend = SEATS - counted;
  const gains = k => S.DATA.filter(c => { const r = res(c); return r.won && r.lead === k && chg(c, r).k === 'gain'; }).length;
  const flips = S.DATA.filter(c => { const r = res(c); return r.won && chg(c, r).k === 'gain'; }).length;
  const base = Object.keys(s19).sort((a, b) => s19[b] - s19[a])[0];

  /* headline written from the numbers */
  let hed;
  if (win && win === base) hed = gains(B) ? `${P(win).short} keeps its majority as ${P(B).short} gains ${wd(gains(B))} seat${gains(B) === 1 ? '' : 's'}` : `${P(win).short} keeps its majority`;
  else if (win) hed = `${P(win).short} wins a majority of seats`;
  else if (!allVotes) hed = S.MODE === 'live' ? 'Polls have closed. Waiting for the first results' : `Dominica votes on ${S.electionDay}`;
  else hed = `${P(A).short} leads with ${seats[A] || 0} seats, ${MAJ - (seats[A] || 0)} short of a majority`;
  document.getElementById('hed').textContent = hed;
  const nCand = S.DATA.reduce((t, c) => t + Object.keys(c.cand || {}).length, 0);
  const unopp = S.DATA.filter(c => c.status === 'unopposed').map(c => { const k = res(c).lead; return `${P(k).short}'s ${c.cand[k]} has already won ${c.name} unopposed.`; }).join(' ');
  if (!allVotes) document.getElementById('dek').textContent = `${nCand} candidates are standing for 21 seats, and 11 seats are needed for a majority. ${unopp} Results will appear here as each constituency reports.`;
  else document.getElementById('dek').textContent = `With ${counted} of ${SEATS} seats declared, the ${P(A).name} has ${seats[A] || 0} seats and the ${P(B).name} has ${seats[B] || 0}. ` +
    (flips ? `${cap(wd(flips))} seat${flips === 1 ? ' has' : 's have'} changed hands since ${BASE}, when the ${P(base).short} won ${s19[base]}. ` : '') +
    (pend ? `${cap(wd(pend))} seat${pend === 1 ? ' is' : 's are'} still to be declared.` : 'All seats have been declared.');

  const midTxt = win ? `<b>${esc(P(win).short)} wins majority</b><br>${MAJ} seats needed` : `${MAJ} seats for majority`;
  const ch = k => { const d = pct(k) - pct19(k); return `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`; };
  const subOf = k => allVotes
    ? `${dl(k)} seats since ${BASE}<br>${cu(pct(k), 1, 'vp' + k)}% of the vote (${ch(k)})${projs[k] ? `<br>Projected in ${projs[k]}` : ''}${leads[k] ? `<br>Leading in ${leads[k]}` : ''}<small>${BASE}: ${s19[k] || 0} seats · ${pct19(k).toFixed(1)}%<br>${t22(k)}</small>`
    : `${BASE}: ${s19[k] || 0} seats<br>${pct19(k).toFixed(1)}% of the vote<small>${t22(k)}</small>`;
  const flank = k => k ? `<span class="big" style="color:${P(k).color}">${cu(seats[k] || 0, 0, 'seat' + k)}</span><span class="pn" style="color:${P(k).color}">${esc(P(k).short)}${win === k ? ' <span class="ok">' + CHECK + '</span>' : ''}</span><span class="full">${esc(P(k).name)}</span><span class="fsub">${subOf(k)}</span>` : '';
  document.getElementById('flankL').innerHTML = flank(L);
  document.getElementById('flankR').innerHTML = flank(Rt);
  document.getElementById('others').innerHTML = others.map(k => `<span><i style="background:${P(k).bg}"></i><b>${esc(P(k).short)}</b> ${cu(seats[k] || 0, 0, 'os' + k)} seat${(seats[k] || 0) === 1 ? '' : 's'}${leads[k] || projs[k] ? ` · ahead in ${(leads[k] || 0) + (projs[k] || 0)}` : ''}${allVotes ? ` · ${cu(pct(k), 1, 'op' + k)}% of the vote` : ''}</span>`).join('');
  document.getElementById('mk').innerHTML = `<div style="left:${(MAJ - .5) / SEATS * 100}%">${midTxt}</div>`;

  // won: solid; projected: lighter solid; leading: stripes
  const seg = (k, n, how) => n ? `<span title="${esc(P(k).short)} ${how === 'won' ? 'won' : how === 'proj' ? 'projected' : 'leading'}: ${n}" style="width:${n / SEATS * 100}%;background:${how === 'leading' ? stripe(k) : how === 'proj' ? tint(P(k).color, .45) : P(k).bg}"></span>` : '';
  const sumv = o => Object.values(o).reduce((a, b) => a + b, 0);
  const midSeg = others.map(k => seg(k, seats[k], 'won') + seg(k, projs[k], 'proj') + seg(k, leads[k], 'leading')).join('') + (SEATS - counted - sumv(leads) - sumv(projs) ? '<span style="flex:1"></span>' : '');
  document.getElementById('bar').innerHTML = seg(L, seats[L], 'won') + seg(L, projs[L], 'proj') + seg(L, leads[L], 'leading') + midSeg + seg(Rt, leads[Rt], 'leading') + seg(Rt, projs[Rt], 'proj') + seg(Rt, seats[Rt], 'won');
  document.querySelector('#tick b').style.left = (MAJ - .5) / SEATS * 100 + '%';


  // Registered voters: per-seat figures when all 21 are known, otherwise the national register total.
  const withReg = S.DATA.filter(c => +c.reg > 0), allSeatsReg = withReg.length === SEATS;
  const regTotal = allSeatsReg ? withReg.reduce((t, c) => t + (+c.reg), 0) : (S.REG && S.REG.total) || 0;
  const turnout = !allVotes ? '–' : allSeatsReg || !withReg.length ? (regTotal ? cu(allVotes / regTotal * 100, 1, 'turn') + '%' : 'N/A')
    : cu(withReg.reduce((t, c) => t + res(c).tot, 0) / withReg.reduce((t, c) => t + (+c.reg), 0) * 100, 1, 'turn') + '%';
  const tiles = [
    ['Seats declared', `${cu(counted, 0, 'decl')} of ${SEATS}`],
    [`${P(A).short} seats`, cu(seats[A] || 0, 0, 'tA' + A), P(A).color],
    [`${P(B).short} seats`, cu(seats[B] || 0, 0, 'tB' + B), P(B).color],
    [`Flips since ${BASE}`, cu(flips, 0, 'flips')],
    ['Registered voters', regTotal ? cu(regTotal, 0, 'reg') : 'N/A', '', allSeatsReg ? '2026 register' : S.REG ? `Register at ${S.REG.asOf}` : ''],
    ['Turnout so far', turnout, '', `${cu(allVotes, 0, 'allv')} votes counted`]
  ];
  document.getElementById('tiles').innerHTML = tiles.map(([l, v, c, n]) => `<div><small>${esc(l)}</small><span class="num"${c ? ` style="color:${c}"` : ''}>${v}</span>${n ? `<small class="fn">${n}</small>` : ''}</div>`).join(''); // values built above: numbers and fixed text only
  document.getElementById('upd').textContent = S.UPDATED;

  document.getElementById('plist').innerHTML = order.map(k => {
    const s = seats[k] || 0, l = leads[k] || 0;
    return `<div class="pty"><div><b><span class="sw" style="background:${P(k).bg}"></span>${esc(P(k).name)}</b><br><small>${allVotes ? `${pct(k).toFixed(1)}% of the vote (${ch(k)} since ${BASE})` : `${pct19(k) ? pct19(k).toFixed(1) + '% of the vote' : 'Did not stand'} in ${BASE}`}${l ? ` · leading in ${l}` : ''}${s >= MAJ ? ' · <span class="g">Majority</span>' : ''}</small></div>
      <div class="n">${s}<small style="display:block;font-weight:500">${allVotes ? `${dl(k)} seats` : `${s19[k] || 0} in ${BASE}`}</small></div>
      <div class="vs"><span style="width:${pct(k)}%;background:${P(k).bg}"></span>${pct19(k) ? `<em style="left:${pct19(k)}%"></em>` : ''}</div></div>`;
  }).join('');
  document.getElementById('pcount').textContent = `Compared with ${BASE}`;
  ['flankL', 'flankR', 'others', 'tiles'].forEach(id => countUp(document.getElementById(id), scorePrev));
  growBars([...document.querySelectorAll('#bar > span')], barPrev, e => e.title || 'gap');
  growBars([...document.querySelectorAll('#plist .vs span')], barPrev, (e, i) => 'pl' + i);
  drawPath(seats, Object.fromEntries(order.map(k => [k, (leads[k] || 0) + (projs[k] || 0)])), order, counted);
}

export function drawKey() {
  const sw = (bg, t) => `<span><i style="background:${bg}"></i>${t}</span>`;
  const parties = Object.keys(S.parties).filter(k => S.DATA.some(c => (c.votes && c.votes[k]) || (c.cand && c.cand[k]))).map(k => sw(P(k).color, esc(P(k).short))).join('');
  const notes = {
    winner: parties + sw(tint('#777777', .45), 'Projected (lighter shade)') + sw('repeating-linear-gradient(45deg,#777 0 3px,#ccc 3px 7px)', 'Leading, still counting'),
    flips: parties + sw('var(--hold)', `Same party as ${BASE}`),
    margin: 'Pale is a close race, solid is a big win, in the colour of the party ahead.',
    swing: `Two-party swing since ${BASE}: colour shows which way the seat moved, solid is 12 points or more.`,
    turnout: 'Turnout so far, from 40% (pale) to 70% (solid).'
  };
  document.getElementById('key').innerHTML = notes[S.VIEW];
}

export function drawPath(seats, leads, order, decl) {
  document.getElementById('pathlist').innerHTML = order.map(k => {
    const s = seats[k] || 0, l = leads[k] || 0, need = Math.max(0, MAJ - s), left = SEATS - decl;
    const sq = Array.from({length: SEATS}, (_, n) => `<i class="${n === MAJ - 1 ? 'mj' : ''}" style="background:${n < s ? P(k).bg : n < s + l ? stripe(k) : 'var(--soft)'}"></i>`).join('');
    const open = S.DATA.filter(c => !done(c) && c.cand && c.cand[k]).length, nc = S.DATA.filter(c => c.cand && c.cand[k]).length;
    const line = s >= MAJ ? `<span class="g">Majority won</span> with ${s} seats` : s + open < MAJ ? (nc < MAJ ? `Standing in ${nc} seat${nc === 1 ? '' : 's'}, so cannot win a majority alone` : `Can no longer reach ${MAJ}`) : `Needs ${need} of the ${open} seats it is contesting that are not yet declared` + (l ? `, leading in ${l}` : '');
    return `<div class="pp"><div class="pt"><b style="color:${P(k).color}">${esc(P(k).name)}</b><span>${s} won${l ? ` + ${l} leading` : ''}</span></div><div class="waf">${sq}</div><small>${line}</small></div>`;
  }).join('');
  document.querySelectorAll('#pathlist .waf').forEach((w, n) => { if (!sqPrev.has(n)) sqPrev.set(n, new Map()); popSquares([...w.children], sqPrev.get(n)); });
}

export function drawRaces() {
  const list = S.DATA.map(c => ({c, r: res(c)})).filter(x => x.r.rows.length > 1 && x.r.tot).sort((a, b) => a.r.mp - b.r.mp).slice(0, 6);
  document.getElementById('races').innerHTML = list.map(({c, r}) => {
    const [a, b] = r.rows, two = a.v + b.v;
    return `<button class="race" data-id="${esc(c.id)}"><span class="rn"><span class="duo">${avatar(c, a.k, 'av2')}${avatar(c, b.k, 'av2')}</span><b>${esc(c.name)}</b><small>${stat(c)} · ${chg(c, r).t}</small></span>
      <span class="rb"><span style="width:${a.v / two * 100}%;background:${r.won ? P(a.k, c).bg : stripe(a.k, c)}"></span><span style="flex:1;background:${P(b.k, c).bg};opacity:.5"></span></span>
      <span class="rm">${esc(P(a.k, c).short)} +${fmt(r.margin)}<small>${r.mp.toFixed(1)} pts</small></span></button>`;
  }).join('');
  growBars([...document.querySelectorAll('#races .rb > span[style*="width"]')], racePrev, e => e.closest('.race').dataset.id);
}

export function drawFeed() {
  const list = S.DATA.filter(c => c.status === 'declared' && c.called).sort((a, b) => String(b.called).localeCompare(String(a.called)));
  document.getElementById('feed').innerHTML = list.slice(0, 8).map(c => {
    const r = res(c), ch = chg(c, r);
    return `<button class="ev" data-id="${esc(c.id)}"><span class="et">${tm(c.called)}</span>${avatar(c, r.lead, 'av3')}<span><b>${esc(c.name)}</b>${ch.k === 'gain' ? '<em class="flip">Flip</em>' : ''}<small>${ch.t} · by ${fmt(r.margin)} votes</small></span></button>`;
  }).join('') || '<p class="note">No seats called yet.</p>';
  const last = list[0];
  document.getElementById('brk').innerHTML = last ? `<b>Latest call</b><span>${tm(last.called)} · ${esc(last.name)}: ${chg(last, res(last)).t}, by ${fmt(res(last).margin)} votes</span>` : '<b>Latest</b><span>Waiting for the first declaration</span>';
}

let panelSeat = null;
const panelPrev = new Map(), scorePrev = new Map(), barPrev = new Map(), racePrev = new Map(), sqPrev = new Map();
export function drawPanel() {
  const c = S.DATA.find(x => x.id === S.sel);
  const el = document.getElementById('panel');
  if (!c) { el.innerHTML = '<p>Pick a constituency on the map.</p>'; return; }
  const r = res(c), ch = chg(c, r), w = swing(c), prev = top19(c);
  const head = r.unopp ? `<b style="color:${P(r.lead, c).color}">${esc(P(r.lead, c).short)} wins unopposed</b> · ${ch.t}` : r.lead ? `<b style="color:${P(r.lead, c).color}">${esc(P(r.lead, c).short)} ${r.won ? 'wins' : r.proj ? 'projected to win' : r.likely ? 'likely to win' : 'leads'}</b>${r.proj || r.likely ? ` · leads by ${cu(r.margin, 0, 'mg')} votes${ch.k === 'gain' ? ' · would be a gain' : ''}${r.auto ? ' · <span class="autonote">Projection based on votes still to count</span>' : ''}` : ` by ${cu(r.margin, 0, 'mg')} votes · ${ch.t}`}${r.close ? ' · ' + CLOSE : ''}` : 'No votes reported yet';
  const pdone = done(c) ? 100 : isCount(c) ? Math.max(0, Math.min(100, +c.rep || 0)) : 0;
  const p = c.p19 || {}, t19 = Object.values(p).reduce((a, b) => a + b, 0);
  const m19 = prev && t19 ? Object.values(p).sort((a, b) => b - a).reduce((a, b, i) => i === 0 ? b : i === 1 ? a - b : a, 0) : 0;
  const s19 = k => t19 && p[k] ? p[k] / t19 * 100 : null;
  // Before any votes: the parties that fought the seat in 2019 go head-to-head, everyone in alphabetical order of surname, as on the ballot.
  if (!r.tot && !r.unopp) { const sn = x => surname(c.cand && c.cand[x.k]); r.rows = [...r.rows].sort((a, b) => ((p[a.k] ? 0 : 1) - (p[b.k] ? 0 : 1)) || sn(a).localeCompare(sn(b))); if (r.rows.length > 2) r.rows = [...r.rows.slice(0, 2), ...r.rows.slice(2).sort((a, b) => sn(a).localeCompare(sn(b)))]; }
  const nameOf = k => c.cand && c.cand[k] ? esc(c.cand[k]) : `${esc(P(k, c).short)} candidate`;
  const pct = v => r.tot ? v / r.tot * 100 : 0;
  // Line under each side: share now and change vs 2019, or the 2019 figure before votes arrive.
  const note = k => {
    const old = s19(k);
    const l22 = y22(c, k) ? `<small class="y22">${y22(c, k)}</small>` : '';
    if (!r.tot) return (old == null ? 'Did not stand in 2019' : `${old.toFixed(1)}% in 2019${prev === k ? ' (won)' : ''}`) + l22;
    const now = pct(r.rows.find(x => x.k === k).v);
    if (old == null) return `<b>${cu(now, 1, 'pc' + k)}%</b> · new since 2019` + l22;
    const d = now - old;
    return `<b>${cu(now, 1, 'pc' + k)}%</b> · <span class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}</span> vs 2019` + l22;
  };
  const side = (x, right) => {
    const won = r.won && x.k === r.lead;
    return `<div class="hs${right ? ' r' : ''}">${avatar(c, x.k, 'hav')}<div class="hn"><b>${nameOf(x.k)}${symBadge(c, x.k)}${won ? ` <span class="ok">${CHECK}</span>` : ''}${callBadge(r, x.k)}</b><small style="color:${P(x.k, c).color}">${esc(P(x.k, c).name)}</small></div></div>`;
  };
  let duel;
  if (r.unopp || r.rows.length === 1) {
    const x = r.rows[0];
    duel = `<div class="h2h solo">${side(x)}<div class="hbig" style="color:${P(x.k, c).color}">${r.unopp ? 'Unopposed' : r.tot ? cu(x.v, 0, 'v' + x.k) : '–'}</div><div class="bar"><span style="width:100%;background:${P(x.k, c).bg}"></span></div><div class="sub"><span>${r.unopp ? 'No other candidate was nominated' : note(x.k)}</span></div></div>`;
  } else {
    const [A, B] = r.rows, others = r.tot - A.v - B.v;
    const big = x => `<span class="hbig" style="color:${r.tot ? P(x.k, c).color : 'var(--mute)'}">${r.tot ? cu(x.v, 0, 'v' + x.k) : '–'}</span>`;
    const bar = r.tot
      ? `<span style="width:${pct(A.v)}%;background:${P(A.k, c).bg}"></span>${others > 0 ? `<span style="flex:1;background:var(--hold)"></span>` : '<span style="flex:1"></span>'}<span style="width:${pct(B.v)}%;background:${P(B.k, c).bg}"></span>`
      : '';
    duel = `<div class="h2h">
      <div class="hrow">${side(A)}${side(B, true)}</div>
      <div class="hrow nums">${big(A)}<span class="hvs">${r.tot ? (r.lead ? `${r.won ? 'Won' : 'Lead'} by ${cu(r.margin, 0, 'mg2')}` : 'Tied') : 'VS'}</span>${big(B)}</div>
      <div class="bar hbar${r.tot ? '' : ' empty'}">${bar}<i></i></div>
      <div class="sub"><span>${note(A.k)}</span>${r.tot ? '' : '<span class="wait">Waiting for results</span>'}<span>${note(B.k)}</span></div>
    </div>`;
  }
  const rest = r.unopp ? [] : r.rows.slice(2);
  const restHtml = rest.length ? `<div class="hrest"><div class="hk">Also standing</div>${rest.map(x => `<div class="hr">${avatar(c, x.k, 'av3')}<span>${nameOf(x.k)}${symBadge(c, x.k)}<small style="color:${P(x.k, c).color}">${esc(P(x.k, c).name)}</small></span><b>${r.tot ? `${cu(x.v, 0, 'v' + x.k)}<small>${cu(pct(x.v), 1, 'pc' + x.k)}%</small>` : ''}</b></div>`).join('')}</div>` : '';
  const back = where => `<button class="backmap ${where}" type="button" data-back>↑ Back to map</button>`;
  el.innerHTML = `${back('top')}<span class="chip">${stat(c)}</span>${ch.k === 'gain' && r.won ? '<em class="flip">Flip</em>' : ''}
    <h2>${esc(c.name)}</h2><div>${head}</div>
    ${duel}${restHtml}
    ${r.unopp ? '' : `<div class="rep"><span style="width:${pdone}%"></span></div><div class="note" style="margin:4px 0 0">${cu(pdone, 0, 'pd')}% of ballot boxes counted</div>`}${c.note ? `<p class="note">${esc(c.note)}</p>` : ''}
    <div class="hist">
      <span><b>${prev ? `${esc(P(prev, c).short)} won by ${fmt(m19)} votes` : 'N/A'}</b>${BASE} result</span>
      <span><b>${w ? `${Math.abs(w.v).toFixed(1)} to ${esc(P(w.k, c).short)}` : 'N/A'}</b>Swing since ${BASE}</span>
      <span><b>${esc(res22(c))}</b>2022 result (UWP boycotted)</span>
    </div>
    <div class="hist" style="border-top:1px solid var(--line);padding-top:12px">
      <span><b>${cu(r.tot, 0, 'tot')}</b>Votes counted</span>
      <span><b>${c.reg ? fmt(c.reg) : 'Not yet published'}</b>Registered voters</span>
      <span><b>${c.reg && r.tot ? cu(r.tot / c.reg * 100, 1, 'to') + '%' : '–'}</b>Turnout so far</span>
    </div>${back('bottom')}`;
  // A newly opened seat: numbers count up from 0 and bars grow. Same seat, new data: numbers roll from the old value.
  if (panelSeat !== c.id) { panelSeat = c.id; panelPrev.clear(); }
  countUp(el, panelPrev, true);
  growBars([...el.querySelectorAll('.bar span, .rep span')], panelPrev, (e, i) => 'bar' + i);
}

export function drawTable() {
  const q = document.getElementById('q').value.trim().toLowerCase();
  const f = document.getElementById('f').value;
  const list = S.DATA.filter(c => (!q || c.name.toLowerCase().includes(q) || c.id.toLowerCase().includes(q)) &&
    (!f || (f === 'flip' ? chg(c, res(c)).k === 'gain' : f === 'declared' ? done(c) : f === 'counting' ? isCount(c) : c.status === f))).sort((a, b) => a.name.localeCompare(b.name));
  document.getElementById('tcount').textContent = `${list.length} shown`;
  document.querySelector('#tbl tbody').innerHTML = list.map(c => {
    const r = res(c), ch = chg(c, r), w = swing(c);
    const who = r.lead ? `<span class="dot" style="background:${r.won ? P(r.lead, c).bg : stripe(r.lead, c)}"></span><b>${esc(P(r.lead, c).short)}</b>${r.won ? '' : r.proj || r.likely ? callBadge(r, r.lead) : r.close ? ' ' + CLOSE : ' leading'}` : 'No votes yet';
    return `<tr data-id="${esc(c.id)}" class="${c.id === S.sel ? 'on' : ''}" tabindex="0"><td><b>${esc(c.name)}</b></td><td>${who}</td><td class="n">${r.unopp ? 'Unopposed' : r.tot ? `${fmt(r.margin)} (${r.mp.toFixed(1)} pts)` : ''}</td><td>${ch.k === 'gain' ? `<b>${ch.t}</b><em class="flip">Flip</em>` : ch.t}${w ? `<br><small style="color:var(--mute)">${Math.abs(w.v).toFixed(1)} pt swing to ${esc(P(w.k, c).short)}</small>` : ''}<br><small style="color:var(--mute)">2022: ${esc(res22(c))}</small></td><td>${stat(c)}</td></tr>`;
  }).join('') || '<tr><td colspan="5">No constituencies match.</td></tr>';
}
