/* Stats (Jo, 17 Dec): numbers worked out from the results on this page. Facts only, no ratings.
   Everything is computed in the browser from S.DATA, so it follows the Sheet as it changes. */
import { S } from './state.js?v=1217180221';
import { esc, fmt, P, res, top19, slug, BASE } from './util.js?v=1217180221';

const pc = (x, d = 1) => (isFinite(x) ? x : 0).toFixed(d) + '%';
const sgn = (x, d = 1) => (x > 0 ? '+' : x < 0 ? '−' : '±') + Math.abs(x).toFixed(d);
const sum = a => a.reduce((s, x) => s + x, 0);
const med = a => { const b = [...a].sort((x, y) => x - y), n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : 0; };
const nm = (c, k) => esc((c.cand || {})[k] || `${P(k).short} candidate`);
const lnk = c => `<a href="#${slug(c.name)}" data-id="${esc(c.id)}">${esc(c.name)}</a>`;
const pty = k => `<b style="color:${P(k).color}">${esc(P(k).short)}</b>`;

/* Plain-language explanations (Jo: hover, or tap on a phone, any stat to see what it means). */
const TIPS = {
  votes: 'Every vote cast for a candidate in the 20 seats that had a vote. Cottage had no vote because only one candidate was nominated.',
  register: 'Votes counted as a share of everyone on the voters list (36,923 people). Cottage voters are on the list but had no vote, so the real figure in contested seats is a little higher.',
  seats: 'Seats won out of 21. A party needs 11 to form the government. The majority is how many more seats it has than all other members put together.',
  median: 'Line up every seat by how many votes the winner won by. The median is the one in the middle: half of the seats were closer, half were wider. The mean is the plain average.',
  gallagher: 'A measure of how fair the seat count is to the vote count. 0 would mean every party got exactly its share of the vote in seats. The higher the number, the more seats a party got compared with its votes.',
  enp: 'How many parties really count, after allowing for their size. Two equal parties would score 2.00; one party with everything would score 1.00. The seats figure does the same with seats won.',
  votesCol: 'Votes the party\'s candidates got across the island.',
  share: 'The party\'s votes as a share of all votes, and the change from its national share in 2019.',
  seatsCol: 'Seats won, and the change from 2019.',
  seatShare: 'Seats won as a share of all 21 seats.',
  smv: 'Seat share minus vote share. A plus means the party got a bigger share of seats than of votes; a minus means a smaller share.',
  contested: 'How many of the 21 seats the party put up a candidate in.',
  avgShare: 'The party\'s average share of the vote, counting only the seats where it had a candidate.',
  perSeat: 'The party\'s total votes divided by the seats it won: how many votes each seat "cost".',
  wasted: 'Votes that did not help win a seat: every vote for a losing candidate, plus a winner\'s votes beyond the one extra vote needed to beat the runner-up. The % is the share of the party\'s own votes.',
  closest: 'The five seats with the smallest winning margin, measured in percentage points.',
  biggest: 'The five seats with the widest winning margin, measured in percentage points.',
  bands: 'How many seats were won by each size of margin. A point is one percent of the votes in that seat.',
  winners: 'Records for the winning candidates, worked out from each seat\'s result.',
  swing: 'How far the vote moved between the DLP and the UWP since 2019. It uses each party\'s share of DLP plus UWP votes only, in seats where both stood in both elections.',
  flips: 'Seats won by a different party than in 2019.',
  cast: 'Votes cast in each seat compared with 2019. 2019 counts DLP and UWP votes only.',
  stations: 'Results at each polling station, from the Electoral Office. A station is where one group of voters, often split by surname, cast their ballots.',
  stWon: 'Polling stations where this party\'s candidate got the most votes.',
  stAvg: 'The average number of votes counted at one polling station.',
  stClose: 'The polling stations where the top two candidates were closest, in votes.',
  stLop: 'The polling stations where the winning candidate took the biggest share.',
  minor: 'How the smaller parties and independent candidates did in each seat where they stood.',
  propor: 'Compares each party\'s share of seats with its share of votes. The Loosemore–Hanby index is the share of seats that would have to move for seats to match votes exactly.',
  partiesT: 'Each party\'s votes and seats side by side. Hover or tap any column heading to see what it means.',
  uswing: 'What if every seat moved by the same amount? Each row moves that many points of the vote from one party to the other in every seat where both stood, then counts who would win. A simple what-if, not a prediction.',
  safety: 'Every seat, from the safest to the closest. The swing needed is how many points would have to move from the winner to the runner-up for the seat to change hands: half the winning margin.',
  heat: 'Each square is one polling station, in ballot-box order. The colour shows who won it; the stronger the colour, the bigger the win there.',
  turnT: 'Votes cast in each seat in 2026 compared with 2019, from the biggest rise to the biggest fall. A ⇄ marks seats that changed hands. Per-seat 2026 voter lists are not published, so this compares votes cast, not turnout rates.',
  egap: 'The efficiency gap compares wasted votes. A party wastes every vote for its losing candidates, and every winning vote beyond the half needed to win the seat. The gap is the difference between the two parties\' wasted votes, as a share of all votes. Zero means both wasted the same; a big gap means one party\'s votes turned into seats more efficiently.',
  breakS: 'Polling stations where a different candidate came first than the one who won the seat.',
  facts: 'Stories from the results, checked against the official count and past results on this site.',
  trend: 'Seats and national vote share in each general election since 2009.',
};
const tp = (label, k) => `<span class="tip" tabindex="0" role="button" aria-label="${esc(TIPS[k])}" data-tip="${esc(TIPS[k])}">${label}<i aria-hidden="true">i</i></span>`;

