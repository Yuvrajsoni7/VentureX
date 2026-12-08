const E = require('./engine.js');
const C = E.CONFIG;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FAIL', m); } };

// ---- unit checks ----
let s = E.newGame({ seed: 7, founder: 'A', company: 'B' });
ok(s.cash === 1000000 && s.employees === 2 && s.awareness === 0.15 && s.marketSize === 3000, 'start state');
let r = E.preview(s, { price: 500, hires: 0, marketing: 0 });
ok(r.capacity === Math.floor(2 * 200 * (0.7 + 0.3 * 0.8)), 'capacity formula ' + r.capacity);
ok(r.revenue === r.unitsSold * 500, 'revenue = units x price');
ok(Math.abs(r.profit - (r.revenue - r.expenses)) < 1e-6, 'profit identity');
ok(Math.abs(r.cash - (s.cash + r.profit)) < 1e-6, 'cash identity');
const hi = E.preview(s, { price: 300, hires: 0, marketing: 50000 }), lo = E.preview(s, { price: 900, hires: 0, marketing: 50000 });
ok(hi.demand > lo.demand, 'lower price -> more demand');
ok(E.preview(s, { price: 500, hires: 3, marketing: 0 }).salaries === 5 * 30000, 'payroll after hiring');
ok(E.preview(s, { price: 500, hires: -1, marketing: 0 }).employees === 1, 'layoff');
ok(E.preview(s, { price: 500, hires: -9, marketing: 0 }).employees >= 1, 'cannot go below 1 employee');
let threw = false; try { E.submitMonth(s, { price: 50, hires: 0, marketing: 0 }); } catch (e) { threw = true; } ok(threw, 'rejects invalid price');
threw = false; try { E.submitMonth(s, { price: 500, hires: -5, marketing: 0 }); } catch (e) { threw = true; } ok(threw, 'rejects negative team');
const m1 = E.submitMonth(s, { price: 500, hires: 0, marketing: 50000 });
threw = false; if (m1.state.phase === 'event') { try { E.submitMonth(m1.state, { price: 500, hires: 0, marketing: 0 }); } catch (e) { threw = true; } ok(threw, 'blocks double submit during event'); }
ok(s.history.length === 0, 'input state is not mutated');
ok(m1.state.history.length === 1, 'history recorded');
// determinism
const a = E.submitMonth(E.newGame({ seed: 3 }), { price: 450, hires: 1, marketing: 60000 }).state;
const b = E.submitMonth(E.newGame({ seed: 3 }), { price: 450, hires: 1, marketing: 60000 }).state;
ok(JSON.stringify(a) === JSON.stringify(b), 'deterministic');

// ---- strategies ----
const prefs = {
  passive: { viral: 'ride', priceWar: 'hold', supplier: 'accept', poached: 'letgo', investor: 'decline', tax: 'pay', festival: 'normal', reviews: 'ignore', bulk: 'decline', market: 'wait', acquihire: 'decline', surpriseBulk: 'decline', qualityComplaint: 'apologize', breakdown: 'repair' },
  smart: { viral: 'ride', priceWar: 'blitz', supplier: 'switch', poached: 'counter', investor: 'decline', tax: 'pay', festival: 'push', reviews: 'refund', bulk: 'decline', market: 'expand', acquihire: 'decline', surpriseBulk: 'accept', qualityComplaint: 'recall', breakdown: 'repair' },
  funded: { viral: 'double', priceWar: 'blitz', supplier: 'switch', poached: 'counter', investor: 'big', tax: 'pay', festival: 'push', reviews: 'refund', bulk: 'decline', market: 'expand', acquihire: 'decline', surpriseBulk: 'accept', qualityComplaint: 'recall', breakdown: 'repair' },
  sell: { viral: 'ride', priceWar: 'hold', supplier: 'accept', poached: 'counter', investor: 'decline', tax: 'pay', festival: 'normal', reviews: 'refund', bulk: 'decline', market: 'wait', acquihire: 'sign', surpriseBulk: 'decline', qualityComplaint: 'apologize', breakdown: 'patch' }
};
function neededHires(s, price, mkt, slack) {
  const d0 = E.preview(s, { price, hires: 0, marketing: mkt });
  const prod = 0.7 + 0.3 * s.morale / 100;
  const need = Math.ceil(d0.demand * slack / (200 * prod));
  return need - s.employees;
}
const strat = {
  passive: s => ({ price: 500, hires: 0, marketing: 0 }),
  reckless: s => ({ price: 500, hires: 5, marketing: 400000 }),
  overload: s => ({ price: 380, hires: 0, marketing: 250000 }),
  burnout: s => ({ price: 200, hires: 0, marketing: 0 }),
  grow: (mkt, price) => s => ({ price, hires: neededHires(s, price, mkt, 1.12), marketing: mkt }),
};
function play(seed, st, pref) {
  let s = E.newGame({ seed, founder: 'T', company: 'TestCo' });
  let guard = 0;
  while (s.phase !== 'ended' && guard++ < 60) {
    if (s.phase === 'decide') {
      const d = E.sanitize(s, st(s));
      s = E.submitMonth(s, d).state;
    } else {
      const ev = E.describeEvent(s);
      const choice = pref[ev.id];
      ok(ev.choices.some(c => c.id === choice), 'choice exists ' + ev.id);
      s = E.resolveEvent(s, choice);
    }
  }
  return s;
}
const plans = {
  passive: [strat.passive, prefs.passive], reckless: [strat.reckless, prefs.passive], overload: [strat.overload, prefs.passive], burnout: [strat.burnout, prefs.passive],
  boot55: [strat.grow(60000, 500), prefs.smart], boot_hi: [strat.grow(90000, 520), prefs.smart], boot_lo: [strat.grow(40000, 480), prefs.smart],
  funded: [strat.grow(150000, 500), prefs.funded], funded2: [strat.grow(200000, 480), prefs.funded],
  sell: [strat.grow(60000, 500), prefs.sell]
};
const table = {};
for (const [name, [st, pf]] of Object.entries(plans)) {
  const tally = {}; let cashSum = 0;
  for (let seed = 1; seed <= 40; seed++) { const s = play(seed, st, pf); tally[s.ending] = (tally[s.ending] || 0) + 1; cashSum += s.cash; ok(s.employees >= 1, 'employees >= 1'); ok(s.history.length <= 12, 'history <= 12'); }
  table[name] = tally;
  console.log(name.padEnd(10), JSON.stringify(tally), 'avg cash', Math.round(cashSum / 40 / 1000) + 'K');
}
const reached = new Set(); Object.values(table).forEach(t => Object.keys(t).forEach(k => reached.add(k)));
['bankrupt', 'bootstrapped', 'funded', 'zombie', 'acquihire', 'burnout'].forEach(k => ok(reached.has(k), 'ending reachable: ' + k));

// post-mortem for every ending
const seen = {};
for (const [name, [st, pf]] of Object.entries(plans)) for (let seed = 1; seed <= 40; seed++) { const s = play(seed, st, pf); if (!seen[s.ending]) { seen[s.ending] = s; } }
for (const [k, s] of Object.entries(seen)) {
  const pm = E.postMortem(s);
  ok(pm && pm.narrative && pm.reasons.length && pm.mistake && pm.effective, 'postmortem ' + k);
  ok(!/NaN|undefined|Infinity/.test(JSON.stringify(pm)), 'no NaN in postmortem ' + k);
}
console.log(fails ? fails + ' FAILED' : 'ALL OK');
if (seen.bankrupt) console.log('\n', JSON.stringify(E.postMortem(seen.bankrupt), null, 1).slice(0, 1800));
