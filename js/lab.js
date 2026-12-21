/* Canopy & Capital — Economics lab page: investment calculator and rotation explorer */
(function () {
  'use strict';
  const CC = window.CC, E = window.EconLab, h = CC.h, fmt = CC.fmt;
  document.getElementById('top').replaceWith(CC.topBar({ extra: h('a', { href: 'lecturer.html' }, 'Lecturer tools') }));
  const $ = (id) => document.getElementById(id);
  const val = (id) => Number($(id).value);
  const money = (x) => fmt.money(Math.round(x));
  const tile = (label, value, note, cls) => h('div', { class: 'stat-tile ' + (cls || '') }, h('div', { class: 'v-label' }, label), h('div', { class: 'stat-num' }, value), note ? h('div', { class: 'stat-unit' }, note) : null);

  /* ---------- 1. Investment calculator ---------- */
  function flows(cost, inc, years, end) {
    const f = [-cost];
    for (let t = 1; t <= years; t++) f.push(inc + (t === years ? end : 0));
    return f;
  }

  function runCashflow() {
    const cost = val('cf-cost'), inc = val('cf-inc'), years = Math.round(val('cf-years')), end = val('cf-end'), r = val('cf-rate') / 100, risk = val('cf-risk') / 100;
    const bad = [cost, inc, years, end, r, risk].some((x) => !Number.isFinite(x)) || years < 1 || years > 100 || r < 0 || cost < 0 || end < 0 || risk < 0;
    $('cf-err').textContent = bad ? 'Check the numbers: years 1–100, no negative cost, end value or rate.' : '';
    if (bad) return;
    const f = flows(cost, inc, years, end), npv = E.npv(f, r), irr = E.irr(f);
    const pvIn = npv + cost, bcr = cost > 0 ? pvIn / cost : null;
    const af = r > 0 ? (1 - Math.pow(1 + r, -years)) / r : years;
    const breakEven = (cost - end / Math.pow(1 + r, years)) / af;
    let dpb = null, s = -cost;
    for (let t = 1; t < f.length; t++) { s += f[t] / Math.pow(1 + r, t); if (s >= 0) { dpb = t; break; } }
    $('cf-stats').replaceChildren(
      tile('NPV', money(npv), npv >= 0 ? 'worth doing at ' + fmt.pct(r, 1) : 'loses money at ' + fmt.pct(r, 1), npv >= 0 ? 'good' : 'bad'),
      tile('IRR', irr === null ? 'n/a' : fmt.pct(irr, 2), irr === null ? 'needs a cost first, then income' : 'NPV is zero at this rate'),
      tile('Benefit–cost ratio', bcr === null ? 'n/a' : bcr.toFixed(2), 'PV of income ÷ cost'),
      tile('Payback', E.payback(f) === null ? 'never' : E.payback(f) + ' yrs', 'discounted: ' + (dpb === null ? 'never' : dpb + ' yrs')),
      tile('Break-even income', money(breakEven), 'per year for NPV = 0'));

    const pts = [];
    for (let k = 0; k <= 40; k++) { const rr = k * 0.005; pts.push({ x: rr * 100, y: E.npv(f, rr) }); }
    $('cf-chart').replaceChildren(CC.lineChart({ width: 560, height: 280, series: [{ name: 'NPV', color: '#2f6b4f', values: pts }], xLabel: 'Discount rate (%)', yFormat: (v) => '$' + fmt.num(v / 1000, 0) + 'k',
      markers: [{ x: r * 100, y: npv, color: '#c8702e', label: 'you: ' + money(npv) }].concat(irr !== null && irr <= 0.2 ? [{ x: irr * 100, y: 0, color: '#3d7ea6', label: 'IRR ' + fmt.pct(irr, 1), shape: 'diamond', dy: -14 }] : []) }));

    const rates = [0.02, 0.04, 0.06, 0.08, 0.1];
    $('cf-sens').replaceChildren(h('table', { class: 'key-table' },
      h('tr', null, h('th', null, 'Change'), h('th', null, 'NPV')),
      [['As entered', f], ['Income −20%', flows(cost, inc * 0.8, years, end)], ['Income +20%', flows(cost, inc * 1.2, years, end)], ['Cost +20%', flows(cost * 1.2, inc, years, end)]]
        .map(([k, ff]) => h('tr', null, h('td', null, k), h('td', null, money(E.npv(ff, r)))))
        .concat(rates.map((rr) => h('tr', null, h('td', null, 'Rate ' + fmt.pct(rr, 0)), h('td', null, money(E.npv(f, rr))))))));

    // Monte Carlo: each year's income varies independently and evenly within ± risk.
    const rng = CC.makeRng('lab|' + [cost, inc, years, end, r, risk].join('|'));
    const sims = [];
    for (let k = 0; k < 1000; k++) {
      const ff = [-cost];
      for (let t = 1; t <= years; t++) ff.push(inc * (1 + (rng() * 2 - 1) * risk) + (t === years ? end : 0));
      sims.push(E.npv(ff, r));
    }
    sims.sort((a, b) => a - b);
    const loss = sims.filter((x) => x < 0).length / 10;
    $('cf-risk-out').replaceChildren(h('table', { class: 'key-table' },
      h('tr', null, h('th', null, 'Bad future (5th percentile)'), h('td', null, money(sims[49]))),
      h('tr', null, h('th', null, 'Typical (median)'), h('td', null, money(sims[499]))),
      h('tr', null, h('th', null, 'Good future (95th percentile)'), h('td', null, money(sims[949]))),
      h('tr', null, h('th', null, 'Chance of losing money'), h('td', null, h('b', null, loss.toFixed(1) + '%')))),
    h('p', { class: 'muted small' }, 'Each year’s income is drawn evenly between −' + fmt.pct(risk, 0) + ' and +' + fmt.pct(risk, 0) + ' of the amount entered, independently. Good years and bad years partly cancel, so the spread of NPV is narrower than the spread of one year’s income.'));
  }

  /* ---------- 2. Rotation explorer ---------- */
  let table = [];
  function runRotation() {
    const cost = val('rot-cost'), price = val('rot-price'), r = val('rot-rate') / 100, A = val('rot-site');
    const bad = [cost, price, r].some((x) => !Number.isFinite(x)) || cost < 0 || price <= 0 || r <= 0 || r > 0.2;
    $('rot-err').textContent = bad ? 'Check the numbers: price above 0, discount rate between 0.1% and 20%.' : '';
    if (bad) return;
    table = E.rotation({ cost, price, rate: r, A, k: 0.045, c: 2.5, maxAge: 120 });
    const best = (key) => table.reduce((a, b) => (b[key] > a[key] ? b : a));
    const mai = best('mai'), npv = best('npv'), lev = best('lev');
    $('rot-stats').replaceChildren(
      tile('Most wood (max MAI)', mai.age + ' yrs', fmt.num(mai.mai, 1) + ' m³/ha/yr'),
      tile('Best single rotation (max NPV)', npv.age + ' yrs', money(npv.npv) + '/ha'),
      tile('Best forever (max LEV)', lev.age + ' yrs', money(lev.lev) + '/ha bare land value', lev.lev >= 0 ? 'good' : 'bad'));
    const S = (key) => table.map((x) => ({ x: x.age, y: x[key] }));
    $('rot-chart').replaceChildren(CC.lineChart({ width: 560, height: 280, series: [{ name: 'NPV, one rotation', color: '#3d7ea6', values: S('npv') }, { name: 'LEV, forever', color: '#2f6b4f', values: S('lev') }],
      xLabel: 'Harvest age (years), $ per ha', yFormat: (v) => '$' + fmt.num(v, 0),
      markers: [{ x: lev.age, y: lev.lev, color: '#2f6b4f', label: 'LEV ' + lev.age }, { x: npv.age, y: npv.npv, color: '#3d7ea6', label: 'NPV ' + npv.age, dy: 22 }] }));
    $('rot-growth').replaceChildren(CC.lineChart({ width: 560, height: 280, series: [{ name: 'MAI', color: '#c8702e', values: S('mai') }, { name: 'PAI', color: '#8bb04f', values: S('pai') }],
      xLabel: 'Age (years)', yLabel: 'm³/ha/yr', markers: [{ x: mai.age, y: mai.mai, color: '#c8702e', label: 'max MAI ' + mai.age + ' (MAI = PAI)' }] }));
  }
  $('rot-csv').addEventListener('click', () => CC.downloadCSV('rotation-table.csv',
    [['Age', 'Volume m3/ha', 'MAI', 'PAI', 'NPV $/ha', 'LEV $/ha']].concat(table.map((x) => [x.age, x.volume.toFixed(2), x.mai.toFixed(3), x.pai.toFixed(3), x.npv.toFixed(2), x.lev.toFixed(2)]))));

  ['cf', 'rot'].forEach((id) => { $(id).addEventListener('input', id === 'cf' ? runCashflow : runRotation); $(id).addEventListener('submit', (e) => e.preventDefault()); });
  runCashflow();
  runRotation();
})();