export function drawStats() {
  const box = document.getElementById('statsbody'); if (!box) return;
  const dsig = JSON.stringify(S.DATA.map(c => [c.id, c.status, c.votes])); if (box.dataset.sig === dsig && box.firstChild) return; box.dataset.sig = dsig;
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
    big(fmt(T), tp('Votes for candidates', 'votes'), `${polled.length} contested seats${seats.some(s => s.r.unopp) ? ', 1 unopposed' : ''}`),
    reg ? big(pc(T / reg * 100), tp('Of the register voted', 'register'), `${fmt(T)} of ${fmt(reg)} electors. Includes electors in uncontested seats`) : '',
    lead && W[lead] ? big(`${W[lead]} of ${nSeats}`, tp(`${esc(P(lead).short)} seats`, 'seats'), W[lead] >= maj ? `A majority of ${W[lead] * 2 - nSeats} (${W[lead] - maj + 1} above the 11 needed)` : `${maj - W[lead]} short of 11`) : '',
    big(fmt(Math.round(med(mg.map(s => s.m)))), tp('Median winning margin', 'median'), `votes; mean ${fmt(Math.round(sum(mg.map(s => s.m)) / (mg.length || 1)))}`),
    big(gall.toFixed(1), tp('Gallagher index', 'gallagher'), 'How far seat shares sit from vote shares (0 = exact)'),
    big(enpV.toFixed(2), tp('Effective parties (votes)', 'enp'), `${enpS.toFixed(2)} by seats`),
  ].join('');

  /* party table */
  const prow = k => {
    const v = V[k] || 0, w = W[k] || 0, st = stood(k), d19 = h19.share[k] != null ? vs(k) - h19.share[k] : null, s19 = h19.seats[k] || 0;
    const per = w ? fmt(Math.round(v / w)) : '–';
    const avg = st ? sum(polled.filter(s => (s.c.cand || {})[k]).map(s => ((s.c.votes || {})[k] || 0) / s.r.tot * 100)) / polled.filter(s => (s.c.cand || {})[k]).length : 0;
    return `<tr><th>${pty(k)} <small>${esc(P(k).name || '')}</small></th><td>${fmt(v)}</td><td>${pc(vs(k))}${d19 != null ? ` <small>${sgn(d19)}</small>` : ''}</td><td>${w}${w - s19 ? ` <small>${sgn(w - s19, 0)}</small>` : ''}</td><td>${pc(ss(k))}</td><td>${sgn(ss(k) - vs(k))}</td><td>${st}</td><td>${pc(avg)}</td><td>${per}</td><td>${fmt(wasted[k] || 0)} <small>${pc((wasted[k] || 0) / (v || 1) * 100, 0)}</small></td></tr>`;
  };
  const ptable = `<div class="tscroll"><table class="stbl"><thead><tr><th>Party</th><th>${tp('Votes', 'votesCol')}</th><th>${tp(`Share <small>vs ${BASE}</small>`, 'share')}</th><th>${tp(`Seats <small>vs ${BASE}</small>`, 'seatsCol')}</th><th>${tp('Seat share', 'seatShare')}</th><th>${tp('Seats minus votes <small>pts</small>', 'smv')}</th><th>${tp('Seats contested', 'contested')}</th><th>${tp('Average share where standing', 'avgShare')}</th><th>${tp('Votes per seat won', 'perSeat')}</th><th>${tp('Wasted votes', 'wasted')}</th></tr></thead><tbody>${ks.map(prow).join('')}</tbody></table></div>
    <p class="note">Wasted votes are votes for losing candidates, plus a winner's votes beyond the one more than the runner-up. Seat shares count all ${nWon} seats won, including any won unopposed. Party shares in ${BASE} are national totals from that election.</p>`;

  /* margins list */
  const mrow = s => `<li>${lnk(s.c)} <span>${pty(s.r.lead)} ${nm(s.c, s.r.lead)} over ${pty(s.r.rows[1].k)}, by <b>${fmt(s.m)}</b> votes (${s.mp.toFixed(1)} pts)</span></li>`;
  const close = byM.slice(0, 5), safe = byM.slice(-5).reverse();
  const flipSum = close.slice(0, 3);
  const bands = [[0, 5], [5, 10], [10, 20], [20, 40], [40, 101]].map(([a, b]) => ({ a, b, n: mg.filter(s => s.mp >= a && s.mp < b).length }));
  const marg = `<div class="stwo"><div><h3 class="subh">${tp('Closest seats', 'closest')}</h3><ol class="stl">${close.map(mrow).join('')}</ol>
      <p class="note">If ${flipSum.map(s => `${fmt(flipNeed(s))} voter${flipNeed(s) === 1 ? '' : 's'} in ${esc(s.c.name)}`).join(', ')} had voted for the runner-up instead, those ${flipSum.length} seats would have changed hands: ${fmt(sum(flipSum.map(flipNeed)))} voters in all.</p></div>
    <div><h3 class="subh">${tp('Biggest wins', 'biggest')}</h3><ol class="stl">${safe.map(mrow).join('')}</ol></div></div>
    <h3 class="subh">${tp('Seats by winning margin', 'bands')}</h3><div class="sbands">${bands.map(b => `<div><b>${b.n}</b><span>${b.b > 100 ? `${b.a}+ pts` : `${b.a}–${b.b} pts`}</span></div>`).join('')}</div>`;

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
    stn = `<div class="stiles">${big(fmt(PS.length), tp('Polling stations counted', 'stations'), `${perSeat.length} contested seats, ${(PS.length / perSeat.length).toFixed(1)} per seat on average`)}${Object.keys(SW).sort((a, b) => SW[b] - SW[a]).map(k => big(fmt(SW[k]), tp(`Stations won by the ${esc(P(k).short)}`, 'stWon'), pc(SW[k] / PS.length * 100, 0) + ' of all stations')).join('')}${big(fmt(Math.round(PS.reduce((a, p) => a + p.t, 0) / PS.length)), tp('Average votes per station', 'stAvg'), `median ${fmt(Math.round(med(PS.map(p => p.t))))}`)}</div>
      <div class="stwo"><div><h3 class="subh">${tp('Closest stations', 'stClose')}</h3><ol class="stl">${closest.map(p => `<li><span>${sn(p)}: ${res1(p)}, ${p.m ? `<b>${fmt(p.m)}</b> vote${p.m === 1 ? '' : 's'} apart` : '<b>tied</b>'}</span></li>`).join('')}</ol>${ties.length ? `<p class="note">${ties.length} station${ties.length === 1 ? ' was a tie' : 's were ties'}.</p>` : ''}</div>
      <div><h3 class="subh">${tp('Most one-sided stations', 'stLop')}</h3><ol class="stl">${lop.map(p => `<li><span>${sn(p)}: ${pty(p.rows[0][0])} <b>${pc(p.sh)}</b> (${res1(p)})</span></li>`).join('')}</ol></div></div>
      <ul class="stl">
        <li><span>Biggest station: ${sn(bigS[0])}, <b>${fmt(bigS[0].t)}</b> votes. Smallest: ${sn(bigS[bigS.length - 1])}, <b>${fmt(bigS[bigS.length - 1].t)}</b> votes</span></li>
        <li><span>Most stations in a seat: ${perSeat.slice(0, 2).map(q => `${lnk(q.c)} (${q.n})`).join(', ')}. Fewest: ${perSeat.slice(-2).map(q => `${lnk(q.c)} (${q.n})`).join(', ')}</span></li>
        ${split.length ? `<li><span>Winners who lost some stations: ${split.map(q => `${lnk(q.c)} (${pty(q.r.lead)} lost ${q.lost} of ${q.n})`).join(', ')}</span></li>` : ''}
        ${(() => { const clean = perSeat.filter(q => !split.find(s => s.c.id === q.c.id)); return clean.length ? `<li><span>Winners who carried every station: ${clean.map(q => lnk(q.c)).join(', ')}</span></li>` : ''; })()}
      </ul>
      <h3 class="subh">${tp('Station heatmap', 'heat')}</h3>
    <div class="heat">${Object.entries(S.stations).map(([id, l]) => { const c = S.DATA.find(x => x.id === id); if (!c) return '';
      return `<div class="hrow">${lnk(c)}<span class="hsqs">${l.map(x => { const rows = Object.entries(x.v).sort((a, b) => b[1] - a[1]), t = rows.reduce((a, q) => a + q[1], 0); if (!t) return '';
        const tie = rows.length > 1 && rows[0][1] === rows[1][1], m = rows.length > 1 ? (rows[0][1] - rows[1][1]) / t * 100 : 100;
        const txt = `${x.code} ${x.place}${x.sn !== 'A – Z' ? ` (surnames ${x.sn})` : ''}: ${rows.map(([k, v]) => `${P(k).short} ${fmt(v)}`).join(', ')}${tie ? '. A tie' : `. Won by ${(m).toFixed(0)} pts`}`;
        return `<span class="tip hsq" tabindex="0" role="button" aria-label="${esc(txt)}" data-tip="${esc(txt)}" style="background:${tie ? 'var(--hold)' : P(rows[0][0], c).color};opacity:${tie ? 1 : (.25 + .75 * Math.min(m / 50, 1)).toFixed(2)}"></span>`; }).join('')}</span></div>`; }).join('')}</div>
    <p class="note">Each square is a polling station. Paler squares were close; solid ones were big wins (50 points or more). Grey is a tie. Hover or tap a square for its numbers.</p>
    <p class="note">From the Electoral Office's results by polling station. Open any seat for its full station list.</p>`;
  }

  /* uniform swing: move d points from DLP to UWP (negative: to DLP) in every seat where both stood */
  const usw = d => { const n = {}; for (const { c, r } of seats) { let k = r.won;
      if (!r.unopp && r.tot) { const sh = Object.fromEntries(r.rows.map(x => [x.k, x.v / r.tot * 100]));
        if (sh.DLP != null && sh.UWP != null && (c.cand || {}).DLP && (c.cand || {}).UWP) { sh.DLP -= d; sh.UWP += d; }
        k = Object.keys(sh).sort((a, b) => sh[b] - sh[a])[0]; }
      if (k) n[k] = (n[k] || 0) + 1; } return n; };
  const uks = ['DLP', 'UWP'], oth = n => sum(Object.entries(n).filter(([k]) => !uks.includes(k)).map(([, v]) => v));
  const urows = [5, 2, 1, 0, -1, -2, -5].map(d => { const n = usw(d);
    return `<tr${d ? '' : ' class="now"'}><th>${d ? `${Math.abs(d)} pt${Math.abs(d) === 1 ? "" : "s"} to ${pty(d > 0 ? 'UWP' : 'DLP')}` : 'Actual result'}</th>${uks.map(k => `<td>${n[k] || 0}</td>`).join('')}<td>${oth(n)}</td><td>${(n.DLP || 0) >= 11 ? pty('DLP') : (n.UWP || 0) >= 11 ? pty('UWP') : 'No majority'}</td></tr>`; }).join('');
  const uswT = `<div class="tscroll"><table class="stbl"><thead><tr><th>If the vote moved</th>${uks.map(k => `<th>${pty(k)} seats</th>`).join('')}<th>Others</th><th>Majority</th></tr></thead><tbody>${urows}</tbody></table></div>
    <p class="note">A what-if, not a forecast. Points move between the DLP and the UWP only, in seats where both stood; other candidates keep their share. Cottage stays with its unopposed winner.</p>`;
  /* safety ranking: every seat, safest first */
  const safeR = [...seats.filter(s => s.r.unopp && s.r.won).map(s => ({ ...s, un: 1 })), ...[...mg].sort((a, b) => b.mp - a.mp)];
  const safeT = `<div class="tscroll"><table class="stbl"><thead><tr><th>#</th><th>Seat</th><th>Winner</th><th>Runner-up</th><th>Margin</th><th>${tp('Swing needed to flip', 'safety')}</th></tr></thead><tbody>${safeR.map((s, i) => s.un
      ? `<tr><td>${i + 1}</td><th>${lnk(s.c)}</th><td>${pty(s.r.won)}</td><td>–</td><td>Unopposed</td><td>–</td></tr>`
      : `<tr><td>${i + 1}</td><th>${lnk(s.c)}</th><td>${pty(s.r.lead)}</td><td>${pty(s.r.rows[1].k)}</td><td>${fmt(s.m)} <small>${s.mp.toFixed(1)} pts</small></td><td><b>${(s.mp / 2).toFixed(1)} pts</b></td></tr>`).join('')}</tbody></table></div>`;
  /* turnout table vs 2019 */
  const turnT = `<div class="tscroll"><table class="stbl"><thead><tr><th>Seat</th><th>2019</th><th>2026</th><th>Change</th></tr></thead><tbody>${tUp.map(s => `<tr><th>${lnk(s.c)}${flips.some(f => f.c.id === s.c.id) ? ' <span title="Changed hands">⇄</span>' : ''}</th><td>${fmt(s.t19)}</td><td>${fmt(s.r.tot)}</td><td><b>${sgn(s.d / s.t19 * 100)}%</b></td></tr>`).join('')}</tbody></table></div>
    <p class="note">⇄ = changed hands. ${(() => { const f = tUp.filter(s => flips.some(x => x.c.id === s.c.id)); if (!f.length) return ''; const avg = sum(f.map(s => s.d / s.t19 * 100)) / f.length, all = sum(tUp.map(s => s.d / s.t19 * 100)) / (tUp.length || 1); return `The seats that changed hands averaged ${sgn(avg)}%, against ${sgn(all)}% for all seats.`; })()} ${BASE} counts DLP and UWP votes only.</p>
    <div class="reform"><h4>Electoral Reform</h4>
    <p>In March 2025 Parliament passed new electoral laws, including a Registration of Electors Act. Every voter had to <b>confirm their registration</b> during a set period, with documents, and voters living abroad had to come to Dominica in person to do it. Anyone who did not confirm was left off the new list, and confirmed voters get photo ID cards.</p>
    <p>The confirmation period closed on 16 November 2026, leaving <b>${fmt(reg || 36923)}</b> electors on the new list. The old list was far longer: 71,468 names in 2016.</p>
    <p>That changes how the figures read. Against the much smaller list, <b>${reg ? pc(T / reg * 100) : 'a large share'}</b> of electors voted. Fewer votes were cast than in ${BASE} (${sgn((castAll - cast19) / (cast19 || 1) * 100)}% in these seats), and one likely reason is that voters abroad, who often flew home for elections, had to confirm in person first. Other reasons may play a part too, so the drop is not a measure of turnout on its own.</p>
    <p class="note">Sources: <a href="https://dominicanewsonline.com/news/homepage/homepage-carousel/electoral-reform-bills-approved-by-dominicas-parliament/" target="_blank" rel="noopener">Dominica News Online</a>, <a href="https://www.riotimesonline.com/dominica-voter-register-pending-applications-election-2026/" target="_blank" rel="noopener">The Rio Times</a>, Electoral Office of Dominica.</p></div>`;
  /* efficiency gap, DLP v UWP */
  const eW = { DLP: 0, UWP: 0 };
  for (const s of mg) { const need = Math.floor(s.r.tot / 2) + 1; for (const x of s.r.rows) if (x.k in eW) eW[x.k] += x.k === s.r.lead ? Math.max(0, x.v - need) : x.v; }
  const eg = (eW.UWP - eW.DLP) / (T || 1) * 100, egK = eg >= 0 ? 'DLP' : 'UWP';
  const egT = `<p class="stx">Wasted votes: ${pty('DLP')} <b>${fmt(eW.DLP)}</b>, ${pty('UWP')} <b>${fmt(eW.UWP)}</b>. The efficiency gap is <b style="color:${P(egK).color}">${Math.abs(eg).toFixed(1)} pts in the ${esc(P(egK).short)}'s favour</b>: about ${fmt(Math.abs(eW.UWP - eW.DLP))} more wasted votes for the ${esc(P(egK === 'DLP' ? 'UWP' : 'DLP').short)}.</p>
    <p class="note">Here a winner's wasted votes are those beyond half the seat's votes, the usual way the gap is worked out. That differs from the Wasted votes column in the party table, which counts votes beyond the runner-up.</p>`;
  /* stations that broke from their seat */
  const brk = PS.filter(p => !p.tie && (() => { const r = res(p.c); return r.lead && p.rows[0][0] !== r.lead; })());
  const brkT = brk.length ? `<p class="stx"><b>${brk.length}</b> of ${PS.length} polling stations (${pc(brk.length / PS.length * 100)}) went against their seat's winner.</p><ul class="stl">${Object.values(brk.reduce((a, p) => ((a[p.c.id] = a[p.c.id] || []).push(p), a), {})).map(l => `<li>${lnk(l[0].c)} <span>${l.map(p => `${esc(p.x.code)} ${esc(p.x.place)}: ${pty(p.rows[0][0])} ${fmt(p.rows[0][1])} v ${pty(p.rows[1][0])} ${fmt(p.rows[1][1])}`).join(' · ')}</span></li>`).join('')}</ul>` : '<p class="note">Every station went the same way as its seat.</p>';
  const sec = (h, sub, body) => `<div class="stsec"><div class="sh"><h3>${h}</h3>${sub ? `<span>${sub}</span>` : ''}</div>${body}</div>`;
  box.innerHTML = `${all ? '' : `<p class="notice-in">Still counting: ${nWon} of ${nSeats} seats are in, so these numbers will change.</p>`}
    <div class="stiles">${tiles}</div>
    ${sec(tp('Parties', 'partiesT'), 'Votes, seats and how they line up', ptable)}
    ${sec(tp('Margins', 'bands'), 'How close each seat was', marg)}
    ${sec(tp('Uniform swing', 'uswing'), 'Seats if every seat moved the same way', uswT)}
    ${sec(tp('Safest to closest', 'safety'), 'Every seat ranked by margin', safeT)}
    ${sec(tp('Winners', 'winners'), '', winners)}
    ${sec(tp('Swing since ' + BASE, 'swing'), 'DLP v UWP', swing)}
    ${sec(tp('Seats that changed hands', 'flips'), 'since ' + BASE, ch)}
    ${sec(tp('Votes cast', 'cast'), 'compared with ' + BASE, turn)}
    ${stn ? sec(tp('Polling stations', 'stations'), 'Results station by station', stn) : ''}
    ${sec(tp('Turnout against ' + BASE, 'turnT'), 'Votes cast, seat by seat', turnT)}
    ${sec(tp('Efficiency gap', 'egap'), 'DLP v UWP', egT)}
    ${PS.length ? sec(tp('Stations that broke from their seat', 'breakS'), '', brkT) : ''}
    ${minor.length ? sec(tp('Smaller parties and independents', 'minor'), '', mi) : ''}
    ${sec(tp('Seat share and vote share', 'propor'), '', `<p class="stx">The ${esc(P(lead).short)} won ${pc(ss(lead))} of the seats with ${pc(vs(lead))} of the votes. The Gallagher index is <b>${gall.toFixed(2)}</b> and the Loosemore–Hanby index <b>${lh.toFixed(1)}</b>: the share of seats that would have to move for seats to match votes exactly. The effective number of parties is <b>${enpV.toFixed(2)}</b> by votes and <b>${enpS.toFixed(2)}</b> by seats.</p>`)}
    ${sec(tp('Random facts', 'facts'), `${FACTS.length} things you might not know`, `<div class="fcard" id="fcard" aria-live="polite"></div><details class="fall"><summary>See all ${FACTS.length} facts</summary><ol class="stl facts">${FACTS.map(([id, t]) => { const c = id && S.DATA.find(x => x.id === id); return `<li><span>${esc(t)}${c ? ` · ${lnk(c)}` : ''}</span></li>`; }).join('')}</ol></details>`)}
    ${sec(tp('Elections since 2009', 'trend'), 'National results', trend)}
    <p class="note">Worked out from the results on this page. Official results: <a href="https://results2026.electoraloffice.gov.dm/" target="_blank" rel="noopener">Electoral Office of Dominica</a>.</p>`;
  // seat links: main.js listens for clicks on #statsbody a[data-id]
  tipWire(box);
  moreCue(box);
  factFeed();
}

