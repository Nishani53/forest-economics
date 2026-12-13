/* Canopy & Capital — Module: When to Cut? (optimal rotation)
 * Three rounds on the same stand, each with a different owner goal:
 *   1. Forester  — most wood per year (maximum MAI, the MSY rotation)
 *   2. Investor  — one harvest only (maximum NPV of a single rotation)
 *   3. Landowner — replant forever (maximum land expectation value, LEV)
 * Difficulty 1: the matching signal is highlighted and players may step back a year.
 * Difficulty 2: all signals shown, players choose which one fits the goal.
 * Difficulty 3: raw numbers only; players work the signals out themselves.
 */
(function () {
  'use strict';
  const CC = (window.CC = window.CC || {});
  CC.games = CC.games || {};
  const h = CC.h, fmt = CC.fmt;

  const ROUNDS = [
    {
      key: 'msy', title: 'The Forester', goal: 'Grow the most wood per year, forever.',
      who: 'Maya', role: 'County forester', color: '#2f6b4f',
      brief: 'Maya manages a county forest. She wants the harvest age that produces the most wood per acre per year, averaged over the whole rotation. Money does not matter to her this time.',
      signal: 'growth',
      lesson: 'Average growth (MAI) keeps rising as long as this year’s growth (PAI) is above it. The moment PAI drops below MAI, the average starts to fall. That crossing is the age of maximum sustained yield.'
    },
    {
      key: 'npv1', title: 'The Investor', goal: 'One harvest. Make it worth the most today.',
      who: 'Theo', role: 'Timber investor', color: '#b0732d',
      brief: 'Theo will harvest once, then sell the bare land. He compares the forest with money in the bank at the interest rate. He wants the harvest age with the highest net present value for this one rotation.',
      signal: 'interest',
      lesson: 'Keep the trees while their value grows faster than the interest rate. When value growth falls to the interest rate, money in the bank beats money in the trees, so it is time to cut.'
    },
    {
      key: 'lev', title: 'The Landowner', goal: 'Replant after every harvest, forever.',
      who: 'Ada', role: 'Family landowner', color: '#6a4c93',
      brief: 'Ada’s family will replant after every harvest, forever. Every extra year this crop stands also delays every future crop. She wants the age with the highest land expectation value (LEV).',
      signal: 'land',
      lesson: 'Waiting now delays every future rotation, so the trees must also pay rent for the land they occupy. Cut when value growth falls to the interest rate plus that land rent. This age is usually the earliest of the three.'
    }
  ];

  function scoreFor(age, opt) {
    return Math.max(0, Math.round(100 - (300 * Math.abs(age - opt)) / opt));
  }

  CC.games['when-to-cut'] = {
    start(root, ctx) {
      const stand = CC.forest.makeStand(ctx.region, ctx.seed, ctx.difficulty);
      const S = stand.series, O = stand.opt, D = ctx.difficulty;
      const optAge = { msy: O.msy, npv1: O.npv1, lev: O.lev };
      const unit = stand.unit;
      const levStar = S.lev[O.lev];

      let roundIx = 0, age = 0, playing = false, speed = 1, timer = null, harvested = false;
      const results = [];

      /* ----- layout ----- */
      root.innerHTML = '';
      const pills = h('div', { class: 'round-pills' });
      const header = h('div', { class: 'game-header' },
        h('div', { class: 'game-title' },
          h('div', { class: 'eyebrow' }, 'Module · Optimal rotation'),
          h('h1', null, 'When to Cut?'),
          h('div', { class: 'chips' },
            h('span', { class: 'chip' }, stand.name),
            h('span', { class: 'chip' }, stand.species + ' · ' + stand.regionName),
            h('span', { class: 'chip' }, 'Interest rate ' + fmt.pct(stand.i, 0)),
            h('span', { class: 'chip' }, 'Planting cost ' + fmt.money(stand.cost) + '/acre'),
            h('span', { class: 'chip subtle' }, 'Class code ' + ctx.code))),
        pills);

      const canvas = h('canvas', { class: 'stand-canvas', 'aria-label': 'Animated view of the forest stand' });
      const ageBig = h('div', { class: 'age-big' }, h('span', { class: 'age-num' }, '0'), h('span', { class: 'age-unit' }, 'years'));
      const goalBanner = h('div', { class: 'goal-banner' });
      const stage = h('div', { class: 'stage' }, canvas, ageBig, goalBanner);

      const panel = h('div', { class: 'panel' });
      const btnPlay = h('button', { class: 'ctrl', title: 'Play or pause (Space)' });
      const btnStep = h('button', { class: 'ctrl', title: 'Grow one year (Right arrow)' }, CC.icon('step'));
      const btnBack = D === 1 ? h('button', { class: 'ctrl', title: 'Back one year (Left arrow), practice level only' }, h('span', { class: 'flip' }, CC.icon('step'))) : null;
      const speeds = [1, 2, 4].map((s) => h('button', { class: 'speed' + (s === 1 ? ' on' : ''), 'data-s': s }, s + '×'));
      const progress = h('div', { class: 'progress' }, h('div', { class: 'progress-fill' }));
      const btnHarvest = h('button', { class: 'btn-harvest', title: 'Harvest now (H)' }, CC.icon('axe', 22), h('span', null, 'Harvest now'));
      const controls = h('div', { class: 'controls' },
        h('div', { class: 'ctrl-group' }, btnBack, btnPlay, btnStep),
        h('div', { class: 'ctrl-group speeds', role: 'group', 'aria-label': 'Speed' }, speeds),
        progress, btnHarvest);

      const shell = h('div', { class: 'game-shell' }, header, h('div', { class: 'game-main' }, h('div', { class: 'stage-col' }, stage, controls), panel));
      root.appendChild(shell);

      const scene = CC.StandScene(canvas, stand);

      /* ----- pills ----- */
      function paintPills() {
        pills.innerHTML = '';
        ROUNDS.forEach((r, i) => {
          const res = results[i];
          pills.appendChild(h('div', { class: 'pill' + (i === roundIx && !res ? ' active' : '') + (res ? ' done' : '') },
            h('span', { class: 'pill-num' }, res ? CC.icon('check', 14) : String(i + 1)),
            h('span', null, r.title),
            res ? h('span', { class: 'pill-score' }, res.score) : null));
        });
      }

      /* ----- signals panel ----- */
      const valueGrowth = (t) => (t >= 2 ? S.rev[t] / S.rev[t - 1] - 1 : null);
      const hurdle = (t) => (t >= 1 && S.rev[t] > 0 ? stand.i * (1 + levStar / S.rev[t]) : null);

      function spark(values, color, refValues, refColor) {
        const W = 220, H = 46, ns = 'http://www.w3.org/2000/svg';
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'spark');
        const all = values.concat(refValues || []).filter((v) => v !== null && isFinite(v));
        if (all.length < 2) return svg;
        let lo = Math.min(...all), hi = Math.max(...all); if (hi === lo) hi = lo + 1;
        const n = values.length;
        const X = (i) => (i / Math.max(1, n - 1)) * (W - 4) + 2, Y = (v) => H - 4 - ((v - lo) / (hi - lo)) * (H - 8);
        const line = (arr, col, dash) => {
          let d = '', pen = false;
          arr.forEach((v, i) => { if (v === null || !isFinite(v)) { pen = false; return; } d += (pen ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1); pen = true; });
          const p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', col); p.setAttribute('stroke-width', '2'); if (dash) p.setAttribute('stroke-dasharray', '4 3'); svg.appendChild(p);
        };
        if (refValues) line(refValues, refColor || '#8a8a8a', true);
        line(values, color);
        return svg;
      }

      function card(key, title, sub, aLabel, aVal, bLabel, bVal, verdict, good, history) {
        const r = ROUNDS[roundIx];
        const focus = D === 1 && r.signal === key;
        return h('div', { class: 'signal' + (focus ? ' focus' : '') },
          h('div', { class: 'signal-head' }, h('div', null, h('div', { class: 'signal-title' }, title), h('div', { class: 'signal-sub' }, sub)), focus ? h('span', { class: 'tag' }, 'Your goal') : null),
          h('div', { class: 'signal-vals' },
            h('div', null, h('div', { class: 'v-label' }, aLabel), h('div', { class: 'v-num' }, aVal)),
            h('div', { class: 'vs' }, 'vs'),
            h('div', null, h('div', { class: 'v-label' }, bLabel), h('div', { class: 'v-num muted' }, bVal))),
          history,
          verdict ? h('div', { class: 'verdict ' + (good ? 'up' : 'down') }, verdict) : null);
      }

      function renderPanel() {
        const t = age;
        panel.innerHTML = '';
        const vol = S.vol[t], price = S.price[t], rev = S.rev[t];
        panel.appendChild(h('div', { class: 'stats' },
          h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'Standing volume'), h('div', { class: 'stat-num' }, fmt.num(vol, 1)), h('div', { class: 'stat-unit' }, unit + ' per acre')),
          h('div', { class: 'stat' }, h('div', { class: 'stat-label' }, 'Stumpage price'), h('div', { class: 'stat-num' }, fmt.money(price, price < 100 ? 2 : 0)), h('div', { class: 'stat-unit' }, 'per ' + (unit === 'tons' ? 'ton' : unit))),
          h('div', { class: 'stat wide' }, h('div', { class: 'stat-label' }, 'Harvest value now'), h('div', { class: 'stat-num gold' }, fmt.money(rev)), h('div', { class: 'stat-unit' }, 'per acre · ' + fmt.money(rev * stand.acres) + ' for all ' + stand.acres + ' acres'))));

        if (D === 3) {
          const prev = Math.max(0, t - 1);
          panel.appendChild(h('div', { class: 'signal raw' },
            h('div', { class: 'signal-title' }, 'Field notes'),
            h('div', { class: 'signal-sub' }, 'Expert level: work out the signals yourself.'),
            h('table', { class: 'raw-table' },
              h('tr', null, h('th', null, ''), h('th', null, 'Last year'), h('th', null, 'This year')),
              h('tr', null, h('td', null, 'Age'), h('td', null, prev), h('td', null, t)),
              h('tr', null, h('td', null, 'Volume (' + unit + '/ac)'), h('td', null, fmt.num(S.vol[prev], 2)), h('td', null, fmt.num(vol, 2))),
              h('tr', null, h('td', null, 'Price ($/' + (unit === 'tons' ? 'ton' : unit) + ')'), h('td', null, fmt.num(S.price[prev], 2)), h('td', null, fmt.num(price, 2))),
              h('tr', null, h('td', null, 'Value ($/ac)'), h('td', null, fmt.num(S.rev[prev], 0)), h('td', null, fmt.num(rev, 0)))),
            h('div', { class: 'signal-sub' }, 'Interest rate ' + fmt.pct(stand.i, 0) + ' · Planting cost ' + fmt.money(stand.cost) + '/acre · Bare land value if managed forever: ' + fmt.money(levStar) + '/acre')));
          return;
        }

        const from = Math.max(1, t - 15), idx = []; for (let k = from; k <= Math.max(from, t); k++) idx.push(k);
        // Growth card: PAI vs MAI
        const pai = S.pai[t], mai = S.mai[t];
        panel.appendChild(card('growth', 'Growth this year vs average growth', 'Periodic (PAI) vs mean annual increment (MAI)',
          'This year (PAI)', t ? fmt.num(pai, 2) : '–', 'Average (MAI)', t ? fmt.num(mai, 2) : '–',
          t < 2 ? null : pai > mai ? 'Above average: the average is still rising' : 'Below average: the average is now falling', pai > mai,
          spark(idx.map((k) => S.pai[k]), '#2f6b4f', idx.map((k) => S.mai[k]), '#8aa596')));
        // Interest card
        const r = valueGrowth(t);
        panel.appendChild(card('interest', 'Value growth vs interest rate', 'How fast the trees earn, compared with the bank',
          'Value growth', r === null ? '–' : fmt.pct(r, 1), 'Interest rate', fmt.pct(stand.i, 1),
          r === null ? null : r > stand.i ? 'Trees earn more than the bank' : 'The bank now earns more than the trees', r !== null && r > stand.i,
          spark(idx.map((k) => valueGrowth(k)), '#b0732d', idx.map(() => stand.i), '#c9a77f')));
        // Land rent card
        const hr = hurdle(t);
        panel.appendChild(card('land', 'Value growth vs interest + land rent', 'Bare land value if managed forever: ' + fmt.money(levStar) + '/acre',
          'Value growth', r === null ? '–' : fmt.pct(r, 1), 'Hurdle rate', hr === null ? '–' : fmt.pct(Math.min(hr, 9.99), 1),
          r === null || hr === null ? null : r > hr ? 'Trees still pay their rent' : 'Trees no longer pay their rent', r !== null && hr !== null && r > hr,
          spark(idx.map((k) => valueGrowth(k)), '#6a4c93', idx.map((k) => { const v = hurdle(k); return v === null ? null : Math.min(v, 0.3); }), '#b3a3cc')));
      }

      /* ----- time ----- */
      function setAge(a) {
        age = Math.max(0, Math.min(stand.maxAge, a));
        scene.setAge(age);
        ageBig.querySelector('.age-num').textContent = age;
        progress.firstChild.style.width = (age / stand.maxAge) * 100 + '%';
        btnHarvest.disabled = age < 5 || harvested;
        renderPanel();
        if (age >= stand.maxAge) { pause(); CC.toast('The stand has reached its oldest age. Time to harvest.', 'warn'); }
      }
      function tick() { if (!harvested) setAge(age + 1); }
      function play() {
        if (harvested || age >= stand.maxAge) return;
        playing = true; paintPlay();
        clearInterval(timer); timer = setInterval(tick, 700 / speed);
      }
      function pause() { playing = false; paintPlay(); clearInterval(timer); }
      function paintPlay() { btnPlay.innerHTML = ''; btnPlay.appendChild(CC.icon(playing ? 'pause' : 'play')); btnPlay.setAttribute('aria-label', playing ? 'Pause' : 'Play'); }

      btnPlay.addEventListener('click', () => { CC.sfx('click'); playing ? pause() : play(); });
      btnStep.addEventListener('click', () => { pause(); tick(); });
      if (btnBack) btnBack.addEventListener('click', () => { pause(); if (!harvested) setAge(age - 1); });
      speeds.forEach((b) => b.addEventListener('click', () => {
        speed = Number(b.dataset.s); speeds.forEach((x) => x.classList.toggle('on', x === b));
        if (playing) play();
      }));
      btnHarvest.addEventListener('click', doHarvest);
      function onKey(e) {
        if (document.querySelector('.modal-backdrop')) return;
        if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
        if (e.code === 'Space') { e.preventDefault(); playing ? pause() : play(); }
        else if (e.code === 'ArrowRight') { pause(); tick(); }
        else if (e.code === 'ArrowLeft' && D === 1) { pause(); if (!harvested) setAge(age - 1); }
        else if (e.key === 'h' || e.key === 'H') { if (!btnHarvest.disabled) doHarvest(); }
      }
      document.addEventListener('keydown', onKey);

      /* ----- modal ----- */
      function modal(content, opts) {
        const box = h('div', { class: 'modal' + (opts && opts.wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true' }, content);
        const back = h('div', { class: 'modal-backdrop' }, box);
        document.body.appendChild(back);
        requestAnimationFrame(() => back.classList.add('show'));
        const first = box.querySelector('button, input'); if (first) setTimeout(() => first.focus(), 50);
        return { close() { back.classList.remove('show'); setTimeout(() => back.remove(), 250); }, box };
      }

      function avatar(r, size) {
        const s = size || 56;
        return h('div', { class: 'avatar', style: { width: s + 'px', height: s + 'px', background: r.color } }, r.who[0]);
      }

      /* ----- rounds ----- */
      function startRound(i) {
        roundIx = i; harvested = false; pause();
        scene.reset(); setAge(0); paintPills();
        const r = ROUNDS[i];
        goalBanner.innerHTML = '';
        goalBanner.appendChild(h('div', { class: 'goal-inner', style: { borderColor: r.color } }, avatar(r, 30), h('div', null, h('div', { class: 'goal-who' }, 'Round ' + (i + 1) + ' · ' + r.title), h('div', { class: 'goal-text' }, r.goal))));
        scene.setLabel('');
        const m = modal(h('div', { class: 'round-intro' },
          h('div', { class: 'eyebrow' }, 'Round ' + (i + 1) + ' of 3'),
          h('div', { class: 'advisor' }, avatar(r, 64), h('div', null, h('h2', null, r.title), h('div', { class: 'muted' }, r.who + ' · ' + r.role))),
          h('p', { class: 'lead' }, r.brief),
          h('div', { class: 'goal-box', style: { borderColor: r.color } }, h('strong', null, 'Goal: '), r.goal),
          h('ul', { class: 'howto' },
            h('li', null, 'Press ', h('b', null, 'Play'), ' to let the stand grow, or step one year at a time.'),
            h('li', null, 'Watch the signals on the right. ', D === 1 ? 'The one that matches this goal is highlighted.' : D === 2 ? 'Decide which signal matches this goal.' : 'Use the field notes to work out the right signal.'),
            h('li', null, 'Press ', h('b', null, 'Harvest now'), ' at the age you think is best. ', D === 1 ? 'Practice level: you may step back a year.' : 'There is no going back.')),
          h('div', { class: 'modal-actions' }, h('button', { class: 'btn primary', onclick: () => { CC.sfx('click'); m.close(); } }, 'Start growing ', CC.icon('arrow', 18))))
        );
      }

      function doHarvest() {
        if (harvested || age < 5) return;
        harvested = true; pause(); CC.sfx('chop');
        scene.harvest(age);
        const r = ROUNDS[roundIx], best = optAge[r.key];
        const score = scoreFor(age, best);
        const valOf = (t) => (r.key === 'msy' ? S.mai[t] : r.key === 'npv1' ? S.npv1[t] : S.lev[t]);
        const res = { key: r.key, age, best, score, value: valOf(age), bestValue: valOf(best) };
        results[roundIx] = res;
        // regrow seedlings in the background after the fall
        let g = 0; const regrow = setInterval(() => { g += 0.25; scene.setRegrow(g); if (g >= 4) clearInterval(regrow); }, 120);
        setTimeout(() => { CC.sfx(res.score >= 85 ? 'win' : 'coin'); showRoundResult(res); }, 1300);
      }

      function valueLine(res) {
        if (res.key === 'msy') return ['Average growth (MAI) at your age', fmt.num(res.value, 2) + ' ' + unit + '/ac/yr', 'Best possible', fmt.num(res.bestValue, 2) + ' ' + unit + '/ac/yr'];
        if (res.key === 'npv1') return ['Net present value at your age', fmt.money(res.value) + '/acre', 'Best possible', fmt.money(res.bestValue) + '/acre'];
        return ['Land expectation value at your age', fmt.money(res.value) + '/acre', 'Best possible', fmt.money(res.bestValue) + '/acre'];
      }

      function showRoundResult(res) {
        paintPills();
        const r = ROUNDS[roundIx];
        const st = CC.stars(res.score);
        const vl = valueLine(res);
        const diff = res.age - res.best;
        const verdict = diff === 0 ? 'Spot on. You cut at exactly the best age.' : (Math.abs(diff) + (Math.abs(diff) === 1 ? ' year ' : ' years ') + (diff > 0 ? 'too late.' : 'too early.'));
        const scoreNum = h('div', { class: 'score-num' }, '0');
        const last = roundIx === ROUNDS.length - 1;
        const m = modal(h('div', { class: 'round-result' },
          h('div', { class: 'eyebrow' }, 'Round ' + (roundIx + 1) + ' · ' + r.title),
          h('div', { class: 'result-top' },
            h('div', { class: 'score-ring', style: { '--c': r.color, '--p': res.score } }, scoreNum, h('div', { class: 'score-of' }, 'of 100')),
            h('div', null, CC.starRow(st, 30), h('h2', null, verdict),
              h('div', { class: 'age-compare' },
                h('div', null, h('div', { class: 'v-label' }, 'You cut at'), h('div', { class: 'big' }, res.age + ' yrs')),
                h('div', null, h('div', { class: 'v-label' }, 'Best age'), h('div', { class: 'big', style: { color: r.color } }, res.best + ' yrs'))))),
          h('div', { class: 'value-compare' },
            h('div', null, h('span', { class: 'muted' }, vl[0]), h('b', null, vl[1])),
            h('div', null, h('span', { class: 'muted' }, vl[2]), h('b', null, vl[3])),
            res.key !== 'msy' && diff !== 0 ? h('div', null, h('span', { class: 'muted' }, 'Money left on the table'), h('b', null, fmt.money(res.bestValue - res.value) + '/acre · ' + fmt.money((res.bestValue - res.value) * stand.acres) + ' for ' + stand.acres + ' acres')) : null),
          h('div', { class: 'lesson' }, CC.icon('bulb', 20), h('p', null, r.lesson)),
          h('div', { class: 'modal-actions' },
            D === 1 ? h('button', { class: 'btn ghost', onclick: () => { m.close(); results[roundIx] = undefined; startRound(roundIx); } }, CC.icon('redo', 18), ' Try this round again') : null,
            h('button', { class: 'btn primary', onclick: () => { m.close(); last ? showDebrief() : startRound(roundIx + 1); } }, last ? 'See the debrief ' : 'Next round ', CC.icon('arrow', 18))))
        );
        CC.countUp(scoreNum, res.score, (v) => String(Math.round(v)));
        if (res.score >= 95) CC.leafBurst(m.box);
      }

      /* ----- final debrief ----- */
      function showDebrief() {
        pause();
        const total = results.reduce((a, r) => a + r.score, 0);
        const scores = results.map((r) => r.score);
        const code = CC.resultCode(ctx.code, ctx.team, scores);
        const totalStars = results.reduce((a, r) => a + CC.stars(r.score), 0);
        const hist = CC.store.get('history', []);
        hist.unshift({ module: 'when-to-cut', code: ctx.code, team: ctx.team, scores, total, result: code, when: new Date().toISOString() });
        CC.store.set('history', hist.slice(0, 30));

        const ages = []; for (let t = 1; t <= stand.maxAge; t++) ages.push(t);
        const pts = (arr) => ages.map((t) => ({ x: t, y: arr[t] }));
        const mark = (res, arr, color) => res.age === res.best
          ? [{ x: res.best, y: arr[res.best], color, label: 'You hit the best age: ' + res.best, shape: 'diamond' }]
          : [{ x: res.best, y: arr[res.best], color, label: 'Best ' + res.best, shape: 'diamond', side: res.age > res.best ? 'left' : 'right' },
             { x: res.age, y: arr[res.age], color: '#c0392b', label: 'You ' + res.age, side: res.age > res.best ? 'right' : 'left', dy: 22 }];

        const c1 = CC.lineChart({ title: 'Growth', width: 460, height: 300, xLabel: 'Stand age (years)', yLabel: unit + ' per acre per year',
          series: [{ name: 'MAI (average)', color: '#2f6b4f', values: pts(S.mai) }, { name: 'PAI (this year)', color: '#8bb04f', values: pts(S.pai), dash: '6 4' }],
          markers: mark(results[0], S.mai, '#2f6b4f') });
        const c2 = CC.lineChart({ title: 'NPV of one rotation', width: 460, height: 300, xLabel: 'Stand age (years)', yLabel: '$ per acre', yFormat: (v) => '$' + CC.fmt.num(v),
          series: [{ name: 'NPV of one rotation', color: '#b0732d', values: pts(S.npv1) }],
          yMin: Math.min(0, -S.npv1[O.npv1] * 0.4), markers: mark(results[1], S.npv1, '#b0732d') });
        const levFloor = -S.lev[O.lev] * 0.6;
        const c3 = CC.lineChart({ title: 'Land expectation value', width: 460, height: 300, xLabel: 'Stand age (years)', yLabel: '$ per acre', yFormat: (v) => '$' + CC.fmt.num(v),
          series: [{ name: 'LEV', color: '#6a4c93', values: pts(S.lev).map((p) => ({ x: p.x, y: p.y < levFloor ? null : p.y })) }],
          yMin: Math.min(0, levFloor), markers: mark(results[2], S.lev, '#6a4c93') });

        const marks = [['Forester (MSY)', O.msy, '#2f6b4f'], ['Investor (NPV, one rotation)', O.npv1, '#b0732d'], ['Landowner (LEV, forever)', O.lev, '#6a4c93'], ['Most standing wood', O.maxVol, '#7b8a80']]
          .sort((a, b) => a[1] - b[1]);
        const timeline = h('div', { class: 'age-timeline' }, h('div', { class: 'tl-axis' }),
          marks.map(([lab, a, col], k) => {
            const row = k % 3, pct = (a / stand.maxAge) * 100;
            return h('div', { class: 'tl-mark' + (pct > 80 ? ' right' : pct < 12 ? ' left' : ''), style: { left: pct + '%', '--c': col } },
              h('div', { class: 'tl-dot' }), h('div', { class: 'tl-stem', style: { height: 8 + row * 46 + 'px' } }),
              h('div', { class: 'tl-label' }, h('b', null, a + ' yrs'), h('span', null, lab)));
          }));
        root.innerHTML = '';
        const resultBox = h('div', { class: 'result-code' }, h('div', { class: 'v-label' }, 'Result code for your lecturer'), h('div', { class: 'code' }, code), h('div', { class: 'muted small' }, 'Team ' + ctx.team + ' · ' + ctx.code + ' · scores ' + scores.join(' / ')));
        const page = h('div', { class: 'debrief' },
          h('div', { class: 'debrief-hero' },
            h('div', null, h('div', { class: 'eyebrow' }, 'Debrief · ' + stand.name), h('h1', null, 'Three owners, three right answers'),
              h('p', { class: 'lead' }, 'The same stand has a different best harvest age depending on what the owner wants. Wood volume, one-time profit and the value of the land forever each point to a different year.')),
            h('div', { class: 'total' }, h('div', { class: 'v-label' }, 'Total score'), h('div', { class: 'total-num' }, total, h('span', null, '/300')), CC.starRow(Math.round(totalStars / 3), 26), resultBox)),
          h('section', { class: 'card' }, h('h2', null, 'The best ages on one line'), timeline,
            h('p', { class: 'muted' }, 'Here the forester waits longest. The investor cuts earlier, because money in the bank also grows. The landowner who replants forever usually cuts earliest of all, because every year of waiting delays all future crops. (Two of these ages can match when interest rates are very low.)')),
          h('section', { class: 'card' }, h('h2', null, 'Your rounds'),
            h('table', { class: 'result-table' },
              h('tr', null, h('th', null, 'Owner goal'), h('th', null, 'Rule that finds the best age'), h('th', null, 'You'), h('th', null, 'Best'), h('th', null, 'Score')),
              results.map((res, i) => h('tr', null,
                h('td', null, h('span', { class: 'dot', style: { background: ROUNDS[i].color } }), ROUNDS[i].title),
                h('td', null, ['Cut when PAI falls below MAI', 'Cut when value growth falls to the interest rate', 'Cut when value growth falls to interest plus land rent'][i]),
                h('td', null, res.age), h('td', null, res.best), h('td', null, h('b', null, res.score), ' ', CC.starRow(CC.stars(res.score), 14)))))),
          h('div', { class: 'grid-3' },
            h('section', { class: 'card' }, h('h3', null, 'Round 1 · Growth'), c1, h('p', { class: 'muted small' }, 'MAI peaks where the PAI line crosses it.')),
            h('section', { class: 'card' }, h('h3', null, 'Round 2 · NPV, one rotation'), c2, h('p', { class: 'muted small' }, 'Flat near the top: a year or two off costs little money, but it is still a loss.')),
            h('section', { class: 'card' }, h('h3', null, 'Round 3 · LEV, forever'), c3, h('p', { class: 'muted small' }, 'LEV counts every future rotation, so it usually peaks earlier than one-rotation NPV.'))),
          h('section', { class: 'card' }, h('h2', null, 'The formulas behind it'),
            h('div', { class: 'formulas' },
              h('div', null, h('b', null, 'MAI'), h('code', null, 'MAI(t) = V(t) / t')),
              h('div', null, h('b', null, 'PAI'), h('code', null, 'PAI(t) = V(t) − V(t−1)')),
              h('div', null, h('b', null, 'NPV, one rotation'), h('code', null, 'NPV(t) = R(t) / (1+i)^t − C')),
              h('div', null, h('b', null, 'LEV, forever'), h('code', null, 'LEV(t) = [R(t) − C(1+i)^t] / [(1+i)^t − 1]'))),
            h('p', { class: 'muted small' }, 'V = volume per acre, R = harvest value per acre, C = planting cost per acre (' + fmt.money(stand.cost) + '), i = interest rate (' + fmt.pct(stand.i, 0) + ').')),
          h('section', { class: 'card' }, h('h2', null, 'Talk about it'),
            h('ol', { class: 'discuss' },
              h('li', null, 'Why does the forester’s age come after the age of fastest yearly growth?'),
              h('li', null, 'What would happen to the investor’s age if the interest rate rose by two points?'),
              h('li', null, 'Why does replanting forever make the landowner cut sooner than the investor?'),
              h('li', null, 'Which owner goal fits a public forest, a pension fund and a family woodlot? Why?'))),
          h('div', { class: 'debrief-actions' },
            h('button', { class: 'btn ghost', onclick: () => location.reload() }, CC.icon('redo', 18), ' Play this forest again'),
            h('button', { class: 'btn ghost', onclick: () => CC.cutExcel(stand, ctx.code, false) }, CC.icon('download', 18), ' Excel bridge: blank workbook'),
            h('a', { class: 'btn primary', href: 'index.html' }, CC.icon('home', 18), ' Back to all modules')));
        root.appendChild(page);
        CC.sfx('win'); CC.leafBurst();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }

      /* ----- go ----- */
      paintPlay();
      startRound(0);
      return { destroy() { pause(); scene.destroy(); document.removeEventListener('keydown', onKey); } };
    }
  };

  /* ----- Excel bridge (CSV opens in Excel, Sheets, LibreOffice) ----- */
  CC.cutExcel = function (stand, code, withKey) {
    const S = stand.series;
    const rows = [
      ['When to Cut? - Excel bridge', withKey ? 'ANSWER KEY (formulas)' : 'Student workbook: fill in the empty columns with formulas'],
      ['Interest rate i', stand.i],
      ['Planting cost C ($/acre)', stand.cost],
      ['Class code', code],
      [],
      ['Age (yrs)', 'Volume (' + stand.unit + '/ac)', 'Price ($/' + (stand.unit === 'tons' ? 'ton' : stand.unit) + ')', 'Harvest value R ($/ac)', 'MAI', 'PAI', 'Value growth', 'NPV one rotation ($/ac)', 'LEV ($/ac)']
    ];
    const first = rows.length + 1;
    for (let t = 1; t <= stand.maxAge; t++) {
      const r = rows.length + 1;
      const row = [t, +S.vol[t].toFixed(3), +S.price[t].toFixed(2)];
      if (withKey) {
        row.push(`=B${r}*C${r}`, `=B${r}/A${r}`, r === first ? `=B${r}` : `=B${r}-B${r - 1}`, r === first ? '' : `=D${r}/D${r - 1}-1`, `=D${r}/(1+$B$2)^A${r}-$B$3`, `=(D${r}-$B$3*(1+$B$2)^A${r})/((1+$B$2)^A${r}-1)`);
      } else row.push('', '', '', '', '', '');
      rows.push(row);
    }
    CC.downloadCSV('when-to-cut_' + code + (withKey ? '_key' : '_blank') + '.csv', rows);
  };

  /* ----- Answer key summary for the lecturer page ----- */
  CC.cutKey = function (parsed) {
    const st = CC.forest.makeStand(parsed.region, parsed.seed, parsed.difficulty);
    const S = st.series, O = st.opt;
    return {
      stand: st,
      rows: [
        ['Stand', st.name + ', ' + st.species + ' (' + st.regionName + ')'],
        ['Interest rate', CC.fmt.pct(st.i, 0)],
        ['Planting cost', CC.fmt.money(st.cost) + '/acre'],
        ['Round 1 best age (max MAI)', O.msy + ' yrs · MAI ' + CC.fmt.num(S.mai[O.msy], 2) + ' ' + st.unit + '/ac/yr'],
        ['Round 2 best age (max NPV, one rotation)', O.npv1 + ' yrs · NPV ' + CC.fmt.money(S.npv1[O.npv1]) + '/acre'],
        ['Round 3 best age (max LEV)', O.lev + ' yrs · LEV ' + CC.fmt.money(S.lev[O.lev]) + '/acre'],
        ['Age of most standing wood', O.maxVol + ' yrs'],
        ['Scoring', '100 − 300 × |your age − best age| ÷ best age, minimum 0']
      ]
    };
  };
})();
