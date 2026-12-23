/* Draws every results section: headline, seat bar, path to majority, key races, latest calls, seat panel, table. */
// History line on the government banner (Jo). Facts: the DLP has won every general election since 2000 (2000-2022, six in a row);
// Skerrit has led it to victory in 2005, 2009, 2014, 2019 and 2022. The UWP last won in 1995.
// Jo (17 Dec): under the government banner, the other parties' seats vs 2019, and independents who won, with their photo
function gmore(gk) {
  const s19 = {}, won = {}, ind = [];
  for (const c of S.DATA) { const t = top19(c); if (t) s19[t] = (s19[t] || 0) + 1; const r = res(c); if (r.won && !r.unopp) { won[r.won] = (won[r.won] || 0) + 1; if (r.won === 'IND') ind.push(c); } else if (r.unopp && r.won) won[r.won] = (won[r.won] || 0) + 1; }
  const parts = Object.keys(won).filter(k => k !== gk && k !== 'IND').map(k => { const d = won[k] - (s19[k] || 0); return `<span class="gmp"><b style="color:${P(k).color}">${esc(P(k).short)}</b> ${won[k]} seat${won[k] === 1 ? '' : 's'}${d ? ` · ${d > 0 ? 'up' : 'down'} ${Math.abs(d)} from ${s19[k] || 0} in ${BASE}` : ` · same as ${BASE}`}</span>`; });
  const inds = ind.map(c => `<a class="gmi" href="#${slug(c.name)}">${avatar(c, 'IND', 'hav gmav')}<span><b>${esc((c.cand || {}).IND || 'Independent')}</b> wins ${esc(c.name)} as an independent</span></a>`);
  return parts.length || inds.length ? `<div class="gmore">${parts.join('')}${inds.join('')}</div>` : '';
}
const GHIST = {
  DLP: {p: 'Would be a sixth straight general election win for Prime Minister Roosevelt Skerrit, and a seventh straight term for the Dominica Labour Party', w: 'A sixth straight general election win for Prime Minister Roosevelt Skerrit, and a seventh straight term for the Dominica Labour Party'},
  UWP: {p: "Would be the United Workers Party's first general election win since 1995, and would make party leader Thomson Fontaine Prime Minister", w: "The United Workers Party's first general election win since 1995. Party leader Thomson Fontaine is set to become Prime Minister"}};