/* One floating box for every explanation: shows on hover, and on tap or keyboard focus (phones have no hover). */
let tipBox, tipOn;
function tipWire(box) {
  if (box.dataset.tips) return; box.dataset.tips = '1';
  tipBox = document.createElement('div'); tipBox.className = 'sttip'; tipBox.setAttribute('role', 'tooltip'); document.body.appendChild(tipBox);
  const show = el => {
    tipOn = el; tipBox.textContent = el.dataset.tip; tipBox.classList.add('on');
    const r = el.getBoundingClientRect(), w = Math.min(280, innerWidth - 24);
    tipBox.style.width = w + 'px';
    tipBox.style.left = Math.max(12, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 12)) + 'px';
    const h = tipBox.offsetHeight, below = r.bottom + 8;
    tipBox.style.top = (below + h > innerHeight - 8 ? Math.max(8, r.top - h - 8) : below) + 'px';
  };
  const hide = () => { tipOn = null; tipBox.classList.remove('on'); };
  box.addEventListener('mouseover', e => { const t = e.target.closest('.tip'); if (t) show(t); });
  box.addEventListener('mouseout', e => { const t = e.target.closest('.tip'); if (t && !t.contains(e.relatedTarget) && document.activeElement !== t) hide(); });
  box.addEventListener('focusin', e => { const t = e.target.closest('.tip'); if (t) show(t); });
  box.addEventListener('focusout', e => { if (e.target.closest('.tip')) hide(); });
  let wasOn = false; // a tap focuses first, so remember whether this tip was already open before the tap
  box.addEventListener('pointerdown', e => { const t = e.target.closest('.tip'); wasOn = !!t && tipOn === t && tipBox.classList.contains('on') && e.pointerType !== 'mouse'; });
  box.addEventListener('click', e => { const t = e.target.closest('.tip'); if (!t) return; e.preventDefault(); if (wasOn) { t.blur(); hide(); } else { show(t); } wasOn = false; });
  addEventListener('scroll', hide, { passive: true });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') hide(); });
}

