/* Canopy & Capital — shared UI: element helper, icons, charts, toasts, sound, confetti */
(function () {
  'use strict';
  const CC = (window.CC = window.CC || {});

  /* ---------- Element helper ---------- */
  function h(tag, attrs, ...kids) {
    const node = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v === null || v === undefined || v === false) continue;
      if (k === 'class') node.className = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.startsWith('on') && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (k === 'style' && typeof v === 'object') { for (const sk in v) { if (sk.startsWith('--')) node.style.setProperty(sk, v[sk]); else node.style[sk] = v[sk]; } }
      else node.setAttribute(k, v === true ? '' : v);
    }
    for (const kid of kids.flat()) {
      if (kid === null || kid === undefined || kid === false) continue;
      node.appendChild(kid instanceof Node ? kid : document.createTextNode(String(kid)));
    }
    return node;
  }
  CC.h = h;

  /* ---------- Icons (inline SVG, original line drawings) ---------- */
  const P = {
    axe: '<path d="M14 4l6 6-3 3-6-6z"/><path d="M11 7L4 20"/><path d="M17 13c1 2 0 4-2 5"/>',
    coins: '<ellipse cx="9" cy="7" rx="5" ry="2.5"/><path d="M4 7v4c0 1.4 2.2 2.5 5 2.5s5-1.1 5-2.5V7"/><path d="M10 15.5c.6 1.2 2.6 2 5 2 2.8 0 5-1.1 5-2.5v-4c0-1.4-2.2-2.5-5-2.5"/>',
    tree: '<path d="M12 3l6 9h-4l5 7H5l5-7H6z"/><path d="M12 19v3"/>',
    gavel: '<path d="M14 4l6 6"/><path d="M11 7l6 6"/><path d="M12.5 5.5l-4 4 6 6 4-4"/><path d="M9 12l-6 6 2 2 6-6"/><path d="M13 21h8"/>',
    chart: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M7 16l4-5 3 3 5-7"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>',
    sprout: '<path d="M12 21v-9"/><path d="M12 12c0-4 3-6 7-6 0 4-3 6-7 6z"/><path d="M12 14c0-3-2-5-6-5 0 3 2 5 6 5z"/>',
    storm: '<path d="M7 15a4 4 0 010-8 5 5 0 019.6 1.5A3.5 3.5 0 0117 15z"/><path d="M12 15l-2 4h3l-2 4"/>',
    calendar: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    road: '<path d="M8 3L4 21M16 3l4 18M12 5v3M12 11v3M12 17v3"/>',
    grid: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M4 12h16M12 4v16"/>',
    owl: '<path d="M6 8c0-3 3-4 6-4s6 1 6 4v6c0 4-3 6-6 6s-6-2-6-6z"/><circle cx="9.5" cy="10" r="1.5"/><circle cx="14.5" cy="10" r="1.5"/><path d="M11 13l1 1 1-1"/>',
    leaf: '<path d="M5 19C5 10 11 5 20 4c-1 9-6 15-15 15z"/><path d="M5 19l8-8"/>',
    people: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><path d="M15 20c0-2.5 1-4.5 4-4.5 1.5 0 2 .5 2 .5"/>',
    factory: '<path d="M3 20V10l5 3V10l5 3V6h3l1 4h4v10z"/><path d="M7 17h2M12 17h2M17 17h2"/>',
    play: '<path d="M8 5l11 7-11 7z"/>',
    pause: '<path d="M8 5v14M16 5v14"/>',
    fast: '<path d="M4 6l8 6-8 6zM12 6l8 6-8 6z"/>',
    step: '<path d="M6 6l8 6-8 6z"/><path d="M18 6v12"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9a4 4 0 010 6"/>',
    mute: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M17 10l4 4M21 10l-4 4"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6 10v10h12V10"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z"/>',
    download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    check: '<path d="M5 12l5 5 9-10"/>',
    lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    redo: '<path d="M20 7v5h-5"/><path d="M20 12a8 8 0 10-2.3 5.7"/>',
    teacher: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/><path d="M7 9h6M7 12h4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  CC.icon = function (name, size, cls) {
    const span = document.createElement('span');
    span.className = 'icon ' + (cls || '');
    span.innerHTML = '<svg viewBox="0 0 24 24" width="' + (size || 20) + '" height="' + (size || 20) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || '') + '</svg>';
    return span;
  };

  /* ---------- Stars ---------- */
  CC.starRow = function (n, size) {
    const row = h('div', { class: 'stars', 'aria-label': n + ' of 3 stars' });
    for (let i = 0; i < 3; i++) row.appendChild(CC.icon('star', size || 28, i < n ? 'star on' : 'star'));
    return row;
  };

  /* ---------- Toast ---------- */
  CC.toast = function (text, kind) {
    let host = document.querySelector('.toasts');
    if (!host) { host = h('div', { class: 'toasts', role: 'status', 'aria-live': 'polite' }); document.body.appendChild(host); }
    const t = h('div', { class: 'toast ' + (kind || '') }, text);
    host.appendChild(t);
    requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, 3200);
  };

  /* ---------- Sound (WebAudio, tiny, optional) ---------- */
  let actx = null;
  CC.soundOn = CC.store ? CC.store.get('sound', true) : true;
  CC.setSound = (on) => { CC.soundOn = on; CC.store && CC.store.set('sound', on); };
  CC.sfx = function (kind) {
    if (!CC.soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const now = actx.currentTime;
      const tone = (freq, start, dur, type, vol) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type || 'sine'; o.frequency.setValueAtTime(freq, now + start);
        g.gain.setValueAtTime(0.0001, now + start);
        g.gain.exponentialRampToValueAtTime(vol || 0.12, now + start + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + start + dur);
        o.connect(g).connect(actx.destination); o.start(now + start); o.stop(now + start + dur + 0.05);
      };
      if (kind === 'click') tone(660, 0, 0.08, 'triangle', 0.05);
      else if (kind === 'chop') { tone(140, 0, 0.12, 'square', 0.06); tone(95, 0.13, 0.18, 'square', 0.05); tone(70, 0.35, 0.35, 'sine', 0.08); }
      else if (kind === 'coin') { tone(988, 0, 0.12, 'triangle', 0.07); tone(1319, 0.09, 0.25, 'triangle', 0.07); }
      else if (kind === 'win') { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.35, 'triangle', 0.07)); }
      else if (kind === 'warn') tone(220, 0, 0.25, 'sawtooth', 0.04);
    } catch (e) { /* audio unavailable */ }
  };

  /* ---------- Confetti (leaves) ---------- */
  CC.leafBurst = function (host) {
    const layer = h('div', { class: 'leafburst', 'aria-hidden': 'true' });
    (host || document.body).appendChild(layer);
    const colors = ['#5f8f3e', '#8bb04f', '#d9a441', '#c8702e', '#2f6b4f'];
    for (let i = 0; i < 36; i++) {
      const leaf = h('span', { class: 'leaf' });
      leaf.style.left = 50 + (Math.random() * 2 - 1) * 35 + '%';
      leaf.style.background = colors[i % colors.length];
      leaf.style.setProperty('--dx', (Math.random() * 2 - 1) * 220 + 'px');
      leaf.style.setProperty('--rot', Math.random() * 720 - 360 + 'deg');
      leaf.style.animationDelay = Math.random() * 0.4 + 's';
      layer.appendChild(leaf);
    }
    setTimeout(() => layer.remove(), 3200);
  };

  /* ---------- Count-up animation ---------- */
  CC.countUp = function (node, to, fmt, ms) {
    const start = performance.now(), dur = ms || 1100;
    const step = (now) => {
      const p = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - p, 3);
      node.textContent = fmt(to * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  /* ---------- SVG line chart ----------
   * opts: { width, height, series:[{name, color, values:[{x,y}], dash}], xLabel, yLabel,
   *         markers:[{x, y, color, label, shape}], yFormat, xFormat, refLines:[{y,label,color}] }
   */
  CC.lineChart = function (opts) {
    const W = opts.width || 640, H = opts.height || 300;
    const m = { l: 64, r: 20, t: opts.series.length > 1 ? 34 : 18, b: 44 };
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.setAttribute('class', 'chart');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', opts.title || 'chart');
    const all = [];
    opts.series.forEach((s) => s.values.forEach((p) => { if (p.y !== null && isFinite(p.y)) all.push(p); }));
    (opts.refLines || []).forEach((r) => all.push({ x: all.length ? all[0].x : 0, y: r.y }));
    let x0 = Math.min(...all.map((p) => p.x)), x1 = Math.max(...all.map((p) => p.x));
    let y0 = opts.yMin !== undefined ? opts.yMin : Math.min(0, ...all.map((p) => p.y));
    let y1 = opts.yMax !== undefined ? opts.yMax : Math.max(...all.map((p) => p.y));
    if (y1 === y0) y1 = y0 + 1;
    const nice = (lo, hi, n) => {
      const span = hi - lo, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw)));
      const stepv = [1, 2, 2.5, 5, 10].map((f) => f * mag).find((s) => span / s <= n) || mag * 10;
      const a = Math.floor(lo / stepv) * stepv, b = Math.ceil(hi / stepv) * stepv, ticks = [];
      for (let v = a; v <= b + stepv * 0.001; v += stepv) ticks.push(+v.toFixed(10));
      return ticks;
    };
    const yt = nice(y0, y1, 5); y0 = yt[0]; y1 = yt[yt.length - 1];
    const xt = nice(x0, x1, 8).filter((v) => v >= x0 && v <= x1);
    const X = (x) => m.l + (x - x0) / (x1 - x0 || 1) * (W - m.l - m.r);
    const Y = (y) => H - m.b - (y - y0) / (y1 - y0) * (H - m.t - m.b);
    const el = (tag, at, txt) => { const e = document.createElementNS(ns, tag); for (const k in at) e.setAttribute(k, at[k]); if (txt !== undefined) e.textContent = txt; svg.appendChild(e); return e; };
    const ystep = yt.length > 1 ? yt[1] - yt[0] : 1;
    const ydec = ystep >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(ystep) + 0.001) + (Math.abs(ystep * Math.pow(10, Math.ceil(-Math.log10(ystep)))) % 1 > 0.01 ? 1 : 0));
    const yf = opts.yFormat || ((v) => CC.fmt.num(v, ydec));
    yt.forEach((v) => { el('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: v === 0 ? 'zero' : 'grid' }); el('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end', class: 'tick' }, yf(v)); });
    xt.forEach((v) => el('text', { x: X(v), y: H - m.b + 18, 'text-anchor': 'middle', class: 'tick' }, opts.xFormat ? opts.xFormat(v) : v));
    if (opts.xLabel) el('text', { x: (m.l + W - m.r) / 2, y: H - 6, 'text-anchor': 'middle', class: 'axis-label' }, opts.xLabel);
    if (opts.yLabel) el('text', { x: 14, y: (m.t + H - m.b) / 2, 'text-anchor': 'middle', class: 'axis-label', transform: `rotate(-90 14 ${(m.t + H - m.b) / 2})` }, opts.yLabel);
    (opts.refLines || []).forEach((r) => {
      el('line', { x1: m.l, x2: W - m.r, y1: Y(r.y), y2: Y(r.y), stroke: r.color || '#999', 'stroke-dasharray': '5 4', 'stroke-width': 1.2 });
      if (r.label) el('text', { x: W - m.r - 4, y: Y(r.y) - 6, 'text-anchor': 'end', class: 'ref-label', fill: r.color || '#777' }, r.label);
    });
    opts.series.forEach((s) => {
      let d = '', pen = false;
      s.values.forEach((p) => {
        if (p.y === null || !isFinite(p.y) || p.y < y0 - (y1 - y0) * 0.02) { pen = false; return; }
        d += (pen ? 'L' : 'M') + X(p.x).toFixed(1) + ' ' + Y(Math.min(p.y, y1)).toFixed(1); pen = true;
      });
      el('path', { d, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2.5, 'stroke-dasharray': s.dash || '', 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
    });
    (opts.markers || []).forEach((mk) => {
      const cx = X(mk.x), cy = Y(mk.y);
      el('line', { x1: cx, x2: cx, y1: cy, y2: H - m.b, stroke: mk.color, 'stroke-dasharray': '3 3', 'stroke-width': 1.2 });
      if (mk.shape === 'diamond') el('path', { d: `M${cx} ${cy - 8}l8 8-8 8-8-8z`, fill: mk.color, stroke: '#fff', 'stroke-width': 1.5 });
      else el('circle', { cx, cy, r: 7, fill: mk.color, stroke: '#fff', 'stroke-width': 2 });
      if (mk.label) {
        const right = mk.side ? mk.side === 'right' : cx < W * 0.7;
        el('text', { x: cx + (right ? 12 : -12), y: cy - 12 + (mk.dy || 0), 'text-anchor': right ? 'start' : 'end', class: 'marker-label', fill: mk.color }, mk.label);
      }
    });
    if (opts.series.length > 1 && opts.legend !== false) {
      let lx = m.l + 8;
      opts.series.forEach((s) => {
        el('line', { x1: lx, x2: lx + 18, y1: 10, y2: 10, stroke: s.color, 'stroke-width': 3, 'stroke-dasharray': s.dash || '' });
        el('text', { x: lx + 24, y: 14, class: 'legend' }, s.name);
        lx += 34 + s.name.length * 7;
      });
    }
    return svg;
  };

  /* ---------- Page chrome ---------- */
  CC.topBar = function (opts) {
    const soundBtn = h('button', { class: 'icon-btn', title: 'Sound on/off', 'aria-label': 'Sound on or off' });
    const paint = () => { soundBtn.innerHTML = ''; soundBtn.appendChild(CC.icon(CC.soundOn ? 'sound' : 'mute', 20)); };
    paint();
    soundBtn.addEventListener('click', () => { CC.setSound(!CC.soundOn); paint(); });
    return h('header', { class: 'topbar' },
      h('a', { class: 'brand', href: opts && opts.home ? opts.home : 'index.html' },
        h('span', { class: 'brand-mark', html: '<svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="16" cy="16" r="15" fill="#2f5d3a"/><path d="M16 6l6 9h-3.5l4.5 7H9l4.5-7H10z" fill="#e9d8a6"/><rect x="15" y="22" width="2" height="4" fill="#e9d8a6"/></svg>' }),
        h('span', { class: 'brand-name' }, 'Canopy ', h('em', null, '&'), ' Capital')),
      h('div', { class: 'topbar-right' }, opts && opts.extra, soundBtn));
  };
})();