const reelAt = {};
setInterval(() => document.querySelectorAll('.wreel').forEach(el => {
  const its = el.querySelectorAll('.wri'), n = its.length; if (n < 2) return;
  const k = el.dataset.k;
  const cur = [...its].findIndex(x => x.classList.contains('on')), nx = (cur + 1) % n; reelAt[k] = nx;
  its[cur]?.classList.replace('on', 'off'); setTimeout(() => its[cur]?.classList.remove('off'), 600); its[nx].classList.add('on');
  const c = el.querySelector('.wrn'); if (c) c.textContent = `${nx + 1} of ${n}`;
}), 3500);
import { S } from './state.js?v=1223230903';
import { avatar, SEATS, esc, fmt, P, wd, cap, done, stat, tm, stripe, CHECK, top19, chg, swing, res, num, MAJ, BASE, y22, rec, PAST, pastRes, byFor, pname, sharesIn, shareOf, natl, fwName, fireworks, SYMS, symOf, res22, sh22, PROJ, tint, surname, isCount, callBadge, CLOSE, symBadge, mark, freshTag, gainTag, shareBar, pollClock, feedEvents, slug, cu, countUp, growBars, popSquares, initials } from './util.js?v=1223230903';
import { statFacts } from './stats.js?v=1223230903';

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
  const tOld = k => ['2014', '2009'].map(y => { const h = natl(y); if (!h) return ''; const s = (h.seats || {})[k] || 0, p = (h.share || {})[k]; return s || p ? `${y}: ${s} seat${s === 1 ? '' : 's'}${p ? ' · ' + p.toFixed(1) + '%' : ''}` : `${y}: Did not stand`; }).filter(Boolean).join('<br>');
  const t22 = k => v22[k] || s22[k] ? `2022: ${s22[k] || 0} seats · ${(all22 ? (v22[k] || 0) / all22 * 100 : 0).toFixed(1)}%` : k === 'UWP' ? '2022: Boycotted election' : '2022: Did not stand';
  const win = order.find(k => (seats[k] || 0) >= MAJ);
  const projWin = !win && order.find(k => (seats[k] || 0) + (projs[k] || 0) >= MAJ);
  const pend = SEATS - counted;
  const gains = k => S.DATA.filter(c => { const r = res(c); return r.won && r.lead === k && chg(c, r).k === 'gain'; }).length;
  const flips = S.DATA.filter(c => { const r = res(c); return r.won && chg(c, r).k === 'gain'; }).length;
  const base = Object.keys(s19).sort((a, b) => s19[b] - s19[a])[0];

  /* headline written from the numbers */
  let hed;
  if (win && win === base) hed = gains(B) ? `${P(win).short} keeps its majority as ${P(B).short} gains ${wd(gains(B))} seat${gains(B) === 1 ? '' : 's'}` : `${P(win).short} keeps its majority`;
  else if (win) hed = `${P(win).short} wins a majority of seats`;
  else if (projWin) hed = `${P(projWin).short} projected to win a majority`;
  else if (!allVotes) { const ph = (pollClock() || {}).phase; hed = ph === 'closed' ? 'Polls have closed. Waiting for the first results' : ph === 'open' ? 'Dominica is voting today' : `Dominica votes on ${S.electionDay}`; }
  else hed = `${P(A).short} leads with ${seats[A] || 0} seat${(seats[A] || 0) === 1 ? '' : 's'}, ${MAJ - (seats[A] || 0)} short of a majority`;
  const cab = S.cabinet && win && !pend ? S.cabinet : null;
  if (cab) hed = `${P(win).short} keeps its majority, and Prime Minister Skerrit names his new Cabinet`;
  document.getElementById('hed').textContent = hed;
  drawCabinet(cab);
  const nCand = S.DATA.reduce((t, c) => t + Object.keys(c.cand || {}).length, 0);
  const unopp = S.DATA.filter(c => c.status === 'unopposed').map(c => { const k = res(c).lead; return `${P(k).short}'s ${c.cand[k]} has already won ${c.name} unopposed.`; }).join(' ');
  if (!allVotes) document.getElementById('dek').textContent = `${nCand} candidates are standing for 21 seats, and 11 seats are needed for a majority. ${unopp} Results will appear here as each constituency reports.`;
  else document.getElementById('dek').textContent = `With ${counted} of ${SEATS} seats declared, the ${P(A).name} has ${seats[A] || 0} seat${(seats[A] || 0) === 1 ? '' : 's'} and the ${P(B).name} has ${seats[B] || 0}. ` +
    (flips ? `${cap(wd(flips))} seat${flips === 1 ? ' has' : 's have'} changed hands since ${BASE}, when the ${P(base).short} won ${s19[base]}. ` : '') +
    (pend ? `${cap(wd(pend))} seat${pend === 1 ? ' is' : 's are'} still to be declared.` : 'All seats have been declared.');

  // Projected overall winner: a party whose declared plus projected seats reach a majority (same neutral rules as each seat)
  const midTxt = win ? `<b>${esc(P(win).short)} wins majority</b><br>${MAJ} seats needed`
    : projWin ? `<b style="color:${P(projWin).color}">${esc(P(projWin).short)} projected to win</b><br>${seats[projWin] || 0} won + ${projs[projWin]} projected · ${MAJ} needed` : `${MAJ} seats for majority`;
  const ch = k => { const d = pct(k) - pct19(k); return `${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}`; };
  // Seat change since 2019 counts only seats actually won (Jo): seats still counting are not counted as lost
  const moved = k => { const won = S.DATA.map(c => [c, res(c)]).filter(([, r]) => r.won && r.lead);
    const g = won.filter(([c, r]) => r.lead === k && top19(c) && top19(c) !== k).map(([c]) => c.name);
    const l = won.filter(([c, r]) => top19(c) === k && r.lead !== k).map(([c]) => c.name);
    const d = g.length - l.length; if (!g.length && !l.length) return '';
    const why = [g.length ? 'gained ' + g.join(', ') : '', l.length ? 'lost ' + l.join(', ') : ''].filter(Boolean).join('; ');
    return `${d > 0 ? '+' + d : d < 0 ? '−' + -d : '±0'} seat${Math.abs(d) === 1 ? '' : 's'} since ${BASE} (${esc(why)})<br>`; };
  const subOf = k => allVotes
    ? `${moved(k)}${cu(pct(k), 1, 'vp' + k)}% of the vote (${ch(k)})${leads[k] ? `<br>Leading in ${leads[k]}` : ''}<small>${BASE}: ${s19[k] || 0} seats · ${pct19(k).toFixed(1)}%<br>${t22(k)}<br>${tOld(k)}</small>`
    : `${BASE}: ${s19[k] || 0} seats<br>${pct19(k).toFixed(1)}% of the vote<small>${t22(k)}<br>${tOld(k)}</small>`;
  // Winners reel (Jo): under each party's full name, its won and projected seats slide past, one at a time, for good
  const winReel = k => { const ws = S.DATA.map(c => [c, res(c)]).filter(([, r]) => (r.won || r.proj) && r.lead === k)
      .sort((a, b) => (b[1].won ? 1 : 0) - (a[1].won ? 1 : 0) || String(a[0].called || '').localeCompare(String(b[0].called || '')));
    if (!ws.length) return '';
    return `<span class="wreel" data-k="${k}" data-n="${ws.length}" style="--pc:${P(k).color}">${ws.map(([c, r], i) => `<a class="wri${i === (reelAt[k] || 0) % ws.length ? ' on' : ''}" href="#${slug(c.name)}"><span class="wrpw">${avatar(c, k, 'wrav')}<svg class="wrck${r.won ? ' w' : ''}" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><path d="M5.5 10.3l3 3 6-6.4"/></svg></span><span class="wrt"><b>${esc(c.cand && c.cand[k] || P(k).short)}</b><small>${esc(c.name)} · ${r.unopp ? 'Unopposed' : r.won ? 'Won' : 'Projected'}</small></span></a>`).join('')}${ws.length > 1 ? `<span class="wrn">${(reelAt[k] || 0) % ws.length + 1} of ${ws.length}</span>` : ''}</span>`; };
  const flank = k => k ? `<span class="big" style="color:${P(k).color}">${cu((seats[k] || 0) + (projs[k] || 0), 0, 'seat' + k)}</span>${projs[k] ? `<span class="wp"><b>${seats[k] || 0}</b> won · <b>${projs[k]}</b> projected</span>` : ''}<span class="pn" style="color:${P(k).color}">${win === k ? fwName(esc(P(k).short)) : esc(P(k).short)}${win === k ? ' <span class="ok">' + CHECK + '</span>' : projWin === k ? ' <span class="ok projk">' + CHECK + '</span>' : ''}</span>${projWin === k ? '<span class="projb">Projected winner</span>' : ''}<span class="full">${esc(P(k).name)}</span>${winReel(k)}<span class="fsub">${subOf(k)}</span>` : '';
  // Overall call (Jo): built only from counted results, same neutral rules as each seat
  { const gb = document.getElementById('govb'), gk = win || projWin;
    if (gb) { gb.hidden = !gk;
      if (gk) { const key = `${gk}:${win ? 'w' : 'p'}`; if (gb.dataset.k !== key) { gb.dataset.k = key; gb.style.setProperty('--gc', P(gk).color);
        gb.classList.toggle('gproj', !win); const pn = `<span class="gsh">${esc(P(gk).short)}</span>`;
        gb.innerHTML = `<div class="gtop"><span class="gnw"><span class="gnr"><b class="gname">${win ? fwName(pn) : pn}</b>${ballot(null, gk)}</span><small class="gpf">(${esc(P(gk).name)})</small></span><span class="gbtns"><button type="button" class="gmap">See the map <span aria-hidden="true">›</span></button><a class="gmap gstat" href="#stats">See stats <span aria-hidden="true">›</span></a></span></div><div class="gline">${win ? (S.cabinet ? 'Wins a majority and forms the new government' : 'Wins a majority and will form the government') : 'Projected to form the government'}</div>${GHIST[gk] ? `<div class="ghist">${win ? GHIST[gk].w : GHIST[gk].p}</div>` : ''}<div class="gfoot"><span class="gtag">767 Decides ${win ? 'result' : 'projection'}</span><span class="gsub">${win ? `${seats[gk]} of ${SEATS} seats won · ${MAJ} needed for a majority` : `${seats[gk] || 0} won + ${projs[gk] || 0} projected · ${MAJ} of ${SEATS} needed · Unofficial`}${(() => { const n = (seats[gk] || 0) + (win ? 0 : projs[gk] || 0), d = n - (s19[gk] || 0); return d ? ` · ${d < 0 ? `Down ${-d}` : `Up ${d}`} seat${Math.abs(d) === 1 ? '' : 's'} from ${s19[gk] || 0} in ${BASE}` : ''; })()}</span></div>${win ? gcab() : ''}${gmore(gk)}`;
        gb.classList.remove('pop'); void gb.offsetWidth; gb.classList.add('pop'); } }
      else gb.dataset.k = ''; } }
  document.getElementById('flankL').innerHTML = flank(L);
  document.getElementById('flankR').innerHTML = flank(Rt);
  document.getElementById('others').innerHTML = others.map(k => `<span><i style="background:${P(k).bg}"></i><b>${esc(P(k).short)}</b> ${cu((seats[k] || 0) + (projs[k] || 0), 0, 'os' + k)} seat${(seats[k] || 0) + (projs[k] || 0) === 1 ? '' : 's'}${projs[k] ? ` (${seats[k] || 0} won · ${projs[k]} projected)` : ''}${leads[k] ? ` · ahead in ${leads[k]}` : ''}${allVotes ? ` · ${cu(pct(k), 1, 'op' + k)}% of the vote` : ''}</span>`).join('');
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
  { const u = document.getElementById('upd'); u.textContent = S.UPDATED; u.classList.toggle('wait', !allVotes); }

  document.getElementById('plist').innerHTML = order.map(k => {
    const s = seats[k] || 0, l = leads[k] || 0;
    return `<div class="pty"><div><b><span class="sw" style="background:${P(k).bg}"></span>${esc(P(k).name)}</b><br><small>${allVotes ? `${pct(k).toFixed(1)}% of the vote (${ch(k)} since ${BASE})` : `${pct19(k) ? pct19(k).toFixed(1) + '% of the vote' : 'Did not stand'} in ${BASE}`}${l ? ` · leading in ${l}` : ''}${s >= MAJ ? ' · <span class="g">Majority</span>' : ''}<br>${['2022', '2014', '2009'].map(y => { const h = natl(y); return h ? `${y}: ${(h.seats || {})[k] || 0} seats${(h.share || {})[k] ? ', ' + h.share[k].toFixed(1) + '%' : ''}` : ''; }).filter(Boolean).join(' · ')}${k === 'UWP' ? ' (boycotted 2022)' : ''}</small></div>
      <div class="n">${s}<small style="display:block;font-weight:500">${allVotes && moved(k) ? moved(k).split(' (')[0] : `${s19[k] || 0} in ${BASE}`}</small></div>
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
    winner: parties + sw(tint('#777777', .45), 'Projected (lighter shade)') + sw('linear-gradient(90deg,#c8102e 0 57%,#1f5fbf 57% 100%)', 'Still counting: split by share of the vote'),
    flips: parties + sw('var(--hold)', `Same party as ${BASE}`),
    margin: 'Pale is a close race, solid is a big win, in the colour of the party ahead.',
    swing: `Colour shows which party gained ground since ${BASE} (DLP vs UWP votes only). Solid means 12 points or more.`,
    stations: parties + ' Each dot is a village, coloured by the winner of its polling stations. Bigger dots, more votes.',
    turnout: 'Turnout so far, from 40% (pale) to 70% (solid).',
    ...Object.fromEntries(['2022', '2019', '2014', '2009'].map(y => [`y${y}`, `Who won each seat in ${y}. ` + ['DLP', 'UWP', 'IND'].map(k => sw(P(k).color, esc(P(k).short))).join('') + (y === '2022' ? ' The UWP boycotted; six seats were unopposed.' : '')]))
  };
  document.getElementById('key').innerHTML = notes[S.VIEW];
}

export function drawPath(seats, leads, order, decl) {
  document.getElementById('pathlist').innerHTML = order.map(k => {
    const s = seats[k] || 0, l = leads[k] || 0, need = Math.max(0, MAJ - s), left = SEATS - decl;
    const sq = Array.from({length: SEATS}, (_, n) => `<i class="${n === MAJ - 1 ? 'mj' : ''}" style="background:${n < s ? P(k).bg : n < s + l ? stripe(k) : 'var(--soft)'}"></i>`).join('');
    const open = S.DATA.filter(c => !done(c) && c.cand && c.cand[k]).length, nc = S.DATA.filter(c => c.cand && c.cand[k]).length;
    const line = s >= MAJ ? `<span class="g">Majority won</span> with ${s} seats` : s + open < MAJ ? (nc < MAJ ? (k === 'IND' ? `Standing in only ${wd(nc)} seat${nc === 1 ? '' : 's'}, independents cannot win a majority on their own` : `Contesting only ${wd(nc)} seat${nc === 1 ? '' : 's'}, the party cannot win a majority on its own`) : `Can no longer reach ${MAJ}`) : `Needs ${need} of the ${open} seats it is contesting that are not yet declared` + (l ? `, leading in ${l}` : '');
    return `<div class="pp"><div class="pt"><b style="color:${P(k).color}">${esc(P(k).name)}</b><span>${s} won${l ? ` + ${l} leading` : ''}</span></div><div class="waf">${sq}</div><small>${line}</small></div>`;
  }).join('');
  document.querySelectorAll('#pathlist .waf').forEach((w, n) => { if (!sqPrev.has(n)) sqPrev.set(n, new Map()); popSquares([...w.children], sqPrev.get(n)); });
}

export function drawRaces() {
  const list = S.DATA.map(c => ({c, r: res(c)})).filter(x => x.r.rows.length > 1 && x.r.tot).sort((a, b) => a.r.mp - b.r.mp).slice(0, 6);
  document.getElementById('rsub').textContent = list.length ? 'Closest margins' : 'Closest seats in 2019';
  if (!list.length) return drawRaces19();
  document.getElementById('races').innerHTML = list.map(({c, r}) => {
    const [a, b] = r.rows, two = a.v + b.v;
    return `<button class="race" data-id="${esc(c.id)}"><span class="rn"><span class="duo">${avatar(c, a.k, 'av2')}${avatar(c, b.k, 'av2')}</span><b>${esc(c.name)}</b><small>${stat(c)} · ${chg(c, r).t}</small></span>
      <span class="rb"><span style="width:${a.v / two * 100}%;background:${r.won ? P(a.k, c).bg : stripe(a.k, c)}"></span><span style="flex:1;background:${P(b.k, c).bg};opacity:.5"></span></span>
      <span class="rm">${r.tie ? 'Tied<small>0 votes apart</small>' : `${esc(P(a.k, c).short)} +${fmt(r.margin)}<small>${r.mp.toFixed(1)} pts</small>`}</span></button>`;
  }).join('');
  growBars([...document.querySelectorAll('#races .rb > span[style*="width"]')], racePrev, e => e.closest('.race').dataset.id);
}

// Before any votes: the six seats that were closest in 2019, with who is standing there now. Facts only, no forecast.
function drawRaces19() {
  const list = S.DATA.filter(c => c.p19 && Object.keys(c.p19).length > 1 && c.status !== 'unopposed').map(c => {
    const e = Object.entries(c.p19).sort((a, b) => b[1] - a[1]), t = e.reduce((a, x) => a + x[1], 0);
    return {c, e, t, m: e[0][1] - e[1][1], mp: (e[0][1] - e[1][1]) / t * 100};
  }).sort((a, b) => a.mp - b.mp).slice(0, 6);
  document.getElementById('races').innerHTML = list.map(({c, e, t, m, mp}) => {
    const [a, b] = e, ks = Object.keys(c.cand || {}).sort((x, y) => surname(c.cand[x]).localeCompare(surname(c.cand[y])));
    const y14 = pastRes(c, '2014');
    return `<button class="race" data-id="${esc(c.id)}"><span class="rn"><span class="duo">${ks.slice(0, 3).map(k => avatar(c, k, 'av2')).join('')}</span><b>${esc(c.name)}</b><small>${ks.length} candidate${ks.length === 1 ? '' : 's'} in 2026${y14.k ? ` · 2014: ${esc(pname(y14.k))} by ${fmt(y14.m)}` : ''}</small></span>
      <span class="rb"><span style="width:${a[1] / (a[1] + b[1]) * 100}%;background:${P(a[0], c).bg}"></span><span style="flex:1;background:${P(b[0], c).bg};opacity:.5"></span></span>
      <span class="rm">2019: ${esc(P(a[0], c).short)} +${fmt(m)}<small>${mp.toFixed(1)} pts</small></span></button>`;
  }).join('');
  growBars([...document.querySelectorAll('#races .rb > span[style*="width"]')], racePrev, e => '19' + e.closest('.race').dataset.id);
}

/* National results of the last four general elections. */
export function drawHistory() {
  const box = document.getElementById('hist'); if (!box || !S.history) return;
  box.innerHTML = S.history.map(h => {
    const order = Object.keys(h.seats).sort((a, b) => h.seats[b] - h.seats[a]);
    const sq = order.flatMap(k => Array(h.seats[k]).fill(`<i style="background:${P(k).bg}"></i>`)).join('');
    return `<div class="yr"><div class="yh"><b>${h.year}</b><span>${esc(h.date)}</span></div>
      <div class="ysq">${sq}</div>
      <div class="yseats">${order.map(k => `<span><b style="color:${P(k).color}">${esc(P(k).short)}</b> ${h.seats[k]} seat${h.seats[k] === 1 ? '' : 's'}</span>`).join('')}</div>
      <div class="yshare">Vote share: ${Object.entries(h.share).map(([k, v]) => `${esc(S.parties[k] ? P(k).short : k)} ${v.toFixed(1)}%`).join(' · ')}</div>
      <div class="yshare">Turnout ${h.turnout.toFixed(1)}%</div>${h.note ? `<p class="note">${esc(h.note)}</p>` : ''}</div>`;
  }).join('');
  const bx = document.getElementById('byes'); if (!bx) return;
  bx.innerHTML = (S.byelections || []).map(b => {
    const c = S.DATA.find(x => x.id === b.seat) || {name: b.seat}, v = [...(b.votes || [])].sort((x, y) => y.votes - x.votes), w = v[0] || b.winner, tot = v.reduce((a, x) => a + x.votes, 0);
    return `<button class="bye" data-id="${esc(b.seat)}"><span class="bh"><b>${esc(c.name)}</b><small>${esc(b.date)}${b.prelim ? ' · preliminary count' : ''}</small></span>
      <span class="bw"><b style="color:${P(w.party).color}">${esc(P(w.party).short)}</b> ${esc(w.name)}${v.length > 1 ? ` won by ${fmt(v[0].votes - v[1].votes)}` : ' won'}</span>
      <span class="bv">${v.length ? v.map(x => `${esc(x.name)} (${esc(P(x.party).short)}) ${fmt(x.votes)} · ${(x.votes / tot * 100).toFixed(1)}%`).join('<br>') : 'Vote counts not found'}</span>
      <span class="br">${b.cast && b.registered ? `<b class="bt">Turnout ${(b.cast / b.registered * 100).toFixed(1)}%</b> · ${fmt(b.cast)} of ${fmt(b.registered)} registered voters cast a ballot. ` : ''}${esc(b.reason)}.</span></button>`;
  }).join('');
}

/* Latest update beside the "House of Assembly" line (Jo): "+300 Cassani Laville (DLP) · total 1,240 · Mahaut".
   Shows the newest; when several came in together it rotates through the last five. */
let luTimer = null, luSig = '';
function drawLastUp(evs, byId, who) {
  const el = document.getElementById('lastup'); if (!el) return;
  // Jo: calls made in the last 20 minutes (Dominica time) take over this box, one at a time, as mini winner cards
  const dm = new Date(Date.now() - 4 * 3600e3), nowM = dm.getUTCHours() * 60 + dm.getUTCMinutes();
  const ago = t => { const m = String(t || '').match(/^(\d{1,2}):(\d{2})$/); return m ? (nowM - (+m[1] * 60 + +m[2]) + 1440) % 1440 : 9999; };
  const seenId = new Set();
  const calls = evs.filter(e => e.s && ago(e.t) <= 20).filter(e => { const r = res(byId[e.id]); const st = r.won ? 'declared' : r.proj ? 'projected' : ''; if (st !== e.s || seenId.has(e.id)) return false; seenId.add(e.id); return true; });
  const pick = calls.length ? calls : evs.filter(e => !e.s).slice(0, 5);
  if (!pick.length) { el.hidden = true; clearInterval(luTimer); luSig = ''; return; }
  const sig = pick.map(e => e.t + e.id + e.k + e.d + e.s).join('|');
  if (sig === luSig) return; luSig = sig;
  el.classList.toggle('lucall', !!calls.length);
  const one = e => { const c = byId[e.id];
    el.href = '#' + slug(c.name);
    if (e.s) { const r = res(c), k = r.won || r.proj, p = P(k, c), dec = e.s === 'declared';
      el.style.setProperty('--pc', p.color);
      el.innerHTML = `<span class="lupw">${avatar(c, k, 'luav')}<svg class="wrck${dec ? ' w' : ''}" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.5"/><path d="M5.5 10.3l3 3 6-6.4"/></svg></span><span class="lucw"><span class="lul">${dec ? 'Winner' : 'Projected winner'} · ${tm(e.t)}${calls.length > 1 ? ` · ${calls.indexOf(e) + 1} of ${calls.length}` : ''}</span><span class="lun"><b style="color:${p.color}">${who(c, k)}</b> <small>(${esc(p.short)})</small> <span class="lus">${esc(c.name)}</span></span></span>`;
      el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); return; }
    const col = P(e.k, c).color, tot = (c.votes || {})[e.k] || 0;
    el.innerHTML = `<span class="lul">${S.MODE === 'demo' ? 'Demo' : 'Breaking'} · ${tm(e.t)}</span><b style="color:${col}">+${fmt(e.d)} vote${e.d === 1 ? '' : 's'}</b> for ${who(c, e.k)} <small>(${esc(P(e.k, c).short)})</small>${tot > e.d ? `<span class="lut">now has <b>${fmt(tot)}</b></span>` : ''}<small class="lus">${esc(c.name)}</small>`;
    el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); };
  el.hidden = false; let i = 0; one(pick[0]); clearInterval(luTimer);
  if (pick.length > 1) luTimer = setInterval(() => { i = (i + 1) % pick.length; one(pick[i]); }, 4500);
}
export function drawFeed() {
  const list = S.DATA.filter(c => c.status === 'declared').sort((a, b) => String(b.called).localeCompare(String(a.called)));
  const last = list[0];
  document.getElementById('brk').innerHTML = last ? `<b>Latest call</b><span>${last.called ? tm(last.called) + ' · ' : ''}${esc(last.name)}: ${chg(last, res(last)).t}, by ${fmt(res(last).margin)} votes</span>` : '<b>Latest</b><span>Waiting for the first declaration</span>';
  // Live feed (Jo): every update as it comes in, newest first, plus the calls
  const byId = Object.fromEntries(S.DATA.map(c => [c.id, c]));
  const evs = feedEvents().filter(e => byId[e.id]);
  const who = (c, k) => c.cand && c.cand[k] ? esc(c.cand[k]) : `${esc(P(k, c).short)} candidate`;
  const line = e => { const c = byId[e.id];
    if (e.s) { const r = res(c), k = r.lead; return {c, k, html: `<b>${esc(c.name)}</b> ${e.s === 'declared' ? 'declared winner' : 'projected winner'}: <span style="color:${P(k, c).color}">${who(c, k)} (${esc(P(k, c).short)})</span>`, tick: true}; }
    return {c, k: e.k, html: `<b class="fg" style="color:${P(e.k, c).color}">+${fmt(e.d)} vote${e.d === 1 ? '' : 's'}</b> for ${who(c, e.k)} <small class="fp">${esc(P(e.k, c).short)} · ${esc(c.name)}</small>`}; };
  const rows = evs.slice(0, 14).map(e => { const l = line(e); return `<button class="ev${l.tick ? ' call' : ''}" data-id="${esc(e.id)}"><span class="et">${tm(e.t)}</span>${avatar(l.c, l.k, 'av3')}<span class="ex">${l.html}</span></button>`; }).join('');
  const fd = document.getElementById('feed'); if (fd) fd.innerHTML = rows || '<p class="note">Updates will appear here as votes come in.</p>';
  drawLastUp(evs, byId, who); callAlerts(who, evs);
  // Ticker under the masthead: the newest dozen, scrolling
  const tk = document.getElementById('ticker'); if (!tk) return;
  // Before the first update the crawl carries plain facts about the night (Jo: the live feed sits on top as a news crawl)
  const facts = ['Polls open Wednesday 16 December, 7 AM to 5 PM Dominica time', '21 seats · 11 for a majority', `${S.DATA.reduce((a, c) => a + Object.keys(c.cand || {}).length, 0)} candidates nominated`, 'Vote updates will scroll here as soon as counting starts', 'Tap any seat on the map for its full result'];
  // Jo: two rolls, one for the votes coming in and one for the projected and declared winners
  const vEv = evs.filter(e => !e.s), cEv = evs.filter(e => e.s && byId[e.id] && res(byId[e.id]).lead);
  const roll = list => list.slice(0, 12).map(e => { const l = line(e); return `<a class="ti${e.t === list[0].t ? ' tbrk' : ''}" href="#${slug(l.c.name)}">${e.t === list[0].t ? '<span class="tnew">Breaking</span>' : ''}<span class="tt">${tm(e.t)}</span>${l.tick ? ` <span class="tok">${CHECK}</span>` : ''} ${l.html}</a>`; }).join('<i class="tsep" aria-hidden="true"></i>');
  // Jo (16 Dec): once votes are in, keep votes rolling, even for a visitor who just arrived (no gains seen yet): each seat's current totals
  const live = S.DATA.filter(c => Object.values(c.votes || {}).some(v => v > 0)).map(c => ({c, rows: Object.entries(c.votes).filter(([k]) => (c.cand || {})[k]).sort((a, b) => b[1] - a[1])}));
  const stand = live.map(({c, rows}) => `<a class="ti" href="#${slug(c.name)}"><b>${esc(c.name)}</b> ${rows.map(([k, v]) => `<span style="color:${P(k, c).color}">${who(c, k)} (${esc(P(k, c).short)})</span> ${fmt(v)}`).join(' · ')}</a>`).join('<i class="tsep" aria-hidden="true"></i>');
  const items = vEv.length ? roll(vEv) : live.length ? stand : facts.map(f => `<span class="ti">${esc(f)}</span>`).join('<i class="tsep" aria-hidden="true"></i>');
  // Jo: a new projected or declared winner holds the crawl for a minute, flashy, then it rolls on
  { const calls = evs.filter(e => e.s), fresh = calls.filter(e => !holdSeen.has(e.t + e.id + e.s));
    calls.forEach(e => holdSeen.add(e.t + e.id + e.s));
    if (!holdInit) { if (S.sheetLoads || S.MODE === 'demo') holdInit = true; else holdSeen.clear(); }
    else if (fresh.length) {
      const one = e => { const c = byId[e.id], k = res(c).lead, p = P(k, c); return {col: p.color, html: `<span class="thw" style="--pc:${p.color}"><b>${esc(c.name)}</b> ${e.s === 'declared' ? 'declared winner' : 'projected winner'}: <em>${who(c, k)} (${esc(p.short)})</em></span>`}; };
      const k0 = res(byId[fresh[0].id]).lead;
      const cols = [...new Set(fresh.map(e => P(res(byId[e.id]).lead, byId[e.id]).color))], n = fresh.length;
      hold = {until: Date.now() + 60000, col: cols.length === 1 ? cols[0] : '', tag: fresh.every(e => e.s === 'declared') ? (n > 1 ? `${n} winners declared` : 'Declared winner') : n > 1 ? `${n} projected winners` : 'Projected winner', items: fresh.map(one)};
      hold.html = hold.tag + hold.items.map(x => x.html).join('');
      clearTimeout(holdTimer); holdTimer = setTimeout(endHold, 60000);
    } }
  const paint = (el, sig, lab, html) => { if (el.dataset.sig === sig) return; el.dataset.sig = sig; el.hidden = false;
    el.innerHTML = `<span class="tlab">${lab}</span><div class="tvp"><div class="trk">${html}<i class="tsep" aria-hidden="true"></i><span aria-hidden="true" class="dup">${html}<i class="tsep"></i></span></div></div>`;
    const trk = el.querySelector('.trk'); requestAnimationFrame(() => { const w = trk.scrollWidth / 2; trk.style.setProperty('--tw', `-${w}px`); trk.style.animationDuration = `${Math.max(20, w / 60)}s`; }); };
  const sg = l => l.slice(0, 12).map(e => e.t + e.id + (e.k || e.s) + (e.d || '')).join('|');
  const sf = statFacts();
  if (sf) statRoll(tk, sf, byId);
  else paint(tk, vEv.length ? sg(vEv) : live.length ? 'st' + live.map(x => x.c.id + JSON.stringify(x.rows)).join() : 'facts', S.MODE === 'demo' ? 'Demo feed' : 'Votes in', items);
  const tk2 = document.getElementById('ticker2');
  // Jo (21 Dec): once all seats are in, the second roll becomes "Updates" with the new Cabinet portfolios
  const cab = sf && S.cabinet && S.cabinet.list;
  if (tk2 && cab) { const ups = cab.map(m => { const c = byId[m.seat] || {}; return `<a class="ti" href="#cabinet"><span class="tnew">New Cabinet</span> <b style="color:${P(m.k, c).color}">${esc(m.hon)} ${esc(m.name)}</b> (${esc(c.name || '')}): ${esc(m.role)}</a>`; }).join('<i class="tsep" aria-hidden="true"></i>'); paint(tk2, 'cab' + cab.length, 'Updates', ups); }
  else if (tk2) { if (cEv.length) paint(tk2, sg(cEv), 'Projections', roll(cEv)); else { tk2.hidden = true; tk2.dataset.sig = ''; } }
  tickHold(tk2 && cEv.length && !cab ? tk2 : tk);
}

