/* Draws the clickable constituency map (shapes traced from the Electoral Office map, see data/map.json). */
import { S } from './state.js?v=1217080100';
import { P, chg, swing, res, esc, done, CHECK, res22, PROJ, tint, surname, isCount, callBadge, symBadge, mark, fmt, freshAt, freshTag, gainTag, byFor, pastRes, sharesIn, pname, fwName, fwSvg } from './util.js?v=1217080100';
import { show } from './main.js?v=1217080100';

export const lat0 = 15.65, lon0 = -61.50, K = 1000, cosL = Math.cos(15.42 * Math.PI / 180);
export const pj = ([la, lo]) => [(lo - lon0) * cosL * K, (lat0 - la) * K];

const NONE = 'url(#none)'; /* no result yet: light hatching */

export function drawMap() {
  const svg = d3.select('#map');
  svg.selectAll('*').remove();
  const coast = S.geo.coast.map(pj);
  const xs = coast.map(p => p[0]), ys = coast.map(p => p[1]);
  const minX = d3.min(xs), maxX = d3.max(xs), minY = d3.min(ys), maxY = d3.max(ys);
  const padL = 118;
  svg.attr('viewBox', `${minX - padL} ${minY - 14} ${maxX - minX + padL + 18} ${maxY - minY + 28}`);

  const isle = d3.line()(coast) + 'Z';
  const defs = svg.append('defs');
  defs.append('clipPath').attr('id', 'isl').append('path').attr('d', isle);
  const ph = defs.append('pattern').attr('id', 'none').attr('width', 7).attr('height', 7).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)');
  ph.append('rect').attr('width', 7).attr('height', 7).attr('fill', 'var(--land)');
  ph.append('rect').attr('width', 1.5).attr('height', 7).attr('fill', 'var(--hatch)');
  for (const k of Object.keys(S.parties)) {
    const p = defs.append('pattern').attr('id', 'lead-' + k).attr('width', 7).attr('height', 7).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)');
    p.append('rect').attr('width', 7).attr('height', 7).attr('fill', P(k).light);
    p.append('rect').attr('width', 3).attr('height', 7).attr('fill', P(k).color);
  }

  /* Madras plaid, for a candidate who wears it instead of party colours (see "skin" in constituencies.json) */
  for (const [pid, wash] of [['madras', 0], ['madras-lead', .5]]) {
    const m = defs.append('pattern').attr('id', pid).attr('width', 22).attr('height', 22).attr('patternUnits', 'userSpaceOnUse');
    [['#f2b705', 0, 7], ['#e8641b', 7, 4], ['#c8102e', 11, 4], ['#f2b705', 15, 7]].forEach(([f, y, h]) => m.append('rect').attr('y', y).attr('width', 22).attr('height', h).attr('fill', f));
    m.append('rect').attr('width', 4).attr('height', 22).attr('fill', '#007a3d').attr('fill-opacity', .8);
    m.append('rect').attr('x', 11).attr('width', 4).attr('height', 22).attr('fill', '#c8102e').attr('fill-opacity', .75);
    if (wash) m.append('rect').attr('width', 22).attr('height', 22).attr('fill', '#fff').attr('fill-opacity', wash);
  }

  /* real constituency shapes (traced from the Electoral Office map), one or more rings per seat */
  const cells = [];
  for (const [id, rings] of Object.entries(S.geo.shapes)) for (const r of rings) { const pg = r.map(pj); pg.push(pg[0]); cells.push({ id, pg }); }
  const owner = cells.map(c => c.id);
  const vor = { cellPolygon: i => cells[i].pg, renderCell: i => 'M' + cells[i].pg.slice(0, -1).join('L') + 'Z' };

  const byId = Object.fromEntries(S.DATA.map(c => [c.id, c]));
  const YR = /^y\d{4}$/.test(S.VIEW) ? S.VIEW.slice(1) : '';
  const om = document.getElementById('oldmap'); // Jo: say clearly that this is an old election
  if (om) { om.hidden = !YR; if (YR && om.dataset.y !== YR) { om.dataset.y = YR; om.innerHTML = `<span>⚠ Old map: you're looking at the <b>${YR}</b> results, not 2026</span><button type="button" data-v="winner">Back to 2026</button>`; } if (!YR) om.dataset.y = ''; }
  /* counting seats on the Live Map (Jo): split red and blue in proportion to the votes, DLP from the left, UWP from the right */
  const SIDE = ['DLP', 'UWP'];
  const splitFor = (id, c, obb) => {
    const gid = `split-${id}${obb ? '-o' : ''}`;
    if (!defs.select('#' + gid).empty()) return `url(#${gid})`;
    const v = c.votes || {}, tot = Object.values(v).reduce((a, b) => a + (+b || 0), 0);
    const ks = Object.keys(v).filter(k => +v[k] > 0).sort((a, b) => (a === 'DLP' ? -1 : b === 'DLP' ? 1 : a === 'UWP' ? 1 : b === 'UWP' ? -1 : v[b] - v[a]));
    const gr = defs.append('linearGradient').attr('id', gid);
    if (obb) gr.attr('x1', 0).attr('x2', 1).attr('y1', 0).attr('y2', 0);
    else {
      // the visible land of the seat: sample its cells and keep points that are on the island
      const coast = defs.select('#isl path').node(); let x0 = Infinity, x1 = -Infinity;
      owner.forEach((o, i) => { if (o !== id) return; const pg = vor.cellPolygon(i); if (!pg) return;
        const xs = pg.map(q => q[0]), ys = pg.map(q => q[1]);
        for (let x = Math.min(...xs); x <= Math.max(...xs); x += 2) for (let y = Math.min(...ys); y <= Math.max(...ys); y += 2) {
          if (x >= x0 && x <= x1) continue;
          if (d3.polygonContains(pg, [x, y]) && coast.isPointInFill(new DOMPoint(x, y))) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
        } });
      if (!isFinite(x0)) { x0 = 0; x1 = 1; }
      gr.attr('gradientUnits', 'userSpaceOnUse').attr('x1', x0).attr('x2', x1).attr('y1', 0).attr('y2', 0);
    }
    let at = 0;
    for (const k of ks) { const col = S.parties[k] ? P(k, c).color : '#888'; gr.append('stop').attr('offset', at).style('stop-color', col); at += +v[k] / tot; gr.append('stop').attr('offset', Math.min(at, 1)).style('stop-color', col); }
    return `url(#${gid})`;
  };
  const fillOf = id => {
    const c = byId[id]; if (!c) return NONE;
    if (YR) { const q = pastRes(c, YR); return q.k && S.parties[q.k] ? P(q.k).color : NONE; } // past winners, solid
    const r = res(c);
    if (r.tie && S.VIEW === 'winner') return splitFor(id, c); // tied: an even split, nobody's colour
    if (!r.lead) return NONE;
    const pp = P(r.lead, c);
    if (S.VIEW === 'winner' && !r.won && !r.proj) return splitFor(id, c);
    if (pp.pat && ['winner', 'flips', 'margin'].includes(S.VIEW)) {
      const own = r.won || S.VIEW === 'margin' ? `url(#${pp.pat})` : `url(#${pp.pat}-lead)`;
      return S.VIEW === 'flips' && chg(c, r).k !== 'gain' ? 'var(--hold)' : own;
    }
    const base = r.won ? P(r.lead).color : r.proj ? tint(P(r.lead).color, .45) : `url(#lead-${r.lead})`;
    if (S.VIEW === 'flips') return chg(c, r).k === 'gain' ? base : 'var(--hold)';
    if (S.VIEW === 'winner' && !r.won && !r.proj) return splitFor(id, c);
    if (S.VIEW === 'margin') return P(r.lead).color;
    if (S.VIEW === 'turnout') return 'var(--seq)';
    if (S.VIEW === 'swing') { const w = swing(c); return w ? P(w.k).color : NONE; }
    return base;
  };
  const opOf = id => {
    const c = byId[id]; if (!c) return 1;
    if (YR) return 1;
    const r = res(c);
    if (S.VIEW === 'margin') return .22 + .78 * Math.min(r.mp / 30, 1);
    if (S.VIEW === 'winner' && !r.won && !r.proj && (r.lead || r.tie)) return .8; // counting: red/blue split, a little muted until won
    if (S.VIEW === 'turnout') return c.reg ? .12 + .88 * Math.max(0, Math.min((r.tot / c.reg - .4) / .3, 1)) : .1;
    if (S.VIEW === 'swing') { const w = swing(c); return w ? .15 + .85 * Math.min(Math.abs(w.v) / 12, 1) : 1; }
    if (S.VIEW === 'stations') return .22;
    return 1;
  };
  const plaid = id => { const c = byId[id]; if (!c || YR) return false; const r = res(c); return r.lead && P(r.lead, c).pat && ['winner', 'flips', 'margin'].includes(S.VIEW) && String(fillOf(id)).startsWith('url(#madras'); };
  const solidOf = id => { const c = byId[id]; if (!c) return false; if (YR) return !!pastRes(c, YR).k; const r = res(c); return (S.VIEW === 'winner' && (r.won || r.proj)) || (S.VIEW === 'flips' && r.won && chg(c, r).k === 'gain') || (S.VIEW === 'margin' && r.mp > 12) || (S.VIEW === 'swing' && swing(c) && Math.abs(swing(c).v) > 7); };

  const land = svg.append('g').attr('clip-path', 'url(#isl)');
  const ids = Object.keys(S.geo.seeds);
  for (const id of ids) {
    const c = byId[id] || {name: id};
    const g = land.append('g').attr('class', 'c').attr('data-id', id).attr('tabindex', 0).attr('role', 'button')
      .attr('aria-label', c.name);
    owner.forEach((o, i) => { if (o === id) g.append('path').attr('d', vor.renderCell(i)).attr('fill', fillOf(id)).attr('fill-opacity', opOf(id)).attr('stroke', fillOf(id)).attr('stroke-opacity', opOf(id)).attr('stroke-width', .6); });
  }
  /* borders between constituencies, and the selected seat's outline */
  land.append('path').attr('d', cells.map((c, i) => vor.renderCell(i)).join('')).attr('fill', 'none').attr('stroke', 'var(--bg)').attr('stroke-width', 2).attr('stroke-linejoin', 'round').attr('pointer-events', 'none');
  const selEdges = cells.map((c, i) => c.id === S.sel ? vor.renderCell(i) : '').filter(Boolean);
  land.append('path').attr('d', selEdges.join('')).attr('fill', 'none').attr('stroke', 'var(--ink)').attr('stroke-width', 2.5).attr('pointer-events', 'none');
  svg.append('path').attr('d', isle).attr('fill', 'none').attr('stroke', 'var(--hatch)').attr('stroke-width', 1).attr('pointer-events', 'none');

  /* labels */
  const lab = svg.append('g');
  for (const id of ids) {
    if (S.geo.pills.includes(id)) continue;
    const ps = S.geo.seeds[id].map(pj);
    const x = d3.mean(ps, p => p[0]), y = d3.mean(ps, p => p[1]);
    const solid = solidOf(id);
    const pl = plaid(id);
    lab.append('text').attr('x', x).attr('y', y).text(id)
      .attr('fill', pl ? '#111' : solid ? '#fff' : 'var(--ink)')
      .attr('stroke', pl ? 'rgba(255,255,255,.85)' : solid ? 'rgba(0,0,0,.6)' : 'var(--bg)').attr('stroke-width', 3).attr('paint-order', 'stroke');
  }
  /* pills for the three tiny Roseau seats */
  S.geo.pills.forEach((id, n) => {
    const target = pj(S.geo.seeds[id][0]);
    const py = target[1] - 34 + n * 34, px = minX - padL + 8;
    const c = byId[id] || {}; const r = res(c);
    const f0 = fillOf(id), fill = String(f0).startsWith('url(#split-') ? splitFor(id, c, true) : f0, solid = solidOf(id);
    svg.append('line').attr('x1', px + 56).attr('y1', py).attr('x2', target[0]).attr('y2', target[1]).attr('stroke', 'var(--mute)').attr('stroke-width', 1);
    svg.append('circle').attr('cx', target[0]).attr('cy', target[1]).attr('r', 2.5).attr('fill', 'var(--ink)');
    const g = svg.append('g').attr('class', 'c pill').attr('data-id', id).attr('tabindex', 0).attr('role', 'button').attr('aria-label', c.name || id);
    g.append('rect').attr('x', px).attr('y', py - 14).attr('width', 56).attr('height', 28).attr('rx', 14).attr('fill', fill).attr('fill-opacity', opOf(id))
      .attr('stroke', id === S.sel ? 'var(--ink)' : 'var(--bg)').attr('stroke-width', id === S.sel ? 2.5 : 2);
    g.append('text').attr('x', px + 28).attr('y', py).text(id).attr('fill', solid ? '#fff' : 'var(--ink)')
      .attr('stroke', solid ? 'none' : 'var(--bg)').attr('stroke-width', solid ? 0 : 3).attr('paint-order', 'stroke');
  });
  /* Fireworks over seats declared in the last 10 minutes (every declared seat in the demo) */
  if (!YR) {
    const fw = [];
    for (const id of ids) {
      const c = byId[id]; if (!c || !res(c).won || c.status === 'unopposed' || !(freshAt(c) || S.MODE === 'demo')) continue;
      if (S.geo.pills.includes(id)) { const n = S.geo.pills.indexOf(id); fw.push(fwSvg(minX - padL + 36, pj(S.geo.seeds[id][0])[1] - 34 + n * 34 - 10)); }
      else { const ps = S.geo.seeds[id].map(pj); fw.push(fwSvg(d3.mean(ps, p => p[0]), d3.mean(ps, p => p[1]) - 8)); }
    }
    if (fw.length) svg.append('g').attr('class', 'fwlayer').html(fw.join(''));
    // Projections (Jo): no fireworks, a soft ripple in the party colour over the seat for its first 10 minutes
    const rp = [];
    for (const id of ids) {
      const c = byId[id]; if (!c) continue; const r = res(c); if (!r.proj || r.won || !freshAt(c)) continue;
      const [x, y] = S.geo.pills.includes(id) ? [minX - padL + 28, pj(S.geo.seeds[id][0])[1] - 34 + S.geo.pills.indexOf(id) * 34] : (ps => [d3.mean(ps, p => p[0]), d3.mean(ps, p => p[1])])(S.geo.seeds[id].map(pj));
      const col = P(r.lead).color;
      rp.push([0, 1, 2].map(i => `<circle class="mrip" cx="${x}" cy="${y}" r="26" fill="none" stroke="${col}" stroke-width="3" style="animation-delay:${i * .8}s;transform-origin:${x}px ${y}px"/>`).join(''));
    }
    if (rp.length) svg.append('g').attr('class', 'riplayer').attr('pointer-events', 'none').html(rp.join(''));
  }
  svg.append('text').attr('x', minX - padL + 36).attr('y', pj(S.geo.seeds.RNO[0])[1] - 62).text('Roseau').attr('fill', 'var(--mute)').style('font-weight', 600);

  /* Polling stations view (Jo): one dot per village, coloured by who won its stations, sized by votes */
  if (S.VIEW === 'stations' && !YR) {
    const dots = [];
    for (const [id, list] of Object.entries(S.stations || {})) {
      const by = {};
      for (const x of list) (by[x.place] = by[x.place] || []).push(x);
      for (const [place, xs] of Object.entries(by)) {
        const at = ((S.stPts || {})[id] || {})[place]; if (!at) continue;
        const v = {}; xs.forEach(x => Object.entries(x.v).forEach(([k, n]) => v[k] = (v[k] || 0) + n));
        const rows = Object.entries(v).sort((a, b) => b[1] - a[1]), t = rows.reduce((a, r) => a + r[1], 0);
        if (t) dots.push({ id, place, xs, rows, t, at: pj(at) });
      }
    }
    const mx = d3.max(dots, d => d.t) || 1;
    const lay = svg.append('g').attr('class', 'stdots');
    lay.selectAll('circle').data(dots.sort((a, b) => b.t - a.t)).join('circle')
      .attr('cx', d => d.at[0]).attr('cy', d => d.at[1]).attr('r', d => 2.2 + 7 * Math.sqrt(d.t / mx))
      .attr('fill', d => P(d.rows[0][0], byId[d.id]).color).attr('stroke', 'var(--bg)').attr('stroke-width', 1.2)
      .attr('tabindex', 0).attr('role', 'button').attr('aria-label', d => d.place)
      .on('click', function (e, d) { e.stopPropagation(); const b = this.getBoundingClientRect(); dotTip(d, b.right, b.top); })
      .on('pointermove', function (e, d) { if (e.pointerType !== 'touch') dotTip(d, e.clientX, e.clientY); })
      .on('pointerleave', e => { if (e.pointerType === 'mouse') hideTip(); }).on('focus', function (e, d) { const b = this.getBoundingClientRect(); dotTip(d, b.right, b.top); });
    if (!S.dotWire) { S.dotWire = 1; document.addEventListener('click', e => { if (tip && tip.dataset.id === 'dot' && !e.target.closest('.stdots')) hideTip(); }); }
  }

  svg.selectAll('.c').classed('fresh', function () { return !!freshAt(byId[this.dataset.id]); });
  svg.selectAll('.c').classed('on', function () { return this.dataset.id === S.sel; })
    .on('click', function () { show(this.dataset.id); })
    .on('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(this.dataset.id); } })
    .on('mouseenter', function (e) { if (e.pointerType === 'touch') return; svg.classed('focus', true); d3.select(this).classed('hov', true); })
    .on('mouseleave', function () { svg.classed('focus', false); d3.select(this).classed('hov', false); hideTip(); })
    .on('pointermove', function (e) { if (e.pointerType !== 'touch') showTip(this.dataset.id, e.clientX, e.clientY); })
    .on('focus', function () { const b = this.getBoundingClientRect(); showTip(this.dataset.id, b.right, b.top + b.height / 2); })
    .on('blur', hideTip);
}

