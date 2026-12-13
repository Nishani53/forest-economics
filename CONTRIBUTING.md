# Contributing a module

Lecturers and students are welcome to add modules. A module is one self-contained mission that fits a lab period.

## What a good module has

1. **One concept** from a forest economics or management course.
2. **Three rounds** that build on each other (a new goal, a bigger budget, a new rule).
3. **An exact best answer** computed in the browser, so the game can score each decision.
4. **A debrief**: the player's choice next to the best one, the rule that finds it, a chart, and discussion questions.
5. **Original content**: fictional places and people, generated numbers, your own wording.
6. **An Excel bridge**: a blank CSV workbook for students and a key with formulas.

## Steps

1. Add your module to `CC.MODULES` in `js/core.js`, with a three-letter `code`, and set `status: 'ready'`.
2. Create `js/modules/your-module.js`:

```js
(function () {
  const CC = window.CC; CC.games = CC.games || {};
  CC.games['your-module'] = {
    start(root, ctx) {
      // ctx = { code, region, difficulty (1-3), seed, team }
      // Build your world from CC.makeRng(ctx.seed), draw the UI into root,
      // score with CC.stars(), and finish with CC.resultCode(ctx.code, ctx.team, scores).
    }
  };
})();
```

3. Add `<script src="js/modules/your-module.js"></script>` to `play.html` and `lecturer.html`.
4. Add an answer-key function and a lab plan in `js/lecturer.js`.
5. Test with several class codes and all three levels, on a laptop and a phone.

## Style

- Plain JavaScript, no build step, no external libraries.
- Use the shared helpers in `js/ui.js` (`CC.h`, `CC.icon`, `CC.lineChart`, `CC.toast`, `CC.sfx`).
- Short, plain sentences in the game text. Every number shows its unit.
