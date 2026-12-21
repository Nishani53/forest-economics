/* Canopy & Capital — core engine
 * Seeded randomness, class codes, region presets, forest economics math,
 * storage helpers and result codes. Plain script: works from file:// and GitHub Pages.
 */
(function () {
  'use strict';
  const CC = (window.CC = window.CC || {});

  /* ---------- Seeded random numbers ---------- */
  function hashString(str) {
    let h1 = 0xdeadbeef ^ str.length, h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0; i < str.length; i++) {
      const ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (h2 >>> 0) * 4294967296 + (h1 >>> 0);
  }

  function makeRng(seedText) {
    let a = hashString(String(seedText)) % 4294967296;
    const rng = function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    rng.range = (lo, hi) => lo + (hi - lo) * rng();
    rng.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * rng());
    rng.pick = (arr) => arr[Math.floor(rng() * arr.length)];
    rng.vary = (x, pct) => x * (1 + (rng() * 2 - 1) * pct);
    return rng;
  }
  CC.hashString = hashString;
  CC.makeRng = makeRng;

  /* ---------- Modules catalogue (home screen) ---------- */
  CC.MODULES = [
    { id: 'when-to-cut', code: 'CUT', name: 'When to Cut?', topic: 'Optimal rotation: MSY, NPV and LEV', area: 'Forest economics', status: 'ready', icon: 'axe', minutes: '45–60' },
    { id: 'woodlot-budget', code: 'BUD', name: 'Woodlot Budget', topic: 'The equi-marginal rule', area: 'Forest economics', status: 'ready', icon: 'coins', minutes: '30–45' },
    { id: 'holiday-tree-farm', name: 'Holiday Tree Farm', topic: 'NPV, budget limits and IRR', area: 'Forest economics', status: 'ready', code: 'HOL', minutes: '10–15', icon: 'tree' },
    { id: 'timber-sale', name: 'Timber Sale', topic: 'Appraisal and bidding', area: 'Forest economics', status: 'ready', code: 'SAL', minutes: '10–15', icon: 'gavel' },
    { id: 'timber-market', name: 'Timber Market', topic: 'Supply, demand and elasticity', area: 'Forest economics', status: 'ready', code: 'MKT', minutes: '10–15', icon: 'chart' },
    { id: 'big-win', name: 'The Big Win', topic: 'Time value and payment series', area: 'Forest economics', status: 'ready', code: 'WIN', minutes: '10–15', icon: 'clock' },
    { id: 'invest-or-not', name: 'Invest or Not?', topic: 'Stand improvement and willingness to pay', area: 'Forest economics', status: 'ready', code: 'INV', minutes: '10–15', icon: 'sprout' },
    { id: 'storm-season', name: 'Storm Season', topic: 'Risk and expected value', area: 'Forest economics', status: 'ready', code: 'STM', minutes: '10–15', icon: 'storm' },
    { id: 'harvest-scheduler', name: 'Harvest Scheduler', topic: 'Linear programming', area: 'Management planning', status: 'ready', code: 'SCH', minutes: '10–15', icon: 'calendar' },
    { id: 'road-builder', name: 'Road Builder', topic: 'Roads, haul and fixed costs', area: 'Management planning', status: 'ready', code: 'ROD', minutes: '10–15', icon: 'road' },
    { id: 'green-up', name: 'Green-Up Puzzle', topic: 'Adjacency and integer programming', area: 'Management planning', status: 'ready', code: 'GRN', minutes: '10–15', icon: 'grid' },
    { id: 'habitat-keeper', name: 'Habitat Keeper', topic: 'Wildlife and goal programming', area: 'Multiple use', status: 'ready', code: 'HAB', minutes: '10–15', icon: 'owl' },
    { id: 'carbon-credits', name: 'Carbon Credits', topic: 'Ecosystem service markets', area: 'Multiple use', status: 'ready', code: 'CAR', minutes: '10–15', icon: 'leaf' },
    { id: 'who-owns', name: 'Who Owns the Forest?', topic: 'Landowner goals', area: 'Owners and policy', status: 'ready', code: 'OWN', minutes: '10–15', icon: 'people' },
    { id: 'mill-town', name: 'Mill Town', topic: 'Regional economic impact', area: 'Regional impact', status: 'ready', code: 'MIL', minutes: '10–15', icon: 'factory' }
  ];
  CC.MODULES.push({id:'forest-auction',code:'AUC',name:'The Forest Auction',topic:'Expected bidding profit',area:'Applied economics',status:'ready',icon:'chart',minutes:'10–15'},{id:'forest-vs-farm',code:'LND',name:'Forest vs. Farm',topic:'Land use',area:'Applied economics',status:'ready',icon:'chart',minutes:'10–15'},{id:'changing-climate',code:'CLM',name:'The Changing Climate',topic:'Adaptation',area:'Applied economics',status:'ready',icon:'chart',minutes:'10–15'},{id:'across-border',code:'TRD',name:'Across the Border',topic:'Trade',area:'Applied economics',status:'ready',icon:'chart',minutes:'10–15'},{id:'timber-supply-chain',code:'SUP',name:'Timber Supply Chain',topic:'Delivered cost',area:'Applied economics',status:'ready',icon:'chart',minutes:'10–15'});
  CC.moduleByCode = (code) => CC.MODULES.find((m) => m.code === code);
  CC.moduleById = (id) => CC.MODULES.find((m) => m.id === id);

  /* ---------- Region presets ----------
   * Volumes follow a Chapman-Richards curve V(t) = A (1 - e^{-k t})^c.
   * Stumpage price rises with age as the product mix shifts from pulpwood to sawtimber:
   * price(t) = pLow + (pHigh - pLow) / (1 + e^{-s (t - a50)}).
   * Numbers are illustrative and realistic in range, written for this game.
   */
  CC.REGIONS = {
    SE: { code: 'SE', name: 'Southeast', species: 'Loblolly pine', unit: 'tons', A: 135, k: 0.075, c: 3.0, pLow: 14, pHigh: 22, a50: 10, s: 0.35, cost: 330, maxAge: 60, hMax: 95, rates: [0.05, 0.06, 0.07, 0.08], tree: 'pine' },
    NE: { code: 'NE', name: 'Northeast', species: 'Eastern white pine', unit: 'tons', A: 120, k: 0.042, c: 2.8, pLow: 18, pHigh: 28, a50: 20, s: 0.14, cost: 240, maxAge: 110, hMax: 110, rates: [0.03, 0.04, 0.05, 0.06], tree: 'pine' },
    LS: { code: 'LS', name: 'Lake States', species: 'Red pine', unit: 'tons', A: 125, k: 0.047, c: 3.0, pLow: 17, pHigh: 27, a50: 18, s: 0.16, cost: 280, maxAge: 100, hMax: 90, rates: [0.03, 0.04, 0.05, 0.06], tree: 'pine' },
    PNW: { code: 'PNW', name: 'Pacific Northwest', species: 'Douglas-fir', unit: 'MBF', A: 72, k: 0.036, c: 3.2, pLow: 420, pHigh: 640, a50: 22, s: 0.14, cost: 650, maxAge: 110, hMax: 160, rates: [0.03, 0.04, 0.05, 0.06], tree: 'fir' },
    GEN: { code: 'GEN', name: 'Generic forest', species: 'Mixed conifer', unit: 'tons', A: 120, k: 0.05, c: 3.0, pLow: 17, pHigh: 27, a50: 14, s: 0.2, cost: 270, maxAge: 100, hMax: 100, rates: [0.04, 0.05, 0.06, 0.07], tree: 'pine' }
  };
  CC.REGION_LIST = ['NE', 'LS', 'SE', 'PNW', 'GEN'];

  /* ---------- Class codes ----------
   * Format: MOD-REGION-D-SEED   e.g. CUT-NE-2-K7QF
   * D = difficulty 1 (easy), 2 (standard), 3 (hard).
   */
  const SEED_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  CC.randomSeed = function (n) {
    let s = '';
    const buf = new Uint32Array(n || 4);
    (window.crypto || window.msCrypto).getRandomValues(buf);
    for (let i = 0; i < buf.length; i++) s += SEED_CHARS[buf[i] % SEED_CHARS.length];
    return s;
  };
  CC.makeClassCode = function (modCode, region, difficulty, seed) {
    return [modCode, region, String(difficulty || 2), (seed || CC.randomSeed(4)).toUpperCase()].join('-');
  };
  CC.parseClassCode = function (text) {
    if (!text) return null;
    const parts = String(text).trim().toUpperCase().replace(/\s+/g, '').split('-');
    if (parts.length !== 4) return null;
    const [mod, region, diff, seed] = parts;
    const module = CC.moduleByCode(mod);
    if (!module || module.status !== 'ready') return null;
    if (!CC.REGIONS[region]) return null;
    const d = Number(diff);
    if (![1, 2, 3].includes(d)) return null;
    if (!/^[A-Z0-9]{2,12}$/.test(seed)) return null;
    return { module, region, difficulty: d, seed, code: parts.join('-') };
  };

  /* ---------- Forest economics ---------- */
  const F = (CC.forest = {});

  /** Build a seeded stand for When to Cut? */
  F.makeStand = function (regionCode, seedText, difficulty) {
    const R = CC.REGIONS[regionCode];
    const rng = makeRng('stand|' + regionCode + '|' + seedText);
    const v = difficulty === 1 ? 0.06 : difficulty === 3 ? 0.14 : 0.1;
    const stand = {
      region: R.code, regionName: R.name, species: R.species, unit: R.unit, tree: R.tree,
      A: R.A * (1 + (rng() * 2 - 1) * v),
      k: R.k * (1 + (rng() * 2 - 1) * v),
      c: R.c * (1 + (rng() * 2 - 1) * v * 0.5),
      pLow: R.pLow * (1 + (rng() * 2 - 1) * 0.15),
      pHigh: R.pHigh * (1 + (rng() * 2 - 1) * 0.15),
      a50: R.a50 * (1 + (rng() * 2 - 1) * 0.1),
      s: R.s,
      costShare: rng.range(0.45, 0.62),
      costCap: rng.range(1.1, 1.6),
      i: rng.pick(R.rates),
      maxAge: R.maxAge,
      hMax: R.hMax,
      name: rng.pick(['Cedar Run', 'Fox Hollow', 'Birch Ridge', 'Otter Creek', 'Stony Brook', 'Hemlock Bend', 'Juniper Flat', 'Raven Hill', 'Mossy Glen', 'Bear Notch', 'Willow Bottom', 'Lark Meadow']) + ' Stand',
      acres: rng.pick([20, 25, 30, 40, 50, 60])
    };
    // Planting cost is set as a share of the best present value of the harvest,
    // so every forest is profitable and its land value (LEV) is positive.
    let bestPV = 0;
    for (let t = 1; t <= stand.maxAge; t++) bestPV = Math.max(bestPV, F.revenue(stand, t) / Math.pow(1 + stand.i, t));
    // Where high interest rates would make planting look unrealistically cheap,
    // lift prices a little (at most 35%) so the cost stays near the regional norm.
    const lift = Math.max(1, Math.min(1.35, (R.cost * 0.8) / (bestPV * stand.costShare)));
    stand.pLow *= lift; stand.pHigh *= lift; bestPV *= lift;
    stand.cost = Math.round(Math.max(60, Math.min(R.cost * stand.costCap, bestPV * stand.costShare)) / 5) * 5;
    F.attachSeries(stand);
    return stand;
  };

  F.volume = (st, t) => (t <= 0 ? 0 : st.A * Math.pow(1 - Math.exp(-st.k * t), st.c));
  F.price = (st, t) => st.pLow + (st.pHigh - st.pLow) / (1 + Math.exp(-st.s * (t - st.a50)));
  F.revenue = (st, t) => F.volume(st, t) * F.price(st, t);

  /** Precompute every yearly series and the optimal ages. */
  F.attachSeries = function (st) {
    const s = { age: [], vol: [], mai: [], pai: [], price: [], rev: [], valGrowth: [], npv1: [], lev: [] };
    for (let t = 0; t <= st.maxAge; t++) {
      const V = F.volume(st, t), P = F.price(st, t), Rv = V * P;
      const df = Math.pow(1 + st.i, t);
      s.age.push(t); s.vol.push(V); s.price.push(P); s.rev.push(Rv);
      s.mai.push(t > 0 ? V / t : 0);
      s.pai.push(t > 0 ? V - F.volume(st, t - 1) : 0);
      const Rprev = t > 0 ? F.revenue(st, t - 1) : 0;
      s.valGrowth.push(t > 1 && Rprev > 0 ? Rv / Rprev - 1 : null);
      s.npv1.push(Rv / df - st.cost);
      s.lev.push(t > 0 ? (Rv - st.cost * df) / (df - 1) : -Infinity);
    }
    const argmax = (arr, from) => { let b = from, bv = -Infinity; for (let t = from; t < arr.length; t++) if (arr[t] > bv) { bv = arr[t]; b = t; } return b; };
    st.series = s;
    st.opt = { msy: argmax(s.mai, 1), npv1: argmax(s.npv1, 1), lev: argmax(s.lev, 1), maxVol: argmax(s.vol, 1) };
    // Financial maturity: first age where value growth falls to the interest rate.
    let fm = st.opt.npv1;
    for (let t = 2; t <= st.maxAge; t++) if (s.valGrowth[t] !== null && s.valGrowth[t] <= st.i && t > 5) { fm = t; break; }
    st.opt.finMaturity = fm;
    return st;
  };

  /* ---------- Formatting ---------- */
  CC.fmt = {
    money: (x, dp) => (x < 0 ? '−$' : '$') + Math.abs(x).toLocaleString('en-US', { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 }),
    num: (x, dp) => Number(x).toLocaleString('en-US', { minimumFractionDigits: dp || 0, maximumFractionDigits: dp || 0 }),
    pct: (x, dp) => (x * 100).toFixed(dp === undefined ? 1 : dp) + '%'
  };

  /* ---------- Scores, stars and result codes ---------- */
  CC.stars = (pct) => (pct >= 95 ? 3 : pct >= 85 ? 2 : pct >= 70 ? 1 : 0);
  CC.resultCode = function (classCode, team, scores) {
    const payload = [String(classCode).toUpperCase(), String(team).trim().toLowerCase(), scores.map((x) => Math.round(x)).join('.')].join('|');
    const h = hashString('cc-result|' + payload);
    let out = '', n = h;
    for (let i = 0; i < 6; i++) { out += SEED_CHARS[n % SEED_CHARS.length]; n = Math.floor(n / SEED_CHARS.length); }
    return out;
  };

  /* ---------- Storage (light, per-browser) ---------- */
  CC.store = {
    get(key, fallback) { try { const v = localStorage.getItem('cc.' + key); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; } },
    set(key, value) { try { localStorage.setItem('cc.' + key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ } }
  };

  /* ---------- CSV download (Excel bridge) ---------- */
  CC.downloadCSV = function (filename, rows) {
    const esc = (v) => {
      if (v === null || v === undefined) return '';
      const s = String(v);
      return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
    };
    const text = rows.map((r) => r.map(esc).join(',')).join('\r\n');
    const blob = new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
})();
