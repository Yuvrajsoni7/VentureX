/* VENTUREX simulation engine. Pure, deterministic, no DOM. */
(function (root) {
'use strict';

// ---------- central configuration (every balancing number lives here) ----------
const C = {
  months: 12,
  start: { cash: 1000000, employees: 2, awareness: 0.15, marketSize: 3000, morale: 80 },
  refPrice: 500, unitCost: 150, salary: 30000, rent: 30000, capPerEmp: 200,
  difficulties: {
    fundedFounder: { label: 'Funded Founder', startCash: 1000000, salary: 30000, note: 'A little runway and a few warm investor intros.' },
    bootstrappedRealist: { label: 'Bootstrapped Realist', startCash: 500000, salary: 40000, note: 'Your savings are real; so are Indian wages.' },
    shoestringHustle: { label: 'Shoestring Hustle', startCash: 250000, salary: 45000, note: 'One wrong bet can end the year before Diwali.' }
  },
  loan: { amount: 300000, payment: 57500, months: 6 },
  offices: [
    { id: 'garage', label: 'Backstreet garage', capacity: 4, rent: 30000, moveCost: 0, note: 'A rattling shutter, two loyal desks and a very good kettle.' },
    { id: 'studio', label: 'Shared studio', capacity: 8, rent: 65000, moveCost: 100000, note: 'Light, storage, and room for the next few hires.' },
    { id: 'loft', label: 'Market loft', capacity: 14, rent: 125000, moveCost: 300000, note: 'A real workshop, meeting table and room to ship.' },
    { id: 'tower', label: 'Ecell House', capacity: 24, rent: 220000, moveCost: 600000, note: 'Your own floor, a proper lab, and a team that fills it.' }
  ],
  accountant: { setup: 150000, monthly: 25000 }, website: { setup: 45000, demandMult: 1.08, domains: ['com','in','co.in','store','shop'] }, salaryRaise: { amount: 5000, morale: 7, efficiency: 0.04, max: 3 },
  conversion: 0.65, elasticity: 1.5,
  awarenessScale: 250000, reachGain: 0.5, awarenessDecay: 0.08,
  womGain: 0.25, womCap: 0.03, minAwareness: 0.02, maxAwareness: 0.95,
  rampFactor: 0.5, hireCost: 10000, severance: 25000, prodBase: 0.7,
  burnoutMorale: 12,
  fundedRevenue: 500000, bootstrapProfit: 50000,
  limits: { priceMin: 200, priceMax: 1000, priceStep: 10, marketingMax: 400000, marketingStep: 5000, maxHire: 5, maxEmployees: 20, minEmployees: 1 },
  season: [1, 1, 0.95, 0.95, 1, 1, 1.15, 1.25, 1.05, 1, 1, 1],
  monthNames: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar']
};

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const clone = o => JSON.parse(JSON.stringify(o));
const sumBy = (arr, f) => arr.reduce((a, x) => a + f(x), 0);

function inr(n) { const r = Math.round(n); return (r < 0 ? '-' : '') + '₹' + Math.abs(r).toLocaleString('en-IN'); }
function inrc(n) {
  const a = Math.abs(n), s = n < 0 ? '-' : '';
  if (a >= 1e7) return s + '₹' + (a / 1e7).toFixed(2).replace(/\.?0+$/, '') + ' Cr';
  if (a >= 1e5) return s + '₹' + (a / 1e5).toFixed(a >= 1e6 ? 1 : 2).replace(/\.?0+$/, '') + ' L';
  if (a >= 1e3) return s + '₹' + Math.round(a / 1e3) + 'K';
  return s + '₹' + Math.round(a);
}
const pct = x => Math.round(x * 100) + '%';

// ---------- seeded random ----------
function rnd(s) {
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

// ---------- events ----------
const lastMkt = s => (s.history.length ? s.history[s.history.length - 1].marketingSpend : 0);
const lastRev = s => (s.history.length ? s.history[s.history.length - 1].revenue : 0);
const acquirePayout = s => Math.max(2000000, Math.round(lastRev(s) * 8 / 100000) * 100000);

const EVENTS = {
  viral: {
    title: 'Your reel went viral', tag: 'good', icon: 'spark', ok: s => lastMkt(s) >= 50000,
    desc: s => `A customer filmed ${s.company} brewing chai in a traffic jam and the clip is everywhere. Orders will surge next month, if your team can keep up.`,
    choices: [
      { id: 'ride', label: 'Ride the wave', desc: 'Free. Awareness +8 pts, demand x1.25 next month.', fx: { awareness: 0.08, demandMult: 1.25 } },
      { id: 'double', label: 'Double down on ads', desc: 'Pay ₹80,000. Awareness +15 pts, demand x1.4 next month, team stretched (morale -3).', fx: { cash: -80000, awareness: 0.15, demandMult: 1.4, morale: -3 } }
    ]
  },
  surpriseBulk: {
    title: 'A retailer wants a rush batch', tag: 'good', icon: 'box', ok: s => s.awareness >= 0.12,
    desc: s => `A neighbourhood chain wants your brewer on its counter. If you accept, the order should lift next month's demand by 30%. The catch: your team still has to make every unit.`,
    choices: [
      { id: 'accept', label: 'Take the rush order', desc: 'Demand x1.30 next month. Any unsold demand can still exceed capacity.', fx: { demandMult: 1.3 } },
      { id: 'decline', label: 'Keep the launch small', desc: 'No change. Protect the team and current customers.', fx: {} }
    ]
  },
  qualityComplaint: {
    title: 'A batch fails the chai test', tag: 'bad', icon: 'thumbdown', ok: s => s.lastUnits >= 80,
    desc: () => 'A customer posts a video of a brewer giving up halfway through their morning chai. The clip is spreading faster than your support replies.',
    choices: [
      { id: 'recall', label: 'Recall and replace the batch', desc: 'Spend ₹55,000. Awareness falls 4 points; the team sees you stand behind the product.', fx: { cash: -55000, awareness: -0.04, morale: 2 } },
      { id: 'apologize', label: 'Own it and fix the process', desc: 'Spend ₹25,000 on support. Awareness falls 8 points; morale stays steady.', fx: { cash: -25000, awareness: -0.08 } }
    ]
  },
  breakdown: {
    title: 'The prototype gives up', tag: 'bad', icon: 'notice', ok: s => s.employees >= 2,
    desc: () => 'The only production press jams in the middle of a run. There is a chai stain on the service invoice, but the technician is not laughing.',
    choices: [
      { id: 'repair', label: 'Repair it tonight', desc: 'Pay ₹25,000 now. Production resumes before the next order.', fx: { cash: -25000 } },
      { id: 'patch', label: 'Patch it with the team', desc: 'Pay ₹10,000 for parts. Morale -4 from another late night.', fx: { cash: -10000, morale: -4 } }
    ]
  },
  priceWar: {
    title: 'A rival starts a price war', tag: 'bad', icon: 'swords', ok: s => s.awareness >= 0.2,
    desc: () => 'A well-funded rival just dropped its brewer to ₹399 and is running ads against you. Shoppers are comparing prices.',
    choices: [
      { id: 'hold', label: 'Hold your price', desc: 'No cost. Demand x0.78 next month.', fx: { demandMult: 0.78 } },
      { id: 'blitz', label: 'Fight with an ad blitz', desc: 'Pay ₹60,000. Demand x0.92 next month, awareness +3 pts.', fx: { cash: -60000, awareness: 0.03, demandMult: 0.92 } }
    ]
  },
  supplier: {
    title: 'Supplier raises prices', tag: 'bad', icon: 'truck', ok: () => true,
    desc: () => 'Your heating-element supplier is hiking rates. Unit cost goes up unless you switch.',
    choices: [
      { id: 'accept', label: 'Accept the hike', desc: 'Unit cost x1.3 for the next 3 months.', fx: { cost: { mult: 1.3, months: 3 } } },
      { id: 'switch', label: 'Switch supplier', desc: 'Pay ₹80,000 setup. Unit cost x1.08 for 3 months.', fx: { cash: -80000, cost: { mult: 1.08, months: 3 } } }
    ]
  },
  poached: {
    title: 'A rival poaches your best engineer', tag: 'bad', icon: 'person', ok: s => s.employees >= 3,
    desc: () => 'Your lead engineer got a call from a bigger company with a bigger salary.',
    choices: [
      { id: 'counter', label: 'Counter-offer', desc: 'Pay a ₹60,000 retention bonus. Morale +3.', fx: { cash: -60000, morale: 3 } },
      { id: 'letgo', label: 'Let them go', desc: 'Lose 1 team member. Morale -4.', fx: { employees: -1, morale: -4 } }
    ]
  },
  investor: {
    title: 'An investor wants to meet', tag: 'good', icon: 'coin', ok: s => !s.funded && s.awareness >= 0.2,
    desc: s => `A seed fund noticed ${s.company}'s traction (${pct(s.awareness)} awareness). They are ready to write a cheque, for a slice of the company.`,
    choices: [
      { id: 'small', label: 'Take ₹15L for 15%', desc: 'Cash +₹15,00,000. Morale +5.', fx: { cash: 1500000, funded: { amount: 1500000, equity: 0.15 }, morale: 5 } },
      { id: 'big', label: 'Take ₹25L for 25%', desc: 'Cash +₹25,00,000. Morale +5.', fx: { cash: 2500000, funded: { amount: 2500000, equity: 0.25 }, morale: 5 } },
      { id: 'decline', label: 'Stay bootstrapped', desc: 'Keep 100% of the company and all the risk.', fx: {} }
    ]
  },
  tax: {
    title: 'GST notice arrives', tag: 'bad', icon: 'notice', ok: () => true,
    desc: () => 'The tax department flagged a filing mismatch. You can pay up or contest it.',
    choices: [
      { id: 'pay', label: 'Pay in full', desc: 'Pay ₹1,20,000 and move on.', fx: { cash: -120000 } },
      { id: 'contest', label: 'Contest it with your CA', desc: s => `Pay ₹45,000 for an appeal${s.accountant ? ' (your CA lowers the risk)' : ' (you do not have a CA yet)'}.`, fx: s => ({ cash: -45000, risk: { p: s.accountant ? 0.18 : 0.4, cash: -150000, text: 'The appeal failed: extra penalty paid.', safe: 'The appeal worked: no penalty.' } }) }
    ]
  },
  festival: {
    title: 'Festival season', tag: 'good', icon: 'lantern', ok: () => true,
    desc: () => 'Diwali is around the corner and everyone is buying gifts. People want a little chai-maker for the family.',
    choices: [
      { id: 'normal', label: 'Business as usual', desc: 'Demand x1.25 next month.', fx: { demandMult: 1.25 } },
      { id: 'push', label: 'Festive gifting push', desc: 'Pay ₹40,000. Demand x1.5 next month, rush hours hurt morale (-3).', fx: { cash: -40000, demandMult: 1.5, morale: -3 } }
    ]
  },
  reviews: {
    title: 'Negative reviews pile up', tag: 'bad', icon: 'thumbdown', ok: s => s.awareness >= 0.2,
    desc: () => 'A batch of units shipped with weak heating coils. One-star reviews are ranking first.',
    choices: [
      { id: 'refund', label: 'Public apology and refunds', desc: 'Pay ₹50,000. Awareness -2 pts.', fx: { cash: -50000, awareness: -0.02 } },
      { id: 'ignore', label: 'Ignore it', desc: 'Awareness -8 pts, morale -2.', fx: { awareness: -0.08, morale: -2 } }
    ]
  },
  bulk: {
    title: 'A big gifting order', tag: 'good', icon: 'box', ok: s => s.awareness >= 0.2 && s.employees >= 3,
    desc: () => 'A retail chain wants 600 pods at ₹350 each for gift hampers next month. They get filled before your regular customers.',
    choices: [
      { id: 'accept', label: 'Accept the order', desc: '600 units at ₹350 next month, awareness +3 pts. Uses capacity first.', fx: { awareness: 0.03, bulk: { units: 600, price: 350 } } },
      { id: 'decline', label: 'Decline politely', desc: 'Keep capacity for full-price customers.', fx: {} }
    ]
  },
  market: {
    title: 'A new market opens up', tag: 'good', icon: 'globe', ok: () => true,
    desc: () => 'Tier-2 cities are suddenly asking for the product. You can enter properly or wait and see.',
    choices: [
      { id: 'expand', label: 'Expand now', desc: 'Pay ₹1,20,000. Market size +900 for good.', fx: { cash: -120000, marketSize: 900 } },
      { id: 'wait', label: 'Wait and watch', desc: 'Free. Market size +300.', fx: { marketSize: 300 } }
    ]
  },
  acquihire: {
    title: 'BigCo wants to buy your team', tag: 'good', icon: 'handshake', ok: s => s.employees >= 3 && !s.acquired,
    desc: s => `BigCo likes your team more than your product. They offer ${inr(acquirePayout(s))} to take over ${s.company}. Signing ends the game.`,
    choices: [
      { id: 'sign', label: 'Sign the deal', desc: 'Founder payout is guaranteed. The simulation ends now.', fx: s => ({ acquire: acquirePayout(s) }) },
      { id: 'decline', label: 'Keep building', desc: 'Turn it down and play on.', fx: {} }
    ]
  }
};

// ---------- limits and validation ----------
function limitsFor(s) {
  const office = C.offices.find(o => o.id === (s.office && s.office.id)) || C.offices[0];
  return { hireMin: -(s.employees - C.limits.minEmployees), hireMax: Math.max(0, Math.min(C.limits.maxHire, office.capacity - s.employees)) };
}
function sanitize(s, d) {
  const L = C.limits, hl = limitsFor(s);
  const price = clamp(Math.round((Number.isFinite(+d.price) && +d.price > 0 ? +d.price : C.refPrice) / L.priceStep) * L.priceStep, L.priceMin, L.priceMax);
  const hires = clamp(Math.round(+d.hires || 0), hl.hireMin, hl.hireMax);
  const marketing = clamp(Math.round((+d.marketing || 0) / L.marketingStep) * L.marketingStep, 0, L.marketingMax);
  return { price, hires, marketing };
}
function validate(s, d) {
  const L = C.limits, hl = limitsFor(s), errors = [];
  if (!d || ![d.price, d.hires, d.marketing].every(v => Number.isFinite(+v))) errors.push('Every decision needs a number.');
  else {
    if (d.price < L.priceMin || d.price > L.priceMax) errors.push(`Price must be between ${inr(L.priceMin)} and ${inr(L.priceMax)}.`);
    if (!Number.isInteger(+d.hires) || d.hires < hl.hireMin || d.hires > hl.hireMax) errors.push(`Hiring must be a whole number from ${hl.hireMin} to ${hl.hireMax}.`);
    if (d.marketing < 0 || d.marketing > L.marketingMax) errors.push(`Marketing must be between ${inr(0)} and ${inr(L.marketingMax)}.`);
  }
  return { ok: errors.length === 0, errors, clean: errors.length ? null : { price: +d.price, hires: +d.hires, marketing: +d.marketing } };
}

// ---------- core monthly calculation (pure) ----------
function simulate(s, d) {
  const hired = Math.max(d.hires, 0), fired = Math.max(-d.hires, 0);
  const employeesBefore = s.employees, employees = s.employees + d.hires, vets = s.employees - fired;
  // 1 awareness
  const reach = 1 - Math.exp(-d.marketing / C.awarenessScale);
  const wom = Math.min(C.womCap, (s.lastUnits / s.marketSize) * C.womGain);
  const awareness = clamp(s.awareness * (1 - C.awarenessDecay) + (1 - s.awareness) * reach * C.reachGain + wom, C.minAwareness, C.maxAwareness);
  // 2 demand
  const seasonal = C.season[s.month - 1];
  const priceFactor = Math.pow(d.price / C.refPrice, -C.elasticity);
  const demand = Math.floor(s.marketSize * awareness * C.conversion * priceFactor * seasonal * s.mods.demandMult * (s.website ? C.website.demandMult : 1));
  // 3 capacity
  const raises = s.employeeRaises || {}, raiseTotal = Array.from({length:employees},(_,i)=>+raises[i]||0).reduce((n,v)=>n+v,0);
  const salary = Number.isFinite(s.salary) ? s.salary : C.salary;
  const raiseFactor = employees ? Math.min(.12, raiseTotal / Math.max(1, employees * salary * 2)) : 0;
  const productivity = Math.min(1, C.prodBase + (1 - C.prodBase) * s.morale / 100 + (s.salaryRaises || 0) * C.salaryRaise.efficiency + raiseFactor);
  const capacity = Math.floor((vets + hired * C.rampFactor) * C.capPerEmp * productivity);
  // 4 units sold (bulk orders are filled first)
  const bulk = s.mods.bulk;
  const bulkUnits = bulk ? Math.min(bulk.units, capacity) : 0;
  const regularSold = Math.min(demand, capacity - bulkUnits);
  const unitsSold = regularSold + bulkUnits;
  const lostSales = Math.max(0, demand - regularSold);
  const onlineUnits = s.website ? Math.floor(regularSold * .38) : 0;
  const onlineRevenue = onlineUnits * d.price;
  // 5 revenue
  const revenue = regularSold * d.price + bulkUnits * (bulk ? bulk.price : 0);
  // 6 expenses
  const costMult = s.mods.cost.reduce((a, c) => a * c.mult, 1);
  const unitCost = C.unitCost * costMult;
  const cogs = unitsSold * unitCost;
  const salaries = Array.from({length:employees},(_,i)=>salary+(+raises[i]||0)).reduce((a,n)=>a+n,0);
  const oneoff = hired * C.hireCost + fired * C.severance;
  const office = C.offices.find(o => o.id === (s.office && s.office.id)) || C.offices[0];
  const rent = office.rent, accountantFee = s.accountant ? C.accountant.monthly : 0;
  const loanPayment = s.loan && s.loan.monthsLeft > 0 ? C.loan.payment : 0;
  const expenses = cogs + salaries + rent + accountantFee + d.marketing + oneoff + loanPayment;
  const profit = revenue - expenses;
  // 7 cash
  const cash = s.cash + profit;
  // morale
  const totalDemand = demand + (bulk ? bulk.units : 0);
  const utilization = totalDemand / capacity;
  let dm = 0;
  if (utilization > 1.15) dm -= Math.min(14, (utilization - 1) * 18);
  else if (utilization >= 1) dm += 1;
  else dm += 3;
  dm -= Math.min(15, fired * 5);
  if (profit < 0 && cash < 300000) dm -= 3;
  const morale = clamp(s.morale + dm, 0, 100);
  return {
    month: s.month, label: C.monthNames[s.month - 1], price: d.price, hires: d.hires, marketing: d.marketing,
    marketingSpend: d.marketing, hired, fired, employeesBefore, employees, awareness, demand, capacity, utilization,
    regularSold, bulkUnits, bulkPrice: bulk ? bulk.price : 0, unitsSold, lostSales, revenue, onlineUnits, onlineRevenue, unitCost, costMult,
    cogs, salaries, rent, accountantFee, oneoff, loanPayment, expenses, profit, cash, morale, moraleDelta: morale - s.morale,
    seasonal, demandMult: s.mods.demandMult
  };
}
function preview(s, d) { return simulate(s, sanitize(s, d)); }
function priceCurve(s, d) {
  const out = [], L = C.limits, base = sanitize(s, d);
  for (let p = L.priceMin; p <= L.priceMax; p += L.priceStep) { const r = simulate(s, { ...base, price: p }); out.push({ price: p, demand: r.demand, revenue: r.revenue, profit: r.profit, sold: r.unitsSold }); }
  return out;
}

// ---------- state ----------
function newGame(opts) {
  opts = opts || {};
  const seed = (opts.seed == null ? Date.now() : opts.seed) | 0;
  const difficulty = C.difficulties[opts.difficulty] ? opts.difficulty : 'fundedFounder';
  const mode = C.difficulties[difficulty];
  return {
    v: 1, seed, rng: seed, founder: (opts.founder || 'Aarav').slice(0, 24), company: (opts.company || 'Ecell').slice(0, 28), avatarId: Math.max(0, Math.min(5, opts.avatarId | 0)),
    difficulty, difficultyLabel: mode.label, startCash: mode.startCash, salary: mode.salary,
    office: { ...C.offices[0] }, website: null, accountant: false, salaryRaises: 0, employeeRaises: {},
    month: 1, phase: 'decide', cash: mode.startCash, employees: C.start.employees, awareness: C.start.awareness,
    marketSize: C.start.marketSize, morale: C.start.morale, lastUnits: 0,
    funded: false, equity: 0, fundingAmount: 0, acquired: null, loan: null,
    mods: { demandMult: 1, cost: [], bulk: null },
    history: [], eventLog: [], seenEvents: [], pendingEvent: null, ending: null
  };
}

function takeEmergencyLoan(state) {
  if (!state || state.phase !== 'decide') throw new Error('You can only apply for a loan before closing the month.');
  if (state.loan) throw new Error('This company has already used its emergency loan.');
  const s=clone(state), terms=C.loan;
  s.cash+=terms.amount;
  s.loan={ principal:terms.amount, payment:terms.payment, monthsTotal:terms.months, monthsLeft:terms.months, paid:0 };
  return s;
}

function relocateOffice(state) {
  if (!state || state.phase !== 'decide') throw new Error('You can only relocate before closing the month.');
  const idx = C.offices.findIndex(o => o.id === (state.office && state.office.id));
  const next = C.offices[idx + 1];
  if (!next) throw new Error('You already have the largest office.');
  if (state.employees > next.capacity) throw new Error(`You need a team of ${next.capacity} or fewer to fit there.`);
  if (state.cash < next.moveCost) throw new Error(`The move needs ${inr(next.moveCost)} in cash.`);
  const s = clone(state); s.cash -= next.moveCost; s.office = { ...next }; return s;
}
function hireAccountant(state) {
  if (!state || state.phase !== 'decide') throw new Error('Hire your CA before closing the month.');
  if (state.accountant) throw new Error('You already have an accountant.');
  if (state.cash < C.accountant.setup) throw new Error(`The setup fee is ${inr(C.accountant.setup)}.`);
  const s=clone(state); s.cash-=C.accountant.setup; s.accountant=true; return s;
}
function launchWebsite(state, name, domain) {
  if (!state || state.phase !== 'decide') throw new Error('Launch the website before closing the month.');
  if (state.website) throw new Error('Your website is already live.');
  const clean=String(name || '').trim().replace(/[^a-z0-9-]/gi,'').slice(0,24);
  if (clean.length < 2) throw new Error('Use at least two letters for your website name.');
  if (!C.website.domains.includes(domain)) throw new Error('Choose one of the available domains.');
  if (state.cash < C.website.setup) throw new Error(`The website build costs ${inr(C.website.setup)}.`);
  const s=clone(state); s.cash-=C.website.setup; s.website={ name:clean.toLowerCase(), domain, launchedMonth:s.month }; s.awareness=clamp(s.awareness+0.03,C.minAwareness,C.maxAwareness); return s;
}
function raiseEmployeeSalary(state, index, amount) {
  if (!state || state.phase !== 'decide') throw new Error('Change salaries before closing the month.');
  index=Math.floor(+index); amount=Math.floor(+amount);
  if (index<0||index>=state.employees) throw new Error('Choose a current teammate.');
  if (!Number.isFinite(amount)||amount<1000||amount>20000||amount%1000) throw new Error('Choose a monthly raise from ₹1,000 to ₹20,000.');
  const s=clone(state), raises={...(s.employeeRaises||{})};
  if ((+raises[index]||0)+amount>30000) throw new Error('A teammate can receive up to ₹30,000 extra per month.');
  raises[index]=(+raises[index]||0)+amount; s.employeeRaises=raises; s.morale=clamp(s.morale+Math.min(7,Math.ceil(amount/3000)),0,100); return s;
}
function raiseSalaries(state) {
  if (!state || state.phase !== 'decide') throw new Error('Set salary changes before closing the month.');
  if ((state.salaryRaises || 0) >= C.salaryRaise.max) throw new Error('You have reached the salary plan limit for this run.');
  const s=clone(state); s.salary=(s.salary || C.salary)+C.salaryRaise.amount; s.salaryRaises=(s.salaryRaises||0)+1; s.morale=clamp(s.morale+C.salaryRaise.morale,0,100); return s;
}

function applyFx(s, fx) {
  const out = [];
  if (fx.cash) { s.cash += fx.cash; out.push((fx.cash > 0 ? '+' : '') + inr(fx.cash) + ' cash'); }
  if (fx.awareness) { s.awareness = clamp(s.awareness + fx.awareness, C.minAwareness, C.maxAwareness); out.push((fx.awareness > 0 ? '+' : '') + Math.round(fx.awareness * 100) + ' pts awareness'); }
  if (fx.morale) { s.morale = clamp(s.morale + fx.morale, 0, 100); out.push((fx.morale > 0 ? '+' : '') + fx.morale + ' morale'); }
  if (fx.employees) { s.employees = Math.max(C.limits.minEmployees, s.employees + fx.employees); out.push((fx.employees > 0 ? '+' : '') + fx.employees + ' team'); }
  if (fx.marketSize) { s.marketSize += fx.marketSize; out.push('+' + fx.marketSize + ' market size'); }
  if (fx.demandMult) { s.mods.demandMult *= fx.demandMult; out.push('demand x' + fx.demandMult + ' next month'); }
  if (fx.cost) { s.mods.cost.push({ mult: fx.cost.mult, months: fx.cost.months }); out.push('unit cost x' + fx.cost.mult + ' for ' + fx.cost.months + ' months'); }
  if (fx.bulk) { s.mods.bulk = { units: fx.bulk.units, price: fx.bulk.price }; out.push(fx.bulk.units + ' bulk units at ' + inr(fx.bulk.price)); }
  if (fx.funded) { s.funded = true; s.equity += fx.funded.equity; s.fundingAmount += fx.funded.amount; out.push(Math.round(fx.funded.equity * 100) + '% equity sold'); }
  if (fx.acquire) { s.acquired = { payout: fx.acquire }; out.push('acquired for ' + inr(fx.acquire)); }
  if (fx.risk) {
    if (rnd(s) < fx.risk.p) { s.cash += fx.risk.cash; out.push(fx.risk.text + ' (' + inr(fx.risk.cash) + ')'); }
    else out.push(fx.risk.safe);
  }
  return out;
}

function describeEvent(s) {
  if (!s.pendingEvent) return null;
  const e = EVENTS[s.pendingEvent];
  return { id: s.pendingEvent, title: e.title, tag: e.tag, icon: e.icon, desc: e.desc(s), choices: e.choices.map(c => ({ id: c.id, label: c.label, desc: typeof c.desc === 'function' ? c.desc(s) : c.desc })) };
}

function pickEvent(s) {
  const m = s.month;
  if (m >= C.months) return null;
  const seen = new Set(s.seenEvents);
  const can = id => !seen.has(id) && EVENTS[id].ok(s);
  const scripted = { 3: 'viral', 5: 'investor', 6: 'festival', 8: 'acquihire', 9: 'acquihire', 10: 'tax' }[m];
  if (scripted && can(scripted)) return scripted;
  if (rnd(s) > 0.6) return null;
  const pool = ['priceWar', 'supplier', 'poached', 'reviews', 'bulk', 'market', 'viral', 'tax', 'surpriseBulk', 'qualityComplaint', 'breakdown'].filter(can);
  if (m >= 6 && m <= 9 && can('investor')) pool.push('investor');
  if (!pool.length) return null;
  return pool[Math.floor(rnd(s) * pool.length)];
}

function classify(s) {
  const h = s.history, last = h[h.length - 1], l3 = h.slice(-3);
  const avg3 = sumBy(l3, x => x.profit) / l3.length;
  if (s.funded && last.revenue >= C.fundedRevenue) return 'funded';
  if (!s.funded && avg3 >= C.bootstrapProfit && last.profit > 0) return 'bootstrapped';
  return 'zombie';
}
function finish(s, key) { s.phase = 'ended'; s.ending = key; s.pendingEvent = null; }

function submitMonth(state, d) {
  if (state.phase !== 'decide') throw new Error('This month is not accepting decisions (phase: ' + state.phase + ').');
  const v = validate(state, d);
  if (!v.ok) throw new Error(v.errors.join(' '));
  const s = clone(state);
  const r = simulate(s, v.clean);
  s.cash = r.cash; s.employees = r.employees; s.awareness = r.awareness; s.morale = r.morale; s.lastUnits = r.unitsSold;
  if (s.loan && s.loan.monthsLeft > 0) { s.loan.paid += r.loanPayment; s.loan.monthsLeft -= 1; }
  s.mods.demandMult = 1; s.mods.bulk = null;
  s.mods.cost = s.mods.cost.map(c => ({ mult: c.mult, months: c.months - 1 })).filter(c => c.months > 0);
  s.history.push(r);
  let end = null;
  if (s.cash < 0) end = 'bankrupt';
  else if (s.morale <= C.burnoutMorale) end = 'burnout';
  else if (s.month === C.months) end = classify(s);
  if (end) finish(s, end);
  else {
    const ev = pickEvent(s);
    if (ev) { s.pendingEvent = ev; s.phase = 'event'; }
    else { s.month += 1; s.phase = 'decide'; }
  }
  return { state: s, report: r };
}

function resolveEvent(state, choiceId) {
  if (state.phase !== 'event' || !state.pendingEvent) throw new Error('There is no event waiting.');
  const s = clone(state), e = EVENTS[s.pendingEvent];
  const ch = e.choices.find(c => c.id === choiceId);
  if (!ch) throw new Error('Unknown choice.');
  const cash0 = s.cash, aw0 = s.awareness;
  const fx = typeof ch.fx === 'function' ? ch.fx(s) : ch.fx;
  const notes = applyFx(s, fx);
  s.eventLog.push({ month: s.month, label: C.monthNames[s.month - 1], id: s.pendingEvent, title: e.title, tag: e.tag, choiceId, choiceLabel: ch.label, cashDelta: s.cash - cash0, awarenessDelta: s.awareness - aw0, note: notes.length ? notes.join(', ') : 'No direct effect.' });
  s.seenEvents.push(s.pendingEvent); s.pendingEvent = null;
  if (s.acquired) finish(s, 'acquihire');
  else if (s.cash < 0) finish(s, 'bankrupt');
  else if (s.morale <= C.burnoutMorale) finish(s, 'burnout');
  else { s.month += 1; s.phase = 'decide'; }
  return s;
}

// ---------- dashboard helpers ----------
function health(s) {
  const last = s.history[s.history.length - 1];
  const burn = last ? Math.max(0, -last.profit) : 0;
  const runway = burn > 0 ? s.cash / burn : 12;
  const runwayScore = clamp(runway / 9, 0, 1), cashScore = clamp(s.cash / (s.startCash || C.start.cash), 0, 1);
  const profitScore = last ? clamp(0.5 + last.profit / 400000, 0, 1) : 0.5;
  return Math.round(100 * (0.2 * runwayScore + 0.15 * cashScore + 0.25 * profitScore + 0.2 * (s.morale / 100) + 0.2 * clamp(s.awareness / 0.6, 0, 1)));
}

function advice(s, d) {
  const r = preview(s, d), tips = [];
  if (r.cash < 0) tips.push({ tone: 'bad', text: '“This plan reaches past the cash you have. Which commitment could wait a month?”' });
  else if (r.cash < 250000) tips.push({ tone: 'warn', text: '“The cushion is narrowing. Leave some room for the supplier call you did not expect.”' });
  if (r.lostSales > 25 && r.lostSales > 0.15 * r.demand) tips.push({ tone: 'warn', text: '“More people are asking than the workshop can serve. What promise can the team keep?”' });
  if (r.utilization > 1.3 && s.morale < 55) tips.push({ tone: 'bad', text: '“The team is carrying a heavy month. Keep an eye on what this pace costs them.”' });
  if (r.capacity > 0 && r.unitsSold < 0.65 * r.capacity && s.employees > 2) tips.push({ tone: 'warn', text: '“There are a few quiet desks today. Let the next hire follow a little more demand.”' });
  if (r.marketing > 0 && r.lostSales > 0.3 * r.demand && r.lostSales > 25) tips.push({ tone: 'warn', text: '“The campaign is opening the door. Check that the team has time to welcome everyone.”' });
  if (s.accountant && r.profit > 0 && !tips.length) tips.push({ tone: 'good', text: '“The books look steadier this month. Decide what you want that breathing room to make possible.”' });
  if (!tips.length) tips.push({ tone: 'info', text: '“A forecast is a conversation with the future. Which part of this plan would you watch most closely?”' });
  return tips.slice(0, 3);
}

// ---------- post-mortem ----------
const ENDINGS = {
  bankrupt: { title: 'Bankrupt', kicker: 'The money ran out', lessons: ['Cash is oxygen. Profit on paper does not pay salaries.', 'Fixed costs (people, rent) arrive every month whether sales do or not.', 'Hire after demand is proven, not before it.'] },
  bootstrapped: { title: 'Bootstrapped Hero', kicker: 'Profitable, free and still 100% yours', lessons: ['Matching hiring to real demand keeps margins healthy.', 'Awareness compounds, so steady marketing beats panic spending.', 'Saying no to funding is only smart when the unit economics work.'] },
  funded: { title: 'Funded and Fighting', kicker: 'Investors in, rocket lit', lessons: ['Outside money buys speed, not safety. It must turn into revenue.', 'Equity is a real cost. Take only what the plan can use.', 'Growth needs people, people need morale. Watch both.'] },
  zombie: { title: 'Zombie Startup', kicker: 'Still alive, going nowhere', lessons: ['Standing still is a decision, and awareness decays when you do.', 'Survival is not the same as traction. Pick a growth lever and commit.', 'A small profit now can hide a shrinking business.'] },
  acquihire: { title: 'Acqui-hire', kicker: 'You sold the team, not the dream', lessons: ['An acquisition is a valid exit, but you trade upside for certainty.', 'Buyers pay for revenue and people. Both were on your side.', 'Decide your price before the offer arrives.'] },
  burnout: { title: 'Burnout', kicker: 'The team ran out before the cash did', lessons: ['Demand you cannot serve burns people, not just opportunity.', 'Morale drops faster than it recovers. Act early.', 'Marketing without capacity is a loan against your team.'] }
};

function agg(s) {
  const h = s.history;
  const A = { h };
  A.totRev = sumBy(h, x => x.revenue); A.totExp = sumBy(h, x => x.expenses); A.units = sumBy(h, x => x.unitsSold);
  A.lost = sumBy(h, x => x.lostSales); A.totMkt = sumBy(h, x => x.marketingSpend); A.totPay = sumBy(h, x => x.salaries);
  A.hires = sumBy(h, x => x.hired); A.layoffs = sumBy(h, x => x.fired);
  A.best = h.reduce((a, x) => (x.profit > a.profit ? x : a), h[0]);
  A.worst = h.reduce((a, x) => (x.profit < a.profit ? x : a), h[0]);
  A.peakEmp = Math.max(...h.map(x => x.employees));
  A.forgone = sumBy(h, x => x.lostSales * Math.max(0, x.price - x.unitCost));
  A.shortMonths = h.filter(x => x.lostSales > 25 && x.lostSales > 0.1 * x.demand);
  const idle = h.map(x => ({ x, share: x.capacity > 0 ? Math.max(0, (x.capacity - x.unitsSold) / x.capacity) : 0 })).filter(o => o.share > 0.25 && o.x.employees > 2);
  A.idleMonths = idle.length; A.idleCost = sumBy(idle, o => o.x.salaries * o.share);
  A.adWasted = sumBy(h, x => (x.lostSales > 0.3 * x.demand && x.lostSales > 25 ? x.marketingSpend : 0));
  A.underpriced = 0; A.underMonths = 0;
  h.forEach(x => {
    if (x.utilization > 1.2 && x.price < C.refPrice) {
      const sold2 = Math.min(x.capacity, x.demand * Math.pow(C.refPrice / x.price, -C.elasticity));
      const gain = (sold2 * (C.refPrice - x.unitCost)) - (x.regularSold * (x.price - x.unitCost));
      if (gain > 0) { A.underpriced += gain; A.underMonths++; }
    }
  });
  A.avgPrice = A.units ? sumBy(h, x => x.price * x.unitsSold) / A.units : C.refPrice;
  A.avg3 = sumBy(h.slice(-3), x => x.profit) / Math.min(3, h.length);
  A.last = h[h.length - 1];
  return A;
}

function describeChange(x, p) {
  const parts = [];
  if (x.price !== p.price) parts.push(`${x.price > p.price ? 'raised' : 'cut'} the price to ${inr(x.price)}`);
  if (x.hires > 0) parts.push(`hired ${x.hires}`);
  if (x.hires < 0) parts.push(`let ${-x.hires} go`);
  if (x.marketingSpend !== p.marketingSpend) parts.push(`${x.marketingSpend > p.marketingSpend ? 'raised' : 'cut'} ads to ${inrc(x.marketingSpend)}`);
  return parts.length ? parts.join(', ') : 'held every lever steady';
}

function postMortem(s) {
  const h = s.history;
  if (!h.length) return null;
  const A = agg(s), key = s.ending || 'zombie', E = ENDINGS[key], last = A.last;
  // biggest mistake
  const cands = [];
  if (A.forgone > 0 && A.shortMonths.length) cands.push({ amount: A.forgone, title: 'You could not keep up with demand', text: `In ${A.shortMonths.length} month${A.shortMonths.length > 1 ? 's' : ''} your team could not make enough, so ${A.lost.toLocaleString('en-IN')} buyers walked away. That is about ${inr(A.forgone)} of profit left on the table.` });
  if (A.idleCost > 0) cands.push({ amount: A.idleCost, title: 'You paid for idle capacity', text: `In ${A.idleMonths} month${A.idleMonths > 1 ? 's' : ''} more than a quarter of your capacity sat unused. That idle share of payroll cost roughly ${inr(A.idleCost)}.` });
  if (A.adWasted > 0) cands.push({ amount: A.adWasted, title: 'You advertised when you could not deliver', text: `${inr(A.adWasted)} of ad spend landed in months when most of the demand already could not be served.` });
  if (A.underpriced > 0) cands.push({ amount: A.underpriced, title: 'You under-priced during sell-outs', text: `In ${A.underMonths} sold-out month${A.underMonths > 1 ? 's' : ''} a price nearer ${inr(C.refPrice)} would have earned about ${inr(A.underpriced)} more.` });
  const churn = A.layoffs * C.severance;
  if (A.layoffs > 0 && A.hires > 0) cands.push({ amount: churn + A.hires * C.hireCost * 0.5, title: 'You churned your team', text: `You let ${A.layoffs} people go (${inr(churn)} severance) and also hired ${A.hires}. Hiring and firing costs money and trust.` });
  const badEv = s.eventLog.filter(e => e.cashDelta < 0).sort((a, b) => a.cashDelta - b.cashDelta)[0];
  if (badEv) cands.push({ amount: -badEv.cashDelta, title: `The call on "${badEv.title}"`, text: `In ${badEv.label} you chose "${badEv.choiceLabel}", which cost ${inr(-badEv.cashDelta)}.` });
  cands.sort((a, b) => b.amount - a.amount);
  const mistake = cands.length && cands[0].amount >= 20000 ? cands[0] : { amount: 0, title: 'No single costly mistake', text: 'Nothing in your history cost more than ₹20,000 on its own. The result came from the overall shape of your plan.' };

  // most effective decision
  let bestJump = null;
  for (let i = 1; i < h.length; i++) { const j = h[i].profit - h[i - 1].profit; if (!bestJump || j > bestJump.j) bestJump = { j, i }; }
  let effective;
  if (bestJump && bestJump.j >= 30000) { const x = h[bestJump.i], p = h[bestJump.i - 1]; effective = { title: `${x.label}: the turning point`, text: `In ${x.label} you ${describeChange(x, p)}. Profit moved from ${inr(p.profit)} to ${inr(x.profit)}.` }; }
  else effective = { title: `${A.best.label}: your best month`, text: `In ${A.best.label} you priced at ${inr(A.best.price)} with a team of ${A.best.employees} and ${inrc(A.best.marketingSpend)} of ads, and made ${inr(A.best.profit)}.` };

  // impacts
  const hiring = [
    `You hired ${A.hires} and let ${A.layoffs} go. Headcount peaked at ${A.peakEmp} and ended at ${last.employees}.`,
    `Total payroll was ${inr(A.totPay)}, which is ${A.totRev ? Math.round(100 * A.totPay / A.totRev) : 0}% of revenue.`,
    A.shortMonths.length ? `You were short-staffed in ${A.shortMonths.length} month${A.shortMonths.length > 1 ? 's' : ''}, losing about ${inr(A.forgone)} of profit.` : 'You were never badly short-staffed.',
    A.idleMonths ? `You carried idle capacity in ${A.idleMonths} month${A.idleMonths > 1 ? 's' : ''}.` : 'You never carried much idle capacity.'
  ];
  const gain = last.awareness - C.start.awareness;
  const marketing = [
    `You spent ${inr(A.totMkt)} on marketing. Awareness went from ${pct(C.start.awareness)} to ${pct(last.awareness)}.`,
    gain > 0.005 && A.totMkt > 0 ? `That is about ${inr(A.totMkt / (gain * 100))} per awareness point gained.` : (A.totMkt === 0 ? 'You spent nothing, so awareness could only decay.' : 'Your spending barely held awareness steady.'),
    A.totMkt > 0 ? `Each ₹1 of marketing sat alongside ₹${(A.totRev / A.totMkt).toFixed(1)} of revenue.` : 'Revenue came from existing awareness alone.',
    A.adWasted > 0 ? `${inr(A.adWasted)} of it was spent while demand already outran your capacity.` : 'None of it was spent when you could not deliver.'
  ];
  const pc = new Set(h.map(x => x.price)).size - 1;
  const pricing = [
    `Your average selling price was ${inr(A.avgPrice)} against the ${inr(C.refPrice)} reference, with a ${inr(A.avgPrice - C.unitCost)} margin per unit.`,
    `You changed price ${pc} time${pc === 1 ? '' : 's'}. Your best month sold at ${inr(A.best.price)}.`,
    A.underMonths ? `You under-priced in ${A.underMonths} sold-out month${A.underMonths > 1 ? 's' : ''}.` : 'You never under-priced while sold out.'
  ];
  const events = s.eventLog.map(e => ({ label: e.label, title: e.title, tag: e.tag, choice: e.choiceLabel, note: e.note, cashDelta: e.cashDelta }));

  // reasons for the ending
  const reasons = [];
  if (key === 'bankrupt') {
    const burn = h.reduce((a, x) => (x.profit < a.profit ? x : a), h[0]);
    reasons.push(`Your biggest loss was ${inr(burn.profit)} in ${burn.label}, when payroll was ${inr(burn.salaries)} against ${inr(burn.revenue)} of revenue.`);
    reasons.push(`Cash fell below zero in ${last.label} at ${inr(s.cash)}.`);
    const first = h.find(x => x.profit < 0);
    if (first) reasons.push(`You first went into loss in ${first.label}, and the gap kept widening.`);
    if (A.totPay > A.totRev) reasons.push('Payroll alone was larger than all the revenue you earned.');
  } else if (key === 'burnout') {
    const over = h.filter(x => x.utilization > 1.15);
    reasons.push(`Demand exceeded what your team could make in ${over.length} month${over.length === 1 ? '' : 's'}.`);
    reasons.push(`Morale fell from ${C.start.morale} to ${Math.round(s.morale)}, below the ${C.burnoutMorale} line where people quit.`);
    reasons.push(`The team in ${last.label} was ${last.employees}, facing ${last.demand} buyers with capacity for ${last.capacity}.`);
  } else if (key === 'bootstrapped') {
    reasons.push(`You earned an average of ${inr(A.avg3)} a month over the last three months with no outside money.`);
    reasons.push(`You finished with ${inr(s.cash)} in the bank and ${pct(last.awareness)} awareness.`);
  } else if (key === 'funded') {
    reasons.push(`You raised ${inr(s.fundingAmount)} for ${Math.round(s.equity * 100)}% of the company.`);
    reasons.push(`Your final month brought in ${inr(last.revenue)} of revenue, above the ${inr(C.fundedRevenue)} investors wanted to see.`);
  } else if (key === 'acquihire') {
    reasons.push(`You signed in ${last.label} for ${inr(s.acquired.payout)}.`);
    reasons.push(`The company had ${s.employees} people and ${pct(s.awareness)} awareness when you sold.`);
  } else {
    reasons.push(`Awareness ended at ${pct(last.awareness)}, ${last.awareness < C.start.awareness ? 'below' : 'near'} where you started.`);
    reasons.push(`Your last three months averaged ${inr(A.avg3)} profit, ${s.funded ? 'and the company never reached' : 'short of the'} ${inr(s.funded ? C.fundedRevenue : C.bootstrapProfit)} ${s.funded ? 'revenue investors expect' : 'a month that marks a healthy business'}.`);
  }

  // key decisions
  const keyDecisions = [];
  const swings = h.slice(1).map((x, i) => ({ x, p: h[i], d: x.profit - h[i].profit })).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 2);
  swings.forEach(o => keyDecisions.push(`${o.x.label}: you ${describeChange(o.x, o.p)}. Profit ${o.d >= 0 ? 'rose' : 'fell'} by ${inr(Math.abs(o.d))}.`));
  s.eventLog.slice().sort((a, b) => Math.abs(b.cashDelta) + b.awarenessDelta * 1e6 * 0 - Math.abs(a.cashDelta)).slice(0, 2).forEach(e => keyDecisions.push(`${e.label}: "${e.title}", you chose "${e.choiceLabel}". ${e.note}`));

  // narrative
  const n = {
    bankrupt: `${last.label} brought the call you were dreading. ${s.company}'s account stood at ${inr(s.cash)}, the landlord changed the locks and your last ${s.employees} people carried their plants out to the street. The pods were good. The calendar and the cash were not.`,
    burnout: `The group chat went quiet before anyone said a word. After ${h.filter(x => x.utilization > 1.15).length} months of orders outrunning the team, morale sat at ${Math.round(s.morale)} and ${s.company}'s best people logged off and never logged back in. The orders were there. The people were not.`,
    bootstrapped: `Nobody wrote you a cheque and you never needed one. ${s.company} closes March with ${inr(s.cash)} in the bank, earning ${inr(A.avg3)} a month and still entirely yours. ${s.founder}, the garage smells of cardamom and victory.`,
    funded: `${inr(s.fundingAmount)} from investors and a sold-out festival season later, ${s.company} is shipping across the country with ${inr(last.revenue)} of monthly revenue. Investors want more. So do you. The rocket is lit, ${s.founder}.`,
    zombie: `${s.company} is still open, technically. The lights are on, the kettle is warm and the monthly numbers are small and flat. Nothing is broken and nothing is growing. ${s.founder}, the next move is yours, but time is not unlimited.`,
    acquihire: `BigCo's offer arrived in ${last.label} and you signed. ${inr(s.acquired ? s.acquired.payout : 0)} landed in your account while the pods went on to sit on shelves under another logo. Your ${s.employees} teammates got desks in a glass tower, ${s.founder}.`
  }[key];

  // score and grade
  const base = { bootstrapped: 70, funded: 65, acquihire: 55, zombie: 40, burnout: 20, bankrupt: 10 }[key];
  const score = Math.round(clamp(base + clamp(last.awareness * 20, 0, 20) + clamp(A.totRev / 1e6 * 2, 0, 10), 0, 100));
  const grade = score >= 85 ? 'S' : score >= 70 ? 'A' : score >= 55 ? 'B' : score >= 40 ? 'C' : score >= 25 ? 'D' : 'F';

  return {
    key, title: E.title, kicker: E.kicker, narrative: n, lessons: E.lessons, score, grade,
    final: { cash: s.cash, employees: s.employees, awareness: last.awareness, morale: s.morale, months: h.length, funded: s.funded, equity: s.equity, payout: s.acquired ? s.acquired.payout : 0 },
    totals: { revenue: A.totRev, expenses: A.totExp, profit: A.totRev - A.totExp, units: A.units, lost: A.lost },
    best: A.best, worst: A.worst, mistake, effective, hiring, marketing, pricing, events, reasons, keyDecisions
  };
}

root.Engine = { CONFIG: C, EVENTS, ENDINGS, newGame, takeEmergencyLoan, relocateOffice, hireAccountant, launchWebsite, raiseEmployeeSalary, raiseSalaries, submitMonth, resolveEvent, preview, priceCurve, sanitize, validate, limitsFor, describeEvent, health, advice, postMortem, inr, inrc, pct };
if (typeof module !== 'undefined' && module.exports) module.exports = root.Engine;
})(typeof window !== 'undefined' ? window : globalThis);
