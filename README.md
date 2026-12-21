# Canopy & Capital

**A free browser game for forest economics and management classes.**
Designed by [Naresh Khanal](https://nareshkhanal.com.np/) · Play it at **https://nareshkhanal.com.np/forest-economics/**
Student teams run a forest, make the calls and see how close they came to the best possible answer, and why.

- Runs entirely in the browser. No server, no accounts, no installs.
- One lab period per module. Each module has three rounds, scoring, and a debrief that explains the theory.
- Class codes give every team in a section the same forest, so results are comparable and answers cannot be copied between sections.
- Lecturer tools: class codes, answer keys, result-code checking, a projector scoreboard and Excel bridge workbooks.

## Modules

Two full simulations (45–60 minutes each) and 18 decision missions (10–15 minutes each, three rounds).

| Module | Topic | Type |
| --- | --- | --- |
| **When to Cut?** | Optimal rotation: MAI/PAI (MSY), NPV of one rotation, LEV (Faustmann) | Full simulation |
| **Woodlot Budget** | The equi-marginal rule, benefit per dollar | Full simulation |
| Holiday Tree Farm | NPV, capital rationing, IRR | Mission |
| Timber Sale | Comparing bids, residual appraisal | Mission |
| Timber Market | Equilibrium, supply shifts, revenue and elasticity | Mission |
| The Big Win | Annuities, perpetuities, growing perpetuities | Mission |
| Invest or Not? | Stand improvement, willingness to pay | Mission |
| Storm Season | Risk, expected value, insurance | Mission |
| Harvest Scheduler | Linear programming with an even-flow rule | Mission |
| Road Builder | Fixed costs and yes/no decisions | Mission |
| Green-Up Puzzle | Adjacency (integer programming) | Mission |
| Habitat Keeper | Goal programming | Mission |
| Carbon Credits | Additionality and buffer pools | Mission |
| Who Owns the Forest? | Owner objectives and utility | Mission |
| Mill Town | Output and job multipliers, leakage | Mission |
| The Forest Auction | First-price sealed bids, bid shading | Mission |
| Forest vs. Farm | Land expectation value and land use | Mission |
| The Changing Climate | Adaptation under uncertainty | Mission |
| Across the Border | Exchange rates, tariffs, freight | Mission |
| Timber Supply Chain | Delivered cost | Mission |

**How the missions stay fair.** Every number comes from the class code, so a new code gives new numbers and usually a different best answer. Options are shuffled. Each round is rebuilt until it has exactly one best option. Scores give 100 for the best option, 0 for the worst or a rule-breaking option, and partial credit in between. After each round, every option is worked out step by step.

**Other pages.** `lab.html`: investment calculator (NPV, IRR, BCR, payback, sensitivity, Monte Carlo risk) and rotation explorer (MAI, PAI, NPV, LEV with charts). `simulator.html`: a 60-year, three-stand estate game with prices, storms, thinning and harvests. `resources.html`: formulas for every module, lesson plan, rubric and data links.

## Put it online with GitHub Pages (about 5 minutes)

1. Create a new **public** repository on GitHub, for example `canopy-and-capital`.
2. Click **Add file → Upload files**. Drag in **everything inside this folder** (not the folder itself), so `index.html` sits at the top of the repository. Click **Commit changes**.
3. Go to **Settings → Pages**. Under *Build and deployment*, choose **Deploy from a branch**, branch **main**, folder **/ (root)**, and click **Save**.
4. After a minute the site is live at `https://YOUR-USERNAME.github.io/canopy-and-capital/`.
5. Optional: link to it from your own website, or use your own domain (Settings → Pages → Custom domain).

To try it on your own computer first, just double-click `index.html`. Everything works offline except the web fonts.

## Running a lab

1. Open **Lecturer tools** (`lecturer.html`) and create a class code: choose the module, region and level.
2. Share the code or the student link. Teams enter a team name and play.
3. At the end, each team reads out its team name, scores and result code from the debrief screen. Add them to the scoreboard: the page checks every result code and ranks the room. Click **Show on projector** for the big screen.
4. Download the **Excel bridge** workbooks (student version and answer key) for homework. They are CSV files that open in Excel, Google Sheets or LibreOffice; the key contains live formulas.

Levels: **Practice** (hints, can step back), **Standard** (choose the right signal yourself), **Expert** (raw numbers only).

## How it works

- `js/core.js`: seeded random numbers, class codes, region presets and the forest economics model.
- `js/ui.js`: shared interface pieces: icons, charts, sounds, toasts.
- `js/scene.js`: the animated forest stand.
- `js/modules/*.js`: the two full simulations, and `decision-lab.js` with all 18 missions.
- `js/lab-engine.js`, `js/lab.js`, `js/simulator.js`: the Economics lab and the estate simulator.
- `tests/check.js`: run `node tests/check.js`. It plays 24,300 rounds and fails if any round has two best answers, broken text, or the same winning option for almost every class code.
- `index.html`, `play.html`, `lecturer.html`: the three pages.

Plain HTML, CSS and JavaScript with no build step and no dependencies, so anyone can read and edit it.

### The forest model (When to Cut?)

Volume follows a Chapman-Richards curve, V(t) = A(1 − e^(−kt))^c. Stumpage price rises with age as the product mix moves from pulpwood to sawtimber. Planting cost is set as a share of the stand's best present value, so every forest is profitable. Best ages are found by checking every year:

- MAI(t) = V(t)/t, the forester's age is the maximum MAI
- NPV(t) = R(t)/(1+i)^t − C, one rotation
- LEV(t) = [R(t) − C(1+i)^t] / [(1+i)^t − 1], rotations forever

Region presets (Northeast, Lake States, Southeast, Pacific Northwest, generic) set realistic ranges. The class code's seed varies every parameter within those ranges.

### Woodlot Budget

Each project's benefit shrinks with every extra block. The exact best split is found with a grouped knapsack (dynamic programming), so it is correct even when block prices differ.

## Adding a module

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: add an entry to `CC.MODULES` in `js/core.js`, write `js/modules/your-module.js` that registers `CC.games['your-module'] = { start(root, ctx) { … } }`, and add the script tag to `play.html`.

## Original content

All stories, places, characters, numbers and wording are created for this project. Standard concepts and formulas (discounting, Faustmann LEV, the equi-marginal rule, linear programming) are common knowledge and are explained in our own words. Prices and growth are illustrative and realistic in range; they are not market data.

## License

Code: MIT License (see [LICENSE](LICENSE)). You are free to use, adapt and share it in your teaching.
