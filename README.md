# VENTUREX

**A pixel-art startup founder simulator.** Build a company over twelve months, make difficult calls with limited cash, and see how your story ends.

VENTUREX is a browser game about the messy, human side of building a business. Choose a founder and a starting difficulty, then balance price, hiring, marketing, team health, and cash as unexpected events reshape the plan.

## Run locally

1. Clone or download this repository.
2. Open `index.html` in a modern browser.

For a local web server, run `python -m http.server 4173` from the project directory and visit `http://localhost:4173`.

There is no build step, package installation, or backend service. The game saves progress in the browser's local storage.

## What you can do

- Play a twelve-month business story with branching events and six possible endings.
- Pick a founder and choose between three difficulty settings.
- Set prices, grow the team, and plan marketing each month.
- Respond to business events, borrow once from the bank, and invest in an accountant or online store.
- Raise individual employee salaries, improve team performance, and move into larger offices.
- Review forecasts, monthly analytics, a decision journal, and a final post-mortem report.
- Explore animated pixel-art scenes, character moments, and a soundtrack of synthesized sound effects.

## Project structure

| File | Purpose |
| --- | --- |
| `index.html` | Game screens, layout, styles, and responsive presentation |
| `app.js` | Browser interface, interactions, charts, persistence, and sound |
| `engine.js` | Deterministic simulation rules, events, endings, and forecasts |
| `endings.js` | Animated pixel-style canvas scenes for the six endings |
| `engine.test.js` | Simulation and strategy checks |

The simulation engine is kept separate from the browser interface so its business rules can be reasoned about independently.

## Checks

The engine checks use Node.js and have no third-party dependencies:

```sh
node engine.test.js
```

JavaScript syntax can also be checked with:

```sh
node --check app.js
node --check engine.js
node --check endings.js
```

## Deploy to Vercel

Import this repository into Vercel as a static site. Use the repository root (`.`) as the root directory, select **Other** as the framework preset, and leave the build command and output directory empty. Vercel can serve `index.html` and the JavaScript files directly; no build configuration is needed.

## Browser notes

VENTUREX works in current desktop and mobile browsers. Google Fonts are loaded from Google Fonts when a network connection is available; system fonts are used as fallbacks. Game progress and sound preference are stored locally in the browser and do not sync between devices.
