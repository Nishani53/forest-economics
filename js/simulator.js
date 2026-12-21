/* Canopy & Capital — Estate simulator
 * Three 100-ha stands, 60 years. All numbers are illustrative.
 *   Growth: each year a stand adds the Chapman–Richards increment for its age (PAI). Thinning removes 25% of
 *           the volume, but the remaining trees keep growing at the full rate, so thinning trades some wood now
 *           for bigger trees later (no loss of future growth in this simple model).
 *   Price:  stumpage moves around a long-run mean (mean-reverting random walk).
 *   Storms: 2% chance per stand per year; 30% of the volume is blown down and salvaged at half price.
 *   Costs:  $8/ha/yr for management and tax; replanting $900/ha after a harvest; logging is paid by the buyer.
 */
(function () {
  'use strict';
  const CC = window.CC, E = window.EconLab, h = CC.h, fmt = CC.fmt;
  document.getElementById('top').replaceWith(CC.topBar({ extra: h('a', { href: 'index.html' }, 'All modules') }));
  const host = document.getElementById('sim');

  const HA = 100, YEARS = 60, A = 350, K = 0.045, C = 2.5;
  const MEAN_PRICE = 35, REPLANT = 900, ANNUAL = 8, STORM_P = 0.02, RATE = 0.04;
  const growth = (age) => E.volume(age + 1, A, K, C) - E.volume(age, A, K, C);
  const priceFor = (vol) => 0.55 + 0.45 * Math.min(1, vol / 250);   // small trees are worth less per m³

  let S;
  function newGame(seed) {
    seed = seed || CC.randomSeed(5);
    const rng = CC.makeRng('estate|' + seed);
    const stand = (name, age) => ({ name, age, vol: E.volume(age, A, K, C), lastThin: -99 });
    S = { seed, rng, year: 0, cash: 50000, price: MEAN_PRICE, log: [], events: ['A new estate. Three stands, aged 8, 27 and 46 years.'],
      stands: [stand('North stand', 8), stand('River stand', 27), stand('Ridge stand', 46)], history: [], cashflows: [-0] };
    record();
    paint();
  }

  const unitPrice = (st) => S.price * priceFor(st.vol);
  const standValue = (st) => st.vol * HA * unitPrice(st);
  const carbon = () => S.stands.reduce((s, st) => s + st.vol * HA * 0.9, 0);
  const habitat = () => Math.round(S.stands.reduce((s, st) => s + Math.min(100, Math.max(0, (st.age - 10) * 2)), 0) / 3);

  function record() {
    S.history.push({ year: S.year, cash: S.cash, price: S.price, timber: S.stands.reduce((s, st) => s + standValue(st), 0), carbon: carbon(), habitat: habitat(), vols: S.stands.map((st) => st.vol) });
  }

  function earn(amount, text) { S.cash += amount; S.cashflows[S.year] = (S.cashflows[S.year] || 0) + amount; S.events.unshift('Year ' + S.year + ': ' + text); }

  function harvest(i) {
    const st = S.stands[i];
    const income = standValue(st);
    earn(income - REPLANT * HA, `${st.name} clearcut: ${fmt.num(st.vol * HA)} m³ at ${fmt.money(unitPrice(st), 2)}/m³ = ${fmt.money(income)}, replanting ${fmt.money(REPLANT * HA)}.`);
    st.age = 0; st.vol = 0; st.lastThin = -99;
    CC.sfx('chop'); record(); paint();
  }

  function thin(i) {
    const st = S.stands[i], cut = st.vol * 0.25, income = cut * HA * S.price * priceFor(st.vol) * 0.75;
    st.vol -= cut; st.lastThin = S.year;
    earn(income, `${st.name} thinned: ${fmt.num(cut * HA)} m³ of smaller trees sold for ${fmt.money(income)}.`);
    CC.sfx('coin'); record(); paint();
  }

  function advance(n) {
    for (let k = 0; k < n && S.year < YEARS; k++) {
      S.year++;
      S.price = Math.max(12, S.price + 0.25 * (MEAN_PRICE - S.price) + (S.rng() * 2 - 1) * 6);
      earn(-ANNUAL * HA * 3, 'management and tax.');
      S.events.shift();
      S.stands.forEach((st) => {
        st.vol += growth(st.age); st.age++;
        if (st.vol > 20 && S.rng() < STORM_P) {
          const lost = st.vol * 0.3, sal = lost * HA * unitPrice(st) * 0.5;
          st.vol -= lost;
          earn(sal, `Storm! ${st.name} lost ${fmt.num(lost * HA)} m³; salvage brought ${fmt.money(sal)}.`);
          if (n === 1) { CC.toast('Storm hit the ' + st.name + '!', 'warn'); CC.sfx('warn'); }
        }
      });
      record();
    }
    paint();
  }

  function npv() { let s = 0; for (let t = 0; t <= S.year; t++) s += (S.cashflows[t] || 0) / Math.pow(1 + RATE, t); return s; }

  function paint() {
    const done = S.year >= YEARS, last = S.history[S.history.length - 1];
    const stats = h('div', { class: 'stat-tiles' },
      [['Year', S.year + ' / ' + YEARS], ['Cash', fmt.money(S.cash)], ['Stumpage price', fmt.money(S.price, 2) + '/m³'], ['Timber standing', fmt.money(last.timber)], ['Carbon stored', fmt.num(last.carbon / 1000, 0) + 'k t CO₂e'], ['Habitat', last.habitat + ' / 100']]
        .map(([k, v]) => h('div', { class: 'stat-tile' }, h('div', { class: 'v-label' }, k), h('div', { class: 'stat-num' }, v))));
    const stands = h('div', { class: 'project-grid' }, S.stands.map((st, i) => {
      const canThin = !done && st.age >= 15 && st.age <= 70 && S.year - st.lastThin >= 10;
      const canCut = !done && st.age >= 15;
      return h('div', { class: 'project' },
        h('div', { class: 'project-head' }, h('div', { class: 'project-icon' }, CC.icon('tree', 24)), h('div', null, h('div', { class: 'project-name' }, st.name), h('div', { class: 'muted small' }, HA + ' ha · age ' + st.age))),
        h('dl', { class: 'option-facts' },
          h('dt', null, 'Volume'), h('dd', null, fmt.num(st.vol, 0) + ' m³/ha'),
          h('dt', null, 'Growing'), h('dd', null, fmt.num(growth(st.age), 1) + ' m³/ha/yr'),
          h('dt', null, 'Worth if cut now'), h('dd', null, fmt.money(standValue(st)))),
        h('div', { class: 'stepper' },
          h('button', { class: 'btn ghost', disabled: !canThin, title: canThin ? 'Remove 25% of the volume' : 'Thin between ages 15 and 70, at most once every 10 years', onclick: () => thin(i) }, 'Thin'),
          h('button', { class: 'btn primary', disabled: !canCut, title: canCut ? 'Clearcut and replant' : 'Too young to cut', onclick: () => { if (confirm('Clearcut the ' + st.name + ' and replant?')) harvest(i); } }, 'Harvest')));
    }));
    const chart = CC.lineChart({ width: 900, height: 260, series: [{ name: 'Cash', color: '#c8702e', values: S.history.map((x) => ({ x: x.year, y: x.cash })) }, { name: 'Timber standing', color: '#2f6b4f', values: S.history.map((x) => ({ x: x.year, y: x.timber })) }],
      xLabel: 'Year', yFormat: (v) => '$' + fmt.num(v / 1000, 0) + 'k' });
    const controls = h('div', { class: 'lab-nav' },
      h('button', { class: 'btn primary', disabled: done, onclick: () => advance(1) }, 'Next year'),
      h('button', { class: 'btn ghost', disabled: done, onclick: () => advance(5) }, 'Skip 5 years'),
      h('button', { class: 'btn ghost', onclick: () => { if (confirm('Start a new estate?')) newGame(); } }, CC.icon('redo', 16), ' New estate'),
      h('button', { class: 'btn ghost', onclick: () => CC.downloadCSV('estate_' + S.seed + '.csv', [['Year', 'Cash', 'Price', 'Timber value', 'Carbon t', 'Habitat'].concat(S.stands.map((s) => s.name + ' m3/ha'))].concat(S.history.map((x) => [x.year, Math.round(x.cash), x.price.toFixed(2), Math.round(x.timber), Math.round(x.carbon), x.habitat].concat(x.vols.map((v) => v.toFixed(1)))))) }, CC.icon('download', 16), ' Download history'));
    const finale = done ? h('section', { class: 'card finale' },
      h('h2', null, 'Sixty years are up'),
      h('p', null, 'Estate seed ' + S.seed + '. Present value of all cash flows at ' + fmt.pct(RATE, 0) + ': ', h('b', null, fmt.money(npv())), '. Final wealth (cash + standing timber): ', h('b', null, fmt.money(S.cash + last.timber)), '.'),
      h('p', null, 'Carbon stored: ' + fmt.num(last.carbon / 1000, 0) + 'k t CO₂e · habitat ' + last.habitat + '/100.'),
      h('p', { class: 'muted' }, 'Compare with classmates: who earned the most? Who kept the most carbon and habitat? What did each give up?')) : null;
    host.replaceChildren(stats, controls, stands, h('div', { class: 'card' }, chart),
      finale, h('section', { class: 'card' }, h('h3', null, 'Estate diary'), h('ul', { class: 'diary' }, S.events.slice(0, 12).map((e) => h('li', null, e)))));
    if (done && !S.cheered) { S.cheered = true; CC.sfx('win'); CC.leafBurst(); }
  }

  newGame();
})();