let hold = null, holdTimer = 0, holdInit = false; const holdSeen = new Set();
// Tabbed out (Jo): the hold and the seat banner only count down while the page is on screen
const holdEl = () => { const t2 = document.getElementById('ticker2'); return t2 && !t2.hidden ? t2 : document.getElementById('ticker'); };
function endHold() { if (document.hidden) return; if (hold && Date.now() < hold.until) { holdTimer = setTimeout(endHold, hold.until - Date.now()); return; } hold = null; const t = holdEl(); t && tickHold(t); }
let hidAt = 0, lastWho = null;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hidAt = Date.now(); return; }
  const d = hidAt ? Date.now() - hidAt : 0; hidAt = 0; const now = Date.now();
  const cap = (u, max) => Math.min(u + d, now + max);
  if (hold) { hold.until = cap(hold.until, 60000); clearTimeout(holdTimer); holdTimer = setTimeout(endHold, hold.until - now); }
  const t = holdEl(); if (t) { const el = t.querySelector('.thold'); if (el) el.dataset.h = ''; tickHold(t); }
  seatQ.forEach(x => { x.until = cap(x.until, 120000); });
  if (lastWho) { clearTimeout(seatTimer); seatI = 0; const b = document.getElementById('seatb'); if (b) b.dataset.k = ''; drawSeatB(lastWho); }
});
function tickHold(tk) {
  if (document.hidden) return;
  const vp = tk.querySelector('.tvp'); if (!vp) return;
  let el = vp.querySelector('.thold');
  if (!hold || Date.now() > hold.until) { if (el) { clearInterval(el._rot); el.classList.add('out'); setTimeout(() => el.remove(), 500); } tk.classList.remove('held'); return; }
  tk.classList.add('held');
  if (!el) { el = document.createElement('div'); el.className = 'thold'; vp.appendChild(el); }
  // one winner at a time (Jo's bug: eight at once overlapped), rotating every 4s through the hold
  if (el.dataset.h !== hold.html) { el.dataset.h = hold.html; clearInterval(el._rot);
    const its = hold.items, many = its.length > 1;
    el.innerHTML = `<div class="thin"><span class="thk">${esc(hold.tag)}</span><span class="thslot"></span>${many ? '<span class="thn"></span>' : ''}</div><i class="thbar" style="animation-duration:${Math.max(1, (hold.until - Date.now()) / 1000)}s"></i>`;
    const slot = el.querySelector('.thslot'), num = el.querySelector('.thn'); let i = 0;
    const show = () => { slot.innerHTML = its[i].html; el.style.setProperty('--hc', its[i].col); slot.firstChild.classList.add('thsw'); if (num) num.textContent = `${i + 1} of ${its.length}`; i = (i + 1) % its.length; };
    show(); if (many) el._rot = setInterval(() => { if (!el.isConnected) return clearInterval(el._rot); show(); }, 4000); }
}
let panelSeat = null;
const panelPrev = new Map(), scorePrev = new Map(), barPrev = new Map(), racePrev = new Map(), sqPrev = new Map();
const ripDone = new Set(); // ripple plays once per opening of a seat (Jo), not on every 20s refresh
export function resetPanel() { panelSeat = null; ripDone.clear(); } // next draw counts up from 0 again
/* By polling station (Jo: "like this", from the Electoral Office results page). data/stations.json, grouped by building as there. */
function stationsHtml(c) {
  const st = (S.stations || {})[c.id];
  if (!st || !st.length) return '';
  const tot = {}; st.forEach(x => Object.entries(x.v).forEach(([k, n]) => tot[k] = (tot[k] || 0) + n));
  const order = Object.keys(tot).sort((a, b) => tot[b] - tot[a]);
  const nm = k => c.cand && c.cand[k] ? esc(c.cand[k]) : `${esc(P(k, c).short)} candidate`;
  const won = {}; st.forEach(x => { const t = order.filter(k => x.v[k] != null).sort((a, b) => x.v[b] - x.v[a]); if (t.length && (t.length < 2 || x.v[t[0]] > x.v[t[1]])) won[t[0]] = (won[t[0]] || 0) + 1; });
  const groups = []; st.forEach(x => { const g = groups[groups.length - 1]; if (g && g.b === x.b) g.s.push(x); else groups.push({b: x.b, s: [x]}); });
  const row = x => {
    const t = Object.values(x.v).reduce((a, b) => a + b, 0), top = Math.max(...Object.values(x.v));
    const ks = order.filter(k => x.v[k] != null);
    return `<div class="pst-s"><div class="pst-h"><span class="pst-c"><b>${esc(x.code)} · ${esc(x.place)}</b><small>Surnames ${esc(x.sn)}</small></span><span class="pst-bar">${ks.map(k => `<i style="width:${t ? x.v[k] / t * 100 : 0}%;background:${P(k, c).bg || P(k, c).color}"></i>`).join('')}</span><b class="pst-t">${fmt(t)}</b></div>
      <div class="pst-r">${ks.map(k => `<span class="${x.v[k] === top && t ? 'top' : ''}"><i style="background:${P(k, c).color}"></i><em>${nm(k)} <small>${esc(P(k, c).short)}</small></em><b>${fmt(x.v[k])}</b><small>${t ? (x.v[k] / t * 100).toFixed(1) : '0.0'}%</small></span>`).join('')}</div></div>`;
  };
  const sum = order.filter(k => won[k]).map(k => `<b style="color:${P(k, c).color}">${esc(P(k, c).short)} ${won[k]}</b>`).join(' · ');
  return `<div class="pst"><div class="hk">By polling station</div><p class="note pst-n">${st.length} polling stations · stations won: ${sum}</p>${groups.map(g => `<div class="pst-g"><div class="pst-gh"><b>${esc(g.b)}</b><small>${g.s.length}/${g.s.length} in</small></div>${g.s.map(row).join('')}</div>`).join('')}<p class="note">Source: Electoral Office results by polling station.</p></div>`;
}