/* Random facts (Jo, 17 Dec): hand-checked against the official results and past results on this site. [seat id, text] */
const FACTS = [
  ['MAH', 'Gregor Nassief won Mahaut as an independent by just 68 votes, ending the DLP\u2019s hold on the seat since 2005'],
  ['MAH', 'Mahaut cast more votes than any other seat: 3,384'],
  ['MJR', 'UWP leader Thomson Fontaine won Morne Jaune/Riviere Cyrique by 23 votes, 501 to 478: the closest seat of the night'],
  ['SLY', 'Joshua Francis of the UPP came within 51 votes of winning Salybia. He won Roseau South for the UWP back in 2014'],
  ['SLY', 'Joshua Francis (UPP) won 6 of the 11 polling stations in Salybia, more than the winner, and still lost the seat by 51 votes'],
  ['SAL', 'Jesma Paul won Salisbury as an independent in 2022. This time she got 8 votes'],
  ['SAL', 'The UWP won back Salisbury and Marigot. It held both from 2009 to 2019, then lost them to independents in 2022, when it boycotted the election'],
  ['MAR', 'In 2022 Marigot was won by an independent, Anthony Charles. In 2026 the UWP\u2019s Delbert Paris took it with 71.4% of the vote'],
  ['MAR', 'Delbert Paris got 71.4% in Marigot, the UWP\u2019s best share in any seat'],
  ['MAR', 'Marigot was the DLP\u2019s weakest seat: 28.6% of the vote'],
  ['VCS', 'Roosevelt Skerrit took 86% of the vote in Vieille Case, 911 of 1,059: his seventh straight win there since he first won the seat in 2000'],
  ['GBY', 'Techar Cuffy (DLP) won Grand Bay by 1,012 votes, 1,141 to 129: the biggest margin of the night'],
  ['GBY', 'Julius \u201cHandbag\u201d Gabriel got 129 votes in Grand Bay. In the 2021 by-election there he got 161'],
  ['', 'Four polling stations were decided by a single vote: Massacre, Bellevue Rawle, Kingshill and Layou'],
  ['MAH', 'At Massacre station F01-2 in Mahaut, the DLP beat Gregor Nassief by one vote, 87 to 86'],
  ['MAH', 'Gregor Nassief won Mahaut while carrying only 9 of its 18 polling stations'],
  ['CBR', 'Team Unity Dominica got 11 votes, all in Castle Bruce: the fewest of any party'],
  ['CBR', 'Castle Bruce had four candidates, the most of any seat. Independent Ted Billy Sanderson got 4 votes, the fewest of any candidate'],
  ['RNO', 'Roseau North had 19 polling stations, more than any other seat'],
  ['RNO', 'Roseau North has swung back and forth: UWP in 2014 and 2019, DLP in 2022 and the September 2026 by-election, and UWP again now'],
  ['RNO', 'Ashma McDougall won Roseau North in the 7 September by-election and served about 72 days as MP before Parliament was dissolved on 18 November. She lost the seat on 16 December'],
  ['MAR', 'The smallest polling station was in Concord (Marigot): 18 votes'],
  ['MAH', 'The busiest polling station was in Warner (Mahaut): 270 votes'],
  ['RSO', 'Chekira Lockhart won Roseau South for the third election in a row: 2019, 2022 and 2026'],
  ['RVA', 'Irving McIntyre won Roseau Valley for the third election in a row'],
  ['WES', 'Fidel Grant won Wesley for the third election in a row'],
  ['COT', 'Roland Royer won Cottage unopposed for the second election in a row'],
  ['PXB', 'Roselyn Paul is back in Paix Bouche: she won it in 2014 and 2019, sat out 2022, and won again with 66%'],
  ['MJR', 'Gretta Roberts won Morne Jaune/Riviere Cyrique in 2019 and 2022, then lost it by 23 votes'],
  ['MAH', 'Cassanni Laville won Mahaut in 2022 and lost it this time by 68 votes'],
  ['PSV', 'Petite Savanne had no UWP candidate. Jullan Defoe (DLP) took 80.7% against the UPP'],
  ['POR', 'The DLP has held Portsmouth since 1985. Rudaille Thomas took 75.9% this time'],
  ['', 'Four seats were decided by fewer than 100 votes: Morne Jaune/Riviere Cyrique, Salybia, Mahaut and La Plaine'],
  ['', 'Nine seats were won by more than 30 points'],
  ['', 'In eight seats the winner carried every single polling station'],
  ['COL', 'Colihaut cast the fewest votes of any contested seat: 734'],
  ['RSO', 'Roseau South cast 3,033 votes, the second most of any seat'],
  ['', 'The UWP stood in 16 of the 21 seats'],
  ['SLY', 'The UPP stood in just two seats, and took 48.4% of the vote in Salybia'],
  ['', 'Votes were counted at 193 polling stations across the island'],
];

