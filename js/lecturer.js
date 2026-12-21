/* Canopy & Capital — lecturer tools: class codes, answer keys, result checking, scoreboard */
(function () {
  'use strict';
  const CC = window.CC, h = CC.h;
  document.getElementById('top').replaceWith(CC.topBar({ extra: h('a', { href: 'index.html' }, 'Student view') }));
  const root = document.getElementById('lect');
  const ready = CC.MODULES.filter((m) => m.status === 'ready');

  const PLANS = {
    'when-to-cut': [
      ['Before the lab', 'Lecture on MAI and PAI, value growth, NPV of one rotation and LEV (Faustmann).'],
      ['0–5 min', 'Share the class code. Teams of 2–4 enter a team name.'],
      ['5–35 min', 'Three rounds: forester, investor, landowner. About 10 minutes each.'],
      ['35–45 min', 'Teams read the debrief and answer the four discussion questions.'],
      ['45–60 min', 'Collect result codes, show the scoreboard, discuss why the three ages differ.'],
      ['Homework', 'Excel bridge: students rebuild MAI, PAI, NPV and LEV for the same forest.']
    ],
    'woodlot-budget': [
      ['Before the lab', 'Lecture on marginal benefit, diminishing returns and the equi-marginal rule.'],
      ['0–5 min', 'Share the class code. Teams enter a team name.'],
      ['5–30 min', 'Three rounds: $600, $1,200, then different block prices.'],
      ['30–40 min', 'Debrief: why does the order of choices stay the same as the budget grows?'],
      ['Homework', 'Excel bridge: students compute the marginal columns and find the best split.']
    ]
  };

  /* ---------- 1. Create a class code ---------- */
  const modSel = h('select', { id: 'mod' }, ready.map((m) => h('option', { value: m.code }, m.name)));
  const regSel = h('select', { id: 'reg' }, CC.REGION_LIST.map((r) => h('option', { value: r }, CC.REGIONS[r].name)));
  const diffSel = h('select', { id: 'diff' }, h('option', { value: 1 }, 'Practice'), h('option', { value: 2, selected: true }, 'Standard'), h('option', { value: 3 }, 'Expert'));
  const seedIn = h('input', { id: 'seed', placeholder: 'random', maxlength: 12 });
  const out = h('div');
  const regField = h('div', { class: 'field' }, h('label', { for: 'reg' }, 'Region (When to Cut? only)'), regSel);
  modSel.addEventListener('change', () => { regField.style.display = modSel.value === 'CUT' ? '' : 'none'; });

  root.appendChild(h('section', { class: 'card' },
    h('div', { class: 'eyebrow' }, 'Step 1'), h('h2', null, CC.icon('teacher', 26), 'Create a class code'),
    h('p', { class: 'muted' }, 'Every team that enters the same code gets the same forest, prices and rules. Use a new code for each section so answers cannot be shared.'),
    h('div', { class: 'form-grid' },
      h('div', { class: 'field' }, h('label', { for: 'mod' }, 'Module'), modSel), regField,
      h('div', { class: 'field' }, h('label', { for: 'diff' }, 'Level'), diffSel),
      h('div', { class: 'field' }, h('label', { for: 'seed' }, 'Seed (optional)'), seedIn),
      h('button', { class: 'btn primary', style: { height: '50px', marginBottom: '12px' }, onclick: create }, 'Create code')),
    out));

  function create() {
    const seed = (seedIn.value || '').toUpperCase().replace(/[^A-Z0-9]/g, '') || CC.randomSeed(4);
    const region = modSel.value === 'CUT' ? regSel.value : 'GEN';
    const code = CC.makeClassCode(modSel.value, region, Number(diffSel.value), seed);
    if (!CC.parseClassCode(code)) { CC.toast('Use a seed of 2–12 letters or digits.', 'warn'); return; }
    showCode(code, out);
  }

  function studentLink(code) {
    const base = location.href.replace(/lecturer\.html.*$/, '');
    return base + 'play.html?code=' + encodeURIComponent(code);
  }

  function showCode(code, host) {
    const parsed = CC.parseClassCode(code);
    host.innerHTML = '';
    const link = studentLink(code);
    const copy = (text) => { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => CC.toast('Copied'), () => CC.toast('Copy failed: select and copy by hand')); };
    host.appendChild(h('div', { class: 'code-out' },
      h('div', null, h('div', { class: 'v-label' }, 'Class code'), h('div', { class: 'code' }, code)),
      h('button', { class: 'btn ghost', onclick: () => copy(code) }, 'Copy code'),
      h('button', { class: 'btn ghost', onclick: () => copy(link) }, 'Copy student link'),
      h('a', { class: 'btn ghost', href: link, target: '_blank', rel: 'noopener' }, 'Test it')));
    host.appendChild(keyCard(parsed));
  }

  /* ---------- answer key for the 18 decision missions ---------- */
  function decisionKey(parsed) {
    const rounds = CC.decisionRounds(parsed), spec = CC.decisionSpecs[parsed.module.id];
    return h('div', { style: { marginTop: '16px' } },
      h('h3', null, 'Answer key · ' + parsed.module.name + ' · ' + parsed.code),
      rounds.map((q, i) => h('div', { class: 'key-round' },
        h('h4', null, 'Round ' + (i + 1) + ': ' + q.title),
        h('p', { class: 'muted small' }, q.story + ' ' + q.ask),
        h('table', { class: 'key-table' },
          h('tr', null, h('th', null, 'Option (as shown, A–D)'), h('th', null, 'Result'), h('th', null, 'Score'), h('th', null, 'Working')),
          q.options.map((o, k) => h('tr', { class: CC.decisionIsBest(q, o) ? 'best' : '' },
            h('td', null, 'ABCD'[k] + '. ' + o.name + (CC.decisionIsBest(q, o) ? ' ★' : '')),
            h('td', null, o.value === null ? 'Not allowed' : q.show(o.value)),
            h('td', null, CC.decisionScore(q, o)),
            h('td', { class: 'work' }, o.work)))))),
      h('p', { class: 'muted small' }, 'Scoring: best option 100, worst option or a rule-breaking option 0, partial credit in proportion to the objective. Options appear in the same order for every team with this code.'),
      h('h3', null, 'Lesson plan (about 30 minutes)'),
      h('ol', null,
        h('li', null, 'Introduce the idea (5 min): ' + spec.concept),
        h('li', null, 'Teams play the three rounds (10–15 min). Encourage the scratch calculator.'),
        h('li', null, 'Collect result codes in the scoreboard below.'),
        h('li', null, 'Discuss (10 min): ' + spec.questions.join(' '))),
      h('div', { class: 'key-actions' },
        h('button', { class: 'btn ghost', onclick: () => CC.downloadCSV(parsed.module.id + '_' + parsed.code + '_workbook.csv', CC.decisionCSV(parsed, false)) }, CC.icon('download', 18), ' Excel bridge: student workbook'),
        h('button', { class: 'btn ghost', onclick: () => CC.downloadCSV(parsed.module.id + '_' + parsed.code + '_key.csv', CC.decisionCSV(parsed, true)) }, CC.icon('download', 18), ' Excel bridge: answer key')));
  }

  /* ---------- answer key ---------- */
  function keyCard(parsed) {
    if (CC.decisionSpecs[parsed.module.id]) return decisionKey(parsed);
    const isCut = parsed.module.id === 'when-to-cut';
    const key = isCut ? CC.cutKey(parsed) : CC.woodlotKey(parsed);
    const plan = PLANS[parsed.module.id] || [];
    return h('div', { style: { marginTop: '16px' } },
      h('h3', null, 'Answer key · ' + parsed.module.name + ' · ' + parsed.code),
      h('table', { class: 'key-table' }, key.rows.map(([a, b]) => h('tr', null, h('th', null, a), h('td', null, b)))),
      h('div', { class: 'modal-actions', style: { justifyContent: 'flex-start' } },
        h('button', { class: 'btn ghost', onclick: () => isCut ? CC.cutExcel(key.stand, parsed.code, false) : CC.woodlotExcel(key.W, parsed.code, false) }, CC.icon('download', 18), ' Excel bridge: student workbook'),
        h('button', { class: 'btn ghost', onclick: () => isCut ? CC.cutExcel(key.stand, parsed.code, true) : CC.woodlotExcel(key.W, parsed.code, true) }, CC.icon('download', 18), ' Excel bridge: answer key')),
      h('p', { class: 'muted small' }, 'The workbooks download as CSV files that open in Excel, Google Sheets or LibreOffice. The answer key contains live formulas.'),
      plan.length ? h('div', null, h('h3', { style: { marginTop: '14px' } }, 'Suggested lab plan'),
        h('table', { class: 'key-table' }, plan.map(([a, b]) => h('tr', null, h('th', null, a), h('td', null, b))))) : null);
  }

  /* ---------- 2. Look up a key ---------- */
  const lookIn = h('input', { id: 'look', placeholder: 'CUT-NE-2-K7QF' });
  const lookOut = h('div');
  root.appendChild(h('section', { class: 'card' },
    h('div', { class: 'eyebrow' }, 'Any time'), h('h2', null, CC.icon('lock', 24), 'Look up an answer key'),
    h('div', { class: 'form-grid' }, h('div', { class: 'field' }, h('label', { for: 'look' }, 'Class code'), lookIn),
      h('button', { class: 'btn primary', style: { height: '50px', marginBottom: '12px' }, onclick: () => {
        const p = CC.parseClassCode(lookIn.value);
        lookOut.innerHTML = '';
        if (!p) { lookOut.appendChild(h('p', { class: 'bad' }, 'That code is not valid.')); return; }
        showCode(p.code, lookOut);
      } }, 'Show key')),
    lookOut));

  /* ---------- 3. Scoreboard with result checking ---------- */
  const rows = CC.store.get('scoreboard-v2', []);
  const bCode = h('input', { id: 'bcode', placeholder: 'Class code' });
  const bTeam = h('input', { id: 'bteam', placeholder: 'Team name' });
  const bScores = h('input', { id: 'bscores', placeholder: 'e.g. 92 / 85 / 100' });
  const bResult = h('input', { id: 'bresult', placeholder: '6-letter code', maxlength: 6 });
  const board = h('div');
  function addRow() {
    const p = CC.parseClassCode(bCode.value);
    const scores = bScores.value.trim().split(/\s*[/,]\s*|\s+/).map(x => /^\d{1,3}$/.test(x) ? Number(x) : NaN);
    if (!p || !bTeam.value.trim() || scores.length !== 3 || scores.some(x => !Number.isInteger(x) || x < 0 || x > 100)) { CC.toast('Enter a valid class code, a team name and three scores.', 'warn'); return; }
    const expected = CC.resultCode(p.code, bTeam.value, scores);
    rows.push({ code: p.code, team: bTeam.value.trim(), scores, total: scores.reduce((a, b) => a + b, 0), ok: expected === bResult.value.trim().toUpperCase() });
    CC.store.set('scoreboard-v2', rows);
    bTeam.value = ''; bScores.value = ''; bResult.value = ''; bTeam.focus();
    paintBoard();
  }
  function paintBoard() {
    board.innerHTML = '';
    if (!rows.length) { board.appendChild(h('p', { class: 'muted' }, 'No teams yet.')); return; }
    const sorted = rows.slice().sort((a, b) => (b.ok - a.ok) || (b.total - a.total));
    board.appendChild(h('table', { class: 'key-table board' },
      h('tr', null, h('th', null, '#'), h('th', null, 'Team'), h('th', null, 'Scores'), h('th', null, 'Total'), h('th', null, 'Result code')),
      sorted.map((r, i) => h('tr', null, h('td', null, i + 1), h('td', null, r.team), h('td', null, r.scores.join(' / ')), h('td', null, h('b', null, r.total)), h('td', { class: r.ok ? 'ok' : 'bad' }, r.ok ? 'Checksum matches' : 'Does not match')))));
  }
  function projector() {
    const sorted = rows.filter((r) => r.ok).sort((a, b) => b.total - a.total);
    const layer = h('div', { class: 'projector' },
      h('button', { class: 'btn ghost close', onclick: () => layer.remove() }, 'Close'),
      h('h1', null, 'Class scoreboard'),
      h('table', null, h('tr', null, h('th', null, '#'), h('th', null, 'Team'), h('th', null, 'Total')),
        sorted.map((r, i) => h('tr', null, h('td', null, i === 0 ? '🏆' : i + 1), h('td', null, r.team), h('td', null, r.total)))));
    document.body.appendChild(layer);
  }
  function exportBoard() {
    const safe = (t) => (/^[=+@-]/.test(t) ? "'" + t : t);   // stop spreadsheet formula injection
    CC.downloadCSV('scoreboard.csv', [['Class', 'Team', 'Scores', 'Total', 'Checksum matches']].concat(rows.map((r) => [r.code, safe(r.team), r.scores.join(' / '), r.total, r.ok ? 'yes' : 'no'])));
  }
  function clearBoard() {
    if (!confirm('Clear the scoreboard saved in this browser?')) return;
    rows.length = 0; CC.store.set('scoreboard-v2', rows); paintBoard();
  }
  bCode.addEventListener('change', () => { bCode.value = bCode.value.toUpperCase(); });
  root.appendChild(h('section', { class: 'card' },
    h('div', { class: 'eyebrow' }, 'End of the lab'), h('h2', null, CC.icon('star', 24), 'Check result codes and rank the room'),
    h('p', { class: 'muted' }, 'Each team reads out its team name, three scores and the result code from its debrief screen. Checksums detect accidental transcription errors, not cheating. Records persist in this browser when storage is available.'),
    h('div', { class: 'form-grid' },
      h('div', { class: 'field' }, h('label', { for: 'bcode' }, 'Class code'), bCode),
      h('div', { class: 'field' }, h('label', { for: 'bteam' }, 'Team name'), bTeam),
      h('div', { class: 'field' }, h('label', { for: 'bscores' }, 'Three scores'), bScores),
      h('div', { class: 'field' }, h('label', { for: 'bresult' }, 'Result code'), bResult),
      h('button', { class: 'btn primary', style: { height: '50px', marginBottom: '12px' }, onclick: addRow }, 'Add team')),
    board,
    h('div', { class: 'modal-actions', style: { justifyContent: 'flex-start' } }, h('button', { class: 'btn gold', onclick: projector }, 'Show on projector'), 
      h('button', { class: 'btn ghost', onclick: exportBoard }, 'Export CSV'),
      h('button', { class: 'btn ghost', onclick: clearBoard }, 'Clear records'))));
  paintBoard();

  /* ---------- 4. About ---------- */
  root.appendChild(h('section', { class: 'card' },
    h('div', { class: 'eyebrow' }, 'Good to know'), h('h2', null, 'How the game stays fair and private'),
    h('ul', { class: 'howto' },
      h('li', null, 'The class code holds the module, region, level and a seed. The same code always builds the same forest.'),
      h('li', null, 'The best answers are computed in the browser, exactly, for every code.'),
      h('li', null, 'No accounts and no server: student names and scores never leave the room.'),
      h('li', null, 'All forests, prices, places and characters are fictional and generated for the game.'))));
})();
