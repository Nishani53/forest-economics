/* Canopy & Capital — play page: reads the class code, asks for a team name, starts the module */
(function () {
  'use strict';
  const CC = window.CC, h = CC.h;
  document.getElementById('top').replaceWith(CC.topBar({ extra: h('a', { href: 'index.html' }, 'All modules') }));
  const root = document.getElementById('game');
  const params = new URLSearchParams(location.search);
  const parsed = CC.parseClassCode(params.get('code'));

  if (!parsed) {
    root.appendChild(h('div', { class: 'card', style: { maxWidth: '560px', margin: '40px auto', textAlign: 'center' } },
      h('h1', null, 'Class code not found'),
      h('p', { class: 'muted' }, 'Check the code with your lecturer. It should look like CUT-NE-2-K7QF.'),
      h('a', { class: 'btn primary', href: 'index.html' }, CC.icon('home', 18), ' Back to the start')));
    return;
  }
  document.title = parsed.module.name + ' — Canopy & Capital';

  function begin(team) {
    CC.store.set('team', team);
    const ctx = { code: parsed.code, region: parsed.region, difficulty: parsed.difficulty, seed: parsed.seed, team };
    CC.games[parsed.module.id].start(root, ctx);
  }

  const teamParam = (params.get('team') || '').trim();
  if (teamParam) { begin(teamParam.slice(0, 40)); return; }

  /* Ask for a team name first */
  const input = h('input', { id: 'team', maxlength: 40, placeholder: 'e.g. The Spruce Crew', value: CC.store.get('team', '') });
  const levelName = ['', 'Practice', 'Standard', 'Expert'][parsed.difficulty];
  const box = h('form', { class: 'modal', role: 'dialog', 'aria-modal': 'true' },
    h('div', { class: 'eyebrow' }, 'Class code ' + parsed.code),
    h('h2', null, parsed.module.name),
    h('p', { class: 'muted' }, parsed.module.topic + ' · ' + levelName + ' level' + (parsed.module.id === 'when-to-cut' ? ' · ' + CC.REGIONS[parsed.region].name : '')),
    h('div', { class: 'field' }, h('label', { for: 'team' }, 'Team name'), input,
      h('div', { class: 'muted small' }, 'Your lecturer uses the team name to check your result code. Type it the same way every time.')),
    h('div', { class: 'modal-actions' }, h('button', { class: 'btn primary', type: 'submit' }, 'Let’s play ', CC.icon('arrow', 18))));
  const back = h('div', { class: 'modal-backdrop' }, box);
  document.body.appendChild(back); requestAnimationFrame(() => back.classList.add('show'));
  setTimeout(() => input.focus(), 60);
  box.addEventListener('submit', (e) => {
    e.preventDefault();
    const team = input.value.trim();
    if (!team) { input.focus(); CC.sfx('warn'); return; }
    back.remove();
    begin(team);
  });
})();
