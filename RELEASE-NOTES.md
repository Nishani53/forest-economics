# Canopy & Capital 2.0

## New
- 18 decision missions, each with three rounds, a story, four options, a scratch calculator, a step-by-step worked answer for every option, partial-credit scoring, a debrief with formulas and discussion questions, and an Excel bridge workbook.
- Lecturer answer keys for every mission: each option's result, score and working, in the order students see them, plus student and answer-key workbooks.
- Economics lab: investment calculator (NPV, IRR, benefit-cost ratio, payback, break-even, sensitivity, Monte Carlo risk) and rotation explorer (MAI, PAI, NPV, LEV) with charts and CSV export.
- Estate simulator: three 100-ha stands for 60 years with price swings, storms, thinning and harvests.
- Guided demo, instructor manual (printable), About & cite page with CITATION.cff, and a feedback page linked to GitHub issue forms.
- Browser tests (Playwright) play all 20 modules on every push.
- Teaching resources: formulas for every module, lesson plan, rubric, data links and reading.

## Fairness and accuracy
- Every round has exactly one best option, and the best option changes with the class code. Options are shuffled.
- `node tests/check.js` checks 24,300 rounds on every push (GitHub Actions).

## Limits
All numbers are synthetic and realistic in range, not market data. Result codes are simple checksums, not secure grades. Missions compare four options; they do not solve full optimization models.

## Deployment
Copy everything in this folder into the repository root (including the hidden `.github` folder) and commit to the GitHub Pages branch. Pages settings and the custom domain do not change.
