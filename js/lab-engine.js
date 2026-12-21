/* Canopy & Capital — finance engine for the Economics lab (also used by tests/check.js).
 * Works in the browser (window.EconLab) and in Node (globalThis.EconLab).
 */
(function (g) {
  'use strict';
  const E = {};

  /** Net present value. flows[t] is the cash flow at the end of year t (flows[0] = today). */
  E.npv = (flows, r) => flows.reduce((s, x, t) => s + x / Math.pow(1 + r, t), 0);

  /** Internal rate of return by bisection. Only for conventional flows (one outflow first, then inflows). */
  E.irr = function (flows) {
    const conventional = flows[0] < 0 && flows.slice(1).every((x) => x >= 0) && flows.slice(1).some((x) => x > 0);
    if (!conventional) return null;
    let lo = -0.99, hi = 1;
    while (E.npv(flows, hi) > 0 && hi < 1e6) hi *= 2;
    if (E.npv(flows, lo) < 0 || E.npv(flows, hi) > 0) return null;
    for (let i = 0; i < 200; i++) {
      const mid = (lo + hi) / 2;
      if (E.npv(flows, mid) > 0) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  };

  /** Payback year (undiscounted), or null if never paid back. */
  E.payback = function (flows) {
    let s = 0;
    for (let t = 0; t < flows.length; t++) { s += flows[t]; if (s >= 0 && t > 0) return t; }
    return null;
  };

  /** Chapman-Richards volume, m³ per hectare. */
  E.volume = (age, A, k, c) => A * Math.pow(1 - Math.exp(-k * age), c);

  /**
   * Rotation table for one hectare: plant for `cost` at age 0, clearcut at age t for price × V(t).
   *   NPV(t) = price·V(t)/(1+i)^t − cost              one rotation
   *   LEV(t) = [price·V(t) − cost·(1+i)^t] / [(1+i)^t − 1]    rotations forever (Faustmann)
   */
  E.rotation = function (o) {
    const A = o.A || 350, k = o.k || 0.045, c = o.c || 2.5, r = o.rate, out = [];
    for (let age = 5; age <= (o.maxAge || 100); age++) {
      const volume = E.volume(age, A, k, c), f = Math.pow(1 + r, age), R = o.price * volume;
      out.push({ age, volume, mai: volume / age, pai: volume - E.volume(age - 1, A, k, c), npv: R / f - o.cost, lev: (R - o.cost * f) / (f - 1) });
    }
    return out;
  };

  g.EconLab = E;
})(typeof window === 'undefined' ? globalThis : window);
