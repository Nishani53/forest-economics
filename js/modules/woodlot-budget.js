/* Canopy & Capital — Module: Woodlot Budget (the equi-marginal rule)
 * Teams spend a limited budget, block by block, across woodlot projects whose
 * benefits shrink with each extra block. Three rounds:
 *   1. $600 in $100 blocks
 *   2. $1,200 in $100 blocks (the same ladder, further down)
 *   3. Projects with different block prices: compare benefit per dollar
 * The optimum is found exactly with a grouped knapsack (dynamic programming).
 */
(function () {
  'use strict';
  const CC = (window.CC = window.CC || {});
  CC.games = CC.games || {};
  const h = CC.h, fmt = CC.fmt;

  const PROJECTS = [
    { key: 'trail', name: 'Trails & access', icon: 'road', color: '#b0732d', blurb: 'Clear and mark walking trails, fix a stream crossing.' },
    { key: 'thin', name: 'Thinning', icon: 'axe', color: '#2f6b4f', blurb: 'Release the best crop trees so they grow faster.' },
    { key: 'wildlife', name: 'Wildlife habitat', icon: 'owl', color: '#6a4c93', blurb: 'Small openings, nest boxes and brush piles.' },
    { key: 'invasive', name: 'Invasive control', icon: 'sprout', color: '#3d7ea6', blurb: 'Pull and treat invasive shrubs before they spread.' }
  ];
  const MAXB = 10;

  /** Build seeded benefit tables. Benefits are "woodlot points": a ranking, not dollars. */
  CC.makeWoodlot = function (seed, difficulty) {
    const rng = CC.makeRng('woodlot|' + seed);
    const names = ['Maple Hollow', 'Cedar Fork', 'Quail Ridge', 'Spruce Hollow', 'Aspen Bend', 'Brookside', 'Kestrel Woods', 'Fern Gully'];
    const projects = PROJECTS.map((p) => {
      const first = Math.round(rng.range(160, 340) / 5) * 5;
      const decay = rng.range(0.74, 0.9);
      const mb = [];
      let prev = Infinity;
      for (let k = 0; k < MAXB; k++) {
        let v = Math.round((first * Math.pow(decay, k) * rng.range(0.94, 1.06)) / 5) * 5;
        if (v >= prev) v = prev - 5;
        v = Math.max(5, v); mb.push(v); prev = v;
      }
      const total = [0]; mb.forEach((v, k) => total.push(total[k] + v));
      return Object.assign({}, p, { mb, total });
    });
    const costs3 = rng.pick([[100, 200, 100, 300], [200, 100, 300, 100], [100, 300, 200, 100], [300, 100, 100, 200]]);
    return {
      name: rng.pick(names), acres: rng.pick([60, 80, 120, 160]), projects,
      rounds: [
        { budget: 600, costs: [100, 100, 100, 100], title: 'Spring grant', text: 'A small grant of $600 has arrived. Every project costs $100 per block.' },
        { budget: 1200, costs: [100, 100, 100, 100], title: 'Bigger budget', text: 'The family doubles the budget to $1,200. Same projects, same prices. Does the order of your choices change?' },
        { budget: 1500, costs: costs3, title: 'Different prices', text: 'Contractor quotes are in. Blocks now cost different amounts per project. Budget: $1,500.' }
      ]
    };
  };

  /** Exact optimum: grouped knapsack over budget in $100 units. */
  CC.woodlotOptimum = function (w, round) {
    const B = round.budget / 100;
    let best = new Array(B + 1).fill(0), pick = [];
    w.projects.forEach((p, a) => {
      const c = round.costs[a] / 100, next = new Array(B + 1).fill(-1), choice = new Array(B + 1).fill(0);
      for (let b = 0; b <= B; b++) for (let n = 0; n <= MAXB && n * c <= b; n++) {
        const v = best[b - n * c] + p.total[n];
        if (v > next[b]) { next[b] = v; choice[b] = n; }
      }
      pick.push(choice); best = next;
    });
    const alloc = new Array(w.projects.length).fill(0);
    let b = B;
    for (let a = w.projects.length - 1; a >= 0; a--) { const n = pick[a][b]; alloc[a] = n; b -= n * (round.costs[a] / 100); }
    return { value: best[B], alloc };
  };

  CC.games['woodlot-budget'] = {
    start(root, ctx) {
      const W = CC.makeWoodlot(ctx.seed, ctx.difficulty), D = ctx.difficulty;
      let rIx = 0, alloc = [0, 0, 0, 0];
      const results = [];

      root.innerHTML = '';
      const pills = h('div', { class: 'round-pills' });
      const header = h('div', { class: 'game-header' },
        h('div', { class: 'game-title' },
          h('div', { class: 'eyebrow' }, 'Module · The equi-marginal rule'),
          h('h1', null, 'Woodlot Budget'),
          h('div', { class: 'chips' }, h('span', { class: 'chip' }, W.name + ' woodlot'), h('span', { class: 'chip' }, W.acres + ' acres'), h('span', { class: 'chip subtle' }, 'Class code ' + ctx.code))),
        pills);
      const budgetBar = h('div', { class: 'budget-bar' });
      const grid = h('div', { class: 'project-grid' });
      const submit = h('button', { class: 'btn-harvest' }, CC.icon('check', 22), h('span', null, 'Lock in the plan'));
      const shell = h('div', { class: 'game-shell' }, header, budgetBar, grid, h('div', { class: 'submit-row' }, submit));
      root.appendChild(shell);

      const round = () => W.rounds[rIx];
      const spent = () => alloc.reduce((s, n, a) => s + n * round().costs[a], 0);
      const benefit = (al) => al.reduce((s, n, a) => s + W.projects[a].total[n], 0);

      function paintPills() {
        pills.innerHTML = '';
        W.rounds.forEach((r, i) => pills.appendChild(h('div', { class: 'pill' + (i === rIx && !results[i] ? ' active' : '') + (results[i] ? ' done' : '') },
          h('span', { class: 'pill-num' }, results[i] ? CC.icon('check', 14) : String(i + 1)), h('span', null, r.title), results[i] ? h('span', { class: 'pill-score' }, results[i].score) : null)));
      }

      function paint() {
        const r = round(), left = r.budget - spent();
        budgetBar.innerHTML = '';
        const coins = h('div', { class: 'coins' });
        for (let k = 0; k < r.budget / 100; k++) coins.appendChild(h('span', { class: 'coin' + (k < spent() / 100 ? ' used' : '') }));
        budgetBar.appendChild(h('div', { class: 'budget-left' }, h('div', { class: 'v-label' }, 'Budget left'), h('div', { class: 'stat-num gold' }, fmt.money(left)), h('div', { class: 'stat-unit' }, 'of ' + fmt.money(r.budget))));
        budgetBar.appendChild(coins);
        budgetBar.appendChild(h('div', { class: 'budget-left right' }, h('div', { class: 'v-label' }, 'Total woodlot benefit'), h('div', { class: 'stat-num' }, D === 3 ? '?' : fmt.num(benefit(alloc))), h('div', { class: 'stat-unit' }, D === 3 ? 'revealed when you lock in' : 'points')));

        grid.innerHTML = '';
        W.projects.forEach((p, a) => {
          const n = alloc[a], cost = r.costs[a];
          const canAdd = n < MAXB && left >= cost;
          const nextMB = n < MAXB ? p.mb[n] : null;
          const table = h('table', { class: 'tb-table' },
            h('tr', null, h('th', null, 'Blocks'), h('th', null, 'Total benefit'), D === 1 ? h('th', null, 'Added') : null, D === 1 && rIx === 2 ? h('th', null, 'Per $100') : null),
            p.total.map((tv, k) => h('tr', { class: k === n ? 'cur' : k < n ? 'in' : '' },
              h('td', null, k), h('td', null, fmt.num(tv)),
              D === 1 ? h('td', null, k ? '+' + p.mb[k - 1] : '') : null,
              D === 1 && rIx === 2 ? h('td', null, k ? fmt.num((p.mb[k - 1] * 100) / cost, 0) : '') : null)));
          const blocks = h('div', { class: 'blocks' });
          for (let k = 0; k < MAXB; k++) blocks.appendChild(h('span', { class: 'block' + (k < n ? ' on' : ''), style: { '--c': p.color } }));
          grid.appendChild(h('div', { class: 'project', style: { '--c': p.color } },
            h('div', { class: 'project-head' }, h('div', { class: 'project-icon' }, CC.icon(p.icon, 24)), h('div', null, h('div', { class: 'project-name' }, p.name), h('div', { class: 'muted small' }, p.blurb))),
            h('div', { class: 'project-price' }, fmt.money(cost), h('span', null, ' per block')),
            blocks,
            D === 1 && nextMB !== null ? h('div', { class: 'next-mb' }, 'Next block adds ', h('b', null, '+' + nextMB), rIx === 2 ? h('span', null, ' · ' + fmt.num((nextMB * 100) / cost, 0) + ' per $100') : null) : null,
            h('div', { class: 'stepper' },
              h('button', { class: 'ctrl', 'aria-label': 'Remove a block from ' + p.name, disabled: n === 0, onclick: () => { alloc[a]--; CC.sfx('click'); paint(); } }, CC.icon('minus')),
              h('div', { class: 'stepper-n' }, n, h('span', null, n === 1 ? ' block' : ' blocks')),
              h('button', { class: 'ctrl', 'aria-label': 'Add a block to ' + p.name, disabled: !canAdd, onclick: () => { alloc[a]++; CC.sfx('coin'); paint(); } }, CC.icon('plus'))),
            h('details', { class: 'tb-details', open: D !== 1 ? true : null }, h('summary', null, 'Benefit table'), table)));
        });
      }

      function modal(content, wide) {
        const box = h('div', { class: 'modal' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true' }, content);
        const back = h('div', { class: 'modal-backdrop' }, box);
        document.body.appendChild(back); requestAnimationFrame(() => back.classList.add('show'));
        const first = box.querySelector('button'); if (first) setTimeout(() => first.focus(), 50);
        return { close() { back.classList.remove('show'); setTimeout(() => back.remove(), 250); }, box };
      }

      function startRound(i) {
        rIx = i; alloc = [0, 0, 0, 0]; paintPills(); paint();
        const r = round();
        const m = modal(h('div', { class: 'round-intro' },
          h('div', { class: 'eyebrow' }, 'Round ' + (i + 1) + ' of 3'),
          h('h2', null, r.title),
          h('p', { class: 'lead' }, r.text),
          i === 0 ? h('p', null, 'Each project gives fewer benefit points with every extra block: the first trail matters more than the fifth. Spend the budget to get the most total benefit for ' + W.name + '.') : null,
          h('ul', { class: 'howto' },
            h('li', null, 'Use ', h('b', null, '+'), ' and ', h('b', null, '−'), ' to put blocks into projects.'),
            h('li', null, D === 1 ? 'Each card shows what the next block adds.' : 'Each card shows the total benefit table. Work out what each extra block adds.'),
            h('li', null, 'Press ', h('b', null, 'Lock in the plan'), ' when you are happy.')),
          h('div', { class: 'modal-actions' }, h('button', { class: 'btn primary', onclick: () => m.close() }, 'Start planning ', CC.icon('arrow', 18)))));
      }

      submit.addEventListener('click', () => {
        const r = round(), left = r.budget - spent();
        if (left >= Math.min(...r.costs.filter((c, a) => alloc[a] < MAXB))) {
          if (!confirm('You still have ' + fmt.money(left) + ' unspent. Lock in anyway?')) return;
        }
        const opt = CC.woodlotOptimum(W, r);
        const val = benefit(alloc);
        const score = Math.max(0, Math.round(100 - (300 * (opt.value - val)) / opt.value));
        results[rIx] = { alloc: alloc.slice(), value: val, opt, score };
        CC.sfx(score >= 85 ? 'win' : 'coin');
        showResult(results[rIx]);
      });

      /** The ladder: every block of every project, best first. */
      function ladder(r, res) {
        const items = [];
        W.projects.forEach((p, a) => p.mb.forEach((v, k) => items.push({ a, k, v, per: (v * 100) / r.costs[a], cost: r.costs[a] })));
        items.sort((x, y) => y.per - x.per);
        const top = items.slice(0, Math.min(items.length, r.budget / 100 + 8));
        const maxPer = top[0].per;
        let cum = 0, cutDrawn = false;
        const rows = h('div', { class: 'ladder' });
        top.forEach((it) => {
          const inOpt = it.k < res.opt.alloc[it.a], inYou = it.k < res.alloc[it.a];
          if (!inOpt && !cutDrawn) { rows.appendChild(h('div', { class: 'ladder-cut' }, h('span', null, 'Budget runs out here (best plan)'))); cutDrawn = true; }
          cum += inOpt ? it.cost : 0;
          const p = W.projects[it.a];
          rows.appendChild(h('div', { class: 'ladder-row' + (inOpt ? '' : ' out') },
            h('span', { class: 'ladder-name' }, p.name + ' #' + (it.k + 1)),
            h('span', { class: 'ladder-bar-wrap' }, h('span', { class: 'ladder-bar', style: { width: (it.per / maxPer) * 100 + '%', background: p.color } })),
            h('span', { class: 'ladder-val' }, rIx === 2 ? fmt.num(it.per, 0) + ' per $100' : '+' + it.v),
            h('span', { class: 'ladder-you' }, inYou ? CC.icon('check', 16) : '')));
        });
        return rows;
      }

      function showResult(res) {
        paintPills();
        const r = round(), last = rIx === W.rounds.length - 1;
        const lastMB = W.projects.map((p, a) => (res.opt.alloc[a] > 0 ? (p.mb[res.opt.alloc[a] - 1] * 100) / r.costs[a] : null));
        const m = modal(h('div', { class: 'round-result' },
          h('div', { class: 'eyebrow' }, 'Round ' + (rIx + 1) + ' · ' + r.title),
          h('div', { class: 'result-top' },
            h('div', { class: 'score-ring', style: { '--c': '#2f6b4f', '--p': res.score } }, h('div', { class: 'score-num' }, res.score), h('div', { class: 'score-of' }, 'of 100')),
            h('div', null, CC.starRow(CC.stars(res.score), 30),
              h('h2', null, res.value === res.opt.value ? 'Perfect plan. No better split exists.' : 'Your plan: ' + fmt.num(res.value) + ' points. Best: ' + fmt.num(res.opt.value) + '.'),
              h('table', { class: 'alloc-table' },
                h('tr', null, h('th', null, ''), W.projects.map((p) => h('th', null, p.name))),
                h('tr', null, h('td', null, 'You'), res.alloc.map((n) => h('td', null, n))),
                h('tr', null, h('td', null, 'Best'), res.opt.alloc.map((n) => h('td', null, h('b', null, n))))))),
          h('h3', null, 'The ladder: blocks ranked by what they add' + (rIx === 2 ? ' per dollar' : '')),
          ladder(r, res),
          h('div', { class: 'lesson' }, CC.icon('bulb', 20), h('p', null,
            rIx === 2 ? 'With different prices, compare what each block adds per dollar. In the best plan the last dollar in every funded project buys about the same benefit: ' + lastMB.filter((x) => x !== null).map((x) => fmt.num(x, 0)).join(', ') + ' points per $100.'
              : 'Take the best block left, every time. In the best plan the last block in every funded project adds about the same: ' + lastMB.filter((x) => x !== null).map((x) => fmt.num(x, 0)).join(', ') + ' points. That is the equi-marginal rule.')),
          h('div', { class: 'modal-actions' }, h('button', { class: 'btn primary', onclick: () => { m.close(); last ? debrief() : startRound(rIx + 1); } }, last ? 'See the debrief ' : 'Next round ', CC.icon('arrow', 18)))), true);
        if (res.score >= 95) CC.leafBurst(m.box);
      }

      function debrief() {
        const scores = results.map((r) => r.score), total = scores.reduce((a, b) => a + b, 0);
        const code = CC.resultCode(ctx.code, ctx.team, scores);
        const hist = CC.store.get('history', []);
        hist.unshift({ module: 'woodlot-budget', code: ctx.code, team: ctx.team, scores, total, result: code, when: new Date().toISOString() });
        CC.store.set('history', hist.slice(0, 30));
        root.innerHTML = '';
        root.appendChild(h('div', { class: 'debrief' },
          h('div', { class: 'debrief-hero' },
            h('div', null, h('div', { class: 'eyebrow' }, 'Debrief · ' + W.name + ' woodlot'), h('h1', null, 'Spend where the next dollar does the most'),
              h('p', { class: 'lead' }, 'Benefits shrink with every extra block. The best plan keeps taking the block that adds the most, until the money runs out. At that point the last dollar in each project adds about the same.')),
            h('div', { class: 'total' }, h('div', { class: 'v-label' }, 'Total score'), h('div', { class: 'total-num' }, total, h('span', null, '/300')), CC.starRow(Math.round(results.reduce((a, r) => a + CC.stars(r.score), 0) / 3), 26),
              h('div', { class: 'result-code' }, h('div', { class: 'v-label' }, 'Result code for your lecturer'), h('div', { class: 'code' }, code), h('div', { class: 'muted small' }, 'Team ' + ctx.team + ' · ' + ctx.code + ' · scores ' + scores.join(' / '))))),
          h('section', { class: 'card' }, h('h2', null, 'Your rounds'),
            h('table', { class: 'result-table' },
              h('tr', null, h('th', null, 'Round'), h('th', null, 'Budget'), h('th', null, 'Your split'), h('th', null, 'Best split'), h('th', null, 'Points'), h('th', null, 'Score')),
              results.map((res, i) => h('tr', null, h('td', null, W.rounds[i].title), h('td', null, fmt.money(W.rounds[i].budget)), h('td', null, res.alloc.join(' · ')), h('td', null, res.opt.alloc.join(' · ')), h('td', null, fmt.num(res.value) + ' / ' + fmt.num(res.opt.value)), h('td', null, h('b', null, res.score))))),
            h('p', { class: 'muted small' }, 'Splits are listed as ' + W.projects.map((p) => p.name).join(' · ') + '.')),
          h('section', { class: 'card' }, h('h2', null, 'The rule in one line'),
            h('div', { class: 'formulas' }, h('div', null, h('b', null, 'Equi-marginal rule'), h('code', null, 'MB₁ / P₁ = MB₂ / P₂ = … = MBₙ / Pₙ'))),
            h('p', { class: 'muted small' }, 'MB = what the last block adds, P = the price of a block. With blocks, the values are as close to equal as the block sizes allow.')),
          h('section', { class: 'card' }, h('h2', null, 'Talk about it'), h('ol', { class: 'discuss' },
            h('li', null, 'Did the order of your first six blocks change when the budget doubled? Why not?'),
            h('li', null, 'In round 3, which project lost blocks because of its price? Which gained?'),
            h('li', null, 'Benefits here are points, not dollars. Why can we still use the rule?'),
            h('li', null, 'Where else does a forest manager split a limited budget, crew or time?'))),
          h('div', { class: 'debrief-actions' },
            h('button', { class: 'btn ghost', onclick: () => location.reload() }, CC.icon('redo', 18), ' Play again'),
            h('button', { class: 'btn ghost', onclick: () => CC.woodlotExcel(W, ctx.code, false) }, CC.icon('download', 18), ' Excel bridge: blank workbook'),
            h('a', { class: 'btn primary', href: 'index.html' }, CC.icon('home', 18), ' Back to all modules'))));
        CC.sfx('win'); CC.leafBurst(); window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      startRound(0);
      return { destroy() {} };
    }
  };

  CC.woodlotExcel = function (W, code, withKey) {
    const rows = [['Woodlot Budget - Excel bridge', withKey ? 'ANSWER KEY (formulas)' : 'Student workbook: fill in the marginal benefit columns with formulas'], ['Woodlot', W.name], ['Class code', code], []];
    const head = ['Blocks'];
    W.projects.forEach((p) => head.push(p.name + ' total', p.name + ' marginal'));
    rows.push(head);
    const first = rows.length + 1;
    for (let k = 0; k <= MAXB; k++) {
      const r = rows.length + 1, row = [k];
      W.projects.forEach((p, a) => {
        const col = String.fromCharCode(66 + a * 2);
        row.push(p.total[k], withKey && k > 0 ? `=${col}${r}-${col}${r - 1}` : '');
      });
      rows.push(row);
    }
    rows.push([]);
    W.rounds.forEach((rd, i) => rows.push(['Round ' + (i + 1) + ' budget', rd.budget, 'Block prices', rd.costs.join(' / ')]));
    if (withKey) W.rounds.forEach((rd, i) => { const o = CC.woodlotOptimum(W, rd); rows.push(['Round ' + (i + 1) + ' best split', o.alloc.join(' / '), 'Best total', o.value]); });
    CC.downloadCSV('woodlot-budget_' + code + (withKey ? '_key' : '_blank') + '.csv', rows);
  };

  CC.woodlotKey = function (parsed) {
    const W = CC.makeWoodlot(parsed.seed, parsed.difficulty);
    return {
      W,
      rows: [['Woodlot', W.name + ' (' + W.acres + ' acres)'], ['Projects (split order)', W.projects.map((p) => p.name).join(' · ')]]
        .concat(W.rounds.map((rd, i) => { const o = CC.woodlotOptimum(W, rd); return ['Round ' + (i + 1) + ' (' + CC.fmt.money(rd.budget) + ', prices ' + rd.costs.map((c) => '$' + c).join('/') + ')', 'Best split ' + o.alloc.join(' · ') + ' · ' + CC.fmt.num(o.value) + ' points']; }))
        .concat([['Scoring', '100 − 300 × (best − yours) ÷ best, minimum 0']])
    };
  };
})();