/* Hover card: seat name, how much is counted, and a shaded bar per candidate */
let tip;
function hideTip() { if (tip) tip.hidden = true; }
function showTip(id, x, y) {
  const c = S.DATA.find(d => d.id === id); if (!c) return;
  if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
  if (tip.dataset.id !== id || tip.dataset.v !== S.VIEW + S.UPDATED + c.status + c.reg + JSON.stringify(c.votes)) {
    const r = res(c);
    if (/^y\d{4}$/.test(S.VIEW)) { // a past election on the map: that year's result in this seat
      tip.innerHTML = pastCard(c, S.VIEW.slice(1)) + '<div class="tt-more">Click the seat for the full result <span aria-hidden="true">›</span></div>';
      tip.dataset.id = id; tip.dataset.v = S.VIEW + S.UPDATED + c.status + c.reg + JSON.stringify(c.votes);
    } else if (S.VIEW === 'turnout') { // Jo: turnout view shows only how many voted, against 2022 and 2019
      tip.innerHTML = turnoutCard(c, r) + '<div class="tt-more">Click the seat for the full result <span aria-hidden="true">›</span></div>';
      tip.dataset.id = id; tip.dataset.v = S.VIEW + S.UPDATED + c.status + c.reg + JSON.stringify(c.votes);
    } else {
    const pin = done(c) ? 100 : isCount(c) ? Math.max(0, Math.min(100, +c.rep || 0)) : 0;
    const right = r.unopp ? '<span class="tt-in">Unopposed</span>'
      : r.tot && pin > 0 ? `<span class="tt-in">Est <b>${pin}%</b> in</span><span class="tt-bar"><i style="width:${pin}%"></i></span>`
      : r.tot ? `<span class="tt-in">Counting · <b>${fmt(r.tot)}</b> votes so far</span>` : ''; // no % counted given: show the votes instead of "0% in" (Jo)
    const p19 = c.p19 || {};
    const order = r.tot || r.unopp ? r.rows : [...r.rows].sort((a, b) => surname(c.cand && c.cand[a.k]).localeCompare(surname(c.cand && c.cand[b.k]))); // ballot-style A to Z before votes
    const rows = order.map(x => {
      const pc = r.tot ? x.v / r.tot * 100 : 0, col = P(x.k, c).color, cbg = P(x.k, c).bg;
      const nm = c.cand && c.cand[x.k] ? c.cand[x.k] : P(x.k).short + ' candidate';
      const won = r.won && x.k === r.lead;
      return `<div class="tt-row" style="--pc:${r.unopp ? 100 : pc}%;--col:${col};--cbg:${cbg}"><span class="tt-nm">${won ? fwName(esc(nm)) : esc(nm)}${mark(c, x.k, r)} <small>${esc(P(x.k).short)}</small>${callBadge(r, x.k)}</span><b>${gainTag(c, x.k)}${r.tot ? `${pc.toFixed(1)}%` : ''}</b></div>`;
    }).join('');
    const t19 = Object.values(c.p19 || {}).reduce((a, b) => a + b, 0);
    const past = `<div class="tt-foot">2019: ${Object.entries(c.p19 || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(P(k).short)} ${(v / t19 * 100).toFixed(1)}%`).join(', ')}<br>2022: ${c.u22 ? `${esc(P(c.w22).short)} unopposed` : Object.entries(c.p22 || {}).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${esc(P(k).short)} ${(v / Object.values(c.p22).reduce((a, b) => a + b, 0) * 100).toFixed(1)}%`).join(', ')} (UWP boycotted)<br>${['2014', '2009'].map(y => `${y}: ${sharesIn(c, y).slice(0, 3).map(([k, , p]) => `${esc(pname(k))} ${p.toFixed(1)}%`).join(', ')}`).join('<br>')}</div>`;
    const regLine = c.reg ? `<div class="tt-foot">${(+c.reg).toLocaleString('en-US')} registered voters${r.tot ? ` · ${(r.tot / c.reg * 100).toFixed(1)}% turnout so far` : ''}</div>` : '';
    tip.innerHTML = `<div class="tt-head"><div><b>${esc(c.name)}</b>${freshTag(c) ? `<small>${freshTag(c)}</small>` : `<small>${r.tot || r.unopp ? esc(S.UPDATED) : 'Waiting for results'}</small>`}</div><div class="tt-r">${right}</div></div>${rows}${past}${regLine}<div class="tt-more">Click the seat for the full result <span aria-hidden="true">›</span></div>`;
    tip.dataset.id = id; tip.dataset.v = S.VIEW + S.UPDATED + c.status + c.reg + JSON.stringify(c.votes);
    }
  }
  tip.hidden = false;
  const w = tip.offsetWidth, h = tip.offsetHeight, pad = 14;
  let left = x + pad, top = y + pad;
  if (left + w > innerWidth - 8) left = x - w - pad;
  if (top + h > innerHeight - 8) top = y - h - pad;
  tip.style.left = Math.max(8, left) + 'px'; tip.style.top = Math.max(8, top) + 'px';
}

