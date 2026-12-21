/* Canopy & Capital — automated checks. Run: node tests/check.js */
'use strict';
const assert = require('node:assert/strict');
global.window = global;
require('../js/core.js');
require('../js/lab-engine.js');
require('../js/modules/decision-lab.js');

const CC = global.CC, E = global.EconLab;
let checks = 0;

/* 1. Module list */
assert.equal(new Set(CC.MODULES.map((m) => m.code)).size, CC.MODULES.length, 'module codes must be unique');
assert.equal(new Set(CC.MODULES.map((m) => m.id)).size, CC.MODULES.length, 'module ids must be unique');
for (const m of CC.MODULES) if (!['when-to-cut', 'woodlot-budget'].includes(m.id)) assert(CC.decisionSpecs[m.id], 'no game for ' + m.id);

/* 2. Decision missions: deterministic, one clear best, fair scores, answers that change with the code */
const SEEDS = 150;
for (const id of Object.keys(CC.decisionSpecs)) {
  const m = CC.moduleById(id);
  assert(m, 'missing module entry for ' + id);
  const winKeys = [{}, {}, {}], winPos = [{}, {}, {}];
  for (let d = 1; d <= 3; d++) for (let i = 0; i < SEEDS; i++) {
    const parsed = CC.parseClassCode(CC.makeClassCode(m.code, 'GEN', d, 'T' + i));
    assert(parsed, 'class code did not parse');
    const rounds = CC.decisionRounds(parsed);
    if (i < 5) assert.deepEqual(JSON.stringify(rounds), JSON.stringify(CC.decisionRounds(parsed)), id + ' is not deterministic');
    rounds.forEach((q, round) => {
      assert(q.options.length >= 3, id + ' needs at least 3 options');
      const best = q.options.filter((o) => CC.decisionIsBest(q, o));
      assert.equal(best.length, 1, `${id} round ${round + 1} must have exactly one best option`);
      for (const o of q.options) {
        assert(o.value === null || Number.isFinite(o.value), id + ' has a non-finite value');
        assert(typeof o.work === 'string' && o.work.length > 3 && !/NaN|undefined|Infinity/.test(o.work + o.label + q.story), `${id}: bad text "${o.work}"`);
        const s = CC.decisionScore(q, o);
        assert(s >= 0 && s <= 100);
        if (CC.decisionIsBest(q, o)) assert.equal(s, 100);
      }
      winKeys[round][best[0].key] = (winKeys[round][best[0].key] || 0) + 1;
      const pos = q.options.indexOf(best[0]);
      winPos[round][pos] = (winPos[round][pos] || 0) + 1;
      checks++;
    });
  }
  for (let round = 0; round < 3; round++) {
    const total = SEEDS * 3, topKey = Math.max(...Object.values(winKeys[round])) / total, topPos = Math.max(...Object.values(winPos[round])) / total;
    const keyed = !['timber-sale', 'invest-or-not', 'timber-market', 'harvest-scheduler', 'green-up', 'forest-auction'].includes(id) || (id === 'timber-sale' && round < 2) || (id === 'invest-or-not' && round < 2);
    // When options are named alternatives, no single alternative may win almost every time.
    if (keyed) assert(topKey < 0.8, `${id} round ${round + 1}: the same option wins ${(topKey * 100).toFixed(0)}% of the time ${JSON.stringify(winKeys[round])}`);
    // The best answer must not sit in the same place on screen.
    if (process.env.SHOW) console.log(id, round + 1, JSON.stringify(winKeys[round]));
    assert(topPos < 0.45, `${id} round ${round + 1}: the best answer is in the same position ${(topPos * 100).toFixed(0)}% of the time`);
  }
}

/* 3. Different class codes give different numbers */
const a = CC.decisionRounds(CC.parseClassCode('HOL-GEN-2-AAAA')), b = CC.decisionRounds(CC.parseClassCode('HOL-GEN-2-BBBB'));
assert.notEqual(JSON.stringify(a), JSON.stringify(b));

/* 4. Calculator */
assert.equal(CC.safeCalc('2+3*4'), 14);
assert.equal(CC.safeCalc('(1+1)^3'), 8);
assert(Math.abs(CC.safeCalc('5000 ÷ 1.05^8 − 2400') - (5000 / Math.pow(1.05, 8) - 2400)) < 1e-9);
assert.equal(CC.safeCalc('50%*10'), 5);
assert.equal(CC.safeCalc('alert(1)'), null);
assert.equal(CC.safeCalc('2+'), null);

/* 5. Finance engine */
assert(Math.abs(E.npv([-100, 110], 0.1)) < 1e-8);
assert(Math.abs(E.irr([-100, 110]) - 0.1) < 1e-8);
assert(Math.abs(E.irr([-1000, 300, 300, 300, 300]) - 0.07713847) < 1e-6);
assert.equal(E.irr([-100, 0]), null);
const rot = E.rotation({ cost: 500, price: 45, rate: 0.04 });
assert(rot.every((x) => Number.isFinite(x.lev) && Number.isFinite(x.npv)));
for (const x of rot) {
  const f = Math.pow(1.04, x.age);
  assert(Math.abs(x.lev - (45 * x.volume - 500 * f) / (f - 1)) < 1e-6, 'LEV formula');
}

/* 6. Class codes round-trip */
for (const m of CC.MODULES) assert.equal(CC.parseClassCode(CC.makeClassCode(m.code, 'NE', 2, 'K7QF')).module.id, m.id);
assert.equal(CC.parseClassCode('NOPE-1'), null);

console.log(`Passed: ${checks} decision rounds checked across ${Object.keys(CC.decisionSpecs).length} missions, plus calculator, finance and class-code checks.`);