/* Stats roll (Jo, 17 Dec): short, plain facts for the crawl once every seat is in, in random order. Each item: {id, html} */
let factCache = null;
export function statFacts() {
  const seats = S.DATA.map(c => ({ c, r: res(c) }));
  if (!seats.length || !seats.every(s => s.r.won)) return null;
  if (factCache) return factCache;
  { const F = FACTS.map(([id, t]) => ({ id, html: esc(t) })); // Jo: the story-style facts, not plain stats
    for (let i = F.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [F[i], F[j]] = [F[j], F[i]]; }
    const m = F.findIndex(f => /McDougall/.test(f.html)); if (m > 0) F.unshift(F.splice(m, 1)[0]); // Jo: lead with this one
    return (factCache = { sig: 'facts', items: F }); }
  const sig = seats.map(s => s.c.id + s.r.tot + s.r.won).join();
  if (factCache && factCache.sig === sig) return factCache;
  const who = (c, k) => esc((c.cand || {})[k] || P(k).short);
  const col = (k, t) => `<span style="color:${P(k).color}">${t}</span>`;
  const F = [], add = (id, html) => F.push({ id, html });
  const polled = seats.filter(s => !s.r.unopp && s.r.tot && s.r.rows.length > 1);
  const V = {}, W = {}; let T = 0;
  for (const { c, r } of polled) for (const x of r.rows) { V[x.k] = (V[x.k] || 0) + x.v; T += x.v; }
  for (const { r } of seats) W[r.won] = (W[r.won] || 0) + 1;
  for (const { c, r } of polled) {
    add(c.id, `<b>${esc(c.name)}</b> was decided by ${fmt(r.margin)} vote${r.margin === 1 ? '' : 's'}`);
    add(c.id, `${col(r.lead, `${who(c, r.lead)} (${esc(P(r.lead).short)})`)} won <b>${esc(c.name)}</b> with ${pc(r.rows[0].v / r.tot * 100)} of the vote`);
    add(c.id, `${fmt(r.tot)} votes were cast in <b>${esc(c.name)}</b>`);
    const t = top19(c); if (t && t !== r.won) add(c.id, `<b>${esc(c.name)}</b> changed hands: ${col(r.won, esc(P(r.won).short))} took it from the ${col(t, esc(P(t).short))}`);
  }
  for (const k of Object.keys(V).sort((a, b) => V[b] - V[a])) add('', `The ${col(k, esc(P(k).short))} got ${fmt(V[k])} votes (${pc(V[k] / T * 100)})${W[k] ? ` and won ${W[k]} seat${W[k] === 1 ? '' : 's'}` : ''}`);
  add('', `${fmt(T)} votes were cast for candidates across Dominica`);
  for (const { c } of seats.filter(s => s.r.unopp)) add(c.id, `${col(res(c).won, who(c, res(c).won))} won <b>${esc(c.name)}</b> unopposed`);
  const mv = [...polled].sort((a, b) => b.r.rows[0].v - a.r.rows[0].v)[0];
  if (mv) add(mv.c.id, `Most votes for one candidate: ${col(mv.r.lead, who(mv.c, mv.r.lead))}, ${fmt(mv.r.rows[0].v)} in ${esc(mv.c.name)}`);
  const PS = [];
  for (const [id, list] of Object.entries(S.stations || {})) { const c = S.DATA.find(x => x.id === id); if (c) for (const x of list) { const rows = Object.entries(x.v).sort((a, b) => b[1] - a[1]); const t = rows.reduce((a, q) => a + q[1], 0); if (t && rows.length > 1) PS.push({ c, x, rows, t, m: rows[0][1] - rows[1][1] }); } }
  if (PS.length) {
    const cl = [...PS].sort((a, b) => a.m - b.m).slice(0, 3);
    for (const p of cl) add(p.c.id, p.m ? `At ${esc(p.x.place)} (${esc(p.c.name)}), station ${esc(p.x.code)} was decided by ${fmt(p.m)} vote${p.m === 1 ? '' : 's'}` : `Station ${esc(p.x.code)} at ${esc(p.x.place)} (${esc(p.c.name)}) was a tie`);
    const bg = [...PS].sort((a, b) => b.t - a.t)[0];
    add(bg.c.id, `The busiest polling station was ${esc(bg.x.code)} at ${esc(bg.x.place)}, with ${fmt(bg.t)} votes`);
    add('', `Votes were counted at ${fmt(PS.length)} polling stations`);
  }
  for (let i = F.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [F[i], F[j]] = [F[j], F[i]]; }
  factCache = { sig, items: F.slice(0, 30) };
  return factCache;
}