function dotTip(d, x, y) {
  if (!tip) { tip = document.createElement('div'); tip.id = 'tip'; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
  const c = S.DATA.find(q => q.id === d.id), nm = k => esc(((c && c.cand) || {})[k] || P(k).short);
  const bar = rows => rows.map(([k, n]) => `<div class="tt-row" style="--pc:${n / rows.reduce((a, r) => a + r[1], 0) * 100}%;--col:${P(k, c).color};--cbg:${P(k, c).bg}"><span class="tt-nm">${nm(k)} <small>${esc(P(k).short)}</small></span><b>${fmt(n)}</b></div>`).join('');
  tip.innerHTML = `<div class="tt-head"><div><b>${esc(d.place)}</b><small>${esc(c ? c.name : d.id)} · ${d.xs.length} polling station${d.xs.length === 1 ? '' : 's'} · ${fmt(d.t)} votes</small></div></div>${bar(d.rows)}`
    + (d.xs.length > 1 ? `<div class="tt-foot">${d.xs.map(x => { const r = Object.entries(x.v).sort((a, b) => b[1] - a[1]); return `${esc(x.code)}${x.sn !== 'A – Z' ? ` (${esc(x.sn)})` : ''}: ${r.map(([k, n]) => `${esc(P(k).short)} ${fmt(n)}`).join(', ')}`; }).join('<br>')}</div>` : '');
  tip.dataset.id = 'dot'; tip.dataset.v = '';
  tip.hidden = false;
  const w = tip.offsetWidth, h = tip.offsetHeight, pad = 14;
  let left = x + pad, top = y + pad;
  if (left + w > innerWidth - 8) left = x - w - pad;
  if (top + h > innerHeight - 8) top = y - h - pad;
  tip.style.left = Math.max(8, left) + 'px'; tip.style.top = Math.max(8, top) + 'px';
}

/* Turnout view hover card: votes cast in this seat in 2026, 2022 and 2019, no candidates. */
function turnoutCard(c, r) {
  const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
  const now = r.unopp ? null : r.tot, v22 = c.u22 ? null : sum(c.p22), v19 = sum(c.p19);
  const v14 = sum(c.p14), v09 = sum(c.p09);
  const max = Math.max(now || 0, v22 || 0, v19 || 0, v14, v09, ...byFor(c).map(q => q.by.cast || 0), 1);
  const row = (yr, v, txt, sub) => `<div class="tt-row" style="--pc:${v ? v / max * 100 : 0}%;--col:var(--seq)"><span class="tt-nm"><b>${yr}</b>${sub ? ` <small>${sub}</small>` : ''}</span><b>${txt}</b></div>`;
  const nowTxt = r.unopp ? 'No vote (unopposed)' : now ? `${fmt(now)} votes` : 'Waiting for results';
  const nowSub = now && c.reg ? `${(now / c.reg * 100).toFixed(1)}% of ${fmt(c.reg)} registered${isCount(c) ? ' so far' : ''}` : now && isCount(c) ? 'so far' : '';
  const cmp = now && !isCount(c) ? [v22 ? `${now >= v22 ? '+' : '−'}${fmt(Math.abs(now - v22))} vs 2022` : '', v19 ? `${now >= v19 ? '+' : '−'}${fmt(Math.abs(now - v19))} vs 2019` : ''].filter(Boolean).join(' · ') : '';
  return `<div class="tt-head"><div><b>${esc(c.name)}</b><small>Turnout</small></div></div>` +
    row('2026', now, nowTxt, nowSub) +
    byFor(c).filter(q => q.by.cast).map(q => row(`${q.y} by-election`, q.by.cast, `${fmt(q.by.cast)} ballots`, q.by.registered ? `${(q.by.cast / q.by.registered * 100).toFixed(1)}% of ${fmt(q.by.registered)} registered` : '')).join('') +
    row('2022', v22, c.u22 ? 'No vote (unopposed)' : `${fmt(v22)} votes`) +
    row('2019', v19, `${fmt(v19)} votes`) +
    row('2014', v14, `${fmt(v14)} votes`) +
    row('2009', v09, `${fmt(v09)} votes`) +
    `<div class="tt-foot">${cmp ? cmp + '<br>' : ''}Votes cast for candidates. 2019 counts the DLP and UWP votes; 2014 is the preliminary count.${byFor(c).some(q => q.by.cast) ? ' By-election figures count every ballot cast.' : ''}</div>`;
}

/* Hover card for a past year on the map */
function pastCard(c, y) {
  const q = pastRes(c, y), rows = sharesIn(c, y);
  const head = `<div class="tt-head"><div><b>${esc(c.name)}</b><small>${y} general election${y === '2022' ? ' · UWP boycotted' : ''}</small></div></div>`;
  if (q.unopp) return head + `<div class="tt-row" style="--pc:100%;--col:${P(q.k).color};--cbg:${P(q.k).bg}"><span class="tt-nm">${esc(pname(q.k))} <small>won unopposed</small></span><b></b></div>`;
  if (!rows.length) return head + '<div class="tt-foot">No result on record.</div>';
  return head + rows.map(([k, n, p], i) => `<div class="tt-row" style="--pc:${p}%;--col:${S.parties[k] ? P(k).color : 'var(--mute)'};--cbg:${S.parties[k] ? P(k).bg : 'var(--hold)'}"><span class="tt-nm">${esc(pname(k))}${i === 0 ? ' <small>won</small>' : ''}</span><b>${fmt(n)} · ${p.toFixed(1)}%</b></div>`).join('') +
    `<div class="tt-foot">Won by ${fmt(q.m)} votes.${y === '2014' ? ' Preliminary count.' : ''}</div>`;
}