/* 2019 vs 2026, village by village (Jo, 18 Dec): votes per party in each year and the change in share, from the two Electoral Office station lists */
function cmp19Html(c) {
  const o = (S.st19 || {})[c.id], st = (S.stations || {})[c.id];
  if (!o || !o.cmp || !st || !st.length) return '';
  const ks = ['DLP', 'UWP'];
  const rows = o.cmp.map(g => {
    const v26 = {}; st.filter(x => g.p26.includes(x.place)).forEach(x => Object.entries(x.v).forEach(([k, n]) => v26[k] = (v26[k] || 0) + n));
    const t19 = g.v19.DLP + g.v19.UWP, t26 = Object.values(v26).reduce((a, b) => a + b, 0);
    return {n: g.n, v19: g.v19, v26, t19, t26};
  }).filter(r => r.t19 && r.t26);
  if (!rows.length) return '';
  const sh = (v, t, k) => t ? (v[k] || 0) / t * 100 : 0;
  const w = r => { const a = Object.entries(r).sort((x, y) => y[1] - x[1]); return a.length && (a.length < 2 || a[0][1] > a[1][1]) ? a[0][0] : null; };
  const others = [...new Set(rows.flatMap(r => Object.keys(r.v26)))].filter(k => !ks.includes(k) && rows.some(r => r.v26[k]));
  const all = [...ks, ...others];
  const carried = {}; rows.forEach(r => { const k = w(r.v26); if (k) carried[k] = (carried[k] || 0) + 1; });
  const carry = Object.keys(carried).sort((a, b) => carried[b] - carried[a]).map(k => `<b style="color:${P(k, c).color}">${c.cand && c.cand[k] ? esc(c.cand[k]) : esc(P(k, c).short)} (${esc(P(k, c).short)}) ${carried[k]}</b>`).join(' · ');
  const flips = rows.filter(r => w(r.v19) && w(r.v26) && w(r.v19) !== w(r.v26)).length;
  const dot = k => k ? `<i class="c19d" style="background:${P(k, c).color}"></i>` : '<i class="c19d"></i>';
  const row = r => {
    const d = sh(r.v26, r.t26, 'DLP') - sh(r.v19, r.t19, 'DLP');
    const w9 = w(r.v19), w6 = w(r.v26), fl = w9 && w6 && w9 !== w6;
    return `<tr${fl ? ' class="c19f"' : ''}><th>${esc(r.n)}${fl ? ' <small>⇄ changed hands</small>' : ''}</th>
      <td>${dot(w9)}${ks.map(k => `<span>${esc(P(k, c).short)} ${fmt(r.v19[k] || 0)}</span>`).join('')}</td>
      <td>${dot(w6)}${all.filter(k => r.v26[k] != null && (ks.includes(k) || r.v26[k])).map(k => `<span>${esc(P(k, c).short)} ${fmt(r.v26[k])}</span>`).join('')}</td>
      <td class="${d >= 0 ? 'up' : 'dn'}" style="color:${P(d >= 0 ? 'DLP' : 'UWP', c).color}">${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}</td>
      <td>${r.t26 >= r.t19 ? '+' : '−'}${fmt(Math.abs(r.t26 - r.t19))}</td></tr>`;
  };
  return `<div class="pst c19"><div class="hk">Village by village: 2019 vs 2026</div><p class="note pst-n">Villages carried in 2026: ${carry}</p><p class="note pst-n">${rows.length} villages · ${flips ? `${flips} changed hands since 2019` : 'every village voted the same way as in 2019'}</p>
    <div class="c19w"><table class="c19t"><thead><tr><th>Village</th><th>2019</th><th>2026</th><th>DLP share ±</th><th>Votes ±</th></tr></thead><tbody>${rows.map(row).join('')}</tbody></table></div>
    <p class="note">The dot shows who carried the village. DLP share ± is the change in the DLP's share of the votes, in points. Votes ± is the change in votes cast for candidates. Villages are matched by name; surname groups and polling places changed between elections, so a few villages are combined. Source: Electoral Office results by polling station, 2019 and 2026.</p></div>`;
}

