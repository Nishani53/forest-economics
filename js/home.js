/* Canopy & Capital — home page */
(function () {
  'use strict';
  const CC = window.CC, h = CC.h;

  document.getElementById('top').replaceWith(CC.topBar({ extra: h('a', { href: 'lecturer.html' }, 'Lecturer tools') }));

  /* Hero scene: a mature stand that grows in on load */
  const heroStand = CC.forest.makeStand('GEN', 'HERO', 2);
  const scene = CC.StandScene(document.getElementById('hero-canvas'), heroStand);
  let a = 4; scene.setAge(a);
  const grow = setInterval(() => { a += 1; scene.setAge(a); if (a >= 36) clearInterval(grow); }, 60);

  /* Join with a code */
  const form = document.getElementById('join'), input = document.getElementById('code'), err = document.getElementById('join-err');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const parsed = CC.parseClassCode(input.value);
    if (!parsed) { err.textContent = 'That code does not look right. It should look like CUT-NE-2-K7QF.'; CC.sfx('warn'); return; }
    location.href = 'play.html?code=' + encodeURIComponent(parsed.code);
  });

  /* Module cards */
  const areasHost = document.getElementById('module-areas');
  const areas = [];
  CC.MODULES.forEach((m) => { if (!areas.includes(m.area)) areas.push(m.area); });
  areas.forEach((area) => {
    areasHost.appendChild(h('div', { class: 'area-title' }, area));
    const grid = h('div', { class: 'module-grid' });
    CC.MODULES.filter((m) => m.area === area).forEach((m) => {
      const ready = m.status === 'ready';
      const card = h(ready ? 'button' : 'div', { class: 'mcard ' + (ready ? 'ready' : 'soon'), type: ready ? 'button' : null, 'aria-label': ready ? 'Play ' + m.name : m.name + ', coming soon' },
        h('div', { class: 'mcard-icon' }, CC.icon(m.icon, 26)),
        h('div', { class: 'mcard-name' }, m.name),
        h('div', { class: 'mcard-topic' }, m.topic),
        h('div', { class: 'mcard-foot' },
          ready ? h('span', { class: 'play-now' }, 'Play ', CC.icon('arrow', 16)) : h('span', { class: 'badge soon' }, 'Coming soon'),
          ready ? h('span', { class: 'muted' }, m.minutes + ' min') : null));
      if (ready) card.addEventListener('click', () => setup(m));
      grid.appendChild(card);
    });
    areasHost.appendChild(grid);
  });

  /* Setup dialog: region, level, team → class code */
  function setup(m) {
    let region = CC.store.get('region', 'NE'), diff = 2;
    const regionSel = h('select', { id: 'region' }, CC.REGION_LIST.map((r) => h('option', { value: r, selected: r === region ? true : null }, CC.REGIONS[r].name + ' · ' + CC.REGIONS[r].species)));
    const team = h('input', { id: 'team', placeholder: 'e.g. The Spruce Crew', maxlength: 40, value: CC.store.get('team', '') });
    const levels = [[1, 'Practice', 'Hints on, can step back'], [2, 'Standard', 'Pick the right signal'], [3, 'Expert', 'Raw numbers only']];
    const seg = h('div', { class: 'seg', role: 'group', 'aria-label': 'Level' });
    levels.forEach(([d, name, sub]) => {
      const b = h('button', { type: 'button', class: d === diff ? 'on' : '' }, h('b', null, name), h('span', null, sub));
      b.addEventListener('click', () => { diff = d; [...seg.children].forEach((x) => x.classList.toggle('on', x === b)); });
      seg.appendChild(b);
    });
    const box = h('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' },
      h('div', { class: 'eyebrow' }, 'Free play'),
      h('h2', null, m.name),
      h('p', { class: 'muted' }, m.topic + '. A new random forest is created for you.'),
      m.id === 'when-to-cut' ? h('div', { class: 'field' }, h('label', { for: 'region' }, 'Region'), regionSel) : null,
      h('div', { class: 'field' }, h('label', null, 'Level'), seg),
      h('div', { class: 'field' }, h('label', { for: 'team' }, 'Team name'), team),
      h('div', { class: 'modal-actions' },
        h('button', { class: 'btn ghost', type: 'button', onclick: () => close() }, 'Cancel'),
        h('button', { class: 'btn primary', type: 'button', onclick: go }, 'Start ', CC.icon('arrow', 18))));
    const back = h('div', { class: 'modal-backdrop' }, box);
    back.addEventListener('click', (e) => { if (e.target === back) close(); });
    document.body.appendChild(back); requestAnimationFrame(() => back.classList.add('show'));
    setTimeout(() => team.focus(), 60);
    function close() { back.classList.remove('show'); setTimeout(() => back.remove(), 250); }
    function go() {
      region = m.id === 'when-to-cut' ? regionSel.value : 'GEN';
      const name = team.value.trim() || 'Team ' + CC.randomSeed(2);
      CC.store.set('team', name); if (m.id === 'when-to-cut') CC.store.set('region', region);
      const code = CC.makeClassCode(m.code, region, diff);
      location.href = 'play.html?code=' + encodeURIComponent(code) + '&team=' + encodeURIComponent(name);
    }
  }

  /* Recent games on this computer */
  const hist = CC.store.get('history', []);
  if (hist.length) {
    document.getElementById('history-wrap').hidden = false;
    const host = document.getElementById('history');
    hist.slice(0, 6).forEach((r) => {
      const mod = CC.moduleById(r.module);
      host.appendChild(h('div', { class: 'history-row' },
        h('span', null, h('b', null, mod ? mod.name : r.module), ' · ', r.team),
        h('span', { class: 'muted' }, r.code),
        h('span', null, 'Score ', h('b', null, r.total), ' · result ', h('code', null, r.result))));
    });
  }
})();