/* Keep-scrolling cue (Jo): a pill at the bottom of the screen while more of Stats is below, naming the next section */
let cue;
function moreCue(box) {
  if (cue) return;
  cue = document.createElement('button'); cue.type = 'button'; cue.className = 'stmore'; cue.hidden = true; document.body.appendChild(cue);
  const next = () => [...box.querySelectorAll('.stsec')].find(x => x.getBoundingClientRect().top > innerHeight - 40);
  const upd = () => { const r = box.getBoundingClientRect(), n = next();
    const on = r.top < innerHeight * .6 && r.bottom > innerHeight + 60 && n;
    cue.hidden = !on; if (!on) return;
    const left = [...box.querySelectorAll('.stsec')].filter(x => x.getBoundingClientRect().top > innerHeight - 40).length;
    const h = n.querySelector('h3'); cue.innerHTML = `Keep scrolling: <b>${esc(h ? h.textContent.replace(/i$/, '') : 'more')}</b> next${left > 1 ? ` · ${left} more sections` : ''} <span aria-hidden="true">↓</span>`; cue.n = n; };
  cue.addEventListener('click', () => { if (cue.n) cue.n.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
}

/* Random facts feed (Jo): one fact at a time, big, long enough to read, then the next one springs in */
let ffT, ffOrder, ffAt = 0, ffPause = false, ffLeft = 0, ffStart = 0;
const PAUSE = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><rect x="4" y="3" width="4" height="14" rx="1" fill="currentColor"/><rect x="12" y="3" width="4" height="14" rx="1" fill="currentColor"/></svg>', PLAY = '<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M6.5 3.5l10 6.5-10 6.5z" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>';
function factFeed() {
  const el = document.getElementById('fcard'); if (!el) return;
  if (!ffOrder) { ffOrder = FACTS.map((_, i) => i); for (let i = ffOrder.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [ffOrder[i], ffOrder[j]] = [ffOrder[j], ffOrder[i]]; } const m = ffOrder.findIndex(i => /McDougall/.test(FACTS[i][1])); if (m > 0) ffOrder.unshift(ffOrder.splice(m, 1)[0]); }
  const show = () => { const [id, t] = FACTS[ffOrder[ffAt % ffOrder.length]], c = id && S.DATA.find(x => x.id === id);
    const r = c && res(c), col = r && r.won ? P(r.won, c).color : 'var(--seq)';
    const ms = Math.max(9000, t.length * 95);
    el.style.setProperty('--fc', col); el.style.setProperty('--fd', ms + 'ms');
    el.innerHTML = `<div class="fin"><span class="fq" aria-hidden="true">?</span><div class="fbody"><span class="ftag">Did you know?</span><p class="ftxt">${esc(t)}</p>${c ? `<a class="fsee" href="#${slug(c.name)}" data-id="${esc(c.id)}">See ${esc(c.name)} ›</a>` : ''}</div><button type="button" class="fnext fpp" aria-label="${ffPause ? 'Play' : 'Pause'}">${ffPause ? PLAY : PAUSE}</button><button type="button" class="fnext" aria-label="Next fact"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M7.5 4l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div><i class="fbar"></i>`;
    el.classList.toggle('paused', ffPause); if (ffPause) { ffLeft = ms; return; } run(ms); };
  const run = ms => { clearTimeout(ffT); ffLeft = ms; ffStart = Date.now(); ffT = setTimeout(() => { ffAt++; show(); }, ms); };
  el.onclick = e => { const b = e.target.closest('.fnext'); if (!b) return;
    if (b.classList.contains('fpp')) { ffPause = !ffPause; el.classList.toggle('paused', ffPause); b.innerHTML = ffPause ? PLAY : PAUSE; b.setAttribute('aria-label', ffPause ? 'Play' : 'Pause');
      if (ffPause) { clearTimeout(ffT); ffLeft = Math.max(0, ffLeft - (Date.now() - ffStart)); } else run(ffLeft || 1); return; }
    ffAt++; show(); };
  show();
}