/* Jo (21 Dec): a minister's Cabinet post under the party name in the seat pop-up */
const cabRole = (c, k) => { const m = [...((S.cabinet || {}).list || []), ...(S.opposition ? [S.opposition] : [])].find(x => x.seat === c.id && x.k === k); return m ? `<small class="cabr">${esc(m.short || m.role)}</small>` : ''; };

/* Jo (21 Dec): the government banner lists the new Cabinet posts */
const gcab = () => { const l = S.cabinet && S.cabinet.list; if (!l || !l.length) return ''; const o = S.opposition, oc = o && S.DATA.find(x => x.id === o.seat); const opp = oc ? `<span class="gcl">Opposition</span><a class="gcm" href="#${slug(oc.name)}">${avatar(oc, o.k, 'pav gmav')}<span><b>${esc(o.name)}</b><small>${esc(o.tag || o.role)}</small></span></a>` : '';
  return `<div class="gcab"><span class="gcl">New Cabinet</span>${l.map(m => { const c = S.DATA.find(x => x.id === m.seat) || {}; return `<a class="gcm" href="#${slug(c.name || '')}">${c.cand ? avatar(c, m.k, 'pav gmav') : ''}<span><b>${esc(m.name)}</b><small>${esc(m.tag || m.role)}</small></span></a>`; }).join('')}${opp}</div>`; };

