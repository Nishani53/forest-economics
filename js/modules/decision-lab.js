/* Canopy & Capital — Decision missions (18 short modules)
 *
 * Every mission has three rounds. In each round the team reads a short situation, compares four
 * options and locks in one choice. The game then shows the worked calculation for every option.
 *
 * How fairness works:
 *   - All numbers come from the class code (seeded), so every team with the same code sees the same
 *     forest, and a different code gives different numbers AND usually a different best answer.
 *   - Options are shuffled, so "always pick the second one" never works.
 *   - Each round is regenerated until it has exactly one best option, clearly ahead of the rest.
 *   - Score = 100 for the best option, 0 for the worst (or an option that breaks a rule), and
 *     partial credit in between, in proportion to the objective.
 *
 * All values are synthetic and written for teaching. They are realistic in range, not market data.
 *
 * Public API (used by play.js, lecturer.js and tests/check.js):
 *   CC.decisionSpecs[id]              mission definitions
 *   CC.decisionRounds(parsed)         the three rounds for a class code
 *   CC.decisionScore(round, option)   0–100
 *   CC.decisionCSV(parsed, withKey)   Excel bridge rows
 */
(function () {
  'use strict';
  const CC = (window.CC = window.CC || {});
  CC.games = CC.games || {};
  const fmt = CC.fmt;

  /* ---------- small helpers ---------- */
  const money = (x) => fmt.money(Math.round(x));
  const money2 = (x) => fmt.money(x, 2);
  const pct = (x, dp) => (x * 100).toFixed(dp === undefined ? 1 : dp) + '%';
  const num = (x, dp) => fmt.num(x, dp || 0);
  const disc = (r, t) => Math.pow(1 + r, t);
  const step = (rng, lo, hi, by) => lo + by * rng.int(0, Math.round((hi - lo) / by));
  const annuity = (r, n) => (1 - Math.pow(1 + r, -n)) / r;
  function pickN(rng, arr, n) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a.slice(0, n);
  }
  /** Discount rate for the round. Harder levels use a wider range. */
  function rateFor(rng, D) {
    const sets = { 1: [0.04, 0.05, 0.06], 2: [0.03, 0.04, 0.05, 0.06, 0.07, 0.08], 3: [0.035, 0.045, 0.055, 0.065, 0.075, 0.085, 0.095] };
    return rng.pick(sets[D] || sets[2]);
  }

  /* ================================================================================================
   * Mission definitions. make(rng, round, D) returns one round:
   *   { title, story, ask, formula, unit, show(v), options: [{ key, name, facts: [[k, v]], value, work }], lesson }
   *   value = the objective (bigger is better). value = null means the option breaks a rule.
   * ================================================================================================ */
  const S = {};

  /* ---------- Holiday Tree Farm: NPV, capital rationing, IRR ---------- */
  S['holiday-tree-farm'] = {
    intro: 'The Lindqvist family wants to turn an old hayfield into a holiday tree farm. Each variety costs a different amount to plant and care for, and takes a different number of years before the trees can be sold.',
    concept: 'NPV = PV(revenue) − cost. With a budget limit, choose the best NPV among the plans you can afford. IRR is the rate that makes NPV zero; the highest IRR is not always the highest NPV.',
    formulas: [['NPV', 'R ÷ (1 + i)ᵗ − C'], ['IRR (one payment)', '(R ÷ C)^(1/t) − 1'], ['Rule', 'Rank projects by NPV, not IRR']],
    questions: ['Why can the plan with the highest IRR have a lower NPV?', 'When the budget was limited, what did you give up?', 'Which costs are missing from this simple model (annual mowing, shearing, pests)?'],
    make(rng, round, D) {
      const r = rateFor(rng, D);
      const kinds = pickN(rng, ['Fraser fir', 'Balsam fir', 'Scotch pine', 'Noble fir', 'Douglas-fir', 'Concolor fir', 'Canaan fir', 'White pine'], 4);
      const opts = kinds.map((name, k) => {
        const C = step(rng, 1500, 4800, 50), T = rng.int(6, 11), R = Math.round((C * rng.range(1.45, 3.3)) / 50) * 50;
        return { key: 'p' + k, name, C, T, R };
      });
      const npv = (o) => o.R / disc(r, o.T) - o.C, irr = (o) => Math.pow(o.R / o.C, 1 / o.T) - 1;
      const facts = (o) => [['Cost per acre now', money(o.C)], ['Sales per acre', money(o.R)], ['Years to sale', o.T]];
      if (round === 0) return {
        title: 'Pick the most profitable variety', ask: 'Which variety gives the highest NPV per acre?',
        story: 'All four varieties can grow here. Planting and care are paid now; the trees are sold in one harvest.',
        formula: 'NPV = R ÷ (1 + i)ᵗ − C', unit: '$', show: money, rate: r,
        options: opts.map((o) => ({ key: o.key, name: o.name, facts: facts(o), value: npv(o), work: `${money(o.R)} ÷ ${(1 + r).toFixed(3)}^${o.T} − ${money(o.C)} = ${money(npv(o))}` })),
        lesson: 'Bring every dollar to the same date before comparing. A big sale far in the future can be worth less today than a smaller, sooner one.'
      };
      if (round === 1) {
        const costs = opts.map((o) => o.C).sort((a, b) => a - b);
        const budget = costs[1] + 50 * rng.int(0, Math.max(0, Math.floor((costs[2] - costs[1]) / 50) - 1));
        return {
          title: 'The bank sets a limit', ask: `The loan covers at most ${money(budget)} per acre. Which variety gives the highest NPV within the budget?`,
          story: 'The bank will only lend a fixed amount per acre. A plan that costs more cannot be chosen, however good it looks.',
          formula: 'Best NPV among plans with C ≤ budget', unit: '$', show: money, rate: r,
          options: opts.map((o) => ({ key: o.key, name: o.name, facts: facts(o), value: o.C <= budget ? npv(o) : null, work: (o.C <= budget ? '' : 'Over budget, not allowed. ') + `NPV = ${money(npv(o))}` })),
          lesson: 'Capital rationing: when money is limited, the best affordable plan wins. The plan with the highest NPV overall may be out of reach.'
        };
      }
      return {
        title: 'Your partner wants the highest return', ask: 'Your business partner asks: which variety has the highest internal rate of return (IRR)?',
        story: 'A rate of return is easy to compare with a bank account, so your partner likes IRR. Work it out for each variety.',
        formula: 'IRR = (R ÷ C)^(1/t) − 1', unit: '%', show: (v) => pct(v, 2), rate: r,
        options: opts.map((o) => ({ key: o.key, name: o.name, facts: facts(o), value: irr(o), work: `(${money(o.R)} ÷ ${money(o.C)})^(1/${o.T}) − 1 = ${pct(irr(o), 2)}; NPV at ${pct(r, 1)} = ${money(npv(o))}` })),
        lesson: 'IRR measures the return per dollar, not the size of the gain. A small, quick project can have the highest IRR but a smaller NPV. When they disagree and you can only pick one, NPV is the safer guide.'
      };
    }
  };

  /* ---------- The Big Win: present value of payment series ---------- */
  S['big-win'] = {
    intro: 'A wind company wants a long lease on a ridge of your forest and offers several ways to pay. Which offer is worth the most today?',
    concept: 'Bring every payment to today. Lump sum: PV = X. Single future payment: X ÷ (1 + i)ᵗ. Annuity: A × [1 − (1 + i)⁻ⁿ] ÷ i. Perpetuity: A ÷ i. Growing perpetuity: A ÷ (i − g).',
    formulas: [['Annuity', 'A × [1 − (1 + i)⁻ⁿ] ÷ i'], ['Perpetuity', 'A ÷ i'], ['Growing perpetuity', 'A ÷ (i − g)']],
    questions: ['How did a higher discount rate change which offer was best?', 'Why is a payment forever not worth an infinite amount?', 'What risks do long payment streams carry that lump sums do not?'],
    make(rng, round, D) {
      const r = rateFor(rng, D) + (round === 2 ? 0.02 : 0);
      const X = step(rng, 40000, 120000, 1000);
      const f = () => rng.range(0.78, 1.18);
      const n = rng.pick([10, 15, 20, 25]), t = rng.pick([5, 8, 10, 12]), g = rng.pick([0.01, 0.015, 0.02]);
      const L = Math.round((X * f()) / 100) * 100;
      const A = Math.round((X * f()) / annuity(r, n) / 10) * 10;
      const F = Math.round((X * f() * disc(r, t)) / 100) * 100;
      const P = Math.round((X * f() * r) / 10) * 10;
      const G = Math.round((X * f() * (r - g)) / 10) * 10;
      const opts = [
        { key: 'lump', name: 'Cash now', facts: [['Paid today', money(L)]], value: L, work: `PV = ${money(L)}` },
        { key: 'annuity', name: 'Yearly rent', facts: [['Each year', money(A)], ['For', n + ' years, first payment in 1 year']], value: A * annuity(r, n), work: `${money(A)} × [1 − ${(1 + r).toFixed(3)}^−${n}] ÷ ${r.toFixed(3)} = ${money(A * annuity(r, n))}` },
        { key: 'future', name: 'Big cheque later', facts: [['Paid once', money(F)], ['In', t + ' years']], value: F / disc(r, t), work: `${money(F)} ÷ ${(1 + r).toFixed(3)}^${t} = ${money(F / disc(r, t))}` },
        round === 1
          ? { key: 'growing', name: 'Rent that grows forever', facts: [['First year', money(G)], ['Grows', pct(g, 1) + ' a year, forever']], value: G / (r - g), work: `${money(G)} ÷ (${r.toFixed(3)} − ${g.toFixed(3)}) = ${money(G / (r - g))}` }
          : { key: 'forever', name: 'Rent forever', facts: [['Each year', money(P)], ['For', 'ever, first payment in 1 year']], value: P / r, work: `${money(P)} ÷ ${r.toFixed(3)} = ${money(P / r)}` }
      ];
      return {
        title: ['First offer', 'A growing rent', 'Interest rates jump'][round],
        story: ['The company makes four offers for the same lease.', 'The company replaces the fixed perpetual rent with one that rises every year.', `Interest rates have risen. Your discount rate is now ${pct(r, 1)}. The company makes new offers.`][round],
        ask: 'Which offer has the highest present value?', formula: 'Bring each offer to today, then compare', unit: '$', show: money, rate: r,
        options: opts, lesson: round === 2 ? 'A higher discount rate hurts far-off payments the most. Long streams and late cheques lose value; cash now does not change.' : 'Never compare dollars from different years directly. Turn every offer into a present value first.'
      };
    }
  };

  /* ---------- Timber Sale: comparing bids, appraisal ---------- */
  S['timber-sale'] = {
    intro: 'You are selling the timber on a family woodlot. Loggers send bids with different payment terms. Before that, you estimate what the timber is worth.',
    concept: 'Compare bids by present value to the landowner. A residual appraisal estimates stumpage: delivered price − logging − hauling − a fair margin for the logger.',
    formulas: [['Lump sum', 'paid at signing'], ['Pay-as-cut', 'price × volume ÷ (1 + i)ᵗ'], ['Stumpage (residual)', 'delivered − logging − hauling − margin']],
    questions: ['Why might a landowner accept a lower lump-sum bid over a higher pay-as-cut bid?', 'Which appraisal mistake was most tempting? Why?', 'What risks does the landowner keep with pay-as-cut?'],
    make(rng, round, D) {
      const r = rateFor(rng, D);
      const V = step(rng, 800, 2600, 50), price = step(rng, 18, 42, 1), W = V * price;
      if (round < 2) {
        const f = () => rng.range(0.86, 1.12);
        const lump = Math.round((W * f()) / 100) * 100;
        const t1 = rng.pick([1, 2]), pac = Math.round(f() * price * disc(r, t1) * 100) / 100;
        const late = Math.round((W * f() * disc(r, 1)) / 100) * 100;
        const road = step(rng, 1500, 6000, 250), lump2 = Math.round((W * f() + road) / 100) * 100;
        return {
          title: round ? 'A second sale' : 'Four bids arrive', ask: 'Which bid is worth the most to you today?', rate: r,
          story: `The sale has ${num(V)} tons of timber. ${round ? 'A year later, a second block goes on sale and new bids arrive.' : 'Four loggers bid.'}`,
          formula: 'PV of what the landowner receives', unit: '$', show: money,
          options: [
            { key: 'lump', name: 'Lump sum at signing', facts: [['Paid now', money(lump)]], value: lump, work: `PV = ${money(lump)}` },
            { key: 'pac', name: 'Pay-as-cut', facts: [['Price', money2(pac) + ' per ton'], ['Paid', 'as cut, on average in ' + t1 + (t1 > 1 ? ' years' : ' year')]], value: (pac * V) / disc(r, t1), work: `${money2(pac)} × ${num(V)} ÷ ${(1 + r).toFixed(3)}^${t1} = ${money((pac * V) / disc(r, t1))}` },
            { key: 'late', name: 'Lump sum in one year', facts: [['Paid in 1 year', money(late)]], value: late / (1 + r), work: `${money(late)} ÷ ${(1 + r).toFixed(3)} = ${money(late / (1 + r))}` },
            { key: 'road', name: 'Higher bid, you fix the road', facts: [['Paid now', money(lump2)], ['You pay road repairs now', money(road)]], value: lump2 - road, work: `${money(lump2)} − ${money(road)} = ${money(lump2 - road)}` }
          ],
          lesson: 'The biggest number on the page is not always the best bid. Subtract your own costs and discount late payments.'
        };
      }
      const deliv = step(rng, 60, 95, 1), log = step(rng, 14, 24, 1), hr = Math.round(rng.range(0.12, 0.2) * 100) / 100, dist = step(rng, 25, 80, 5), margin = rng.pick([0.1, 0.12, 0.15]);
      const haul = hr * dist, base = deliv - log - haul, right = base - margin * deliv;
      const wrong = [
        { key: 'nohaul', name: 'Estimate A', est: deliv - log - margin * deliv, why: 'forgot hauling' },
        { key: 'nomargin', name: 'Estimate B', est: base, why: 'forgot the logger’s margin' },
        { key: 'oneway', name: 'Estimate C', est: deliv - log - haul / 2 - margin * deliv, why: 'used half the haul cost' }
      ];
      const all = pickN(rng, [{ key: 'right', name: 'Estimate D', est: right, why: 'correct' }].concat(wrong), 4);
      const names = ['Estimate A', 'Estimate B', 'Estimate C', 'Estimate D'];
      return {
        title: 'Appraise before you sell', rate: r,
        story: `Mill price, delivered: ${money2(deliv)}/ton. Logging: ${money2(log)}/ton. Hauling: ${money2(hr)} per ton per mile, ${dist} miles. A fair margin for the logger is ${pct(margin, 0)} of the delivered price.`,
        ask: 'Four foresters estimate the stumpage value per ton. Which estimate is correct?',
        formula: 'Stumpage = delivered − logging − hauling − margin', unit: '$/ton off', show: (v) => (Math.abs(v) < 0.005 ? 'exact' : money2(-v) + ' off'),
        options: all.map((o, k) => ({ key: o.key, name: names[k], facts: [['Stumpage estimate', money2(o.est) + ' per ton']], value: -Math.abs(o.est - right), work: `${money2(o.est)} (${o.why}). Correct: ${money2(deliv)} − ${money2(log)} − ${money2(haul)} − ${money2(margin * deliv)} = ${money2(right)}` })),
        lesson: 'Stumpage is what is left for the timber after everyone else in the chain is paid. Forgetting any cost overstates it, and a bid based on it will not appear.'
      };
    }
  };

  /* ---------- Timber Market: equilibrium, supply shift, revenue and elasticity ---------- */
  S['timber-market'] = {
    intro: 'A regional pulpwood market: mills buy (demand) and landowners sell (supply). Find where the market settles, and what happens after a storm.',
    concept: 'Equilibrium is where quantity demanded equals quantity supplied. A supply increase lowers price. Revenue P × Q is highest where demand is unit elastic.',
    formulas: [['Demand', 'Qd = a − b·P'], ['Supply', 'Qs = c + d·P'], ['Equilibrium', 'P* = (a − c) ÷ (b + d)'], ['Revenue max', 'P = a ÷ (2b)']],
    questions: ['Who gains and who loses when storm salvage floods the market?', 'Why is revenue highest where elasticity equals one?', 'Real timber markets are regional. Why?'],
    make(rng, round, D) {
      const b = rng.int(30, 90), d = rng.int(20, 70), P0 = rng.int(28, 55), c = step(rng, 500, 3000, 100);
      const a = c + (b + d) * P0;
      const ex = (P, cc) => (a - b * P) - (cc + d * P);
      const choose = (target) => {
        const offs = pickN(rng, [-12, -9, -7, -5, -3, 3, 5, 7, 9, 12], 3);
        return [target].concat(offs.map((o) => target + o)).filter((p) => p > 0);
      };
      if (round < 2) {
        const shift = round === 1 ? (b + d) * rng.int(4, 10) : 0;
        const cc = c + shift, Pstar = (a - cc) / (b + d);
        return {
          title: round ? 'Storm salvage floods in' : 'Where does the market settle?',
          story: round ? `A windstorm forces salvage logging: at every price, landowners now offer ${num(shift)} more tons a week.` : 'Weekly pulpwood demand and supply in the region:',
          ask: 'At which price does quantity demanded equal quantity supplied?',
          facts: [['Demand', `Qd = ${num(a)} − ${b}·P`], ['Supply', `Qs = ${num(cc)} + ${d}·P`]],
          formula: 'Set Qd = Qs and solve for P', unit: 'tons', show: (v) => (Math.abs(v) < 1e-9 ? 'balanced' : num(-v) + ' tons out of balance'),
          options: choose(Pstar).map((P, k) => ({ key: k ? 'off' + k : 'eq', name: money(P) + ' per ton', facts: [['Demand at this price', num(a - b * P) + ' tons'], ['Supply at this price', num(cc + d * P) + ' tons']].slice(0, D === 3 ? 0 : 2), value: -Math.abs(ex(P, cc)), work: `Qd = ${num(a - b * P)}, Qs = ${num(cc + d * P)}, gap ${num(Math.abs(ex(P, cc)))}` })),
          lesson: round ? 'More supply at every price shifts the supply curve right: price falls and more wood changes hands. Storm salvage often depresses prices for everyone.' : 'Above the equilibrium price there is a surplus; below it, a shortage. The market pushes the price toward P*.'
        };
      }
      const bb = rng.int(20, 60), Pm = rng.int(30, 70), aa = 2 * bb * Pm;
      return {
        title: 'One mill, one price', story: `A single mill can set its price for wood chips. Demand for its chips is Qd = ${num(aa)} − ${bb}·P.`,
        ask: 'Which price earns the mill the most revenue?', formula: 'Revenue = P × (a − b·P); highest at P = a ÷ (2b)', unit: '$', show: money,
        options: choose(Pm).map((P, k) => ({ key: k ? 'off' + k : 'max', name: money(P) + ' per ton', facts: [['Tons sold', num(Math.max(0, aa - bb * P))]], value: P * Math.max(0, aa - bb * P), work: `${money(P)} × ${num(Math.max(0, aa - bb * P))} = ${money(P * Math.max(0, aa - bb * P))}; elasticity ${((bb * P) / Math.max(1, aa - bb * P)).toFixed(2)}` })),
        lesson: 'Where demand is elastic (above 1), cutting the price raises revenue; where inelastic (below 1), raising it does. Revenue peaks where elasticity is exactly 1.'
      };
    }
  };

  /* ---------- Invest or Not?: stand improvement and willingness to pay ---------- */
  S['invest-or-not'] = {
    intro: 'A young stand could grow more valuable timber with some help now. Every treatment costs money today and pays off only at harvest.',
    concept: 'Invest only if the extra harvest value, discounted to today, exceeds the cost. The most you should pay for a future gain is its present value.',
    formulas: [['Incremental NPV', 'ΔR ÷ (1 + i)ᵗ − cost'], ['Willingness to pay', 'ΔR ÷ (1 + i)ᵗ']],
    questions: ['Why was "do nothing" sometimes the best choice?', 'How does the time to harvest change the value of treatments?', 'Which mistake on the willingness-to-pay round was most common in class?'],
    make(rng, round, D) {
      const r = rateFor(rng, D);
      if (round < 2) {
        const names = pickN(rng, ['Precommercial thinning', 'Fertilization', 'Herbicide release', 'Pruning crop trees', 'Enrichment planting', 'Vine control'], 3);
        const opts = [{ key: 'none', name: 'Do nothing', facts: [['Cost now', '$0'], ['Extra harvest value', '$0']], value: 0, work: 'NPV = $0' }];
        names.forEach((name, k) => {
          const c = step(rng, 120, 600, 10), t = rng.int(8, 30), gain = Math.round((c * disc(r, t) * rng.range(0.7, 1.35)) / 10) * 10;
          const v = gain / disc(r, t) - c;
          opts.push({ key: 't' + k, name, facts: [['Cost per acre now', money(c)], ['Extra harvest value', money(gain)], ['Harvest in', t + ' years']], value: v, work: `${money(gain)} ÷ ${(1 + r).toFixed(3)}^${t} − ${money(c)} = ${money(v)}` });
        });
        return {
          title: round ? 'A second stand' : 'Should we treat the stand?', rate: r,
          story: round ? 'Another stand, a different age. New quotes from the contractor.' : 'Your consulting forester suggests three treatments. You can choose one, or none.',
          ask: 'Which choice gives the highest incremental NPV per acre?', formula: 'ΔNPV = ΔR ÷ (1 + i)ᵗ − cost', unit: '$', show: money, options: opts,
          lesson: 'A treatment that raises harvest value can still lose money if the gain comes too late. Doing nothing is a real option with an NPV of zero.'
        };
      }
      const G = step(rng, 2000, 9000, 100), t = rng.int(8, 25), pv = G / disc(r, t);
      const cands = [
        { key: 'right', est: pv, why: 'present value of the gain' },
        { key: 'nodisc', est: G, why: 'did not discount' },
        { key: 'simple', est: G / (1 + r * t), why: 'used simple interest' },
        { key: 'short', est: G / disc(r, t - 5), why: 'discounted 5 years too few' }
      ];
      return {
        title: 'How much would you pay?', rate: r,
        story: `A neighbour will sell you a pruned stand. Pruning adds ${money(G)} to its harvest value in ${t} years. Nothing else differs from an unpruned stand.`,
        ask: 'What is the most you should pay for the pruning?', formula: 'Willingness to pay = ΔR ÷ (1 + i)ᵗ', unit: '$ off', show: (v) => (Math.abs(v) < 0.5 ? 'exact' : money(-v) + ' off'),
        options: pickN(rng, cands, 4).map((o, k) => ({ key: o.key, name: 'Offer ' + 'ABCD'[k], facts: [['Pay up to', money(o.est)]], value: -Math.abs(o.est - pv), work: `${money(o.est)} (${o.why}). Correct: ${money(G)} ÷ ${(1 + r).toFixed(3)}^${t} = ${money(pv)}` })),
        lesson: 'The most an investment is worth to you today is the present value of what it adds. Paying more than that loses money even if the gain looks large.'
      };
    }
  };

  /* ---------- Storm Season: risk and expected value ---------- */
  S['storm-season'] = {
    intro: 'Hurricane season is coming to your pine plantation. You can protect the stand in different ways, insure it, or take the risk.',
    concept: 'Expected cost = cost you pay for sure + probability × loss you still bear. A risk-neutral manager picks the lowest expected cost. Insurance with a loading usually costs more on average, but it reduces risk.',
    formulas: [['Expected loss', 'p × loss'], ['Expected cost', 'sure cost + p × loss you bear'], ['Insurance', 'premium + p × deductible']],
    questions: ['Would a small landowner with debt choose differently from a large company? Why?', 'Why do insurers charge more than the expected loss?', 'Which probabilities in the game felt unrealistic?'],
    make(rng, round, D) {
      const V = step(rng, 120000, 400000, 5000), p = rng.pick([0.08, 0.1, 0.12, 0.15, 0.2, 0.25]), lossF = rng.pick([0.4, 0.5, 0.6, 0.7]);
      const L = V * lossF;
      const opts = [{ key: 'none', name: 'Take the risk', facts: [['Cost now', '$0'], ['Loss if the storm hits', money(L)]], value: -p * L, work: `${p.toFixed(2)} × ${money(L)} = ${money(p * L)} expected` }];
      const thin = Math.round((p * L * rng.range(0.15, 0.6)) / 100) * 100, thinCut = rng.pick([0.4, 0.5, 0.6]);
      opts.push({ key: 'thin', name: 'Thin to make trees wind-firm', facts: [['Cost now', money(thin)], ['Loss if the storm hits', money(L * (1 - thinCut))]], value: -(thin + p * L * (1 - thinCut)), work: `${money(thin)} + ${p.toFixed(2)} × ${money(L * (1 - thinCut))} = ${money(thin + p * L * (1 - thinCut))}` });
      const early = Math.round((V * rng.range(0.03, 0.12)) / 100) * 100;
      opts.push({ key: 'early', name: 'Harvest early, before the season', facts: [['Value lost by cutting early', money(early)], ['Loss if the storm hits', '$0']], value: -early, work: `${money(early)} for sure` });
      if (round === 0) {
        const fire = Math.round((p * L * rng.range(0.08, 0.45)) / 100) * 100, keep = rng.pick([0.5, 0.6, 0.7]);
        opts.push({ key: 'salvage', name: 'Pre-arrange a salvage crew', facts: [['Retainer now', money(fire)], ['Loss if the storm hits', money(L * keep)]], value: -(fire + p * L * keep), work: `${money(fire)} + ${p.toFixed(2)} × ${money(L * keep)} = ${money(fire + p * L * keep)}` });
      } else {
        const ded = Math.round((L * rng.pick([0.1, 0.2, 0.3])) / 100) * 100, load = rng.pick([-0.3, -0.15, 0.1, 0.25, 0.4]);
        const prem = Math.round((p * (L - ded) * (1 + load)) / 100) * 100;
        opts.push({ key: 'insure', name: 'Buy storm insurance', facts: [['Premium now', money(prem)], ['You pay if the storm hits', money(ded) + ' deductible']], value: -(prem + p * ded), work: `${money(prem)} + ${p.toFixed(2)} × ${money(ded)} = ${money(prem + p * ded)}` });
      }
      return {
        title: ['Hurricane season', 'An insurance offer', 'A worse forecast'][round],
        story: `Stand value ${money(V)}. Chance of a damaging storm this season: ${pct(p, 0)}${round === 2 ? ' (the forecasters raised it)' : ''}.`,
        ask: 'Which choice has the lowest expected cost?', formula: 'Expected cost = sure cost + p × loss you bear', unit: '$', show: (v) => money(-v) + ' expected cost', options: opts,
        lesson: round ? 'Insurance moves risk to someone else. A normal premium includes a loading above the expected loss, so on average it costs more, but it removes the bad year. Only subsidized insurance beats the expected loss.' : 'Expected value puts outcomes that may or may not happen on the same footing as sure costs.'
      };
    }
  };

  /* ---------- Harvest Scheduler: linear programming with an even-flow rule ---------- */
  S['harvest-scheduler'] = {
    intro: 'You plan harvests on two stands over two periods: now, and in 10 years. The mill needs a steady supply, so each period must be cut on a similar area.',
    concept: 'A linear program maximizes an objective subject to constraints. The best plan sits at a corner of the feasible region. A plan that breaks a constraint is not allowed, however valuable.',
    formulas: [['Objective', 'max Σ value per ha × area, discounted'], ['Even flow', 'L ≤ area cut now ≤ U'], ['Each stand', 'cut once: now + later = area']],
    questions: ['Which constraint decided your answer?', 'How would a higher discount rate move the plan?', 'What would a real scheduling model add (more periods, volumes, roads)?'],
    make(rng, round, D) {
      const r = rateFor(rng, D), a = step(rng, 40, 120, 10), b = step(rng, 40, 120, 10), tot = a + b;
      const vA1 = step(rng, 2500, 4500, 50), vA2 = Math.round((vA1 * rng.range(1.0, 1.4)) / 50) * 50;
      const vB1 = step(rng, 900, 2400, 50), vB2 = Math.round((vB1 * rng.range(1.4, 2.6)) / 50) * 50;
      const lo = Math.round((tot * rng.pick([0.35, 0.4, 0.45])) / 10) * 10, hi = Math.round((tot * rng.pick([0.55, 0.6, 0.65])) / 10) * 10;
      const f10 = disc(r, 10);
      const val = (x, y) => x * vA1 + y * vB1 + ((a - x) * vA2 + (b - y) * vB2) / f10;
      const ok = (x, y) => x + y >= lo && x + y <= hi;
      const grid = [];
      for (let x = 0; x <= a; x += 10) for (let y = 0; y <= b; y += 10) grid.push({ x, y, v: val(x, y), ok: ok(x, y) });
      const feas = grid.filter((g) => g.ok).sort((p, q) => q.v - p.v), bad = grid.filter((g) => !g.ok).sort((p, q) => q.v - p.v);
      if (!feas.length || !bad.length) return null;
      const chosen = [feas[0], feas[Math.floor(feas.length / 3)], feas[feas.length - 1], bad[0]];
      return {
        title: ['Two stands, two periods', 'New prices', 'A tighter mill contract'][round], rate: r,
        story: `Stand A: ${a} ha, older. Stand B: ${b} ha, younger and growing fast. Each hectare is cut once, now or in 10 years. The mill contract requires ${lo}–${hi} ha cut now.`,
        facts: [['Stand A, $/ha', `now ${money(vA1)} · in 10 yrs ${money(vA2)}`], ['Stand B, $/ha', `now ${money(vB1)} · in 10 yrs ${money(vB2)}`]],
        ask: 'Which harvest plan has the highest present value and meets the contract?', formula: 'PV = now values + later values ÷ (1 + i)¹⁰', unit: '$', show: money,
        options: chosen.map((g, k) => ({
          key: ['best', 'mid', 'low', 'broken'][k], name: `Cut now: A ${g.x} ha, B ${g.y} ha`,
          facts: [['Cut now', (g.x + g.y) + ' ha'], ['Cut in 10 years', `A ${a - g.x} ha, B ${b - g.y} ha`]],
          value: g.ok ? g.v : null,
          work: (g.ok ? '' : `Breaks the contract (${g.x + g.y} ha cut now). `) + `${g.x}×${money(vA1)} + ${g.y}×${money(vB1)} + (${a - g.x}×${money(vA2)} + ${b - g.y}×${money(vB2)}) ÷ ${f10.toFixed(3)} = ${money(g.v)}`
        })),
        lesson: 'Cut now the hectares that gain least by waiting (compare later value ÷ (1+i)¹⁰ with value now), up to the contract limits. The even-flow rule usually binds.'
      };
    }
  };

  /* ---------- Road Builder: fixed costs and yes/no decisions ---------- */
  S['road-builder'] = {
    intro: 'Two remote stands are hard to reach. Without a road, logs must be skidded a long way at a high cost per ton. A road costs a lot once, but saves on every ton.',
    concept: 'A fixed cost is paid once, whatever the volume. Build a road only if the savings on the volume it serves exceed its cost. Shared segments make "build both" cheaper than the sum.',
    formulas: [['Savings', 'volume × extra cost per ton avoided'], ['Net', 'savings − road cost'], ['Both roads', 'shared segment paid once']],
    questions: ['Why do fixed costs make yes/no (integer) decisions necessary?', 'What volume would make the second road worth building?', 'What other benefits of roads are missing (fire access, recreation)?'],
    make(rng, round, D) {
      const e = step(rng, 4, 14, 1), Vn = step(rng, 1500, 7000, 100), Vs = step(rng, 1500, 7000, 100);
      const Fn = Math.round((e * Vn * rng.range(0.65, 1.6)) / 500) * 500, Fs = Math.round((e * Vs * rng.range(0.65, 1.6)) / 500) * 500;
      const shared = Math.round((Math.min(Fn, Fs) * rng.range(0.1, 0.35)) / 500) * 500;
      return {
        title: ['Two spurs to decide', 'New volumes', 'Higher skidding costs'][round],
        story: `Skidding without a road costs ${money(e)} more per ton. The north stand has ${num(Vn)} tons; the south stand ${num(Vs)} tons. The two spurs share a junction, so building both saves ${money(shared)}.`,
        ask: 'Which road plan gives the highest net saving?', formula: 'Net = e × tons served − road cost', unit: '$', show: money,
        options: [
          { key: 'none', name: 'Build no road', facts: [['Road cost', '$0'], ['Tons served', '0']], value: 0, work: 'Net = $0' },
          { key: 'north', name: 'North spur only', facts: [['Road cost', money(Fn)], ['Tons served', num(Vn)]], value: e * Vn - Fn, work: `${money(e)} × ${num(Vn)} − ${money(Fn)} = ${money(e * Vn - Fn)}` },
          { key: 'south', name: 'South spur only', facts: [['Road cost', money(Fs)], ['Tons served', num(Vs)]], value: e * Vs - Fs, work: `${money(e)} × ${num(Vs)} − ${money(Fs)} = ${money(e * Vs - Fs)}` },
          { key: 'both', name: 'Both spurs', facts: [['Road cost', money(Fn + Fs - shared)], ['Tons served', num(Vn + Vs)]], value: e * (Vn + Vs) - (Fn + Fs - shared), work: `${money(e)} × ${num(Vn + Vs)} − ${money(Fn + Fs - shared)} = ${money(e * (Vn + Vs) - (Fn + Fs - shared))}` }
        ],
        lesson: 'With fixed costs, small volumes cannot pay for a road. That is why road planning uses yes/no (integer) variables rather than smooth amounts.'
      };
    }
  };

  /* ---------- Green-Up Puzzle: adjacency ---------- */
  const GRIDS = [{ rows: 2, cols: 3 }, { rows: 2, cols: 3 }, { rows: 3, cols: 3 }];
  S['green-up'] = {
    intro: 'A green-up rule says two stands that share a border cannot be clearcut in the same period. Pick the set of stands to harvest now.',
    concept: 'Adjacency rules turn harvest planning into a puzzle with yes/no choices: maximize value with no two neighbours cut together (an integer program).',
    formulas: [['Objective', 'max Σ value of stands cut'], ['Rule', 'x_i + x_j ≤ 1 for every pair of neighbours']],
    questions: ['Why is the greedy "take the most valuable stand first" not always best?', 'How does the puzzle grow as the map gets bigger?', 'Why do agencies use green-up rules at all?'],
    make(rng, round) {
      const G = GRIDS[round], n = G.rows * G.cols, letters = 'ABCDEFGHI'.slice(0, n).split('');
      const vals = letters.map(() => step(rng, 20, 95, 1) * 1000);
      const nb = (i, j) => { const ri = Math.floor(i / G.cols), ci = i % G.cols, rj = Math.floor(j / G.cols), cj = j % G.cols; return Math.abs(ri - rj) + Math.abs(ci - cj) === 1; };
      const sets = [];
      for (let m = 1; m < 1 << n; m++) {
        const idx = []; for (let i = 0; i < n; i++) if (m & (1 << i)) idx.push(i);
        let ok = true; for (let x = 0; x < idx.length && ok; x++) for (let y = x + 1; y < idx.length; y++) if (nb(idx[x], idx[y])) { ok = false; break; }
        sets.push({ idx, ok, v: idx.reduce((s, i) => s + vals[i], 0) });
      }
      const feas = sets.filter((s) => s.ok).sort((p, q) => q.v - p.v);
      const maximal = feas.filter((s) => !feas.some((t) => t.idx.length > s.idx.length && s.idx.every((i) => t.idx.includes(i))));
      const bad = sets.filter((s) => !s.ok && s.idx.length === 2).sort((p, q) => q.v - p.v);
      const greedy = [];
      letters.map((_, i) => i).sort((p, q) => vals[q] - vals[p]).forEach((i) => { if (!greedy.some((j) => nb(i, j))) greedy.push(i); });
      const gset = maximal.find((s) => s.idx.length === greedy.length && greedy.every((i) => s.idx.includes(i)));
      const pool = [maximal[0]];
      if (gset && gset !== maximal[0]) pool.push(gset);
      maximal.slice(1).forEach((s) => { if (pool.length < 3 && !pool.includes(s)) pool.push(s); });
      pool.push(bad[0]);
      if (pool.length < 4) return null;
      const name = (s) => 'Cut ' + s.idx.map((i) => letters[i]).join(' + ');
      return {
        title: ['The six-stand forest', 'New values', 'A bigger map'][round],
        story: `Stands are laid out on a ${G.rows} × ${G.cols} grid. Stands that touch along a side are neighbours.`,
        map: { rows: G.rows, cols: G.cols, letters, vals },
        ask: 'Which harvest set has the highest value without cutting two neighbours?', formula: 'Max total value; no two neighbours', unit: '$', show: money,
        options: pool.map((s, k) => ({ key: s === maximal[0] ? 'best' : s.ok ? 'alt' + k : 'broken', name: name(s), facts: [['Stands', s.idx.length]], value: s.ok ? s.v : null, work: (s.ok ? '' : 'Two neighbours cut together: not allowed. ') + s.idx.map((i) => money(vals[i])).join(' + ') + ' = ' + money(s.v) })),
        lesson: 'Taking the most valuable stand first can block two good neighbours. Checking combinations, as an integer program does, finds the true best set.'
      };
    }
  };

  /* ---------- Habitat Keeper: goal programming ---------- */
  S['habitat-keeper'] = {
    intro: 'A state forest must earn timber revenue but also keep enough habitat for a declining songbird. Missing the habitat goal carries a penalty.',
    concept: 'Goal programming sets targets and penalizes shortfalls: score = revenue − weight × shortfall below the goal. Going above the goal earns nothing extra.',
    formulas: [['Shortfall', 'max(0, goal − habitat)'], ['Score', 'revenue − w × shortfall']],
    questions: ['Who should choose the penalty weight, and how?', 'Why does surplus habitat earn nothing in this model?', 'How did the answer change when the weight changed?'],
    make(rng, round) {
      const goal = step(rng, 55, 80, 5), w = step(rng, 200, 1500, 50);
      const goal2 = step(rng, 50, 80, 5), w2 = step(rng, 200, 1200, 50);
      const plans = pickN(rng, ['Heavy harvest', 'Shelterwood', 'Patch cuts', 'Selection harvest', 'Group selection', 'Light thinning', 'Reserve and thin'], 4).map((name, k) => {
        const hab = step(rng, 35, 95, 1), rev = Math.round((60000 + (95 - hab) * rng.range(500, 1600) + rng.range(-8000, 8000)) / 500) * 500, water = step(rng, 40, 95, 1);
        return { key: 'p' + k, name, hab, rev, water };
      });
      const score = (p) => p.rev - w * Math.max(0, goal - p.hab) - (round === 2 ? w2 * Math.max(0, goal2 - p.water) : 0);
      return {
        title: ['Revenue and songbirds', 'New plans', 'A second goal: clean water'][round],
        story: `Habitat goal: ${goal} points. Each point short costs ${money(w)}.` + (round === 2 ? ` Water-quality goal: ${goal2} points; each point short costs ${money(w2)}.` : ''),
        ask: 'Which plan has the highest goal-programming score?', formula: round === 2 ? 'Revenue − w₁ × habitat shortfall − w₂ × water shortfall' : 'Revenue − w × habitat shortfall', unit: '$', show: money,
        options: plans.map((p) => ({
          key: p.key, name: p.name, facts: [['Timber revenue', money(p.rev)], ['Habitat', p.hab + ' points']].concat(round === 2 ? [['Water quality', p.water + ' points']] : []),
          value: score(p), work: `${money(p.rev)} − ${money(w)} × ${Math.max(0, goal - p.hab)}` + (round === 2 ? ` − ${money(w2)} × ${Math.max(0, goal2 - p.water)}` : '') + ` = ${money(score(p))}`
        })),
        lesson: 'The weights state how much one goal is worth in terms of another. Change the weights and the best plan changes. That choice is a value judgement, not a calculation.'
      };
    }
  };

  /* ---------- Carbon Credits: additionality and buffers ---------- */
  S['carbon-credits'] = {
    intro: 'A carbon registry pays for forest carbon stored beyond what would have happened anyway (the baseline). Part of every credit goes into a buffer pool against fire and pests.',
    concept: 'Credits = (project carbon − baseline carbon) × (1 − buffer). Net value = credits × price − project cost. Carbon stored anyway is not additional and earns nothing.',
    formulas: [['Additional', 'project − baseline'], ['Credits', 'additional × (1 − buffer)'], ['Net value', 'credits × price − cost']],
    questions: ['Why is additionality so hard to prove in practice?', 'What is the buffer pool for?', 'Who loses if non-additional credits are sold?'],
    make(rng, round) {
      const price = step(rng, 8, 35, 1), buffer = rng.pick([0.1, 0.15, 0.2]);
      const projs = pickN(rng, ['Extend the rotation', 'Defer harvest 20 years', 'Reforest old pasture', 'Improved forest management', 'Conservation easement', 'Riparian buffer planting'], 4).map((name, k) => {
        const base = step(rng, 100, 900, 10), add = step(rng, 20, 400, 5);
        const cost = Math.round((add * (1 - buffer) * price * rng.range(0.55, 1.15)) / 100) * 100;
        return { key: 'p' + k, name, base, proj: base + add, cost };
      });
      const v = (p) => (p.proj - p.base) * (1 - buffer) * price - p.cost;
      return {
        title: ['Four projects', 'A new price', 'Bigger buffers'][round],
        story: `Credit price: ${money(price)} per tonne CO₂e. Buffer deduction: ${pct(buffer, 0)}. Tonnes are per acre over the project.`,
        ask: 'Which project has the highest net carbon value per acre?', formula: '(project − baseline) × (1 − buffer) × price − cost', unit: '$', show: money,
        options: projs.map((p) => ({ key: p.key, name: p.name, facts: [['Baseline carbon', num(p.base) + ' t'], ['Project carbon', num(p.proj) + ' t'], ['Project cost', money(p.cost)]], value: v(p), work: `(${num(p.proj)} − ${num(p.base)}) × ${(1 - buffer).toFixed(2)} × ${money(price)} − ${money(p.cost)} = ${money(v(p))}` })),
        lesson: 'The project with the most carbon is not the best one. Only the carbon above the baseline counts, and part of it is held back as insurance.'
      };
    }
  };

  /* ---------- Who Owns the Forest?: owner objectives ---------- */
  const OWNERS = [
    { name: 'a timberland investment fund', w: [1, 0.05, 0.05] },
    { name: 'a family who hunts and hikes there', w: [0.4, 1, 0.6] },
    { name: 'a conservation land trust', w: [0.15, 0.5, 1] }
  ];
  S['who-owns'] = {
    intro: 'The same forest, three different owners. Each owner values timber income, recreation and wildlife differently.',
    concept: 'Owners maximize their own utility, not just income: U = w₁ × income + w₂ × recreation + w₃ × wildlife. Different weights lead to different "best" plans for the same land.',
    formulas: [['Utility', 'w₁·income + w₂·recreation + w₃·wildlife']],
    questions: ['Why do family forest owners often harvest less than economists predict?', 'How would you find an owner’s weights in real life?', 'Which policy tools reach each kind of owner?'],
    make(rng, round) {
      const o = OWNERS[round], jit = (x) => Math.round(x * rng.range(0.8, 1.2) * 100) / 100;
      const w = o.w.map(jit);
      const plans = pickN(rng, ['Clearcut and replant', 'Commercial thinning', 'Selection harvest', 'Wildlife openings', 'Trails and no harvest', 'Shelterwood'], 4).map((name, k) => ({
        key: 'p' + k, name, inc: step(rng, 0, 120, 5), rec: step(rng, 10, 100, 5), wild: step(rng, 10, 100, 5)
      }));
      const u = (p) => w[0] * p.inc + w[1] * p.rec + w[2] * p.wild;
      return {
        title: ['The investor', 'The family', 'The land trust'][round],
        story: `The forest now belongs to ${o.name}. Their weights: income ${w[0]} per $1,000 · recreation ${w[1]} per point · wildlife ${w[2]} per point.`,
        ask: 'Which plan gives this owner the highest utility?', formula: 'U = w₁·income + w₂·recreation + w₃·wildlife', unit: 'utility', show: (v) => num(v, 1),
        options: plans.map((p) => ({ key: p.key, name: p.name, facts: [['Timber income', money(p.inc * 1000) + '/yr'], ['Recreation', p.rec + ' pts'], ['Wildlife', p.wild + ' pts']], value: u(p), work: `${w[0]}×${p.inc} + ${w[1]}×${p.rec} + ${w[2]}×${p.wild} = ${num(u(p), 1)}` })),
        lesson: 'There is no single best plan for a forest, only a best plan for an owner. Knowing what owners value explains what they do.'
      };
    }
  };

  /* ---------- Mill Town: economic impact multipliers ---------- */
  S['mill-town'] = {
    intro: 'A small town hopes a new forest-products plant will bring jobs. The county compares four proposals using input-output multipliers.',
    concept: 'Total impact = direct impact × multiplier. Multipliers count the indirect (suppliers) and induced (household spending) effects. Spending that leaks outside the region adds no local impact.',
    formulas: [['Total output', 'direct × output multiplier'], ['Total jobs', 'direct jobs × job multiplier'], ['Local direct', 'direct × local share']],
    questions: ['Why is total output not the same as a net benefit to society?', 'Why do bigger, more diverse regions have bigger multipliers?', 'What does the local share capture?'],
    make(rng, round) {
      const types = pickN(rng, ['Sawmill', 'Pellet plant', 'Mass-timber panel plant', 'Paper mill upgrade', 'Biochar facility', 'Furniture plant'], 4).map((name, k) => ({
        key: 'p' + k, name, D: step(rng, 8, 60, 1), m: Math.round(rng.range(1.3, 2.4) * 100) / 100, jobs: step(rng, 2, 9, 1) / 2, jm: Math.round(rng.range(1.4, 2.8) * 100) / 100, local: rng.pick([0.5, 0.6, 0.7, 0.8, 0.9])
      }));
      const f = [(p) => p.D * p.m, (p) => p.D * p.jobs * p.jm, (p) => p.D * p.local * p.m][round];
      return {
        title: ['Biggest boost to output', 'Most jobs', 'Count only local spending'][round],
        story: ['Output impact is what the county measures first.', 'The town council cares most about jobs.', 'Part of each plant’s spending goes to equipment and wood bought outside the county. Only the local share multiplies here.'][round],
        ask: ['Which project has the largest total output impact?', 'Which project creates the most total jobs?', 'Which project has the largest local output impact?'][round],
        formula: ['direct ($M) × output multiplier', 'direct ($M) × jobs per $M × job multiplier', 'direct ($M) × local share × output multiplier'][round],
        unit: round === 1 ? 'jobs' : '$M', show: (v) => (round === 1 ? num(v, 1) + ' jobs' : '$' + num(v, 2) + 'M'),
        options: types.map((p) => ({
          key: p.key, name: p.name,
          facts: [['Direct output', '$' + p.D + 'M/yr'], round === 1 ? ['Direct jobs per $M', p.jobs] : ['Output multiplier', p.m.toFixed(2)], round === 1 ? ['Job multiplier', p.jm.toFixed(2)] : round === 2 ? ['Local share', pct(p.local, 0)] : null].filter(Boolean),
          value: f(p), work: [`${p.D} × ${p.m.toFixed(2)}`, `${p.D} × ${p.jobs} × ${p.jm.toFixed(2)}`, `${p.D} × ${p.local} × ${p.m.toFixed(2)}`][round] + ' = ' + (round === 1 ? num(f(p), 1) + ' jobs' : '$' + num(f(p), 2) + 'M')
        })),
        lesson: ['A large multiplier on a small project can lose to a modest multiplier on a big one.', 'Jobs and output can rank projects differently: capital-heavy plants make a lot of output with few workers.', 'Leakage matters: money spent outside the region does not circulate locally.'][round]
      };
    }
  };

  /* ---------- The Forest Auction: first-price sealed bids ---------- */
  S['forest-auction'] = {
    intro: 'A timber tract is sold by sealed first-price auction: the highest bid wins and pays its bid. Bid too high and you win but earn little; bid too low and you rarely win.',
    concept: 'Expected profit = P(win) × (your value − your bid). If rival bids are spread evenly up to M and there are n − 1 rivals, P(win) = (bid ÷ M)ⁿ⁻¹. Optimal bids shade below value; more rivals means less shading.',
    formulas: [['Expected profit', 'P(win) × (value − bid)'], ['P(win)', '(bid ÷ M)ⁿ⁻¹'], ['Bid shading', 'more rivals → bid closer to value']],
    questions: ['Why do you never bid your full value in a first-price auction?', 'How did the number of rivals change your bid?', 'What is the "winner’s curse"?'],
    make(rng, round, D) {
      const n = [2, 3, 5][round] + (rng() < 0.5 ? 0 : 1), V = step(rng, 60000, 200000, 1000), M = Math.round((V * rng.range(1.0, 1.25)) / 1000) * 1000;
      const ideal = ((n - 1) / n) * V;
      const fr = pickN(rng, [0.35, 0.45, 0.55, 0.65, 0.75, 0.85, 0.95], 3).map((f) => Math.round((V * f) / 1000) * 1000);
      const bids = [Math.round(ideal / 1000) * 1000].concat(fr.filter((x) => Math.abs(x - ideal) > 2500)).slice(0, 4);
      while (bids.length < 4) bids.push(Math.round((V * rng.range(0.3, 0.98)) / 1000) * 1000);
      const pw = (b) => Math.pow(Math.min(1, b / M), n - 1);
      return {
        title: ['Two or three bidders', 'A crowded sale', 'A hot market'][round],
        story: `You value the timber at ${money(V)}. There are ${n - 1} rival bidder${n > 2 ? 's' : ''}; each rival bid is equally likely to be anywhere from $0 to ${money(M)}.`,
        ask: 'Which bid has the highest expected profit?', formula: 'P(win) = (bid ÷ M)ⁿ⁻¹; expected profit = P(win) × (value − bid)', unit: '$', show: money,
        options: bids.map((b, k) => ({ key: k ? 'b' + k : 'best', name: 'Bid ' + money(b), facts: D === 1 ? [['Chance to win', pct(pw(b), 1)], ['Profit if you win', money(V - b)]] : [['Profit if you win', money(V - b)]], value: pw(b) * (V - b), work: `(${money(b)} ÷ ${money(M)})^${n - 1} × ${money(V - b)} = ${pct(pw(b), 1)} × ${money(V - b)} = ${money(pw(b) * (V - b))}` })),
        lesson: 'Bid shading balances the chance of winning against the profit when you win. With more rivals, the chance of winning falls fast, so you must bid closer to your value.'
      };
    }
  };

  /* ---------- Forest vs. Farm: land use and land expectation value ---------- */
  S['forest-vs-farm'] = {
    intro: 'A landowner is weighing whether to keep land in forest or convert it to another use. Compare uses by the value of the land in perpetuity.',
    concept: 'Forest land: LEV = [R − C(1 + i)ᵀ] ÷ [(1 + i)ᵀ − 1] for rotations forever. Farm or lease: annual net ÷ i, minus conversion cost. Choose the use with the highest present value.',
    formulas: [['Forest LEV', '[R − C(1+i)ᵀ] ÷ [(1+i)ᵀ − 1]'], ['Farm', 'annual net ÷ i − conversion'], ['Sale', 'price now']],
    questions: ['How does the discount rate tilt the choice between forest and farm?', 'Why are forest rotations so sensitive to interest rates?', 'What values are not in these numbers (soil, water, habitat)?'],
    make(rng, round, D) {
      const r = rateFor(rng, D), T = rng.int(25, 45), C = step(rng, 250, 600, 10);
      const R = Math.round((C * disc(r, T) * rng.range(1.6, 3.2)) / 50) * 50;
      const lev = (R - C * disc(r, T)) / (disc(r, T) - 1);
      const farm = Math.round((lev * r * rng.range(0.9, 1.6)) / 1) * 1, conv = Math.round((lev * rng.range(0.15, 0.7)) / 10) * 10;
      const lease = Math.round((lev * rng.range(0.7, 1.35) * (1 - 1 / disc(r, 25))) / annuity(r, 25)), sale = Math.round((lev * rng.range(0.7, 1.15)) / 10) * 10;
      const leaseV = lease * annuity(r, 25) + lev / disc(r, 25);
      const hunt = Math.round(lev * r * rng.range(0.05, 0.3)), upkeep = Math.round((lev * rng.range(0.05, 0.45)) / 10) * 10;
      return {
        title: ['Keep, convert or sell?', 'A solar lease offer', 'Rates change'][round], rate: r,
        story: `Pine rotation: plant for ${money(C)}/acre, harvest ${money(R)}/acre every ${T} years. Discount rate ${pct(r, 1)}.`,
        ask: 'Which land use has the highest present value per acre?', formula: 'Compare LEV, farm value, lease value and sale price', unit: '$', show: money,
        options: [
          { key: 'forest', name: 'Keep it in forest', facts: [['Rotations', 'forever']], value: lev, work: `[${money(R)} − ${money(C)} × ${disc(r, T).toFixed(2)}] ÷ (${disc(r, T).toFixed(2)} − 1) = ${money(lev)}` },
          { key: 'farm', name: 'Convert to pasture', facts: [['Net rent per year', money(farm)], ['Clearing cost now', money(conv)]], value: farm / r - conv, work: `${money(farm)} ÷ ${r.toFixed(3)} − ${money(conv)} = ${money(farm / r - conv)}` },
          round === 1
            ? { key: 'solar', name: 'Solar lease, 25 years', facts: [['Rent per year', money(lease)], ['After 25 years', 'back to forest']], value: leaseV, work: `${money(lease)} × ${annuity(r, 25).toFixed(2)} + ${money(lev)} ÷ ${disc(r, 25).toFixed(2)} = ${money(leaseV)}` }
            : { key: 'hunt', name: 'Forest plus hunting lease', facts: [['Lease income per year', money(hunt)], ['Upkeep and liability, PV', money(upkeep)]], value: lev + hunt / r - upkeep, work: `${money(lev)} + ${money(hunt)} ÷ ${r.toFixed(3)} − ${money(upkeep)} = ${money(lev + hunt / r - upkeep)}` },
          { key: 'sell', name: 'Sell to a developer', facts: [['Price now', money(sale)]], value: sale, work: `PV = ${money(sale)}` }
        ],
        lesson: 'Land goes to the use with the highest value. Forestry pays late, so it competes best when discount rates are low and conversion costs are high.'
      };
    }
  };

  /* ---------- The Changing Climate: adaptation under uncertainty ---------- */
  S['changing-climate'] = {
    intro: 'Your forest may face a hotter, drier future. You must replant now, without knowing which climate will arrive by harvest.',
    concept: 'Expected value across scenarios: EV = Σ pₛ × valueₛ − cost. A robust choice does acceptably in every scenario; the expected-value choice does best on average.',
    formulas: [['Expected value', 'Σ probability × value'], ['Net', 'EV − extra cost']],
    questions: ['Which option was most robust (best worst case)?', 'How sensitive was your choice to the drought probability?', 'Why might a landowner diversify even if it lowers expected value?'],
    make(rng, round) {
      const p = [rng.pick([0.2, 0.3, 0.4]), rng.pick([0.4, 0.5, 0.6]), rng.pick([0.6, 0.7, 0.8])][round];
      const base = step(rng, 2000, 4000, 50);
      const mk = (key, name, normalF, dryF, cost) => {
        const n = Math.round((base * normalF) / 10) * 10, d = Math.round((base * dryF) / 10) * 10;
        return { key, name, facts: [['Value if normal', money(n)], ['Value if drought', money(d)], ['Extra cost now', money(cost)]], value: (1 - p) * n + p * d - cost, work: `${(1 - p).toFixed(1)} × ${money(n)} + ${p.toFixed(1)} × ${money(d)} − ${money(cost)} = ${money((1 - p) * n + p * d - cost)}` };
      };
      return {
        title: ['A small chance of drought', 'Even odds', 'Drought is likely'][round],
        story: `Values are present values per acre at harvest. Chance the drier climate arrives: ${pct(p, 0)}.`,
        ask: 'Which planting choice has the highest expected net value?', formula: 'EV = (1 − p) × normal + p × drought − cost', unit: '$', show: money,
        options: [
          mk('current', 'Replant the current species', rng.range(1, 1.1), rng.range(0.3, 0.5), 0),
          mk('tolerant', 'Plant a drought-tolerant species', rng.range(0.7, 0.85), rng.range(0.75, 0.95), step(rng, 50, 250, 10)),
          mk('mix', 'Plant a mix of both', rng.range(0.82, 0.95), rng.range(0.55, 0.75), step(rng, 30, 150, 10)),
          mk('migrate', 'Assisted migration (southern seed source)', rng.range(0.85, 1.0), rng.range(0.6, 0.85), step(rng, 100, 400, 10))
        ],
        lesson: 'When the chance of a bad scenario rises, options that do well in that scenario gain. Adaptation is paying something now to make the bad outcome less bad.'
      };
    }
  };

  /* ---------- Across the Border: trade, exchange rates and tariffs ---------- */
  S['across-border'] = {
    intro: 'You manage a log yard near the border. You can sell at home or export, but foreign prices come in another currency, and tariffs and freight cut into them.',
    concept: 'Net price at home = foreign price × exchange rate × (1 − tariff) − freight. Sell where the net price is highest. A stronger home currency makes exports less attractive.',
    formulas: [['Net export price', 'P_f × e × (1 − tariff) − freight'], ['Exchange rate', 'e = US$ per unit of foreign currency']],
    questions: ['Who pays a tariff: the exporter or the importer? Does it depend on the market?', 'How did the currency change move your answer?', 'What risks does exporting add?'],
    make(rng, round) {
      const vol = step(rng, 500, 3000, 100);
      const home = step(rng, 60, 110, 1), homeF = step(rng, 3, 12, 1);
      const shock = round === 2 ? rng.pick([0.85, 0.9, 1.1, 1.15]) : 1;
      const mk = (key, name, cur, pf, e, tar, fr) => {
        const dp = e < 0.1 ? 5 : 3, ee = Math.round(e * shock * Math.pow(10, dp)) / Math.pow(10, dp), net = pf * ee * (1 - tar) - fr;
        return { key, name, facts: [['Price', pf + ' ' + cur + '/m³'], ['Exchange rate', '$' + ee.toFixed(dp) + ' per ' + cur], ['Tariff', pct(tar, 0)], ['Freight', money(fr) + '/m³']], value: net * vol, work: `(${pf} × ${ee.toFixed(dp)} × ${(1 - tar).toFixed(2)} − ${fr}) × ${num(vol)} m³ = ${money(net * vol)}` };
      };
      return {
        title: ['Where to sell?', 'New prices abroad', 'The currency moves'][round],
        story: `You have ${num(vol)} m³ of logs.` + (round === 2 ? ` The US dollar has ${shock < 1 ? 'strengthened' : 'weakened'}: every foreign currency now buys ${pct(Math.abs(1 - shock), 0)} ${shock < 1 ? 'fewer' : 'more'} dollars.` : ''),
        ask: 'Which market gives the highest net revenue?', formula: '(price × exchange rate × (1 − tariff) − freight) × volume', unit: '$', show: money,
        options: [
          { key: 'home', name: 'Local mill', facts: [['Price', money(home) + '/m³'], ['Freight', money(homeF) + '/m³']], value: (home - homeF) * vol, work: `(${home} − ${homeF}) × ${num(vol)} = ${money((home - homeF) * vol)}` },
          mk('canada', 'Mill in Canada', 'CAD', step(rng, 85, 160, 1), rng.range(0.68, 0.78), rng.pick([0, 0.05, 0.1]), step(rng, 6, 18, 1)),
          mk('japan', 'Buyer in Japan', 'JPY', step(rng, 11000, 21000, 100), rng.range(0.0062, 0.0072), rng.pick([0, 0.03, 0.06]), step(rng, 25, 45, 1)),
          mk('europe', 'Buyer in Germany', 'EUR', step(rng, 60, 115, 1), rng.range(1.03, 1.15), rng.pick([0, 0.04, 0.08]), step(rng, 20, 40, 1))
        ],
        lesson: 'Exports pay off only after converting the currency and subtracting tariffs and freight. Exchange rates can flip the best market overnight.'
      };
    }
  };

  /* ---------- Timber Supply Chain: delivered cost ---------- */
  S['timber-supply-chain'] = {
    intro: 'You buy wood for a sawmill. Four tracts are for sale. The cheapest stumpage is not always the cheapest wood once logging and hauling are added.',
    concept: 'Delivered cost per ton = stumpage + logging + haul rate × distance. Buy from the source with the lowest delivered cost. Distance often decides.',
    formulas: [['Delivered cost', 'stumpage + logging + rate × miles'], ['Total', 'delivered cost × tons needed']],
    questions: ['Why do mills have a "wood basket" of limited radius?', 'How would a rise in diesel prices change your choice?', 'What else matters besides cost (quality, reliability, certification)?'],
    make(rng, round) {
      const rate = Math.round(rng.range(0.11, 0.22) * (round === 2 ? 1.5 : 1) * 1000) / 1000, need = step(rng, 2000, 8000, 500);
      const tracts = pickN(rng, ['Birch Hill', 'Mill Brook', 'Long Pond', 'Cedar Swamp', 'Ridge Road', 'Otter Creek', 'Fox Run'], 4).map((name, k) => ({ key: 't' + k, name, s: step(rng, 8, 30, 1), l: step(rng, 12, 22, 1), d: step(rng, 10, 120, 5) }));
      const cost = (t) => t.s + t.l + rate * t.d;
      return {
        title: ['Fill the log yard', 'New tracts for sale', 'Diesel prices jump'][round],
        story: `You need ${num(need)} tons. Hauling costs ${money2(rate)} per ton per mile.` + (round === 2 ? ' Fuel prices just rose 50%.' : ''),
        ask: 'Which tract gives the lowest total delivered cost?', formula: '(stumpage + logging + rate × miles) × tons', unit: '$', show: (v) => money(-v) + ' total cost',
        options: tracts.map((t) => ({ key: t.key, name: t.name, facts: [['Stumpage', money(t.s) + '/ton'], ['Logging', money(t.l) + '/ton'], ['Distance', t.d + ' miles']], value: -cost(t) * need, work: `(${t.s} + ${t.l} + ${rate.toFixed(3)} × ${t.d}) × ${num(need)} = ${money(cost(t) * need)}` })),
        lesson: 'Delivered cost, not stumpage price, decides where a mill buys. When fuel costs rise, nearby wood wins.'
      };
    }
  };

  /* ================================================================================================
   * Engine: build rounds, check them, shuffle, score
   * ================================================================================================ */
  const GAP = 0.04;   // the best option must beat the runner-up by at least 4% of the value range

  function goodRound(q) {
    if (!q || !q.options || q.options.length < 2) return false;
    const vals = q.options.map((o) => o.value).filter((v) => v !== null && isFinite(v));
    if (vals.length < 2) return false;
    const sorted = vals.slice().sort((a, b) => b - a);
    const range = sorted[0] - sorted[sorted.length - 1];
    return range > 1e-9 && sorted[0] - sorted[1] >= GAP * range && new Set(q.options.map((o) => o.name)).size === q.options.length;
  }

  CC.decisionRounds = function (parsed) {
    const id = (parsed.module && parsed.module.id) || parsed.id, spec = S[id];
    if (!spec) return [];
    const D = parsed.difficulty || 2, code = String(parsed.code || '').toUpperCase();
    return [0, 1, 2].map((round) => {
      const rng = CC.makeRng(code + '|' + id + '|r' + round + '|v3');
      let q = null;
      for (let tries = 0; tries < 200 && !goodRound(q); tries++) q = spec.make(rng, round, D);
      if (!goodRound(q)) throw new Error('Could not build a fair round for ' + id);
      q.options = pickN(rng, q.options, q.options.length);
      const vals = q.options.map((o) => o.value).filter((v) => v !== null);
      q.best = Math.max(...vals);
      q.worst = Math.min(...vals);
      q.theory = q.lesson;
      q.prompt = q.ask;
      q.options.forEach((o) => { o.label = o.name + (o.facts && o.facts.length ? ' (' + o.facts.map((f) => f[0] + ': ' + f[1]).join('; ') + ')' : ''); });
      return q;
    });
  };

  /** 100 for the best option, 0 for the worst or a rule-breaking option, partial credit in between. */
  CC.decisionScore = function (q, o) {
    if (o.value === null) return 0;
    if (q.best - q.worst <= 0) return 100;
    return Math.max(0, Math.min(100, Math.round((100 * (o.value - q.worst)) / (q.best - q.worst))));
  };
  CC.decisionIsBest = (q, o) => o.value !== null && Math.abs(o.value - q.best) < 1e-9;

  CC.decisionCSV = function (parsed, withKey) {
    const rounds = CC.decisionRounds(parsed), m = parsed.module;
    const rows = [[m.name + ' - Excel bridge', withKey ? 'ANSWER KEY' : 'Student workbook: compute the objective for each option'], ['Class code', parsed.code], []];
    rounds.forEach((q, i) => {
      rows.push(['Round ' + (i + 1) + ': ' + q.title]);
      rows.push(['Situation', q.story]);
      if (q.rate) rows.push(['Discount rate', q.rate]);
      (q.facts || []).forEach((f) => rows.push(f));
      rows.push(['Question', q.ask], ['Formula', q.formula]);
      rows.push(['Option'].concat(q.options[0].facts.map((f) => f[0])).concat(['Objective', withKey ? 'Working' : '', withKey ? 'Best?' : '']));
      q.options.forEach((o) => rows.push([o.name].concat(o.facts.map((f) => f[1])).concat([withKey ? (o.value === null ? 'not allowed' : +o.value.toFixed(4)) : '', withKey ? o.work : '', withKey && CC.decisionIsBest(q, o) ? 'BEST' : ''])));
      rows.push([]);
    });
    return rows;
  };

  CC.decisionSpecs = S;

  /* ================================================================================================
   * The game screen
   * ================================================================================================ */
  function safeCalc(text) {
    const src = String(text).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '').replace(/\$/g, '').replace(/\s+/g, '');
    if (!src || /[^0-9.+\-*/^()%e]/i.test(src)) return null;
    let i = 0;
    const peek = () => src[i];
    function number() {
      const m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?%?/i.exec(src.slice(i));
      if (!m) throw new Error('bad');
      i += m[0].length;
      const v = parseFloat(m[0]);
      return m[0].endsWith('%') ? v / 100 : v;
    }
    function atom() {
      if (peek() === '(') { i++; const v = expr(); if (peek() !== ')') throw new Error('bad'); i++; return v; }
      if (peek() === '-') { i++; return -atom(); }
      if (peek() === '+') { i++; return atom(); }
      return number();
    }
    function power() { const b = atom(); if (peek() === '^') { i++; return Math.pow(b, power()); } return b; }
    function term() { let v = power(); while (peek() === '*' || peek() === '/') { const op = src[i++]; const w = power(); v = op === '*' ? v * w : v / w; } return v; }
    function expr() { let v = term(); while (peek() === '+' || peek() === '-') { const op = src[i++]; const w = term(); v = op === '+' ? v + w : v - w; } return v; }
    try { const v = expr(); return i === src.length && isFinite(v) ? v : null; } catch (e) { return null; }
  }
  CC.safeCalc = safeCalc;

  function start(root, ctx, id) {
    const h = CC.h, spec = S[id], mod = CC.moduleById(id), D = ctx.difficulty;
    const rounds = CC.decisionRounds({ code: ctx.code, difficulty: D, module: mod });
    const results = [];
    let n = 0, pick = null;

    function modal(content, wide) {
      const box = h('div', { class: 'modal' + (wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true' }, content);
      const back = h('div', { class: 'modal-backdrop' }, box);
      document.body.appendChild(back); requestAnimationFrame(() => back.classList.add('show'));
      const first = box.querySelector('button'); if (first) setTimeout(() => first.focus(), 50);
      return { close() { back.classList.remove('show'); setTimeout(() => back.remove(), 250); }, box };
    }

    function pills() {
      return h('div', { class: 'round-pills' }, rounds.map((q, i) => h('div', { class: 'pill' + (i === n && !results[i] ? ' active' : '') + (results[i] ? ' done' : '') },
        h('span', { class: 'pill-num' }, results[i] ? CC.icon('check', 14) : String(i + 1)), h('span', null, q.title), results[i] ? h('span', { class: 'pill-score' }, results[i].score) : null)));
    }

    function calculator() {
      const input = h('input', { class: 'calc-in', placeholder: 'e.g. 5000 / 1.05^8 − 2400', 'aria-label': 'Calculator', autocomplete: 'off' });
      const outp = h('div', { class: 'calc-out', 'aria-live': 'polite' }, '');
      input.addEventListener('input', () => { const v = safeCalc(input.value); outp.textContent = v === null ? (input.value ? '…' : '') : '= ' + (Math.abs(v) >= 1000 ? fmt.num(v, 2) : +v.toFixed(6)); });
      return h('div', { class: 'calc' }, h('label', { class: 'v-label' }, 'Scratch calculator'), input, outp, h('div', { class: 'muted small' }, 'Use + − × ÷ ^ and brackets. 5% works too.'));
    }

    function mapView(map) {
      return h('div', { class: 'stand-map', style: { gridTemplateColumns: `repeat(${map.cols}, 1fr)` } },
        map.letters.map((L, i) => h('div', { class: 'stand-cell' }, h('b', null, L), h('span', null, money(map.vals[i])))));
    }

    function render() {
      root.innerHTML = '';
      const q = rounds[n];
      pick = null;
      const lock = h('button', { class: 'btn-harvest', disabled: true }, CC.icon('check', 22), h('span', null, 'Lock in my choice'));
      const grid = h('div', { class: 'option-grid', role: 'radiogroup', 'aria-label': 'Options' });
      q.options.forEach((o, k) => {
        const card = h('button', { class: 'option-card', type: 'button', role: 'radio', 'aria-checked': 'false' },
          h('div', { class: 'option-letter' }, 'ABCD'[k] || k + 1),
          h('div', { class: 'option-name' }, o.name),
          o.facts && o.facts.length ? h('dl', { class: 'option-facts' }, o.facts.flatMap((f) => [h('dt', null, f[0]), h('dd', null, f[1])])) : null);
        card.addEventListener('click', () => {
          pick = o; CC.sfx('click'); lock.disabled = false;
          [...grid.children].forEach((c) => { c.classList.toggle('on', c === card); c.setAttribute('aria-checked', c === card ? 'true' : 'false'); });
        });
        grid.appendChild(card);
      });
      const hint = D === 1 ? h('div', { class: 'lesson' }, CC.icon('bulb', 20), h('p', null, h('b', null, 'Formula: '), q.formula))
        : D === 2 ? h('details', { class: 'hint' }, h('summary', null, 'Show the formula'), h('p', null, q.formula)) : null;
      lock.addEventListener('click', () => { if (pick) finish(pick); });
      root.appendChild(h('div', { class: 'game-shell' },
        h('div', { class: 'game-header' },
          h('div', { class: 'game-title' },
            h('div', { class: 'eyebrow' }, mod.area + ' · ' + mod.topic),
            h('h1', null, mod.name),
            h('div', { class: 'chips' }, h('span', { class: 'chip' }, 'Team ' + ctx.team), q.rate ? h('span', { class: 'chip' }, 'Discount rate ' + pct(q.rate, 1)) : null, h('span', { class: 'chip subtle' }, 'Class code ' + ctx.code))),
          pills()),
        h('section', { class: 'card mission' },
          h('div', { class: 'mission-head' }, h('div', { class: 'mission-icon' }, CC.icon(mod.icon, 30)),
            h('div', null, h('div', { class: 'eyebrow' }, 'Round ' + (n + 1) + ' of 3'), h('h2', null, q.title))),
          h('p', { class: 'lead' }, q.story),
          q.facts ? h('dl', { class: 'option-facts wide' }, q.facts.flatMap((f) => [h('dt', null, f[0]), h('dd', null, f[1])])) : null,
          q.map ? mapView(q.map) : null,
          h('p', { class: 'ask' }, q.ask), hint),
        grid,
        h('div', { class: 'submit-row split' }, calculator(), lock)));
    }

    function finish(o) {
      const q = rounds[n], score = CC.decisionScore(q, o), best = q.options.find((x) => CC.decisionIsBest(q, x));
      results[n] = { pick: o.name, score, best: best.name };
      CC.sfx(score >= 85 ? 'win' : o.value === null ? 'warn' : 'coin');
      const last = n === rounds.length - 1;
      const table = h('table', { class: 'result-table' },
        h('tr', null, h('th', null, 'Option'), h('th', null, 'Result'), h('th', null, 'Working')),
        q.options.slice().sort((x, y) => (y.value === null ? -Infinity : y.value) - (x.value === null ? -Infinity : x.value)).map((x) => h('tr', { class: (CC.decisionIsBest(q, x) ? 'best ' : '') + (x === o ? 'you' : '') },
          h('td', null, x.name, x === o ? h('span', { class: 'tag' }, 'You') : null, CC.decisionIsBest(q, x) ? h('span', { class: 'tag gold' }, 'Best') : null),
          h('td', null, x.value === null ? 'Not allowed' : q.show(x.value)), h('td', { class: 'work' }, x.work))));
      const m = modal(h('div', { class: 'round-result' },
        h('div', { class: 'eyebrow' }, 'Round ' + (n + 1) + ' · ' + q.title),
        h('div', { class: 'result-top' },
          h('div', { class: 'score-ring', style: { '--c': '#2f6b4f', '--p': score } }, h('div', { class: 'score-num' }, score), h('div', { class: 'score-of' }, 'of 100')),
          h('div', null, CC.starRow(CC.stars(score), 30),
            h('h2', null, CC.decisionIsBest(q, o) ? 'Best choice. Well reasoned.' : o.value === null ? 'That option breaks a rule.' : 'Close the gap: the best was ' + best.name + '.'),
            h('p', { class: 'muted' }, 'You chose ' + o.name + '.'))),
        h('h3', null, 'Every option, worked out'), table,
        h('div', { class: 'lesson' }, CC.icon('bulb', 20), h('p', null, q.lesson)),
        h('div', { class: 'modal-actions' }, h('button', { class: 'btn primary', onclick: () => { m.close(); if (last) debrief(); else { n++; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); } } }, last ? 'See the debrief ' : 'Next round ', CC.icon('arrow', 18)))), true);
      if (score >= 95) CC.leafBurst(m.box);
    }

    function debrief() {
      const scores = results.map((r) => r.score), total = scores.reduce((a, b) => a + b, 0);
      const code = CC.resultCode(ctx.code, ctx.team, scores);
      const hist = CC.store.get('history', []);
      hist.unshift({ module: id, code: ctx.code, team: ctx.team, scores, total, result: code, when: new Date().toISOString() });
      CC.store.set('history', hist.slice(0, 30));
      root.innerHTML = '';
      root.appendChild(h('div', { class: 'debrief' },
        h('div', { class: 'debrief-hero' },
          h('div', null, h('div', { class: 'eyebrow' }, 'Debrief · ' + mod.name), h('h1', null, mod.topic), h('p', { class: 'lead' }, spec.concept)),
          h('div', { class: 'total' }, h('div', { class: 'v-label' }, 'Total score'), h('div', { class: 'total-num' }, total, h('span', null, '/300')),
            CC.starRow(Math.round(scores.reduce((a, s) => a + CC.stars(s), 0) / 3), 26),
            h('div', { class: 'result-code' }, h('div', { class: 'v-label' }, 'Result code for your lecturer'), h('div', { class: 'code' }, code), h('div', { class: 'muted small' }, 'Team ' + ctx.team + ' · ' + ctx.code + ' · scores ' + scores.join(' / '))))),
        h('section', { class: 'card' }, h('h2', null, 'Your rounds'),
          h('table', { class: 'result-table' }, h('tr', null, h('th', null, 'Round'), h('th', null, 'Your choice'), h('th', null, 'Best choice'), h('th', null, 'Score')),
            results.map((r, i) => h('tr', null, h('td', null, rounds[i].title), h('td', null, r.pick), h('td', null, r.best), h('td', null, h('b', null, r.score)))))),
        h('section', { class: 'card' }, h('h2', null, 'The key formulas'), h('div', { class: 'formulas' }, spec.formulas.map((f) => h('div', null, h('b', null, f[0]), h('code', null, f[1]))))),
        h('section', { class: 'card' }, h('h2', null, 'Talk about it'), h('ol', { class: 'discuss' }, spec.questions.map((x) => h('li', null, x)))),
        h('div', { class: 'debrief-actions' },
          h('button', { class: 'btn ghost', onclick: () => location.reload() }, CC.icon('redo', 18), ' Play again'),
          h('button', { class: 'btn ghost', onclick: () => CC.downloadCSV(id + '_' + ctx.code + '_workbook.csv', CC.decisionCSV({ code: ctx.code, difficulty: D, module: mod }, false)) }, CC.icon('download', 18), ' Excel bridge: workbook'),
          h('a', { class: 'btn primary', href: 'index.html' }, CC.icon('home', 18), ' All modules'))));
      CC.sfx('win'); CC.leafBurst(); window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    const intro = modal(h('div', { class: 'round-intro' },
      h('div', { class: 'eyebrow' }, mod.area + ' · 3 rounds · about ' + mod.minutes + ' min'),
      h('h2', null, mod.name), h('p', { class: 'lead' }, spec.intro),
      h('ul', { class: 'howto' },
        h('li', null, 'Read the situation and compare the four options.'),
        h('li', null, 'Use the scratch calculator. ', D === 1 ? 'The formula is shown.' : D === 2 ? 'The formula is one click away.' : 'Expert level: no formula hints.'),
        h('li', null, 'The best option scores 100. Others earn partial credit; breaking a rule scores 0.')),
      h('div', { class: 'modal-actions' }, h('button', { class: 'btn primary', onclick: () => intro.close() }, 'Start ', CC.icon('arrow', 18)))));
    render();
    return { destroy() {} };
  }

  Object.keys(S).forEach((id) => { CC.games[id] = { start: (root, ctx) => start(root, ctx, id) }; });
})();
