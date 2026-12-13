/* Canopy & Capital — illustrated forest stand scene (canvas)
 * Trees grow with stand age, sway gently, fall at harvest and regrow as seedlings.
 */
(function () {
  'use strict';
  const CC = (window.CC = window.CC || {});

  CC.StandScene = function (canvas, stand) {
    const ctx = canvas.getContext('2d');
    const rng = CC.makeRng('scene|' + stand.name + stand.region);
    const trees = [];
    const rows = 6;
    for (let r = 0; r < rows; r++) {
      const depth = r / (rows - 1);               // 0 = back, 1 = front
      const count = 9 + r * 2;
      for (let j = 0; j < count; j++) {
        trees.push({
          x: (j + 0.5 + (rng() - 0.5) * 0.7) / count,
          depth: depth + (rng() - 0.5) * 0.08,
          vigor: 0.82 + rng() * 0.3,
          hue: rng(),
          phase: rng() * Math.PI * 2,
          fallDir: rng() < 0.5 ? -1 : 1
        });
      }
    }
    trees.sort((a, b) => a.depth - b.depth);
    const birds = Array.from({ length: 3 }, () => ({ x: rng(), y: 0.12 + rng() * 0.12, s: 0.02 + rng() * 0.02, p: rng() * 6 }));

    const state = { age: 0, harvest: 0, regrow: 0, time: 0, label: '' };
    let w = 0, hgt = 0, dpr = 1;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = Math.max(320, rect.width); hgt = Math.max(220, rect.height);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(hgt * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    const heightFrac = (t) => (t <= 0 ? 0 : Math.pow(1 - Math.exp(-stand.k * 1.35 * t), 1.35));

    function drawSky() {
      const g = ctx.createLinearGradient(0, 0, 0, hgt * 0.75);
      g.addColorStop(0, '#9cc9df'); g.addColorStop(0.65, '#dcebe2'); g.addColorStop(1, '#f3ecd6');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, hgt);
      // sun
      const sx = w * 0.82, sy = hgt * 0.2;
      const sg = ctx.createRadialGradient(sx, sy, 4, sx, sy, 70);
      sg.addColorStop(0, 'rgba(255,244,214,1)'); sg.addColorStop(0.3, 'rgba(255,236,190,0.7)'); sg.addColorStop(1, 'rgba(255,236,190,0)');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, 70, 0, Math.PI * 2); ctx.fill();
      // clouds
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      const cx = ((state.time * 0.006) % 1.4) - 0.2;
      [[cx, 0.14, 1], [cx + 0.45, 0.22, 0.7], [cx - 0.55, 0.1, 0.85]].forEach(([x, y, s]) => {
        const X = ((x % 1.4) + 1.4) % 1.4 * w - w * 0.2, Y = y * hgt;
        ctx.beginPath();
        ctx.ellipse(X, Y, 46 * s, 14 * s, 0, 0, Math.PI * 2);
        ctx.ellipse(X + 30 * s, Y - 8 * s, 30 * s, 14 * s, 0, 0, Math.PI * 2);
        ctx.ellipse(X - 26 * s, Y - 4 * s, 24 * s, 11 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      });
      // birds
      ctx.strokeStyle = 'rgba(40,50,45,0.6)'; ctx.lineWidth = 1.4;
      birds.forEach((b) => {
        const X = ((b.x + state.time * b.s * 0.05) % 1.1) * w, Y = b.y * hgt + Math.sin(state.time * 0.05 + b.p) * 4;
        const f = Math.sin(state.time * 0.3 + b.p) * 3;
        ctx.beginPath(); ctx.moveTo(X - 6, Y - f); ctx.quadraticCurveTo(X - 3, Y - 3, X, Y); ctx.quadraticCurveTo(X + 3, Y - 3, X + 6, Y - f); ctx.stroke();
      });
    }

    function ridge(yBase, amp, color, seed) {
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, hgt);
      for (let x = 0; x <= w; x += 8) {
        const y = yBase + Math.sin(x * 0.006 + seed) * amp + Math.sin(x * 0.017 + seed * 2) * amp * 0.4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, hgt); ctx.closePath(); ctx.fill();
    }

    function drawGround() {
      ridge(hgt * 0.5, 16, '#a9c2b4', 1.3);
      ridge(hgt * 0.56, 12, '#86a88f', 4.1);
      const g = ctx.createLinearGradient(0, hgt * 0.58, 0, hgt);
      g.addColorStop(0, '#8fae5e'); g.addColorStop(1, '#5e7d3a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, hgt * 0.62);
      for (let x = 0; x <= w; x += 10) ctx.lineTo(x, hgt * 0.62 + Math.sin(x * 0.01) * 4);
      ctx.lineTo(w, hgt); ctx.lineTo(0, hgt); ctx.closePath(); ctx.fill();
    }

    function conifer(x, base, height, width, colorA, colorB, sway, fir) {
      if (height < 2) return;
      const trunkH = height * 0.16;
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x - Math.max(1, width * 0.06), base - trunkH, Math.max(2, width * 0.12), trunkH);
      const tiers = height < 14 ? 1 : fir ? 4 : 3;
      for (let k = 0; k < tiers; k++) {
        const f = k / tiers;
        const tierBase = base - trunkH - (height - trunkH) * f * 0.78;
        const tierTop = base - height;
        const tw = width * (1 - f * 0.55) * (fir ? 0.8 : 1);
        const top = tierTop + (tierBase - tierTop) * (k === tiers - 1 ? 0 : 0.25);
        ctx.fillStyle = k % 2 ? colorB : colorA;
        ctx.beginPath();
        ctx.moveTo(x - tw / 2, tierBase);
        ctx.quadraticCurveTo(x - tw * 0.18 + sway * 0.4, (tierBase + top) / 2, x + sway, k === tiers - 1 ? tierTop : top);
        ctx.quadraticCurveTo(x + tw * 0.18 + sway * 0.4, (tierBase + top) / 2, x + tw / 2, tierBase);
        ctx.closePath(); ctx.fill();
      }
    }

    function drawTrees() {
      const groundTop = hgt * 0.6, groundBottom = hgt * 0.97;
      const ageShown = state.harvest > 0 ? state.cutAge : state.age;
      const regrowAge = state.regrow;
      trees.forEach((t, idx) => {
        const base = groundTop + (groundBottom - groundTop) * Math.max(0, Math.min(1, t.depth));
        const scale = 0.45 + 0.75 * t.depth;
        const x = t.x * w;
        const full = hgt * 0.62 * scale * (stand.hMax / 110);
        let H = full * heightFrac(ageShown) * t.vigor;
        const W = Math.max(4, H * (stand.tree === 'fir' ? 0.32 : 0.42));
        const g = 0.35 + t.hue * 0.25;
        const shade = 1 - t.depth * 0.25;
        const colA = `rgb(${Math.round(46 * shade)},${Math.round((96 + g * 40) * shade)},${Math.round(62 * shade)})`;
        const colB = `rgb(${Math.round(58 * shade)},${Math.round((112 + g * 40) * shade)},${Math.round(70 * shade)})`;
        const sway = Math.sin(state.time * 0.04 + t.phase) * Math.min(3, H * 0.02);
        if (state.harvest > 0) {
          // falling and stumps
          const p = Math.min(1, state.harvest);
          const delay = (idx % 7) * 0.06;
          const q = Math.max(0, Math.min(1, (p - delay) / 0.5));
          ctx.fillStyle = '#7a5636';
          ctx.beginPath(); ctx.ellipse(x, base, Math.max(2, W * 0.1), Math.max(1, W * 0.04), 0, 0, Math.PI * 2); ctx.fill();
          if (q < 1) {
            ctx.save(); ctx.translate(x, base); ctx.rotate(t.fallDir * q * q * 1.45); ctx.globalAlpha = 1 - Math.max(0, q - 0.75) * 4;
            conifer(0, 0, H, W, colA, colB, 0, stand.tree === 'fir');
            ctx.restore();
          }
          if (regrowAge > 0) {
            const hs = full * heightFrac(regrowAge) * t.vigor;
            conifer(x + 3, base, hs, Math.max(3, hs * 0.42), colA, colB, sway, stand.tree === 'fir');
          }
        } else {
          if (H < 3 && ageShown > 0) H = 3;
          conifer(x, base, H, W, colA, colB, sway, stand.tree === 'fir');
        }
      });
    }

    function drawLabel() {
      if (!state.label) return;
      ctx.font = '600 15px Inter, system-ui, sans-serif';
      const tw = ctx.measureText(state.label).width;
      ctx.fillStyle = 'rgba(255,253,246,0.88)';
      const x = 16, y = 16;
      ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, tw + 24, 32, 16) : ctx.rect(x, y, tw + 24, 32); ctx.fill();
      ctx.fillStyle = '#25412d'; ctx.fillText(state.label, x + 12, y + 21);
    }

    function frame() {
      if (!w) resize();
      state.time += 1;
      if (state.harvest > 0 && state.harvest < 1.6) state.harvest += 0.018;
      drawSky(); drawGround(); drawTrees(); drawLabel();
      raf = requestAnimationFrame(frame);
    }
    let raf = 0;
    const onResize = () => resize();
    window.addEventListener('resize', onResize);
    resize(); raf = requestAnimationFrame(frame);

    return {
      setAge(a) { state.age = a; },
      setLabel(s) { state.label = s; },
      harvest(age) { state.cutAge = age; state.harvest = 0.001; state.regrow = 0; },
      setRegrow(a) { state.regrow = a; },
      reset() { state.harvest = 0; state.regrow = 0; state.age = 0; },
      destroy() { cancelAnimationFrame(raf); window.removeEventListener('resize', onResize); }
    };
  };
})();