/* New Cabinet (Jo, 21 Dec): portfolios from election.json "cabinet", with each minister's 2026 photo */
function drawCabinet(cab) {
  const el = document.getElementById('cabinet'); if (!el) return;
  if (!cab || !cab.list || !cab.list.length) { el.hidden = true; return; }
  el.hidden = false;
  el.innerHTML = `<div class="sh"><h2>${esc(cab.title)}</h2><span>${cab.list.length} announced so far</span></div><div class="cabg">${cab.list.map(m => { const c = S.DATA.find(x => x.id === m.seat) || {}; return `<a class="cabc" href="#${slug(c.name || '')}" style="--pc:${P(m.k, c).color}">${c.cand ? avatar(c, m.k, 'pav cabp') : ''}<span><b>${esc(m.hon)} ${esc(m.name)}</b><small>${esc(c.name || '')}</small><em>${esc(m.role)}</em></span></a>`; }).join('')}</div>${(() => { const o = S.opposition, c = o && S.DATA.find(x => x.id === o.seat); return c ? `<div class="sh cabo"><h3>Opposition</h3></div><div class="cabg"><a class="cabc" href="#${slug(c.name)}" style="--pc:${P(o.k, c).color}">${avatar(c, o.k, 'pav cabp')}<span><b>${esc(o.hon)} ${esc(o.name)}</b><small>${esc(c.name)}</small><em>${esc(o.role)}</em></span></a></div>` : ''; })()}${cab.note ? `<p class="note">${esc(cab.note)}</p>` : ''}`;
}

export function drawPanel() {
  const c = S.DATA.find(x => x.id === S.sel);
  const el = document.getElementById('panel');
  if (!c) { el.innerHTML = '<p>Pick a constituency on the map.</p>'; return; }
  const yv = /^y(\d{4})$/.exec(S.VIEW);
  if (yv && c.past && c.past[yv[1]]) { el.innerHTML = pastPanel(c, yv[1]); growBars([...el.querySelectorAll('.pp-bar i')], new Map()); return; }
  const r = res(c), ch = chg(c, r), w = swing(c), prev = top19(c);
  const head = r.unopp ? `<b style="color:${P(r.lead, c).color}">${esc(P(r.lead, c).short)} wins unopposed</b> · ${ch.t}` : r.lead ? `<b style="color:${P(r.lead, c).color}">${esc(P(r.lead, c).short)} ${r.won ? 'wins' : r.proj ? 'projected to win' : r.likely ? 'likely to win' : 'leads'}</b>${r.proj || r.likely ? ` · leads by ${cu(r.margin, 0, 'mg')} votes${ch.k === 'gain' ? ' · would be a gain' : ''}${r.auto ? ' · <span class="autonote">Projection based on votes still to count</span>' : ''}` : ` by ${cu(r.margin, 0, 'mg')} votes · ${ch.t}`}${r.close ? ' · ' + CLOSE : ''}` : r.tie ? `<b>Tied</b> at ${cu(r.rows[0].v, 0, 'mg')} votes each · ${CLOSE}` : 'No votes reported yet';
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
    const old2 = ['2014', '2009'].map(y => { const s = shareOf(c, y, k); return s != null ? `${s.toFixed(1)}% in ${y}` : ''; }).filter(Boolean).join(' · ');
    const l22 = (y22(c, k) ? `<small class="y22">${y22(c, k)}</small>` : '') + (old2 ? `<small class="y22">${old2}</small>` : '');
    if (!r.tot) return (rec(c, k, 'y19') || (old == null ? 'Did not stand in 2019' : `${old.toFixed(1)}% in 2019${prev === k ? ' (won)' : ''}`)) + l22;
    const now = pct(r.rows.find(x => x.k === k).v);
    if (old == null) return `<b>${cu(now, 1, 'pc' + k)}%</b> · new since 2019` + l22;
    const d = now - old;
    return `<b>${cu(now, 1, 'pc' + k)}%</b> · <span class="${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '+' : '−'}${Math.abs(d).toFixed(1)}</span> vs 2019` + l22;
  };
  const side = (x, right) => {
    const won = r.won && x.k === r.lead, pj = !r.won && r.proj && x.k === r.lead;
    return `<div class="hs${right ? ' r' : ''}${pj ? ' hproj' : ''}" style="--pc:${P(x.k, c).color}">${pj ? `<span class="cxav">${avatar(c, x.k, 'hav')}${ripDone.has(c.id + x.k) ? '' : (ripDone.add(c.id + x.k), '<i class="rip"></i><i class="rip"></i><i class="rip"></i>')}</span>` : avatar(c, x.k, 'hav')}<div class="hn"><b>${won ? fwName(nameOf(x.k)) : pj ? `<span class="pjn">${nameOf(x.k)}</span>` : nameOf(x.k)}${mark(c, x.k, r)}${callBadge(r, x.k)}</b><small style="color:${P(x.k, c).color}">${esc(P(x.k, c).name)}</small>${cabRole(c, x.k)}</div></div>`;
  };
  let duel;
  if (r.unopp || r.rows.length === 1) {
    const x = r.rows[0];
    duel = `<div class="h2h solo">${side(x)}<div class="hbig" style="color:${P(x.k, c).color}">${r.unopp ? 'Unopposed' : r.tot ? cu(x.v, 0, 'v' + x.k) : '–'}${gainTag(c, x.k)}</div><div class="bar"><span style="width:100%;background:${P(x.k, c).bg}"></span></div><div class="sub"><span>${r.unopp ? 'No other candidate was nominated' : note(x.k)}</span></div></div>`;
  } else {
    const [A, B] = r.rows, others = r.tot - A.v - B.v;
    const big = x => `<span class="hbig" style="color:${r.tot ? P(x.k, c).color : 'var(--mute)'}">${r.tot ? cu(x.v, 0, 'v' + x.k) : '–'}${gainTag(c, x.k)}</span>`;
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
  const restHtml = rest.length ? `<div class="hrest"><div class="hk">Also standing</div>${rest.map(x => `<div class="hr">${avatar(c, x.k, 'av3')}<span>${nameOf(x.k)}${mark(c, x.k, r)}<small style="color:${P(x.k, c).color}">${esc(P(x.k, c).name)}</small><small class="y22">${[rec(c, x.k, 'y19'), y22(c, x.k)].filter(Boolean).map(esc).join(' · ')}</small></span><b>${r.tot ? `${cu(x.v, 0, 'v' + x.k)}${gainTag(c, x.k)}<small>${cu(pct(x.v), 1, 'pc' + x.k)}%</small>` : ''}</b></div>`).join('')}</div>` : '';
  const back = where => `<button class="backmap ${where}" type="button" data-back><span aria-hidden="true">←</span> Back to map</button>`;
  el.innerHTML = `${back('top')}<span class="chip">${stat(c)}</span>${freshTag(c)}${ch.k === 'gain' && r.won ? '<em class="flip">Flip</em>' : ''}
    <h2>${esc(c.name)}</h2><div>${head}</div>
    ${duel}${restHtml}
    ${r.unopp || !r.tot ? '' : isCount(c) && !pdone ? `<div class="note" style="margin:4px 0 0">Counting · ${fmt(r.tot)} votes so far</div>` : `<div class="rep"><span style="width:${pdone}%"></span></div><div class="note" style="margin:4px 0 0">${cu(pdone, 0, 'pd')}% of ballot boxes counted</div>`}${c.note ? `<p class="note">${esc(c.note)}</p>` : ''}
    <div class="past"><div class="hk">Past elections</div><div class="pgrid">${[...PAST.map(y => ({y, ...pastRes(c, y)})), ...byFor(c).reverse().map(q => ({...q, bye: true}))].sort((a, b) => a.y - b.y).map(q => `<span class="py${q.bye ? ' pbye' : ''}"><i>${q.y}${q.bye ? ' by-election' : ''}</i>${q.none ? '<b>N/A</b>' : `<b style="color:${P(q.k, c).color}">${esc(pname(q.k))}</b>${q.unopp ? 'Unopposed' : q.nov ? 'Won' : `Won by ${fmt(q.m)}`}`}${q.top && q.top.length > 1 ? `<small>${q.top.map(([k, v]) => `${esc(pname(k))} ${fmt(v)}`).join(' · ')}</small>` : ''}${q.y === '2022' && !q.bye ? '<small>UWP boycotted</small>' : ''}${q.bye && q.by.cast && q.by.registered ? `<small>Turnout ${(q.by.cast / q.by.registered * 100).toFixed(1)}%</small>` : ''}${q.bye && q.by.prelim ? '<small>Preliminary count</small>' : ''}</span>`).join('')}</div></div>
    ${r.tot ? `<div class="hist" style="border-top:1px solid var(--line);padding-top:12px">
      <span class="swx">${w ? `<b><span style="color:${P(w.k, c).color}">${esc(P(w.k, c).short)}</span> up ${Math.abs(w.v).toFixed(1)} points</b>Change since ${BASE}<small>${swingWhy(c, w)}</small>` : oneSide(c, r)}</span>
      <span><b>${cu(r.tot, 0, 'tot')}</b>Votes counted</span>
      ${c.reg ? `<span><b>${cu(c.reg, 0, 'reg')}</b>Registered voters</span>` : ''}
      ${c.reg ? `<span><b>${r.tot ? cu(r.tot / c.reg * 100, 1, 'to') + '%' : '–'}</b>Turnout so far</span>` : ''}
    </div>` : ''}${r.tot ? stationsHtml(c) + cmp19Html(c) : ''}<div class="pfoot">${shareBar(c)}${back('bottom')}</div>`;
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
    const who = r.lead ? `<span class="dot" style="background:${r.won ? P(r.lead, c).bg : stripe(r.lead, c)}"></span><b>${esc(P(r.lead, c).short)}</b>${r.won ? '' : r.proj || r.likely ? callBadge(r, r.lead) : r.close ? ' ' + CLOSE : ' leading'}` : r.tie ? `<b>Tied</b> ${CLOSE}` : 'No votes yet';
    return `<tr data-id="${esc(c.id)}" class="${c.id === S.sel ? 'on' : ''}" tabindex="0"><td><b>${esc(c.name)}</b>${freshTag(c)}</td><td>${who}</td><td class="n">${r.unopp ? 'Unopposed' : r.tie ? 'Tied' : r.tot ? `${fmt(r.margin)} (${r.mp.toFixed(1)} pts)` : ''}</td><td>${ch.k === 'gain' ? `<b>${ch.t}</b><em class="flip">Flip</em>` : ch.t}${w ? `<br><small style="color:var(--mute)">${esc(P(w.k, c).short)} up ${Math.abs(w.v).toFixed(1)} pts since ${BASE}</small>` : ''}<br><small style="color:var(--mute)">2022: ${esc(res22(c))}</small>${['2014', '2009'].map(y => { const q = pastRes(c, y); return q.k ? `<br><small style="color:var(--mute)">${y}: ${esc(pname(q.k))} won by ${fmt(q.m)} votes</small>` : ''; }).join('')}</td><td>${stat(c)}</td></tr>`;
  }).join('') || '<tr><td colspan="5">No constituencies match.</td></tr>';
}

