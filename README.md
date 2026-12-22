<div align="center">

# VENTUREX

### Build. Strategize. Survive. Scale.

**A pixel-art startup simulator where every month—and every decision—shapes the company you build.**

[Play VENTUREX](https://venturex-project.vercel.app/) · [View the source](https://github.com/Yuvrajsoni7/VentureX)

</div>

---

## About

VENTUREX puts you in the founder’s seat for a high-stakes, twelve-month startup journey. Balance cash, pricing, marketing, and team capacity while unexpected events test your plans. Grow carefully, take a calculated risk, or push too hard: the business responds to the choices you make, and the year ends with one of six possible outcomes.

Designed as an approachable business simulation, VENTUREX turns startup trade-offs into a story you can play, explore, and learn from.

## The founder’s year

1. **Choose your founder and difficulty.** Start with a different level of cash and monthly costs.
2. **Plan each month.** Set your price, adjust your team, and choose a marketing budget.
3. **Respond to what happens.** Events bring opportunities and setbacks, with choices that can have lasting effects.
4. **Build the company.** Manage loans, salaries, office upgrades, an accountant, and an online storefront.
5. **Review the outcome.** Follow your forecasts and monthly analytics, read your journal, then see your ending and post-mortem report.

## Features

- A complete, replayable twelve-month business simulation.
- Three difficulty modes and selectable founders.
- Monthly decisions for pricing, hiring, and marketing.
- Story events, rival pressure, and choices with business consequences.
- Cash-flow management, a one-time emergency loan, and optional finance support.
- Individual employee salary adjustments and expandable offices.
- An optional online storefront with domain choices.
- Live forecasts, business analytics, a decision journal, and an end-of-year report.
- Six animated, pixel-inspired endings with distinct scenes and outcomes.
- Browser-based progress and sound settings saved locally.
- Optional Google sign-in with progress synced to a private Supabase save row.

## How it is built

VENTUREX is a static browser game made with HTML, CSS, and vanilla JavaScript. It has no application framework, package installation, or build step. Supabase provides Google sign-in and per-user cloud saves; local browser saves remain available when a player is signed out.

| File | Responsibility |
| --- | --- |
| `index.html` | Game screens, styling, responsive layout, and canvas elements |
| `app.js` | Interface, player input, rendering, charts, audio, and local saves |
| `supabase-client.js` | Supabase browser client, Google sign-in, and per-user cloud saves |
| `engine.js` | Business rules, monthly forecasts, events, state updates, and endings |
| `endings.js` | Canvas animations for the six end states |
| `engine.test.js` | Checks for simulation rules and example strategies |

The interface sends a monthly plan to the simulation engine. The engine calculates the results and updates the game state; the interface then presents the new numbers, story events, and decisions. The ending renderer brings the final outcome to life.

## Run locally

You can open `index.html` directly in a modern browser. To serve it locally instead:

```sh
python -m http.server 4173
```

Then visit [http://localhost:4173](http://localhost:4173). Run the command from the project directory. No dependencies need to be installed.

## Checks

The simulation checks use Node.js and have no third-party dependencies:

```sh
node engine.test.js
```

## Deploy

The live game is hosted at [venturex-project.vercel.app](https://venturex-project.vercel.app/). To deploy your own copy, import this repository into Vercel as a static site. Choose **Other** as the framework preset, use the repository root, and leave the build command and output directory empty.

## Notes

- Game progress and sound preferences are stored in the current browser. They do not sync across devices.
- Cloud saves require the Supabase project, `game_saves` table with row-level security, and Google OAuth provider to be configured. `supabase-client.js` contains the public project URL and publishable key; never add a Supabase secret/service-role key or Google client secret to frontend files.
- Google Fonts load when a network connection is available; system fonts provide fallbacks.
- **License:** This repository does not currently include a license. Please contact the project team before reusing or distributing the code.

---

<div align="center">

**VENTUREX**<br>
Build smart. Take risks. Survive the market.

</div>

