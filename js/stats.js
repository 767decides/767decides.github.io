/* Stats (Jo, 17 Dec): numbers worked out from the results on this page. Facts only, no ratings.
   Everything is computed in the browser from S.DATA, so it follows the Sheet as it changes. */
import { S } from './state.js?v=1217025416';
import { esc, fmt, P, res, top19, slug, BASE } from './util.js?v=1217025416';

const pc = (x, d = 1) => (isFinite(x) ? x : 0).toFixed(d) + '%';
const sgn = (x, d = 1) => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x).toFixed(d);
const sum = a => a.reduce((s, x) => s + x, 0);
const med = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : 0; };
const nm = (c, k) => esc((c.cand || {})[k] || `${P(k).short} candidate`);
const lnk = c => `<a href="#${slug(c.name)}" data-id="${esc(c.id)}">${esc(c.name)}</a>`;
const pty = k => `<b style="color:${P(k).color}">${esc(P(k).short)}</b>`;

export function drawStats() {
  const box = document.getElementById('statsbody'); if (!box) return;
  const seats = S.DATA.map(c => ({ c, r: res(c) }));
  const polled = seats.filter(s => !s.r.unopp && s.r.tot > 0);
  const won = seats.filter(s => s.r.won);
  if (!polled.length) { box.innerHTML = '<p class="note">Stats appear here once results are in.</p>'; return; }
  const all = polled.length + seats.filter(s => s.r.unopp).length === S.DATA.length && won.length === S.DATA.length;

  /* national totals */
  const V = {}; for (const { c } of polled) for (const [k, v] of Object.entries(c.votes || {})) if (+v > 0 && ((c.cand || {})[k])) V[k] = (V[k] || 0) + +v;
  const T = sum(Object.values(V));
  const W = {}; for (const { r } of won) W[r.won] = (W[r.won] || 0) + 1;
  const ks = Object.keys(S.parties).filter(k => V[k] || W[k]).sort((a, b) => (W[b] || 0) - (W[a] || 0) || (V[b] || 0) - (V[a] || 0));
  const nSeats = S.DATA.length, nWon = won.length;
  const stood = k => seats.filter(s => (s.c.cand || {})[k]).length;
  const h19 = (S.history || []).find(h => h.year === BASE) || { share: {}, seats: {} };

  /* disproportionality and party counts */
  const vs = k => (V[k] || 0) / T * 100, ss = k => (W[k] || 0) / (nWon || 1) * 100;
  const gall = Math.sqrt(sum(ks.map(k => (vs(k) - ss(k)) ** 2)) / 2);
  const lh = sum(ks.map(k => Math.abs(vs(k) - ss(k)))) / 2;
  const enpV = 1 / sum(ks.map(k => (vs(k) / 100) ** 2)), enpS = 1 / sum(ks.map(k => (ss(k) / 100) ** 2));

  /* margins */
  const mg = polled.filter(s => s.r.lead && s.r.rows.length > 1).map(s => ({ ...s, m: s.r.margin, mp: s.r.mp, sh: s.r.rows[0].v / s.r.tot * 100 }));
  const byM = [...mg].sort((a, b) => a.mp - b.mp);
  const flipNeed = s => Math.floor(s.m / 2) + 1;

  /* wasted votes: every vote for a loser, plus the winner's votes beyond what was needed to win */
  const wasted = {}, usedV = {};
  for (const s of mg) for (const [i, row] of s.r.rows.entries()) {
    if (!row.v) continue;
    const w = i === 0 ? row.v - (s.r.rows[1].v + 1) : row.v;
    wasted[row.k] = (wasted[row.k] || 0) + w; usedV[row.k] = (usedV[row.k] || 0) + row.v;
  }

  /* swing since 2019 (DLP v UWP, seats where both stood both times) */
  const sw = polled.filter(s => (s.c.p19 || {}).DLP && (s.c.p19 || {}).UWP && (s.c.votes || {}).DLP > 0 && (s.c.votes || {}).UWP > 0 && (s.c.cand || {}).UWP && (s.c.cand || {}).DLP)
    .map(s => { const p = s.c.p19, v = s.c.votes, a = p.DLP / (p.DLP + p.UWP) * 100, b = v.DLP / (v.DLP + v.UWP) * 100;
      const d19 = p.DLP / (p.DLP + p.UWP + (p.IND || 0)) * 100, t = s.r.tot, d26 = v.DLP / t * 100, u19 = p.UWP / (p.DLP + p.UWP + (p.IND || 0)) * 100, u26 = v.UWP / t * 100;
      return { ...s, two: b - a, butler: ((u26 - u19) - (d26 - d19)) / 2 }; });
  const swAvg = sw.length ? sum(sw.map(s => s.two)) / sw.length : 0;
  const swDLP19 = sum(sw.map(s => s.c.p19.DLP)), swUWP19 = sum(sw.map(s => s.c.p19.UWP));
  const swDLP26 = sum(sw.map(s => s.c.votes.DLP)), swUWP26 = sum(sw.map(s => s.c.votes.UWP));
  const swPool = swDLP26 / (swDLP26 + swUWP26) * 100 - swDLP19 / (swDLP19 + swUWP19) * 100;

  /* turnout: votes cast against the register, and against 2019 */
  const reg = S.REG && S.REG.total;
  const cast19 = sum(polled.map(s => sum(Object.values(s.c.p19 || {})))), castAll = T;
  const vsT = polled.filter(s => s.c.p19).map(s => ({ ...s, t19: sum(Object.values(s.c.p19)), d: s.r.tot - sum(Object.values(s.c.p19)) })).filter(s => s.t19);

  /* changes of hands */
  const flips = won.filter(s => !s.r.unopp && top19(s.c) && top19(s.c) !== s.r.won);

  /* tiles */
  const big = (v, l, sub = '') => `<div class="stile"><b>${v}</b><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const lead = ks[0], maj = Math.floor(nSeats / 2) + 1;
  const tiles = [
    big(fmt(T), 'Votes for candidates', `${polled.length} contested seats${seats.some(s => s.r.unopp) ? ', 1 unopposed' : ''}`),
    reg ? big(pc(T / reg * 100), 'Of the register voted', `${fmt(T)} of ${fmt(reg)} electors. Includes electors in uncontested seats`) : '',
    lead && W[lead] ? big(`${W[lead]} of ${nSeats}`, `${esc(P(lead).short)} seats`, W[lead] >= maj ? `A majority of ${W[lead] * 2 - nSeats} (${W[lead] - maj + 1} above the 11 needed)` : `${maj - W[lead]} short of 11`) : '',
    big(fmt(Math.round(med(mg.map(s => s.m)))), 'Median winning margin', `votes; mean ${fmt(Math.round(sum(mg.map(s => s.m)) / (mg.length || 1)))}`),
    big(gall.toFixed(1), 'Gallagher index', 'How far seat shares sit from vote shares (0 = exact)'),
    big(enpV.toFixed(2), 'Effective parties (votes)', `${enpS.toFixed(2)} by seats`),
  ].join('');

  /* party table */
  const prow = k => {
    const v = V[k] || 0, w = W[k] || 0, st = stood(k), d19 = h19.share[k] != null ? vs(k) - h19.share[k] : null, s19 = h19.seats[k] || 0;
    const per = w ? fmt(Math.round(v / w)) : '–';
    const avg = st ? sum(polled.filter(s => (s.c.cand || {})[k]).map(s => ((s.c.votes || {})[k] || 0) / s.r.tot * 100)) / polled.filter(s => (s.c.cand || {})[k]).length : 0;
    return `<tr><th>${pty(k)} <small>${esc(P(k).name || '')}</small></th><td>${fmt(v)}</td><td>${pc(vs(k))}${d19 != null ? ` <small>${sgn(d19)}</small>` : ''}</td><td>${w}${w - s19 ? ` <small>${sgn(w - s19, 0)}</small>` : ''}</td><td>${pc(ss(k))}</td><td>${sgn(ss(k) - vs(k))}</td><td>${st}</td><td>${pc(avg)}</td><td>${per}</td><td>${fmt(wasted[k] || 0)} <small>${pc((wasted[k] || 0) / (v || 1) * 100, 0)}</small></td></tr>`;
  };
  const ptable = `<div class="tscroll"><table class="stbl"><thead><tr><th>Party</th><th>Votes</th><th>Share <small>vs ${BASE}</small></th><th>Seats <small>vs ${BASE}</small></th><th>Seat share</th><th>Seats minus votes <small>pts</small></th><th>Seats contested</th><th>Average share where standing</th><th>Votes per seat won</th><th>Wasted votes</th></tr></thead><tbody>${ks.map(prow).join('')}</tbody></table></div>
    <p class="note">Wasted votes are votes for losing candidates, plus a winner's votes beyond the one more than the runner-up. Seat shares count all ${nWon} seats won, including any won unopposed. Party shares in ${BASE} are national totals from that election.</p>`;

  /* margins list */
  const mrow = s => `<li>${lnk(s.c)} <span>${pty(s.r.lead)} ${nm(s.c, s.r.lead)} over ${pty(s.r.rows[1].k)}, by <b>${fmt(s.m)}</b> votes (${s.mp.toFixed(1)} pts)</span></li>`;
  const close = byM.slice(0, 5), safe = byM.slice(-5).reverse();
  const flipSum = close.slice(0, 3);
  const bands = [[0, 5], [5, 10], [10, 20], [20, 40], [40, 101]].map(([a, b]) => ({ a, b, n: mg.filter(s => s.mp >= a && s.mp < b).length }));
  const marg = `<div class="stwo"><div><h3 class="subh">Closest seats</h3><ol class="stl">${close.map(mrow).join('')}</ol>
      <p class="note">If ${flipSum.map(s => `${fmt(flipNeed(s))} voter${flipNeed(s) === 1 ? '' : 's'} in ${esc(s.c.name)}`).join(', ')} had voted for the runner-up instead, those ${flipSum.length} seats would have changed hands: ${fmt(sum(flipSum.map(flipNeed)))} voters in all.</p></div>
    <div><h3 class="subh">Biggest wins</h3><ol class="stl">${safe.map(mrow).join('')}</ol></div></div>
    <h3 class="subh">Seats by winning margin</h3><div class="sbands">${bands.map(b => `<div><b>${b.n}</b><span>${b.b > 100 ? `${b.a}+ pts` : `${b.a}–${b.b} pts`}</span></div>`).join('')}</div>`;

  /* winners' shares */
  const wsh = [...mg].sort((a, b) => b.sh - a.sh);
  const under50 = mg.filter(s => s.sh < 50);
  const winners = `<ul class="stl">
    <li><span>Highest share for a winner: ${lnk(wsh[0].c)}, ${nm(wsh[0].c, wsh[0].r.lead)} (${pty(wsh[0].r.lead)}) with <b>${pc(wsh[0].sh)}</b></span></li>
    <li><span>Lowest share for a winner: ${lnk(wsh[wsh.length - 1].c)}, ${nm(wsh[wsh.length - 1].c, wsh[wsh.length - 1].r.lead)} (${pty(wsh[wsh.length - 1].r.lead)}) with <b>${pc(wsh[wsh.length - 1].sh)}</b></span></li>
    <li><span>Most votes for one candidate: ${(t => `${nm(t.c, t.r.lead)} (${pty(t.r.lead)}), ${lnk(t.c)}, <b>${fmt(t.r.rows[0].v)}</b>`)([...mg].sort((a, b) => b.r.rows[0].v - a.r.rows[0].v)[0])}</span></li>
    <li><span>Most votes cast in a seat: ${(t => `${lnk(t.c)}, <b>${fmt(t.r.tot)}</b>`)([...polled].sort((a, b) => b.r.tot - a.r.tot)[0])}. Fewest: ${(t => `${lnk(t.c)}, <b>${fmt(t.r.tot)}</b>`)([...polled].sort((a, b) => a.r.tot - b.r.tot)[0])}</span></li>
    <li><span>${under50.length ? `${under50.length} winner${under50.length === 1 ? '' : 's'} took under half the votes: ${under50.map(s => lnk(s.c)).join(', ')}` : 'Every winner took more than half the votes in their seat'}</span></li>
    <li><span>Average winner's share: <b>${pc(sum(mg.map(s => s.sh)) / mg.length)}</b>. Median: <b>${pc(med(mg.map(s => s.sh)))}</b></span></li>
  </ul>`;

  /* swing */
  const swr = [...sw].sort((a, b) => b.two - a.two);
  const swBar = s => { const w = Math.min(Math.abs(s.two) / 25 * 50, 50), k = s.two >= 0 ? 'DLP' : 'UWP';
    return `<li class="swr">${lnk(s.c)}<span class="swb"><i style="${s.two >= 0 ? 'right:50%' : 'left:50%'};width:${w}%;background:${P(k).color}"></i></span><b style="color:${P(k).color}">${sgn(Math.abs(s.two))} to ${esc(P(k).short)}</b></li>`; };
  const swing = sw.length ? `<p class="stx">Across the ${sw.length} seats where the DLP and the UWP both stood in ${BASE} and in 2026, the two-party vote moved <b style="color:${P(swPool >= 0 ? 'DLP' : 'UWP').color}">${Math.abs(swPool).toFixed(1)} pts towards the ${esc(P(swPool >= 0 ? 'DLP' : 'UWP').short)}</b> (pooled votes). The average seat moved ${Math.abs(swAvg).toFixed(1)} pts towards the ${esc(P(swAvg >= 0 ? 'DLP' : 'UWP').short)}; the median seat ${Math.abs(med(sw.map(s => s.two))).toFixed(1)} pts. ${sw.filter(s => s.two > 0).length} seats moved towards the DLP and ${sw.filter(s => s.two < 0).length} towards the UWP.</p>
    <ul class="stl swl">${swr.map(swBar).join('')}</ul>
    <p class="note">Two-party swing: the change in the DLP's share of DLP plus UWP votes since ${BASE}. Seats where either party did not stand in 2026 (${polled.filter(s => !sw.includes(s)).map(s => esc(s.c.name)).join(', ') || 'none'}) are left out.</p>` : '<p class="note">No seat had both parties standing in both elections.</p>';

  /* changed hands */
  const ch = flips.length ? `<ul class="stl">${flips.map(s => `<li>${lnk(s.c)} <span>${pty(top19(s.c))} to ${pty(s.r.won)}: ${nm(s.c, s.r.won)} won by ${fmt(s.r.margin)} votes</span></li>`).join('')}</ul>` : `<p class="note">No seat changed hands since ${BASE}.</p>`;

  /* turnout vs 2019 */
  const tUp = [...vsT].sort((a, b) => b.d / b.t19 - a.d / a.t19);
  const turn = `<p class="stx">The ${polled.length} contested seats cast <b>${fmt(castAll)}</b> votes for candidates in 2026, against <b>${fmt(cast19)}</b> for the two main parties in the same seats in ${BASE} (${sgn((castAll - cast19) / (cast19 || 1) * 100)}%).</p>
    <ul class="stl">${tUp.slice(0, 3).map(s => `<li>${lnk(s.c)} <span>${fmt(s.r.tot)} votes, ${sgn(s.d / s.t19 * 100)}% on ${BASE}</span></li>`).join('')}<li class="sgap">…</li>${tUp.slice(-3).map(s => `<li>${lnk(s.c)} <span>${fmt(s.r.tot)} votes, ${sgn(s.d / s.t19 * 100)}% on ${BASE}</span></li>`).join('')}</ul>
    <p class="note">Per-seat 2026 register figures have not been published, so turnout per seat can't be worked out yet. ${BASE} counts DLP and UWP votes only.</p>`;

  /* trend */
  const hist = [...(S.history || []).map(h => ({ y: h.year, s: h.seats, v: h.share, t: h.turnout })), { y: '2026', s: W, v: Object.fromEntries(ks.map(k => [k, vs(k)])), now: true }];
  const trend = `<div class="tscroll"><table class="stbl"><thead><tr><th>Year</th>${['DLP', 'UWP'].map(k => `<th>${pty(k)} seats</th><th>${pty(k)} vote</th>`).join('')}<th>Others' seats</th></tr></thead><tbody>${hist.map(h => `<tr${h.now ? ' class="now"' : ''}><th>${h.y}</th>${['DLP', 'UWP'].map(k => `<td>${h.s[k] || 0}</td><td>${h.v[k] != null ? pc(h.v[k]) : '–'}</td>`).join('')}<td>${sum(Object.entries(h.s).filter(([k]) => k !== 'DLP' && k !== 'UWP').map(([, n]) => n))}</td></tr>`).join('')}</tbody></table></div>
    <p class="note">2022: the UWP boycotted the election. Earlier years from the Electoral Office and published results.</p>`;

  /* small parties and independents */
  const minor = ks.filter(k => k !== 'DLP' && k !== 'UWP');
  const mi = minor.length ? `<ul class="stl">${minor.map(k => { const rows = polled.filter(s => (s.c.cand || {})[k]); return `<li>${pty(k)} <span>${rows.map(s => `${nm(s.c, k)} ${lnk(s.c)} ${fmt((s.c.votes || {})[k] || 0)} (${pc(((s.c.votes || {})[k] || 0) / s.r.tot * 100)})`).join(' · ')}${W[k] ? ` · <b>${W[k]} won</b>` : ''}</span></li>`; }).join('')}</ul>` : '';

  /* polling stations (data/stations.json, from the Electoral Office's per-station results) */
  const PS = []; for (const [id, list] of Object.entries(S.stations || {})) { const c = S.DATA.find(x => x.id === id); if (c) for (const x of list) { const rows = Object.entries(x.v).sort((a, b) => b[1] - a[1]), t = sum(rows.map(r => r[1])); if (t) PS.push({ c, x, rows, t, m: rows.length > 1 ? rows[0][1] - rows[1][1] : rows[0][1], sh: rows[0][1] / t * 100, tie: rows.length > 1 && rows[0][1] === rows[1][1] }); } }
  let stn = '';
  if (PS.length) {
    const SW = {}; PS.filter(p => !p.tie).forEach(p => SW[p.rows[0][0]] = (SW[p.rows[0][0]] || 0) + 1);
    const ties = PS.filter(p => p.tie);
    const sn = p => `${esc(p.x.code)} ${esc(p.x.place)} (${lnk(p.c)}${p.x.sn !== 'A – Z' ? `, surnames ${esc(p.x.sn)}` : ''})`;
    const res1 = p => `${p.rows.slice(0, 2).map(([k, v]) => `${pty(k)} ${fmt(v)}`).join(' v ')}`;
    const closest = [...PS].filter(p => p.rows.length > 1).sort((a, b) => a.m - b.m).slice(0, 5);
    const lop = [...PS].sort((a, b) => b.sh - a.sh).slice(0, 3);
    const bigS = [...PS].sort((a, b) => b.t - a.t), perSeat = Object.entries(S.stations).map(([id, l]) => ({ c: S.DATA.find(x => x.id === id), n: l.length })).filter(q => q.c).sort((a, b) => b.n - a.n);
    // seats where the winner lost some stations
    const split = Object.entries(S.stations).map(([id, l]) => { const c = S.DATA.find(x => x.id === id), r = c && res(c); if (!r || !r.lead) return null; const lost = PS.filter(p => p.c.id === id && !p.tie && p.rows[0][0] !== r.lead).length; return { c, r, lost, n: l.length }; }).filter(q => q && q.lost).sort((a, b) => b.lost / b.n - a.lost / a.n);
    stn = `<div class="stiles">${big(fmt(PS.length), 'Polling stations counted', `${perSeat.length} contested seats, ${(PS.length / perSeat.length).toFixed(1)} per seat on average`)}${Object.keys(SW).sort((a, b) => SW[b] - SW[a]).map(k => big(fmt(SW[k]), `Stations won by the ${esc(P(k).short)}`, pc(SW[k] / PS.length * 100, 0) + ' of all stations')).join('')}${big(fmt(Math.round(PS.reduce((a, p) => a + p.t, 0) / PS.length)), 'Average votes per station', `median ${fmt(Math.round(med(PS.map(p => p.t))))}`)}</div>
      <div class="stwo"><div><h3 class="subh">Closest stations</h3><ol class="stl">${closest.map(p => `<li><span>${sn(p)}: ${res1(p)}, ${p.m ? `<b>${fmt(p.m)}</b> vote${p.m === 1 ? '' : 's'} apart` : '<b>tied</b>'}</span></li>`).join('')}</ol>${ties.length ? `<p class="note">${ties.length} station${ties.length === 1 ? ' was a tie' : 's were ties'}.</p>` : ''}</div>
      <div><h3 class="subh">Most one-sided stations</h3><ol class="stl">${lop.map(p => `<li><span>${sn(p)}: ${pty(p.rows[0][0])} <b>${pc(p.sh)}</b> (${res1(p)})</span></li>`).join('')}</ol></div></div>
      <ul class="stl">
        <li><span>Biggest station: ${sn(bigS[0])}, <b>${fmt(bigS[0].t)}</b> votes. Smallest: ${sn(bigS[bigS.length - 1])}, <b>${fmt(bigS[bigS.length - 1].t)}</b> votes</span></li>
        <li><span>Most stations in a seat: ${perSeat.slice(0, 2).map(q => `${lnk(q.c)} (${q.n})`).join(', ')}. Fewest: ${perSeat.slice(-2).map(q => `${lnk(q.c)} (${q.n})`).join(', ')}</span></li>
        ${split.length ? `<li><span>Winners who lost some stations: ${split.map(q => `${lnk(q.c)} (${pty(q.r.lead)} lost ${q.lost} of ${q.n})`).join(', ')}</span></li>` : ''}
        ${(() => { const clean = perSeat.filter(q => !split.find(s => s.c.id === q.c.id)); return clean.length ? `<li><span>Winners who carried every station: ${clean.map(q => lnk(q.c)).join(', ')}</span></li>` : ''; })()}
      </ul>
      <p class="note">From the Electoral Office's results by polling station. Open any seat for its full station list.</p>`;
  }

  const sec = (h, sub, body) => `<div class="stsec"><div class="sh"><h3>${h}</h3>${sub ? `<span>${sub}</span>` : ''}</div>${body}</div>`;
  box.innerHTML = `${all ? '' : `<p class="notice-in">Still counting: ${nWon} of ${nSeats} seats are in, so these numbers will change.</p>`}
    <div class="stiles">${tiles}</div>
    ${sec('Parties', 'Votes, seats and how they line up', ptable)}
    ${sec('Margins', 'How close each seat was', marg)}
    ${sec('Winners', '', winners)}
    ${sec('Swing since ' + BASE, 'DLP v UWP', swing)}
    ${sec('Seats that changed hands', 'since ' + BASE, ch)}
    ${sec('Votes cast', 'compared with ' + BASE, turn)}
    ${stn ? sec('Polling stations', 'Results station by station', stn) : ''}
    ${minor.length ? sec('Smaller parties and independents', '', mi) : ''}
    ${sec('Seat share and vote share', '', `<p class="stx">The ${esc(P(lead).short)} won ${pc(ss(lead))} of the seats with ${pc(vs(lead))} of the votes. The Gallagher index is <b>${gall.toFixed(2)}</b> and the Loosemore–Hanby index <b>${lh.toFixed(1)}</b>: the share of seats that would have to move for seats to match votes exactly. The effective number of parties is <b>${enpV.toFixed(2)}</b> by votes and <b>${enpS.toFixed(2)}</b> by seats.</p>`)}
    ${sec('Elections since 2009', 'National results', trend)}
    <p class="note">Worked out from the results on this page. Official results: <a href="https://results2026.electoraloffice.gov.dm/" target="_blank" rel="noopener">Electoral Office of Dominica</a>.</p>`;
  // seat links: main.js listens for clicks on #statsbody a[data-id]
}