/* A past year's result in a seat (Jo: "Who won in" tabs, with faces). Candidates and votes: constituencies.json "past".
   A face is the 2026 photo when the same person stands again, or img/past/<name-slug>.jpg listed in election.json "pastPhotos". */
const OTHERN = {DFP: 'Dominica Freedom Party', PDM: "People's Democratic Movement", DPP: 'Dominica Progressive Party'};
const normName = n => String(n || '').toLowerCase().replace(/[“"][^”"]*[”"]|\(.*?\)|\b(dr|hon)\.?\s/g, ' ').replace(/[^a-z\s-]/g, ' ').split(/\s+/).filter(w => w.length > 1);
const sameName = (a, b) => { const x = normName(a), y = normName(b); return x.length && y.length && x[0] === y[0] && x[x.length - 1] === y[y.length - 1]; };
function pastFace(name, k, cls) {
  let src = '';
  for (const s of S.DATA) for (const [pk, n] of Object.entries(s.cand || {})) if (!src && sameName(n, name)) src = (s.photo && s.photo[pk]) || `img/candidates/${s.id}-${pk}.jpg?v=4`;
  if (!src && (S.pastPhotos || []).includes(slug(name))) src = `img/past/${slug(name)}.jpg`;
  const p = P(k);
  return `<span class="${cls}" style="background:${p.bg || p.color}">${esc(initials(name).toUpperCase())}${src ? `<img class="cphoto" src="${esc(src)}" alt="" loading="lazy">` : ''}</span>`;
}
function pastPanel(c, y) {
  const d = c.past[y], rows = d.c, tot = rows.reduce((a, x) => a + (x[2] || 0), 0);
  const back = where => `<button class="backmap ${where}" type="button" data-back><span aria-hidden="true">←</span> Back to map</button>`;
  const pn = k => S.parties[k] ? P(k).name : OTHERN[k] || k, ps = k => S.parties[k] ? P(k).short : pname(k);
  const w = rows[0], ru = rows[1], m = ru ? w[2] - ru[2] : 0;
  const head = d.unopp ? `<b style="color:${P(w[1]).color}">${esc(ps(w[1]))} won unopposed</b>` : `<b style="color:${P(w[1]).color}">${esc(ps(w[1]))} won</b> by ${fmt(m)} votes`;
  const big = (x, win) => `<div class="pp-c${win ? ' win' : ''}">${pastFace(x[0], x[1], 'hav')}<div class="hn"><b>${esc(x[0])}${win ? ' <span class="pp-w">Won</span>' : ''}</b><small style="color:${P(x[1]).color}">${esc(pn(x[1]))}</small>
    ${x[2] != null ? `<span class="pp-v">${fmt(x[2])} votes · ${(x[2] / tot * 100).toFixed(1)}%</span><span class="pp-bar"><i class="grow" style="width:${(x[2] / tot * 100).toFixed(1)}%;background:${P(x[1]).color}"></i></span>` : ''}</div></div>`;
  const rest = rows.slice(2);
  const note = y === '2022' && !c.u22 ? '<p class="note">The UWP boycotted the 2022 election.</p>' : y === '2022' ? '<p class="note">Elected unopposed: no vote was held in this seat in 2022. The UWP boycotted the election.</p>' : y === '2014' ? '<p class="note">2014 votes are the preliminary count.</p>' : '';
  return `${back('top')}<span class="chip pp-chip">${y} result</span>
    <h2 class="ptitle">${esc(c.name)}</h2><p class="phead">${head}${tot && !d.unopp ? ` · ${fmt(tot)} votes cast` : ''}</p>
    <div class="pp">${big(w, true)}${ru ? big(ru) : ''}${rest.map(x => big(x)).join('')}</div>${note}
    <p class="pp-now"><button type="button" class="pp-26" data-v26>See the 2026 race in ${esc(c.name)} →</button></p>
    <div class="pfoot">${back('bottom')}</div>`;
}

/* Loud call alerts (Jo): when a seat is projected or declared, a big banner drops in and stays for 90 seconds.
   The first read of the page only sets the starting point, so visitors aren't hit with old calls. */
const callSeen = new Map(); let callInit = false;
// Each call pops up once per visitor (Jo): remembered in this browser, so a refresh doesn't repeat it
const SEENK = 'calls-seen' + (new URLSearchParams(location.search).has('test') ? '-test' : '');
const seenCalls = (() => { try { return new Set(JSON.parse(localStorage.getItem(SEENK) || '[]')); } catch { return new Set(); } })();
const markSeen = keys => { keys.forEach(k => seenCalls.add(k)); try { localStorage.setItem(SEENK, JSON.stringify([...seenCalls].slice(-200))); } catch {} };
function callAlerts(who, evs = []) {
  lastWho = who;
  const box = document.getElementById('calls'); if (!box) return;
  let fresh = [];
  for (const c of S.DATA) {
    const r = res(c); if (r.unopp) continue;
    const st = r.won ? 'declared' : r.proj ? 'projected' : '';
    const was = callSeen.get(c.id) || ''; callSeen.set(c.id, st);
    if (callInit && st && st !== was) fresh.push({c, r, st});
  }
  if (!callInit) {
    if (!(S.sheetLoads || S.MODE === 'demo')) { callSeen.clear(); return; } // wait for the first real data read
    callInit = true;
    // Opening or refreshing the page (Jo): show calls from the last 10 minutes that this visitor hasn't seen yet
    const dm = new Date(Date.now() - 4 * 3600e3), nowM = dm.getUTCHours() * 60 + dm.getUTCMinutes();
    const recent = new Set(evs.filter(e => e.s && /^\d{1,2}:\d{2}$/.test(e.t || '')).filter(e => { const [h, m] = e.t.split(':').map(Number); return (nowM - (h * 60 + m) + 1440) % 1440 <= 10; }).map(e => e.id));
    for (const c of S.DATA) { const r = res(c); if (r.unopp || !recent.has(c.id)) continue; const st = r.won ? 'declared' : r.proj ? 'projected' : ''; if (st) fresh.push({c, r, st}); }
  }
  // a reset (no calls left on the page) forgets what this browser has seen, so a fresh test run shows its banners again
  if (S.sheetLoads && seenCalls.size && !S.DATA.some(c => { const r = res(c); return !r.unopp && (r.won || r.proj); })) { seenCalls.clear(); markSeen([]); }
  // A call taken back (status cleared) can be made again and shows again (Jo, 17 Dec: "redo the Nassief declaration")
  if (S.sheetLoads) { const byS = Object.fromEntries(S.DATA.map(c => [c.id, c.status])); let ch = false; for (const k of [...seenCalls]) { const [id, st] = k.split(':'); if (byS[id] && byS[id] !== st) { seenCalls.delete(k); ch = true; } } if (ch) markSeen([]); }
  fresh = fresh.filter(f => !seenCalls.has(f.c.id + ':' + f.st)); markSeen(fresh.map(f => f.c.id + ':' + f.st));
  if (!fresh.length) return;
  // Seat calls (Jo, 15 Dec): a TV-style banner under the government one, instead of the pop-up.
  // Stays 2 minutes; several calls rotate every 6 s.
  const now = Date.now();
  seatQ = seatQ.filter(x => x.until > now && !fresh.some(f => f.c.id === x.c.id));
  // Jo (16 Dec): no map pop-up for projected winners, only for declared ones. Projections still show in the roll, reels and Just in.
  fresh.filter(f => f.st === 'declared').forEach(f => seatQ.unshift({...f, until: now + 120000}));
  seatI = 0; drawSeatB(who);
}
let seatQ = [], seatI = 0, seatTimer = 0;
// Close the seat banner (Jo): its X, or any click outside it. A click outside still does what it was for.
document.addEventListener('click', e => { const el = document.getElementById('seatb'); if (!el || el.hidden || el.classList.contains('out')) return;
  const x = e.target.closest('#seatb .sbx'); if (!x && el.contains(e.target)) return;
  if (x) { e.preventDefault(); e.stopPropagation(); }
  seatQ = []; clearTimeout(seatTimer); el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out'); el.innerHTML = ''; }, 400); }, true);
const BALLOT = '<svg class="gchk" viewBox="0 0 60 60" aria-hidden="true"><rect class="gbx" x="5" y="5" width="50" height="50" rx="5"/><path class="gx1" d="M15 15 L45 45"/><path class="gx2" d="M45 15 L15 45"/><path class="gck" d="M16 31 L26 41 L45 19"/></svg>';
// Jo: like a real ballot paper, the party's symbol with the box beside it: X marked, then it turns into the tick
const ballot = (c, k) => { const d = SYMS[symOf(c, k)]; if (!d) return BALLOT;
  return `<svg class="gchk gbal" viewBox="0 0 124 60" aria-hidden="true"><rect class="gpap" x="1" y="1" width="122" height="58" rx="6"/><g class="gsg"><g transform="translate(7,6) scale(2)"><path class="gsym" pathLength="1" d="${d}"/></g></g><line class="gsep" x1="60" y1="8" x2="60" y2="52"/><g class="gbg"><rect class="gbx" x="5" y="5" width="50" height="50" rx="5"/><path class="gx1" d="M15 15 L45 45"/><path class="gx2" d="M45 15 L15 45"/><path class="gck" d="M16 31 L26 41 L45 19"/></g></svg>`; };
function drawSeatB(who) {
  const el = document.getElementById('seatb'); if (!el) return;
  clearTimeout(seatTimer);
  if (document.hidden) return; // tabbed out: keep the queue and its time left until the page is back on screen
  // Jo: the banner sits on the map itself, compact, so the map stays in view
  const mb = document.querySelector('#map-card .mapbox'); if (mb && el.parentNode !== mb) { mb.prepend(el); el.classList.add('onmap'); }
  const now = Date.now(); seatQ = seatQ.filter(x => x.until > now);
  if (!seatQ.length) { if (!el.hidden) { el.classList.add('out'); setTimeout(() => { el.hidden = true; el.classList.remove('out'); el.innerHTML = ''; }, 400); } return; }
  if (seatI >= seatQ.length) seatI = 0;
  const {c, r, st} = seatQ[seatI], k = r.won || r.proj, p = P(k, c), dec = st === 'declared', n = seatQ.length;
  const nm = `<span class="gsh">${who(c, k)}</span>`;
  el.hidden = false; el.style.setProperty('--gc', p.color); el.classList.toggle('gproj', !dec);
  el.innerHTML = `<div class="gtop">${avatar(c, k, 'hav sbav')}<span class="gnw"><span class="gnr"><b class="gname sbn">${dec ? fwName(nm) : nm}</b>${ballot(c, k)}</span><small class="gpf">(${esc(p.name)})</small></span><a class="gmap" href="#${slug(c.name)}">See the seat <span aria-hidden="true">›</span></a><button type="button" class="sbx" aria-label="Close">×</button></div><div class="gline">${dec ? 'Wins' : 'Projected winner in'} ${esc(c.name)}</div><div class="gfoot"><span class="gtag">767 Decides ${dec ? 'result' : 'projection'}</span>${dec ? '' : '<span class="gsub">Unofficial</span>'}${n > 1 ? `<span class="sbc">${seatI + 1} of ${n}</span>` : ''}</div><i class="sbt" style="animation-duration:${Math.max(1, (seatQ[seatI].until - now) / 1000)}s"></i>`;
  el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
  const next = Math.min(n > 1 ? 6000 : Infinity, seatQ[seatI].until - now);
  seatTimer = setTimeout(() => { seatI++; drawSeatB(who); }, Math.max(500, next));
}

// Swing in plain words (Jo): "UWP had 22.8% of the DLP and UWP vote in 2019 and has 42.5% now"
/* no DLP v UWP contest (e.g. no UWP candidate): show the change in one party's share of the whole vote since 2019 */
function oneSide(c, r) {
  const v = c.votes || {}, p = c.p19 || {}, t19 = Object.values(p).reduce((a, b) => a + b, 0);
  const k = ['DLP', 'UWP'].find(k => (c.cand || {})[k] && v[k] > 0 && p[k]);
  if (!k || !r.tot || !t19) return `<b>N/A</b>Change since ${BASE}<small>${(c.cand || {}).UWP && (c.cand || {}).DLP ? 'Shown once both DLP and UWP have votes' : 'Shown once votes are counted'}</small>`;
  const now = v[k] / r.tot * 100, then = p[k] / t19 * 100, d = now - then, miss = ['DLP', 'UWP'].find(q => q !== k && !(c.cand || {})[q]);
  return `<b><span style="color:${P(k, c).color}">${esc(P(k, c).short)}</span> ${d >= 0 ? 'up' : 'down'} ${Math.abs(d).toFixed(1)} points</b>Change in ${esc(P(k, c).short)} share since ${BASE}<small>${esc(P(k, c).short)} had ${then.toFixed(1)}% of the vote here in ${BASE}, and has ${now.toFixed(1)}% so far.${miss ? ` There is no ${esc(P(miss).short)} candidate this time.` : ''}</small>`;
}
function swingWhy(c, w) {
  const p = c.p19 || {}, v = c.votes || {}, k = w.k;
  const then = p[k] / ((p.DLP || 0) + (p.UWP || 0)) * 100, now = v[k] / ((v.DLP || 0) + (v.UWP || 0)) * 100;
  return `${esc(P(k, c).short)} had ${then.toFixed(1)}% of the DLP and UWP vote here in ${BASE}, and has ${now.toFixed(1)}% so far.`;
}

/* Stats roll (Jo): one fact at a time across the whole bar, with pause/play (Jo) */
let srT, srAt = 0, srPause = false, srLeft = 0, srStart = 0;
function statRoll(tk, sf, byId) {
  if (tk.dataset.sig === 'sr' + sf.sig) return; tk.dataset.sig = 'sr' + sf.sig; tk.hidden = false;
  tk.classList.add('srl');
  tk.innerHTML = `<span class="tlab">Fun facts</span><div class="srbox"></div><button type="button" class="srp" aria-label="Pause">${PAUSE}</button>`;
  const box = tk.querySelector('.srbox'), btn = tk.querySelector('.srp');
  const next = () => { srAt++; show(); };
  const run = ms => { clearTimeout(srT); srLeft = ms; srStart = Date.now(); srT = setTimeout(next, ms); };
  const show = () => { const f = sf.items[srAt % sf.items.length], c = f.id && byId[f.id], r = c && res(c);
    const col = r && r.won ? P(r.won, c).color : 'var(--seq)', ms = Math.max(8000, f.html.replace(/<[^>]+>/g, '').length * 95);
    box.style.setProperty('--fc', col); box.style.setProperty('--fd', ms + 'ms');
    box.innerHTML = `<a class="srin" href="#${c ? slug(c.name) : 'stats'}"><span class="srq" aria-hidden="true">i</span><span class="srt">${f.html}</span></a><i class="srbar"></i>`;
    box.classList.toggle('paused', srPause); if (!srPause) run(ms); else srLeft = ms; };
  btn.onclick = () => { srPause = !srPause; box.classList.toggle('paused', srPause); btn.innerHTML = srPause ? PLAY : PAUSE; btn.setAttribute('aria-label', srPause ? 'Play' : 'Pause');
    if (srPause) { clearTimeout(srT); srLeft = Math.max(0, srLeft - (Date.now() - srStart)); } else run(srLeft || 1); };
  show();
}
export const PAUSE = '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><rect x="4" y="3" width="4" height="14" rx="1" fill="currentColor"/><rect x="12" y="3" width="4" height="14" rx="1" fill="currentColor"/></svg>';
export const PLAY = '<svg viewBox="0 0 20 20" width="14" height="14" aria-hidden="true"><path d="M6.5 3.5l10 6.5-10 6.5z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
