/* VENTUREX UI: screens, charts, flow. Reads everything from Engine. */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const inr = n => Engine.inr(n), inrc = n => Engine.inrc(n), pct = n => Engine.pct(n);
const C = Engine.CONFIG;

// ---------- sound ----------
const Sfx = (function () {
  let ac = null, on = true, lastClick = 0;
  try { on = localStorage.getItem('venturex.sound') !== 'off'; } catch (e) { /* ignore */ }
  function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { /* ignore */ } } return ac; }
  function tone(f, d, type, vol, at) {
    const a = ctx(); if (!a || !on) return; const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + (at || 0);
    o.type = type || 'square'; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + d + 0.02);
  }
  const seq = { click: [[520, 0.06]], coin: [[988, 0.07], [1319, 0.18]], good: [[523, 0.1], [659, 0.1], [784, 0.2]], bad: [[220, 0.18, 'sawtooth'], [165, 0.3, 'sawtooth']], win: [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.4]], lose: [[392, 0.2, 'triangle'], [311, 0.2, 'triangle'], [233, 0.5, 'triangle']], garage: [[90,0.4,'sawtooth',.08],[150,.7,'triangle',.04],[660,.14,'sine',.03]], move: [[330,.12,'triangle',.04],[440,.12,'triangle',.04],[587,.24,'sine',.04]] };
  return {
    play(n) { if (n === 'click') { const now = performance.now(); if (now - lastClick < 100) return; lastClick = now; } (seq[n] || []).forEach((s, i) => tone(s[0], s[1], s[2], 0.05, i * 0.11)); },
    toggle() { on = !on; try { localStorage.setItem('venturex.sound', on ? 'on' : 'off'); } catch (e) { /* ignore */ } return on; },
    get on() { return on; }
  };
})();
let cursorClickTimer = 0;
document.addEventListener('click', e => {
  if (!e.target.closest?.('button')) return;
  Sfx.play('click');
  const cursor = $('#game-cursor');
  if (cursor && document.body.classList.contains('has-game-cursor')) {
    cursor.classList.remove('pressed');
    void cursor.offsetWidth;
    cursor.classList.add('pressed');
    clearTimeout(cursorClickTimer);
    cursorClickTimer = setTimeout(() => cursor.classList.remove('pressed'), 340);
  }
}, true);

// ---------- icons ----------
const ICON = {
  spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 3v4M17 5h4M5 17v4M3 19h4"/>',
  swords: '<path d="M5 5l9 9M19 5l-9 9"/><path d="M4 20l5-5M20 20l-5-5M3 17l4 4M21 17l-4 4"/>',
  truck: '<rect x="2" y="7" width="12" height="9" rx="1"/><path d="M14 10h4l3 3v3h-7z"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M8 8h8M8 11.5h8M10 8c5 0 5 6 0 6l5 4"/>',
  notice: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M12 11v5M12 18.5v.5"/>',
  lantern: '<path d="M12 2v3"/><rect x="7" y="5" width="10" height="13" rx="5"/><path d="M9 21h6M12 18v3M7 11h10"/>',
  thumbdown: '<path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M12 8v4M12 14v.5"/>',
  box: '<path d="M3 7l9-4 9 4v10l-9 4-9-4z"/><path d="M3 7l9 4 9-4M12 11v10"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  handshake: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>'
};
const icon = (n, cls) => `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ''}</svg>`;
function pixelSprite(index) {
  const styles = [
    { skin:'#efbd98', hair:'#292339', top:'#315d9c', trim:'#f4dfbf', pants:'#293d5d', shoes:'#d99d59', cut:'short', detail:'tie' },
    { skin:'#ca8d67', hair:'#211a28', top:'#b33d4c', trim:'#edbd66', pants:'#36243a', shoes:'#e6c17a', cut:'swept', detail:'chain' },
    { skin:'#d7a27b', hair:'#392d27', top:'#477b63', trim:'#86be8d', pants:'#38464a', shoes:'#b99165', cut:'messy', detail:'hood' },
    { skin:'#efc6a5', hair:'#382337', top:'#b94882', trim:'#f0c15c', pants:'#3f345d', shoes:'#eed2a8', cut:'long', detail:'scarf' },
    { skin:'#d7a17e', hair:'#432b27', top:'#c29037', trim:'#f4e5c8', pants:'#373249', shoes:'#c39864', cut:'bob', detail:'glasses' },
    { skin:'#c78c6b', hair:'#272133', top:'#318b87', trim:'#e4b35e', pants:'#34465a', shoes:'#d1a06f', cut:'long', detail:'clip' }
  ];
  const p=styles[Math.abs(index)%styles.length], r=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  const hairBack = ['long','bob'].includes(p.cut) ? r(3,8,3,12,p.hair)+r(18,8,3,12,p.hair)+r(5,15,2,4,p.hair)+r(17,15,2,4,p.hair) : '';
  const cap = p.cut==='swept' ? r(5,2,12,3,p.hair)+r(3,5,14,3,p.hair)+r(13,3,6,2,p.hair) : p.cut==='messy' ? r(5,2,12,3,p.hair)+r(3,5,14,3,p.hair)+r(4,1,3,2,p.hair)+r(15,1,3,2,p.hair) : r(5,2,14,3,p.hair)+r(3,5,18,3,p.hair)+r(4,1,4,2,p.hair);
  const neck = r(10,14,5,3,p.skin), face = r(5,7,14,9,p.skin)+r(3,10,2,4,p.skin)+r(19,10,2,4,p.skin);
  let detail='';
  if(p.detail==='tie') detail=r(11,18,3,8,p.trim)+r(10,17,5,2,'#fff0dc');
  if(p.detail==='chain') detail=`<path d="M9 18l3 3 3-3" fill="none" stroke="${p.trim}" stroke-width="1.4"/>`;
  if(p.detail==='hood') detail=`<path d="M6 18q6-6 12 0" fill="none" stroke="${p.trim}" stroke-width="2"/>`;
  if(p.detail==='scarf') detail=r(9,17,6,2,p.trim)+r(13,18,2,5,p.trim);
  if(p.detail==='glasses') detail=`<rect x="6" y="10" width="4" height="3" fill="none" stroke="#392b35" stroke-width="1.2"/><rect x="14" y="10" width="4" height="3" fill="none" stroke="#392b35" stroke-width="1.2"/><path d="M10 11h4" stroke="#392b35" stroke-width="1"/>`;
  if(p.detail==='clip') detail=r(18,7,3,2,p.trim)+r(18,9,2,2,'#f2d9e6');
  return `<svg class="pixel-sprite" viewBox="0 0 24 34" shape-rendering="crispEdges" aria-hidden="true">${r(3,31,18,2,'#1d1b29')}${r(6,27,5,5,p.pants)}${r(14,27,5,5,p.pants)}${r(4,32,7,2,p.shoes)}${r(14,32,7,2,p.shoes)}${r(5,18,14,10,p.top)}${r(2,19,4,9,p.top)}${r(18,19,4,9,p.top)}${r(3,26,3,3,p.skin)}${r(18,26,3,3,p.skin)}${r(6,27,5,1,p.trim)}${r(14,27,5,1,p.trim)}${detail}${neck}${hairBack}${face}${r(7,11,2,2,'#292332')}${r(15,11,2,2,'#292332')}${r(11,14,3,1,'#a75e5c')}${cap}<path d="M3 10V7h2V4h2V2h12v2h2v3h1v4h-2V8H5v4z" fill="#171522" opacity=".9"/></svg>`;
}

// ---------- story content ----------
const BEATS = [
  ['The 3 a.m. cup', '{c} starts in a borrowed garage. The chai is cold, the auto is stalled and the founder has just quit a perfectly stable job. The prototype works exactly once.', 'Aditi · Operations', '“We can sell it tomorrow. We cannot promise it works twice yet.”'],
  ['First reviews', 'The first buyers arrive. One loves the brewer; another says delivery took longer than the chai break. Your tiny support inbox is suddenly a real job.', 'Dev · Product', '“One five-star review is nice. A repeat order is nicer.”'],
  ['Rain on the runway', 'Monsoon traffic strands a delivery van across town. Sales slow, but rent and salaries arrive on schedule, with umbrellas.', 'Aditi · Operations', '“The courier says the bridge is flooded. The landlord says the rent is not.”'],
  ['A rival gets a microphone', 'Harsh from SipSprint announces a cheaper copy on social media. The comments are mostly comparisons and one recipe for cutting chai.', 'Meera · Mentor', '“Do not start a price war just because someone else brought matches.”'],
  ['Growth has a smell', 'Orders stack up beside the soldering iron. The team is eating dinner at the workbench and calling it a product review.', 'Dev · Product', '“If we add five people, please also buy five chairs.”'],
  ['The investor lunch', 'A seed investor books a table for four, orders for two and asks what the company will look like in ten years.', 'Meera · Mentor', '“They are buying a slice of tomorrow. Make sure you know what it costs today.”'],
  ['Lanterns and logistics', 'Diwali is coming. Every shop wants stock at once, every courier wants a higher rate, and your family wants to know when you are visiting.', 'Aditi · Operations', '“A festival sale is not a win if we ship the boxes next festival.”'],
  ['The offer upstairs', 'BigCo has sent a polished deck and a very casual calendar invite. Your team asks whether the office has free snacks.', 'Meera · Mentor', '“An exit is a decision. So is saying no and keeping the steering wheel.”'],
  ['The books are talking', 'Your accountant puts the ledger on the table and turns it around. The numbers look different when they are facing you.', 'Aditi · Operations', '“That is not a typo. That is three months of supplier invoices.”'],
  ['January without fireworks', 'New-year optimism meets a quiet sales week. Harsh has trimmed prices again; your team has trimmed its fourth whiteboard marker.', 'Dev · Product', '“We can cut the price. We cannot cut the cost of being wrong.”'],
  ['The tax envelope', 'A compliance notice arrives with a barcode, a deadline and no explanation of which drawer holds last year’s invoice.', 'Meera · Mentor', '“Please tell me someone kept the receipts.”'],
  ['March 31', 'The final month. The garage is quieter now; every choice you made is in the ledger, and the team is waiting for the last number.', 'Aditi · Operations', '“Whatever happens, let us close the books before the chai gets cold.”']
];
const CREW = [
  { name:'Aditi Rao', role:'Operations lead', quirk:'Keeps a delivery tracker and knows which courier van is late.', stats:[91,82,76] },
  { name:'Dev Malhotra', role:'Product engineer', quirk:'Carries the prototype everywhere, including lunch.', stats:[86,94,72] },
  { name:'Ishaan Verma', role:'Workshop tech', quirk:'Can fix the press with a screwdriver and a stern look.', stats:[79,96,81] },
  { name:'Nisha Kulkarni', role:'Customer support', quirk:'Remembers every customer by their chai order.', stats:[94,72,91] },
  { name:'Kabir Sethi', role:'Growth associate', quirk:'Writes ad copy on the back of supplier invoices.', stats:[88,85,74] },
  { name:'Tara Menon', role:'Quality tester', quirk:'Has rejected three brewers and one office kettle.', stats:[82,93,89] }
];
function employeeAt(i) { return CREW[i] || {name:`Team member ${String(i+1).padStart(2,'0')}`,role:i%3===0?'Production associate':i%3===1?'Dispatch coordinator':'Customer care associate',quirk:'Keeps the day-to-day work moving.',stats:[76+(i%5),78+(i%7),80+(i%4)]}; }
const AVATARS = [
  { name:'Aarav', gender:'Guy', title:'The repair-shop builder', backstory:'Aarav spent weekends fixing ceiling fans at his uncle’s Pune shop while finishing an engineering degree. The pocket brewer began as a stubborn question: could a reliable cup be made without a café, a kitchen, or a lucky guess?', fashion:'Cobalt work jacket · canvas sneakers', colors:['#e9b891','#242033','#537ce3'], quote:'“If it breaks, I want to know why.”' },
  { name:'Kabir', gender:'Guy', title:'The neighborhood storyteller', backstory:'Kabir filmed the small rituals around his family’s Jaipur chai counter: the first kettle, the regulars, the rush before class. A local audience grew, then asked him to make something worth telling friends about.', fashion:'Crimson varsity jacket · silver chain', colors:['#c98763','#251928','#e9475b'], quote:'“People remember how a thing makes them feel.”' },
  { name:'Rohan', gender:'Guy', title:'The patient fixer', backstory:'Rohan learned electronics by repairing radios and mixer-grinders in a Kochi workshop after school. He joined because the prototype was unreliable—and because he wanted the hard problem everyone else had stopped trying to solve.', fashion:'Forest hoodie · patched jeans', colors:['#d2a07a','#352a24','#53a985'], quote:'“Let me take it apart once before we give up.”' },
  { name:'Mira', gender:'Girl', title:'The product-minded designer', backstory:'Mira studied industrial design in Mumbai and spent her final semester testing hand-built prototypes at a railway-station tea stall. She believes the best products are useful on the busiest, least convenient day—not just in a pitch deck.', fashion:'Magenta field jacket · bright trainers', colors:['#f0c6a1','#382238','#d554a4'], quote:'“A small idea still deserves a beautiful launch.”' },
  { name:'Tara', gender:'Girl', title:'The steady operator', backstory:'Tara helped her aunt keep a Lucknow tea shop open through a road rebuild and a difficult monsoon. She can read a ledger, remembers who is waiting on an order, and joined to make sure good ideas survive ordinary bills.', fashion:'Mustard cardigan · round glasses', colors:['#eac6a6','#4a3025','#d5a93f'], quote:'“The ledger tells a story too. Read the whole page.”' },
  { name:'Zoya', gender:'Girl', title:'The community-lab maker', backstory:'Zoya studied mechanical design in Hyderabad and built her portfolio in a shared workshop where tools were borrowed, returned, and sometimes repaired together. She came to Ecell to make a practical object feel welcoming to people who do not think of themselves as inventors.', fashion:'Teal utility vest · rolled sleeves', colors:['#ca8f71','#272439','#39a9a3'], quote:'“Can we make the useful thing feel like ours?”' }
];

// ---------- state ----------
const G = { state: null, dec: { price: 500, hires: 0, marketing: 50000 }, tab: 'office', busy: false, shownCash: 0 };
const SAVE = 'venturex.save.v1';
const Cloud = window.VentureXCloud;
let cloudSaveWarningShown = false;
function save() {
  const data = { state: G.state, dec: G.dec };
  try { localStorage.setItem(SAVE, JSON.stringify(data)); } catch (e) { /* ignore */ }
  if (Cloud) Cloud.save(data).catch(e => {
    console.error('Could not save VentureX progress to the cloud:', e);
    if (!cloudSaveWarningShown) { cloudSaveWarningShown = true; toast('Cloud save failed. Your progress is still saved on this device.', 'bad'); }
  });
}
function loadSave() {
  if (Cloud?.user && Cloud.ready) return Cloud.saveData;
  try { const j = JSON.parse(localStorage.getItem(SAVE) || 'null'); return j && j.state && j.state.v === 1 ? j : null; } catch (e) { return null; }
}
function clearSave() {
  try { localStorage.removeItem(SAVE); } catch (e) { /* ignore */ }
  if (Cloud) Cloud.clearSave().catch(e => console.error('Could not clear the VentureX cloud save:', e));
}

function updateSignInButton() {
  const button = $('#btn-google-signin'), note = $('.google-signin-note');
  if (!button || !Cloud) return;
  const label = $('span', button);
  if (Cloud.user) {
    if (label) label.textContent = 'Sign out';
    if (note) note.textContent = Cloud.ready ? `Signed in as ${Cloud.user.email || 'Google account'} · cloud saves are on` : 'Signed in, but cloud saves could not be reached. Reload to try again.';
  } else {
    if (label) label.textContent = 'Sign in with Google';
    if (note) note.textContent = 'Sign in to save your progress and continue anytime';
  }
}

// ---------- screens / modal / toast ----------
function show(id) {
  $$('.screen').forEach(s => { s.hidden = s.id !== id; });
  window.scrollTo(0, 0);
  if (id !== 'scr-end') Endings.stop();
}
function modal(html, opts) {
  const ov = $('#overlay'), dlg = $('#dialog');
  ov.classList.remove('event-overlay');
  dlg.className = 'dialog panel' + (opts && opts.wide ? ' wide' : '');
  dlg.innerHTML = html; ov.hidden = false; dlg.scrollTop = 0;
  const f = $('button, [autofocus]', dlg); if (f) f.focus({ preventScroll: true });
}
function closeModal() { $('#overlay').hidden = true; $('#overlay').classList.remove('event-overlay'); $('#dialog').innerHTML = ''; }
function toast(msg, tone) {
  const t = document.createElement('div'); t.className = 'toast ' + (tone || ''); t.textContent = msg; $('#toasts').appendChild(t);
  setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 400); }, 3200);
}
function tween(el, from, to, fmt, ms) {
  if (!el) return; const t0 = performance.now();
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmt(to); return; }
  (function step(now) { const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(from + (to - from) * e); if (p < 1) requestAnimationFrame(step); })(t0);
}

// ---------- charts ----------
const Charts = (function () {
  function nice(min, max, n) {
    const span = (max - min) || 1, raw = span / n, mag = Math.pow(10, Math.floor(Math.log10(raw))), nm = raw / mag;
    const step = (nm < 1.5 ? 1 : nm < 3 ? 2 : nm < 7 ? 5 : 10) * mag, lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step, t = [];
    for (let v = lo; v <= hi + step * 1e-6; v += step) t.push(v); return t;
  }
  function svg(o) {
    const labels = o.labels, n = labels.length, w = 440, h = o.h || 190, pad = { l: 50, r: 18, t: 14, b: 24 };
    if (!n) return `<div class="chart-empty">Run your first month to see this chart.</div>`;
    const vals = o.series.flatMap(s => s.values);
    let mn = Math.min(...vals), mx = Math.max(...vals);
    if (o.series.some(s => s.kind === 'bar' || s.kind === 'area') || o.zero) { mn = Math.min(mn, 0); mx = Math.max(mx, 0); }
    if (mx === mn) mx = mn + 1;
    const ticks = nice(mn, mx, 4), lo = ticks[0], hi = ticks[ticks.length - 1];
    const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b, band = iw / n;
    const X = i => pad.l + (i + 0.5) * band, Y = v => pad.t + ih - (v - lo) / (hi - lo) * ih;
    let out = `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.title)}" class="chart-svg">`;
    ticks.forEach(t => { out += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${Y(t)}" y2="${Y(t)}" class="gl${t === 0 ? ' zero' : ''}"/><text x="${pad.l - 7}" y="${Y(t) + 3.5}" text-anchor="end" class="tk">${esc(o.fmt(t))}</text>`; });
    labels.forEach((l, i) => { out += `<text x="${X(i)}" y="${h - 7}" text-anchor="middle" class="tk">${esc(l)}</text>`; });
    const bars = o.series.filter(s => s.kind === 'bar'), bw = Math.min(26, band * 0.76 / Math.max(1, bars.length));
    o.series.forEach(s => {
      const col = `var(--${s.color})`;
      if (s.kind === 'bar') {
        const bi = bars.indexOf(s), off = (bi - (bars.length - 1) / 2) * (bw + 1);
        s.values.forEach((v, i) => {
          const y0 = Y(0), y1 = Y(v), neg = v < 0, fill = s.signed ? (neg ? 'var(--rose)' : 'var(--mint)') : col;
          out += `<rect x="${X(i) + off - bw / 2}" y="${Math.min(y0, y1)}" width="${bw}" height="${Math.max(1.5, Math.abs(y1 - y0))}" rx="2.5" style="fill:${fill}"><title>${esc(labels[i])}: ${esc(o.fmt(v))}${s.name ? ' ' + esc(s.name) : ''}</title></rect>`;
        });
      } else {
        const pts = s.values.map((v, i) => [X(i), Y(v)]);
        let d;
        if (s.kind === 'step') { d = pts.map((p, i) => (i ? `L${p[0] - band / 2},${pts[i - 1][1]} L${p[0] - band / 2},${p[1]} L${p[0]},${p[1]}` : `M${p[0] - band / 2},${p[1]} L${p[0]},${p[1]}`)).join(' '); }
        else d = pts.map((p, i) => (i ? 'L' : 'M') + p[0] + ',' + p[1]).join(' ');
        if (s.kind === 'area') out += `<path d="${d} L${pts[n - 1][0]},${Y(0)} L${pts[0][0]},${Y(0)} Z" style="fill:${col};opacity:.16"/>`;
        out += `<path d="${d}" fill="none" style="stroke:${col}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round" ${s.dash ? 'stroke-dasharray="5 4"' : ''}/>`;
        pts.forEach((p, i) => { out += `<circle cx="${p[0]}" cy="${p[1]}" r="${i === n - 1 ? 4.6 : 2.2}" style="fill:${i === n - 1 ? col : 'var(--ink2)'};stroke:${col}" stroke-width="2"><title>${esc(labels[i])}: ${esc(o.fmt(s.values[i]))}${s.name ? ' ' + esc(s.name) : ''}</title></circle>`; });
        const lp = pts[n - 1], anchor = lp[0] > w - 70 ? 'end' : 'middle';
        if (!s.noLabel) out += `<text x="${anchor === 'end' ? lp[0] + 4 : lp[0]}" y="${lp[1] - 9}" text-anchor="${anchor}" class="endlab" style="fill:${col}">${esc(o.fmt(s.values[n - 1]))}</text>`;
      }
    });
    (o.markers || []).forEach(m => {
      const i = labels.indexOf(m.label);
      if (i < 0 || !Number.isFinite(m.value)) return;
      const x = X(i), y = Y(m.value), col = `var(--${m.color || 'tang'})`;
      if (m.line) out += `<line x1="${x}" x2="${x}" y1="${pad.t}" y2="${h - pad.b}" stroke="${col}" stroke-width="1.5" stroke-dasharray="4 5" opacity=".72"/>`;
      out += `<circle cx="${x}" cy="${y}" r="7" fill="#2b1d34" stroke="${col}" stroke-width="2.5"><title>${esc(m.label)}: ${esc(o.fmt(m.value))}${m.name ? ' · ' + esc(m.name) : ''}</title></circle><circle cx="${x}" cy="${y}" r="2.6" fill="${col}"/>`;
    });
    return out + '</svg>';
  }
  function card(title, sub, o) {
    const legend = o.series.length > 1 ? `<div class="legend">${o.series.map(s => `<span><i style="background:var(--${s.color})"></i>${esc(s.name)}</span>`).join('')}</div>` : '';
    return `<article class="chart-card"><header><h3>${esc(title)}</h3><p>${esc(sub)}</p>${legend}</header>${svg(Object.assign({ title }, o))}</article>`;
  }
  function all(s) {
    const h = s.history, L = h.map(x => x.label), M = inrc;
    return [
      card('Cash balance', 'Money in the bank at month end', { labels: L, fmt: M, series: [{ kind: 'area', color: 'sky', values: h.map(x => x.cash), name: 'cash' }] }),
      card('Revenue vs expenses', 'What came in against what went out', { labels: L, fmt: M, series: [{ kind: 'bar', color: 'mint', values: h.map(x => x.revenue), name: 'Revenue' }, { kind: 'bar', color: 'rose', values: h.map(x => x.expenses), name: 'Expenses' }] }),
      card('Online sales mix', 'Storefront revenue compared with other sales', { labels:L,fmt:M,series:[{kind:'bar',color:'violet',values:h.map(x=>x.onlineRevenue||0),name:'Online'},{kind:'bar',color:'sky',values:h.map(x=>Math.max(0,x.revenue-(x.onlineRevenue||0))),name:'Other sales'}]}),
      card('Sales performance', 'Buyers wanting vs units you could sell', { labels: L, fmt: v => Math.round(v).toLocaleString('en-IN'), series: [{ kind: 'bar', color: 'sun', values: h.map(x => x.unitsSold), name: 'Units sold' }, { kind: 'line', color: 'tang', values: h.map(x => x.demand), name: 'Demand', dash: true, noLabel: true }] }),
      card('Brand awareness', 'Share of the market that knows you', { labels: L, fmt: v => Math.round(v * 100) + '%', zero: true, series: [{ kind: 'area', color: 'violet', values: h.map(x => x.awareness), name: 'awareness' }] }),
      card('Workforce', 'Team size after each month', { labels: L, fmt: v => String(Math.round(v)), zero: true, series: [{ kind: 'step', color: 'sky', values: h.map(x => x.employees), name: 'people' }] }),
      card('Monthly profit / loss', 'Green earned, pink lost', { labels: L, fmt: M, series: [{ kind: 'bar', color: 'mint', signed: true, values: h.map(x => x.profit), name: 'profit' }] })
    ].join('');
  }
  return { all, card, svg };
})();

// ---------- title and story ----------
function showTitle() {
  show('scr-title');
  updateSignInButton();
  const sv = loadSave(); $('#btn-continue').hidden = !(sv && sv.state.phase !== 'ended');
}
function showAvatarPicker() {
  show('scr-avatar');
  $('#avatar-grid').innerHTML = AVATARS.map((a,i) => `<button class="avatar-card ${i===0?'selected':''}" type="button" data-avatar="${i}"><span class="avatar-art">${pixelSprite(i)}</span><span class="avatar-copy"><small>${a.title}</small><b>${esc(a.name)}</b><span>${esc(a.backstory)}</span></span></button>`).join('');
  $('#avatar-quote').textContent = AVATARS[0].quote;
  $$('.avatar-card').forEach(b => { b.onclick = () => { $$('.avatar-card').forEach(x=>x.classList.toggle('selected',x===b)); const a=AVATARS[+b.dataset.avatar]; $('#avatar-quote').textContent=a.quote; $('#avatar-start').dataset.avatar=+b.dataset.avatar; }; });
  $('#avatar-start').dataset.avatar=0;
  $('#avatar-back').onclick = showTitle;
  $('#avatar-start').onclick = () => { G.state.avatarId=+$('#avatar-start').dataset.avatar; save(); showStory(); };
}
let storyStep = 0;
function showStory() {
  show('scr-story'); storyStep = 0; renderStory();
}
function renderStory() {
  const s = G.state, c = esc(s.company), f = esc(s.founder);
  const slides = [
    { h: 'The 3 a.m. cup', p: `It is 3 a.m. and ${f} is staring at a cold cup of chai in a stalled auto. By sunrise the idea is scribbled on a napkin: a pocket brewer that makes a proper cup anywhere. By Monday the resignation letter is sent. ${c} is real now.`, art: 'cup' },
    { h: 'What you have', p: 'Your savings, a rented garage and two believers. Everything else you must earn.', facts: [[inr(s.startCash), 'starting cash'], ['2', 'teammates'], [inr(s.salary), 'monthly salary per teammate'], ['12', 'months to March 31']], art: 'garage' },
    { h: 'How you play', p: 'Every month you pull three levers and then watch what happens. Events will interrupt, and some offers cannot be undone.', facts: [['Price', 'what customers pay'], ['Team', 'who builds and ships'], ['Marketing', 'who has heard of you'], ['Bank loan', 'one emergency loan, repaid over six months']], art: 'levers' }
  ];
  const sl = slides[storyStep], last = storyStep === slides.length - 1, a=AVATARS[s.avatarId||0];
  $('#story-card').innerHTML = `<div class="story-art"><div class="story-illustration story-${sl.art}">${storyArt(sl.art)}${pixelSprite(s.avatarId||0)}</div></div><div class="story-body"><p class="eyebrow">CHAPTER ${String(storyStep+1).padStart(2,'0')} OF ${slides.length} · ${esc(f.toUpperCase())}'S STORY</p><h2>${sl.h}</h2><p class="story-p">${sl.p}</p>${storyStep===0?`<p class="avatar-story-quote">${esc(a.quote)}</p>`:''}${sl.facts ? `<ul class="facts">${sl.facts.map(x => `<li><b>${x[0]}</b><span>${x[1]}</span></li>`).join('')}</ul>` : ''}<div class="actions"><button class="btn ghost" id="st-back" type="button">${storyStep===0?'Change founder':'Previous chapter'}</button><button class="btn ghost" id="st-skip">Skip story</button><button class="btn" id="st-next" autofocus>${last ? 'Open the garage' : 'Next chapter'}</button></div></div>`;
  const storyCard=$('#story-card'); storyCard.classList.remove('chapter-arrive'); void storyCard.offsetWidth; storyCard.classList.add('chapter-arrive');
  $('#st-back').onclick = () => { if(storyStep===0) showAvatarPicker(); else {storyStep--;renderStory();} };
  $('#st-next').onclick = () => { Sfx.play('click'); if (last) showGarageReveal(); else { storyStep++; renderStory(); } };
  $('#st-skip').onclick = showGarageReveal;
}
function storyArt(k) {
  if (k === 'cup') return `<svg viewBox="0 0 240 200" aria-hidden="true"><defs><linearGradient id="gcup" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset="1" stop-color="#ff6b35"/></linearGradient></defs><g class="steam"><path d="M96 70c-10-14 10-22 0-38" /><path d="M120 66c-10-14 10-22 0-38"/><path d="M144 70c-10-14 10-22 0-38"/></g><path d="M62 88h116l-12 76a18 18 0 0 1-18 15h-56a18 18 0 0 1-18-15z" fill="url(#gcup)"/><path d="M178 100h14a16 16 0 0 1 0 32h-18" fill="none" stroke="#ff6b35" stroke-width="9" stroke-linecap="round"/><rect x="50" y="82" width="140" height="12" rx="6" fill="#ffd1bd"/></svg>`;
  if (k === 'garage') return `<svg viewBox="0 0 240 200" aria-hidden="true"><path d="M50 150V92l70-36 70 36v58z" fill="#a9a2ff"/><path d="M42 94l78-42 78 42" fill="none" stroke="#ece9ff" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><rect x="80" y="104" width="80" height="46" rx="4" fill="#ff6b35"/><path d="M80 118h80M80 132h80" stroke="#d94a17" stroke-width="3"/><circle cx="188" cy="60" r="16" fill="#ffc233"/></svg>`;
  return `<svg viewBox="0 0 240 200" aria-hidden="true"><g stroke="#ece9ff" stroke-width="6" stroke-linecap="round"><path d="M70 70v70M120 70v70M170 70v70"/></g><rect x="56" y="102" width="28" height="14" rx="7" fill="#ff6b35"/><rect x="106" y="80" width="28" height="14" rx="7" fill="#35e0a1"/><rect x="156" y="120" width="28" height="14" rx="7" fill="#4cc9ff"/></svg>`;
}

// ---------- game ----------
function startNew() {
  const f = ($('#in-founder').value || '').trim() || 'Aarav', c = ($('#in-company').value || '').trim() || 'Ecell';
  const difficulty = $('input[name="difficulty"]:checked')?.value || 'fundedFounder';
  G.state = Engine.newGame({ seed: (Date.now() % 2147483647), founder: f, company: c, difficulty });
  G.dec = { price: 500, hires: 0, marketing: 50000 }; G.tab = 'office'; clearSave(); save(); showAvatarPicker();
}
function showGarageReveal() {
  show('scr-garage');
  Sfx.play('garage');
  const founder = $('#garage-reveal .founder-player');
  if (founder) founder.innerHTML = pixelSprite(G.state.avatarId || 0) + `<b>${esc(G.state.founder)}</b>`;
  $('#garage-reveal .garage-building').setAttribute('aria-label', `${G.state.company} opening its garage`);
  const stage=$('#garage-reveal'); stage.classList.remove('active'); void stage.offsetWidth; stage.classList.add('active');
  $('#garage-enter').hidden=true;
  window.setTimeout(()=>{$('#garage-enter').hidden=false;$('#garage-enter').focus({preventScroll:true});},3200);
  $('#garage-enter').onclick=startPlay;
}
function startPlay() {
  const s = G.state;
  show('scr-game'); setTab('office');
  const gameScreen=$('#scr-game'); gameScreen.classList.remove('game-entering'); void gameScreen.offsetWidth; gameScreen.classList.add('game-entering');
  window.setTimeout(()=>gameScreen.classList.remove('game-entering'),950);
  G.shownCash = s.cash; renderGame(true);
}
function cashHist(s) { return [s.startCash || C.start.cash].concat(s.history.map(x => x.cash)); }
function resume() {
  const sv = loadSave(); if (!sv) return; G.state = sv.state; G.dec = sv.dec || G.dec;
  if (G.state.phase === 'ended') return toEnding();
  startPlay(); if (G.state.phase === 'event') showEvent();
}

function setTab(t) {
  G.tab = t;
  $$('.tab').forEach(b => { const on = b.dataset.tab === t; b.setAttribute('aria-selected', on); b.classList.toggle('on', on); });
  ['office', 'analytics', 'journal'].forEach(p => { $('#pane-' + p).hidden = p !== t; });
  if (t === 'analytics') $('#charts').innerHTML = Charts.all(G.state);
  if (t === 'journal') renderJournal();
}

function hudTrend(id, values) {
  const w=112,h=25,lo=Math.min(...values),hi=Math.max(...values),span=hi-lo;
  const pts=values.map((v,i)=>[values.length===1?5:5+i*(w-10)/(values.length-1),span? h-4-(v-lo)/span*(h-8):h/2]);
  const path=pts.map((p,i)=>`${i?'L':'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' '), last=pts[pts.length-1];
  $(`#${id}`).innerHTML=`<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><path class="trend-guide" d="M0 ${h-3}H${w}"/>${values.length>1?`<path class="trend-area" d="${path} L${last[0]} ${h-3} L${pts[0][0]} ${h-3} Z"/><path class="trend-line" d="${path}"/>`:''}<circle cx="${last[0]}" cy="${last[1]}" r="3"/></svg><small>${values.length>1?'Monthly history':'Opening level'}</small>`;
}
function hud() {
  const s = G.state, E = Engine, h = E.health(s);
  $('#hud-company').textContent = s.company;
  $('#hud-month-number').textContent = `MONTH ${String(s.month).padStart(2, '0')}`;
  $('#hud-month-label').textContent = `Month ${s.month} of 12 · ${C.monthNames[s.month - 1]} · ${(s.difficultyLabel || 'Founder').split(' ')[0]}`;
  $('#hud-dots').innerHTML = Array.from({ length: 12 }, (_, i) => { const x = s.history[i]; return `<i class="${x ? (x.profit >= 0 ? 'up' : 'down') : ''}${i === s.month - 1 && s.phase !== 'ended' ? ' now' : ''}" title="${C.monthNames[i]}"></i>`; }).join('');
  tween($('#st-cash'), G.shownCash, s.cash, v => inrc(v), 700); G.shownCash = s.cash;
  $('#st-cash').parentElement.classList.toggle('bad', s.cash < 300000);
  $('#st-aw').textContent = pct(s.awareness); $('#st-team').textContent = s.employees;
  hudTrend('trend-cash',[...s.history.map(x=>x.cash),s.cash]);
  hudTrend('trend-aw',[...s.history.map(x=>x.awareness),s.awareness]);
  hudTrend('trend-team',[...s.history.map(x=>x.employees),s.employees]);
  const mor = Math.round(s.morale); $('#st-morale').textContent = mor; $('#bar-morale').style.width = mor + '%'; $('#bar-morale').className = mor < 35 ? 'bad' : mor < 60 ? 'mid' : 'good';
  $('#st-health').textContent = h; $('#bar-health').style.width = h + '%'; $('#bar-health').className = h < 35 ? 'bad' : h < 60 ? 'mid' : 'good';
  updateRunway(s, Engine.preview(s, G.dec));
}
function updateRunway(s, forecast) {
  const burn = Math.max(0, -forecast.profit);
  const runway = burn ? Math.max(0, s.cash / burn) : 12;
  $('#st-runway').textContent = runway >= 12 ? '12+ mo' : `${runway.toFixed(1)} mo`;
  $('#runway-note').textContent = runway < 2 ? 'critical · protect cash' : runway < 4 ? 'tight · watch every spend' : 'at current burn rate';
  $('#st-runway').parentElement.classList.toggle('bad', runway < 2);
  const segments=$('#runway-segments');
  if(!segments.childElementCount) segments.innerHTML=Array.from({length:12},()=>'<i></i>').join('');
  [...segments.children].forEach((el,i)=>{el.className=i<Math.ceil(runway)?(runway<2?'critical':runway<4?'tight':'filled'):'';});
}

function renderGame(first) {
  const s = G.state; G.dec = Engine.sanitize(s, G.dec);
  hud();
  const sdesk = $('#founder-sprite'); if (sdesk) sdesk.innerHTML = pixelSprite(s.avatarId || 0);
  const fname = $('#founder-name'); if (fname) fname.textContent = s.founder;
  $('#dec-eyebrow').textContent = `Month ${s.month} of 12`; $('#dec-title').textContent = ['April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February', 'March'][s.month - 1];
  $('#btn-run').textContent = s.month === 12 ? 'Close the books' : `Run ${C.monthNames[s.month - 1]}`;
  $('#btn-run').disabled = s.phase !== 'decide';
  const L = Engine.limitsFor(s);
  $('#rg-price').value = G.dec.price; $('#rg-mkt').value = G.dec.marketing;
  $('#hire-min').textContent = L.hireMin; $('#hire-max').textContent = '+' + L.hireMax;
  live();
  if (G.tab === 'analytics') $('#charts').innerHTML = Charts.all(s);
  if (G.tab === 'journal') renderJournal();
}
function monthHeadline(s) {
  const last = s.history[s.history.length - 1];
  if (!last) return `${s.founder} opens ${s.company} with a two-person crew and one working prototype.`;
  const event = s.eventLog.filter(e => e.month === last.month).at(-1);
  if (event) return `${event.title}: ${event.choiceLabel.toLowerCase()} leaves its mark on the month.`;
  if (last.profit >= 100000) return `A strong month: ${s.company} banks ${inrc(last.profit)} after the bills.`;
  if (last.profit < 0) return `Cash alarm: the month closes ${inrc(Math.abs(last.profit))} in the red.`;
  if (last.lostSales > 0) return `${last.lostSales.toLocaleString('en-IN')} customers wanted a brewer your team could not make in time.`;
  return `The books close in the black. The team is still small, but the idea is moving.`;
}
function monthReview(s) {
  const r = Engine.preview(s, G.dec);
  if (r.lostSales > 30) return '“Loved the demo. Please make enough for the rest of us next time.”';
  if (r.profit < 0 && r.awareness > s.awareness) return '“The ads found us. Now we are waiting to see if the product is worth it.”';
  if (r.price > 700) return '“Beautiful little brewer. Had to think twice at checkout.”';
  if (r.price < 350) return '“That price is a steal. Is the next batch coming soon?”';
  if (r.unitsSold > 300) return '“My office has one now. The 4 p.m. chai queue is gone.”';
  return '“A proper cup without the station-stall wait. I would recommend it.”';
}
function renderCrew(s) {
  const r = Engine.preview(s, G.dec), count = Math.min((s.office || C.offices[0]).capacity, r.employees);
  const office = s.office || C.offices[0];
  $('#office-tier-label').textContent = `${office.label.toUpperCase()} · CAPACITY ${office.capacity}`;
  $('#office-rent').textContent = inr(office.rent); $('#office-headcount').textContent = `${r.employees} / ${office.capacity}`;
  $('#office-room').dataset.office = office.id;
  const roomDecor={
    garage:'<span class="decor-ac"></span><span class="decor-toolwall"></span><span class="decor-cabinet"></span><span class="decor-crate crate-a"></span><span class="decor-crate crate-b"></span><span class="decor-plant"></span>',
    studio:'<span class="decor-ac"></span><span class="decor-cabinet"></span><span class="decor-meeting-table"></span><span class="decor-lounge"></span><span class="decor-plant"></span>',
    loft:'<span class="decor-screen"></span><span class="decor-meeting-table"></span><span class="decor-cabinet"></span><span class="decor-lounge"></span><span class="decor-pendant"></span><span class="decor-pendant second"></span>',
    tower:'<span class="decor-screen"></span><span class="decor-conference"></span><span class="decor-reception"></span><span class="decor-plant"></span><span class="decor-pendant"></span><span class="decor-pendant second"></span>'
  };
  $('#room-upgrade').innerHTML=roomDecor[office.id]||roomDecor.garage;
  $('#office-room-company').textContent = `Inside ${s.company}`;
  $('#office-sprint').textContent = ['Get the prototype into real hands.','Turn early reviews into repeat orders.','Keep the team steady through monsoon.','Beat SipSprint on trust, not price.','Ship the Diwali batch before the lights go up.','Make the investor believe in the next year.','Keep quality high while orders climb.','Choose what kind of company this becomes.','Make every rupee in the ledger count.','Find a reason for customers to return.','Close the books without losing the team.','Write the last page of this first year.'][s.month - 1];
  $('#office-orders').textContent = `${r.demand.toLocaleString('en-IN')} customers in the forecast · ${inrc(r.revenue)} projected sales`;
  $('#office-capacity').textContent = `${r.capacity.toLocaleString('en-IN')} units`;
  $('#office-demand').textContent = `${r.regularSold.toLocaleString('en-IN')} / ${r.demand.toLocaleString('en-IN')}`;
  const served=Math.min(100,100*r.regularSold/Math.max(1,r.demand));
  $('#office-order-bar').style.width=`${served}%`;
  $('#office-order-bar').className=served<85?'strained':'';
  $('#office-order-note').textContent=r.lostSales>0?`${r.lostSales.toLocaleString('en-IN')} regular orders may wait`:'All regular demand fits this plan';
  $('#office-seats').innerHTML=Array.from({length:office.capacity},(_,i)=>`<i class="${i<r.employees?'occupied':''}"></i>`).join('');
  $('#office-morale-label').textContent = `${Math.round(r.morale)}%`;
  $('#office-morale-bar').style.width = `${r.morale}%`;
  $('#office-morale-bar').className = r.morale < 35 ? 'low' : r.morale < 60 ? 'mid' : '';
  const [mission, tip] = r.cash < 0 ? ['Cash emergency','This plan ends below zero. Reduce the burn or request the emergency loan.'] : r.lostSales > 50 ? ['Orders are outrunning the team',`${r.lostSales.toLocaleString('en-IN')} customers may have to wait. Balance headcount with demand.`] : r.profit < 0 ? ['Protect the runway','The forecast is in the red. Check your price, ads and team costs before closing the month.'] : ['A steady month is a good month','The team has room to build. Keep an eye on cash while awareness grows.'];
  $('#office-mission-title').textContent = mission;
  $('#office-mission').textContent = tip;
  $('.pulse-title').dataset.tone=r.cash<0?'bad':r.lostSales>50||r.profit<0?'warn':'good';
  $('#office-tip').textContent = 'Tap a teammate to hear their read from the floor.';
  const cast = $('#room-cast');
  cast.classList.toggle('crowded', count > 12);
  cast.dataset.office = office.id;
  const crewSprite=[4,2,0,3,1,5];
  cast.innerHTML = Array.from({length:count},(_,i)=>employeeAt(i)).map((p, i) => `<button class="room-person" type="button" data-crew-index="${i}" style="--slot:${i};--shirt:${['#ef82b2','#9c78e6','#63cdb9','#f1b35e','#7aa7e6','#c579d1'][i%6]}"><span class="room-talk">${esc(p.quirk)}</span><span class="workstation"><span class="sprite-wrap">${pixelSprite(crewSprite[i%crewSprite.length])}</span><i class="workstation-desk"><b></b></i></span><b>${esc(p.name.split(' ')[0])}</b><small>${esc(p.role)}</small></button>`).join('');
  $$('.room-person[data-crew-index]').forEach(b => { b.onclick = () => { const p=employeeAt(+b.dataset.crewIndex); const bubble=$('.room-talk',b); $$('.room-talk.show').forEach(open=>{clearTimeout(open._timer);open.classList.remove('show');}); bubble.classList.add('show'); clearTimeout(bubble._timer); bubble._timer=setTimeout(()=>bubble.classList.remove('show'),5000); $('#office-tip').textContent=`${p.name} · ${p.role} — ${p.quirk}`; }; });
  $('#office-room-company').onclick=()=>openRoster();
  const move=$('#btn-office-move'); move.onclick=moveOffice; move.disabled=!C.offices[C.offices.findIndex(o=>o.id===office.id)+1]||s.phase!=='decide';
  $('#btn-roster').onclick=openRoster; $('#btn-news').onclick=openNews;
}
// Small pixel illustrations give each service card a recognizable scene.
function serviceArt(box, kind) {
  const scenes={
    bank:`<path fill="#785574" d="M20 44h78v6H20zM27 38h64v6H27z"/><path fill="#e4ae78" d="M30 21h55v5H30zM26 18l32-13 32 13zM35 27h8v11h-8zm16 0h8v11h-8zm16 0h8v11h-8z"/><path fill="#ffe2a6" d="M33 17l25-10 25 10z"/><path fill="#e9bc79" d="M124 36h27v5h-27zm0 6h27v5h-27zm31-15h27v5h-27zm0 6h27v5h-27zm0 6h27v5h-27z"/>`,
    ca:`<path fill="#694c86" d="M25 10h54v42H25zM98 20h91v30H98z"/><path fill="#c0b7fa" d="M29 7h47v41H29z"/><path fill="#705894" d="M36 15h32v3H36zm0 8h32v3H36zm0 8h22v3H36zm0 8h13v3H36z"/><path fill="#a8a9f3" d="M105 36h12v10h-12zm18-8h12v18h-12zm18 3h12v15h-12zm18-11h12v26h-12z"/><path fill="#e1dcff" d="M105 34h12v3h-12zm18-8h12v3h-12zm36-8h12v3h-12z"/>`,
    web:`<path fill="#356e70" d="M24 9h170v42H24z"/><path fill="#89d9c4" d="M20 5h170v42H20z"/><path fill="#243c53" d="M24 15h162v28H24z"/><path fill="#446d78" d="M24 9h162v5H24z"/><path fill="#ffccae" d="M29 10h3v3h-3zm6 0h3v3h-3z"/><path fill="#73c9b6" d="M35 21h40v16H35zm51 0h63v4H86zm0 8h82v3H86zm0 6h50v3H86z"/>`,
    team:`<path fill="#744567" d="M19 45h178v5H19z"/><path fill="#f1a4ca" d="M32 28h30v17H32zm50 0h30v17H82zm50 0h30v17h-30z"/><path fill="#ffd3ab" d="M37 14h20v15H37zm50 0h20v15H87zm50 0h20v15h-20z"/><path fill="#64425c" d="M35 10h24v8H35zm50 0h24v8H85zm50 0h24v8h-24z"/><path fill="#fff0ce" d="M175 14h18v4h-18zm7-7h4v18h-4z"/>`
  };
  const heading=box.querySelector('h3');
  if(heading) heading.insertAdjacentHTML('afterend',`<div class="service-art art-${kind}" aria-hidden="true"><svg viewBox="0 0 220 58" shape-rendering="crispEdges">${scenes[kind]}</svg></div>`);
}
function renderLoan(s) {
  const box = $('#loan-card');
  if (s.loan) {
    const due = s.loan.monthsLeft * (s.loan.payment || C.loan.payment);
    box.innerHTML = `<p class="eyebrow">BANK OF VENTURE VALLEY</p><h3>${s.loan.monthsLeft ? 'Emergency loan active' : 'Loan paid in full'}</h3><p>Repayment this month: <b>${inr(s.loan.monthsLeft ? s.loan.payment : 0)}</b></p><small>${s.loan.monthsLeft} of ${C.loan.months} payments left · ${inrc(due)} remaining</small><div class="loan-progress"><i style="width:${100 * (C.loan.months - s.loan.monthsLeft) / C.loan.months}%"></i></div>`;
  } else {
    box.innerHTML = `<p class="eyebrow">BANK OF VENTURE VALLEY</p><h3>Need a little breathing room?</h3><p>Borrow ${inr(C.loan.amount)} once. Repay ${inr(C.loan.payment)} each month for ${C.loan.months} months (${inr(C.loan.payment * C.loan.months)} total).</p><button class="sm loan-button" id="btn-loan" type="button" ${s.phase !== 'decide' ? 'disabled' : ''}>Request emergency loan</button>`;
    $('#btn-loan').onclick = confirmLoan;
  }
  serviceArt(box,'bank');
}

function confirmLoan() {
  modal(`<p class="eyebrow">BANK OF VENTURE VALLEY</p><h2>Review the emergency loan</h2><p>Receive ${inr(C.loan.amount)} now. Six repayments of ${inr(C.loan.payment)} begin when this month closes, for ${inr(C.loan.payment*C.loan.months)} total.</p><p class="choice-undo-note">This is your one emergency loan for the year. Nothing changes until you confirm.</p><div class="actions"><button class="btn ghost" id="loan-back">Go back</button><button class="btn" id="loan-confirm">Confirm loan</button></div>`);
  $('#loan-back').onclick=closeModal; $('#loan-confirm').onclick=()=>{try{G.state=Engine.takeEmergencyLoan(G.state);save();closeModal();Sfx.play('coin');toast('₹3,00,000 deposited. Repayments begin at month close.','good');renderGame();}catch(e){closeModal();toast(e.message,'bad');}};
}
function renderManagement(s) {
  $('#accountant-card').innerHTML=s.accountant?`<p class="eyebrow">FINANCE DESK</p><h3>CA on the books</h3><p>Profit forecasts unlocked · ${inr(C.accountant.monthly)} monthly.</p>`:`<p class="eyebrow">FINANCE DESK</p><h3>Hire a CA</h3><p>${inr(C.accountant.setup)} setup · ${inr(C.accountant.monthly)}/mo.</p><button class="sm" id="btn-ca" ${s.phase!=='decide'?'disabled':''}>Bring in a CA</button>`;
  $('#website-card').innerHTML=s.website?`<p class="eyebrow">ONLINE STORE</p><h3>${esc(s.website.name)}.${esc(s.website.domain)}</h3><p>Your shop is live. Online reach is growing.</p>`:`<p class="eyebrow">ONLINE STORE</p><h3>Take Ecell online</h3><p>Build a small storefront · ₹45,000.</p><button class="sm" id="btn-web" ${s.phase!=='decide'?'disabled':''}>Build website</button>`;
  $('#salary-card').innerHTML=`<p class="eyebrow">TEAM CARE</p><h3>Individual pay</h3><p>Review each teammate’s pay and performance.</p><button class="sm" id="btn-raise" ${s.phase!=='decide'?'disabled':''}>Review salaries</button>`;
  serviceArt($('#accountant-card'),'ca'); serviceArt($('#website-card'),'web'); serviceArt($('#salary-card'),'team');
  if($('#btn-ca')) $('#btn-ca').onclick=()=>confirmAction('Hire a chartered accountant?',`Setup ${inr(C.accountant.setup)} and ${inr(C.accountant.monthly)} each month. Profit forecasts unlock after hiring.`,()=>Engine.hireAccountant(G.state));
  if($('#btn-web')) $('#btn-web').onclick=openWebsiteSetup;
  if($('#btn-raise')) $('#btn-raise').onclick=openSalaryManagement;
}
function confirmAction(title,desc,action) { modal(`<p class="eyebrow">COMPANY DECISION</p><h2>${title}</h2><p>${desc}</p><div class="actions"><button class="btn ghost" id="action-back">Go back</button><button class="btn" id="action-confirm">Confirm</button></div>`); $('#action-back').onclick=closeModal; $('#action-confirm').onclick=()=>{try{G.state=action();save();closeModal();renderGame();}catch(e){closeModal();toast(e.message,'bad');}}; }
function moveOffice() { const i=C.offices.findIndex(o=>o.id===(G.state.office||C.offices[0]).id), next=C.offices[i+1]; if(!next)return; modal(`<p class="eyebrow">A NEW CHAPTER FOR ECELL</p><h2>Move into the ${esc(next.label)}?</h2><p>${esc(next.note)} It fits ${next.capacity} people, costs ${inr(next.moveCost)} to move, and ${inr(next.rent)} rent each month.</p><p class="choice-undo-note">The office changes as soon as you confirm. Your team and company progress come with you.</p><div class="actions"><button class="btn ghost" id="move-back">Stay here</button><button class="btn" id="move-confirm">Make the move</button></div>`); $('#move-back').onclick=closeModal; $('#move-confirm').onclick=()=>{try{const upgraded=Engine.relocateOffice(G.state),room=$('#office-room');closeModal();room.classList.add('move-out');Sfx.play('move');window.setTimeout(()=>{G.state=upgraded;save();renderGame();room.classList.remove('move-out');room.classList.add('move-in');Sfx.play('good');toast(`Welcome to the ${next.label}. More room for the next chapter.`,'good');window.setTimeout(()=>room.classList.remove('move-in'),1000);},420);}catch(e){toast(e.message,'bad');}}; }
function openWebsiteSetup() { modal(`<p class="eyebrow">ECELL ONLINE</p><h2>Choose your web address</h2><label>Store name<input id="website-name" maxlength="24" value="${esc(G.state.company.toLowerCase().replace(/[^a-z0-9-]/g,''))}"></label><label>Domain<select id="website-domain">${C.website.domains.map(d=>`<option value="${d}">.${d}</option>`).join('')}</select></label><p>Website build: ${inr(C.website.setup)} · adds awareness and tracks online orders.</p><div class="actions"><button class="btn ghost" id="web-back">Go back</button><button class="btn" id="web-go">Build and launch</button></div>`); $('#web-back').onclick=closeModal; $('#web-go').onclick=()=>{try{G.state=Engine.launchWebsite(G.state,$('#website-name').value,$('#website-domain').value);save();closeModal();renderGame();toast('Your storefront is live!','good');}catch(e){toast(e.message,'bad');}}; }
function openRoster() { const names=Array.from({length:G.state.employees},(_,i)=>employeeAt(i)); modal(`<p class="eyebrow">ECELL · PEOPLE DIRECTORY</p><h2>Your team</h2><div class="roster-list">${names.map((p,i)=>`<article class="roster-person"><figure>${pixelSprite(i)}</figure><div><b>${esc(p.name)}</b><small>${esc(p.role)}</small><p>${esc(p.quirk)}</p><span>Focus ${p.stats[0]} · Craft ${p.stats[1]} · Reliability ${p.stats[2]} · ${inr(G.state.salary+(G.state.employeeRaises?.[i]||0))}/mo</span></div></article>`).join('')}</div><div class="actions"><button class="btn" id="roster-close">Back to office</button></div>` ,{wide:true}); $('#roster-close').onclick=closeModal; }
function openSalaryManagement() {
  const s=G.state, people=Array.from({length:s.employees},(_,i)=>employeeAt(i));
  modal(`<p class="eyebrow">TEAM CARE · PAY REVIEW</p><h2>Choose a teammate</h2><label>Employee<select id="salary-person">${people.map((p,i)=>`<option value="${i}">${esc(p.name)} · ${esc(p.role)}</option>`).join('')}</select></label><div id="salary-status" class="salary-status"></div><label>Monthly raise amount<input id="salary-amount" type="number" min="1000" max="20000" step="1000" value="5000"></label><p id="salary-cost-note"></p><div class="actions"><button class="btn ghost" id="salary-back">Go back</button><button class="btn" id="salary-confirm">Confirm raise</button></div>`);
  const update=()=>{const i=+$('#salary-person').value,p=people[i],current=s.salary+(s.employeeRaises?.[i]||0),raise=+$(`#salary-amount`).value;$('#salary-status').innerHTML=`<b>${esc(p.name)} · ${esc(p.role)}</b><span>Focus ${p.stats[0]} · Craft ${p.stats[1]} · Reliability ${p.stats[2]}</span><span>Current pay: ${inr(current)} / month · Morale: ${Math.round(s.morale)}%</span>`;$('#salary-cost-note').textContent=`New monthly pay: ${inr(current+raise)} · Company payroll rises by ${inr(raise)} each month.`;};
  $('#salary-person').onchange=update;$('#salary-amount').oninput=update;update();$('#salary-back').onclick=closeModal;$('#salary-confirm').onclick=()=>{try{s.employeeRaises=s.employeeRaises||{};const i=+$('#salary-person').value,amount=+$(`#salary-amount`).value;G.state=Engine.raiseEmployeeSalary(G.state,i,amount);save();closeModal();renderGame();toast(`${people[i].name} received a raise.`,'good');}catch(e){toast(e.message,'bad');}};
}
function openNews() { const s=G.state; modal(`<p class="eyebrow">CITYWIRE · NEWS AND COMMENTS</p><h2>What the city is saying</h2><article class="news-note"><small>MONTHLY HEADLINE</small><p>${esc(monthHeadline(s))}</p></article><article class="news-note"><small>CUSTOMER VOICE</small><p>${esc(monthReview(s))}</p></article><div class="actions"><button class="btn" id="news-close">Back to office</button></div>`); $('#news-close').onclick=closeModal; }
// Draw the price lab using actual prices, so the zero line and crossings share the same scale.
function priceLabChart(points, selected, best) {
  const w=620, h=290, p={l:78,r:20,t:25,b:48}, x0=points[0].price, x1=points[points.length-1].price;
  const min=Math.min(0,...points.map(c=>c.profit)), max=Math.max(0,...points.map(c=>c.profit));
  const raw=Math.max(1000,(max-min)/4), mag=Math.pow(10,Math.floor(Math.log10(raw)));
  const step=[1,2,2.5,5,10].map(n=>n*mag).find(n=>n>=raw)||10*mag;
  const lo=Math.floor(min/step)*step, hi=Math.max(lo+step,Math.ceil(max/step)*step);
  const X=v=>p.l+(v-x0)/(x1-x0)*(w-p.l-p.r), Y=v=>h-p.b-(v-lo)/(hi-lo)*(h-p.t-p.b);
  const line=points.map((c,i)=>`${i?'L':'M'}${X(c.price).toFixed(2)},${Y(c.profit).toFixed(2)}`).join(' ');
  const area=`${line} L${X(x1)},${Y(0)} L${X(x0)},${Y(0)} Z`;
  const crossings=[];
  points.forEach((c,i)=>{
    if(c.profit===0 && (i===0 || points[i-1].profit!==0)) crossings.push(c.price);
    if(i && c.profit*points[i-1].profit<0) {
      const a=points[i-1]; crossings.push(a.price+(c.price-a.price)*(-a.profit)/(c.profit-a.profit));
    }
  });
  let svg=`<svg class="price-lab-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Projected monthly profit by selling price. ${crossings.length?'Break-even crossing at approximately '+crossings.map(v=>inr(Math.round(v))).join(' and '):'No break-even crossing in this price range.'}"><defs><clipPath id="lab-positive"><rect x="${p.l}" y="${p.t}" width="${w-p.l-p.r}" height="${Math.max(0,Y(0)-p.t)}"/></clipPath><clipPath id="lab-negative"><rect x="${p.l}" y="${Y(0)}" width="${w-p.l-p.r}" height="${h-p.b-Y(0)}"/></clipPath></defs>`;
  for(let v=lo;v<=hi+step/100;v+=step) svg+=`<line class="lab-grid" x1="${p.l}" x2="${w-p.r}" y1="${Y(v)}" y2="${Y(v)}"/><text class="lab-tick" x="${p.l-9}" y="${Y(v)+4}" text-anchor="end">${esc(inrc(v))}</text>`;
  for(let i=0;i<=4;i++){const v=x0+(x1-x0)*i/4;svg+=`<line class="lab-grid vertical" x1="${X(v)}" x2="${X(v)}" y1="${p.t}" y2="${h-p.b}"/><text class="lab-tick" x="${X(v)}" y="${h-p.b+19}" text-anchor="middle">${esc(inr(v))}</text>`;}
  svg+=`<path d="${area}" class="lab-profit-fill" clip-path="url(#lab-positive)"/><path d="${area}" class="lab-loss-fill" clip-path="url(#lab-negative)"/><line class="lab-zero" x1="${p.l}" x2="${w-p.r}" y1="${Y(0)}" y2="${Y(0)}"/><path d="${line}" class="lab-line"/>`;
  crossings.forEach(v=>{const x=X(v),y=Y(0);svg+=`<g class="lab-break"><title>Break-even near ${esc(inr(Math.round(v)))}</title><path d="M${x},${y-7} l7,7 -7,7 -7,-7 Z"/><text x="${Math.max(p.l+29,Math.min(w-p.r-29,x))}" y="${Math.max(15,y-12)}" text-anchor="middle">B/E</text></g>`;});
  const dot=(c,cls,label)=>`<circle class="${cls}" cx="${X(c.price)}" cy="${Y(c.profit)}" r="5.5"><title>${esc(label)} · ${esc(inr(c.price))} · ${esc(inrc(c.profit))}</title></circle>`;
  svg+=dot(best,'lab-best','Best forecast')+dot(selected,'lab-current','Your price');
  svg+=`<text class="lab-axis" x="${(p.l+w-p.r)/2}" y="${h-5}" text-anchor="middle">Selling price per unit</text><text class="lab-axis" x="${p.l}" y="14">Monthly profit</text></svg>`;
  return {svg,crossings};
}
function mentorPanel(s,r,tips) {
  const portrait=`<svg viewBox="0 0 40 44" shape-rendering="crispEdges" aria-hidden="true"><path fill="#30243b" d="M9 9h22v22H9zM5 34h30v10H5z"/><path fill="#59364e" d="M10 5h18v3h4v18h-5V13H12v13H8V10h2z"/><path fill="#e9ae8d" d="M13 12h15v13h-3v4H15v-4h-3V15h1z"/><path fill="#694256" d="M10 10h19v5h-6v-3h-5v4h-8z"/><path fill="#42324e" d="M12 17h7v5h-7zm9 0h7v5h-7zm-2 1h3v2h-3z"/><path fill="#f8d9bc" d="M14 18h3v2h-3zm9 0h3v2h-3z"/><path fill="#c97979" d="M18 25h5v1h-5z"/><path fill="#e9ae8d" d="M17 28h8v5h-8z"/><path fill="#a77bd0" d="M8 34l8-4 5 5 5-5 8 4v10H8z"/><path fill="#f3b6d3" d="M16 30l5 5-3 5-5-8zm10 0-5 5 3 5 5-8z"/></svg>`;
  const signals=[['Cash cushion',r.cash<0?'Critical':r.cash<250000?'Narrowing':'Available',r.cash<0?'bad':r.cash<250000?'warn':'good'],['Capacity',r.lostSales>25?'Under pressure':'In range',r.lostSales>25?'warn':'good'],['Team morale',r.moraleDelta < -3?'Falling':r.moraleDelta>0?'Improving':'Steady',r.moraleDelta < -3?'warn':'info']];
  const labels={bad:'Urgent concern',warn:'Worth watching',good:'Positive signal',info:'Reflection'};
  return `<div class="mentor-profile"><div class="mentor-portrait">${portrait}</div><div><small>FOUNDER ADVISOR</small><b>Mentor Meera</b></div></div><div class="mentor-advice"><p class="mentor-heading">Meera’s read</p>${tips.map(t=>`<article class="mentor-tip ${t.tone}"><small>${labels[t.tone]||'Reflection'}</small><p>${esc(t.text)}</p></article>`).join('')}</div><div class="mentor-signals"><p class="mentor-heading">Plan signals</p>${signals.map(([name,value,tone])=>`<div><span>${name}</span><b class="${tone}">${value}</b></div>`).join('')}</div>`;
}
function forecastDashboard(s,r) {
  const num=n=>Math.round(n).toLocaleString('en-IN'), scale=Math.max(1,r.demand,r.capacity);
  const costs=[['Production',r.cogs,'#a89bea'],['Payroll',r.salaries,'#e68eb7'],['Rent',r.rent,'#efc580'],['Marketing',r.marketing,'#75cdb4'],['Hiring / exits',r.oneoff,'#85b9e4'],['CA fees',r.accountantFee,'#d0a3ec'],['Loan',r.loanPayment,'#f39b86']].filter(c=>c[1]>0);
  const total=Math.max(1,r.expenses);
  const bar=(label,value,width,cls)=>`<div class="fc-bar-row"><span>${label}</span><b>${num(value)}</b><i class="fc-track"><em class="${cls}" style="width:${width}%"></em></i></div>`;
  return `<div class="fc-section"><div class="fc-section-title"><b>Demand &amp; capacity</b><small>${num(r.unitsSold)} units sold</small></div>${bar('Buyers want',r.demand,100*r.demand/scale,'fc-demand')}${bar('You can make',r.capacity,100*r.capacity/scale,'fc-capacity')}${r.lostSales?`<p class="fc-alert">${num(r.lostSales)} buyers may go unserved.</p>`:''}${r.bulkUnits?`<p class="fc-note">Bulk order · ${num(r.bulkUnits)} units at ${inr(r.bulkPrice)}</p>`:''}</div>
  <div class="fc-section"><div class="fc-section-title"><b>Money flow</b><small>Monthly forecast</small></div><div class="fc-money"><span>Revenue <b>${inrc(r.revenue)}</b></span><span>Expenses <b>${inrc(r.expenses)}</b></span></div><div class="fc-stack" aria-label="Expense breakdown">${costs.map(c=>`<i style="width:${100*c[1]/total}%;background:${c[2]}" title="${c[0]} ${inrc(c[1])}"></i>`).join('')}</div><div class="fc-costs">${costs.map(c=>`<span><i style="background:${c[2]}"></i>${c[0]} <b>${inrc(c[1])}</b></span>`).join('')}</div>${s.website?`<p class="fc-note">Online orders · ${num(r.onlineUnits)} · ${inrc(r.onlineRevenue)}</p>`:''}${s.accountant?`<p class="fc-note">CA verified profit · <b>${inrc(r.profit)}</b></p>`:''}</div>
  <div class="fc-outlook"><div><small>Cash after month</small><b class="${r.cash<0?'fc-negative':''}">${inrc(r.cash)}</b></div><div><small>Team morale</small><b>${Math.round(s.morale)} → ${Math.round(r.morale)}</b><i class="fc-morale"><em style="width:${r.morale}%"></em></i></div></div>`;
}
function live() {
  const s = G.state, E = Engine, d = G.dec, r = E.preview(s, d), L = E.limitsFor(s);
  $('#out-price').textContent = inr(d.price);
  const dp = d.price - C.refPrice; $('#out-price-d').textContent = dp === 0 ? 'reference price' : (dp > 0 ? '+' : '-') + inr(Math.abs(dp)) + ' vs ₹500';
  $('#hint-price').textContent = d.price > 750 ? 'Meera: “At this end of the shelf, every detail has to earn its price.”' : d.price < 300 ? 'Meera: “A bargain can bring a crowd. Leave the company enough from each cup to serve them.”' : 'Meera: “This feels considered. Watch what customers do before you move it again.”';
  $('#out-team').textContent = `${s.employees} → ${r.employees}`;
  $('#hire-delta').textContent = d.hires === 0 ? 'Keep the team' : d.hires > 0 ? `Hire ${d.hires} (${inr(d.hires * C.hireCost)} onboarding, half productive this month)` : `Lay off ${-d.hires} (${inr(-d.hires * C.severance)} severance, morale drops)`;
  $('#hint-team').textContent = `Payroll ${inr(r.salaries)} a month. Capacity ${r.capacity.toLocaleString('en-IN')} units.`;
  $('#btn-hire-minus').disabled = d.hires <= L.hireMin; $('#btn-hire-plus').disabled = d.hires >= L.hireMax;
  $('#out-mkt').textContent = inr(d.marketing);
  $('#hint-mkt').textContent = `Awareness ${pct(s.awareness)} → ${pct(r.awareness)}. Awareness fades about 8% a month without ads.`;
  $('#viz-price').setAttribute('transform',`translate(${89+68*(d.price-C.limits.priceMin)/(C.limits.priceMax-C.limits.priceMin)} 0)`);
  $('#viz-price-label').textContent=d.price<C.refPrice?'Below reference':d.price>C.refPrice?'Above reference':'Reference price';
  $('#viz-team').innerHTML=Array.from({length:Math.min(6,r.employees)},(_,i)=>`<g transform="translate(${10+i*27} 0)"><path fill="#352b4b" d="M3 58h23v5H3z"/><path fill="#f1c4a0" d="M7 17h14v15H7z"/><path fill="#654667" d="M5 13h18v8H5z"/><path fill="${i>=s.employees?'#86dec1':'#a8a9f3'}" d="M5 33h18v17H5z"/><path fill="#695b8e" d="M7 50h6v9H7zm9 0h6v9h-6z"/></g>`).join('');
  $('#viz-team-label').textContent=`${r.employees} ${r.employees===1?'person':'people'}`;
  $('#viz-awareness').setAttribute('stroke-dasharray',`${Math.max(0,Math.min(1,r.awareness))*138.23} 139`);
  $('#viz-awareness-label').textContent=`${pct(s.awareness)} → ${pct(r.awareness)}`;
  updateRunway(s, r);
  renderLoan(s);
  renderCrew(s);
  // forecast
  $('#forecast').innerHTML = forecastDashboard(s,r);
  // Price lab: show the full projected profit curve with current and best-price markers.
  const cur = E.priceCurve(s, d);
  const best = cur.reduce((a, c) => (c.profit > a.profit ? c : a), cur[0]);
  const selected = cur.find(c => c.price === d.price) || cur.reduce((a, c) => Math.abs(c.price - d.price) < Math.abs(a.price - d.price) ? c : a, cur[0]);
  const lab=priceLabChart(cur,selected,best);
  $('#curve-chart').innerHTML = lab.svg + `<div class="lab-legend"><span><i class="lab-key-profit"></i>Profit</span><span><i class="lab-key-loss"></i>Loss</span><span><i class="lab-key-current"></i>Your price</span><span><i class="lab-key-best"></i>Best price</span><span><i class="lab-key-break"></i>Break-even</span></div>`;
  $('#curve-point-count').textContent = `${cur.length} price points`;
  const be=lab.crossings.length ? `Approx. ${lab.crossings.map(v=>inr(Math.round(v))).join(' / ')}` : cur.every(c=>c.profit>=0) ? 'Entire range' : 'Not reached';
  const beNote=lab.crossings.length ? 'Where monthly profit crosses ₹0. Check the forecast at the price you select.' : cur.every(c=>c.profit>=0) ? 'Every sampled price covers monthly costs.' : 'No sampled price covers monthly costs under this plan.';
  $('#curve-cap').innerHTML = `<div class="curve-stat"><span><i class="current-key"></i>Your price · ${inr(selected.price)}</span><b>${inrc(selected.profit)}</b><small>${selected.sold.toLocaleString('en-IN')} units · ${inrc(selected.revenue)} revenue</small></div><div class="curve-stat"><span><i class="best-key"></i>Best forecast · ${inr(best.price)}</span><b>${inrc(best.profit)}</b><small>${best.sold.toLocaleString('en-IN')} units · ${inrc(best.revenue)} revenue</small></div><div class="curve-stat lab-break-stat"><span><i class="lab-key-break"></i>Break-even price</span><b>${be}</b><small>${beNote} Monthly costs include payroll, rent, ads and any scheduled repayment.</small></div>`;
  $('#curve-box').hidden = !s.accountant; $('#forecast-locked').hidden = !!s.accountant;
  // advisor
  const tips = E.advice(s, d);
  $('#advisor').innerHTML = mentorPanel(s,r,tips);
  renderManagement(s); renderLoan(s);
}

function journalMarkup(s) {
  const h = s.history;
  let html = '<div class="tablewrap"><table class="jt"><thead><tr><th>Month</th><th>Price</th><th>Team</th><th>Ads</th><th>Demand</th><th>Sold</th><th>Revenue</th><th>Profit</th><th>Cash</th></tr></thead><tbody>';
  html += h.length ? h.map(x => `<tr><td>${x.label}</td><td>${inr(x.price)}</td><td>${x.employees}</td><td>${inrc(x.marketingSpend)}</td><td>${x.demand}</td><td>${x.unitsSold}</td><td>${inrc(x.revenue)}</td><td class="${x.profit >= 0 ? 'pos' : 'neg'}">${inrc(x.profit)}</td><td>${inrc(x.cash)}</td></tr>`).join('') : '<tr><td colspan="9" class="empty">Nothing yet. Run your first month.</td></tr>';
  html += '</tbody></table></div><h3 class="jh">Events and what you chose</h3>';
  html += s.eventLog.length ? '<ul class="evlog">' + s.eventLog.map(e => `<li class="${e.tag}"><b>${e.label} · ${esc(e.title)}</b><span>You chose: ${esc(e.choiceLabel)}</span><small>${esc(e.note)}</small></li>`).join('') + '</ul>' : '<p class="muted">No events yet. They arrive after a month closes.</p>';
  return html;
}
function renderJournal() { $('#journal').innerHTML = journalMarkup(G.state); }

// ---------- month flow ----------
function runMonth() {
  if (G.busy || G.state.phase !== 'decide') return;
  G.busy = true;
  try {
    const res = Engine.submitMonth(G.state, G.dec);
    G.state = res.state; save();
    Sfx.play(res.report.profit >= 0 ? 'coin' : 'bad');
    showReport(res.report);
  } catch (e) { toast(e.message, 'bad'); }
  G.busy = false;
}
function showReport(r) {
  const s = G.state, pf = r.profit >= 0;
  const line = (k, v, cls) => `<div class="rl ${cls || ''}"><span>${k}</span><b>${v}</b></div>`;
  const notes = [];
  if (r.lostSales > 25) notes.push(`${r.lostSales.toLocaleString('en-IN')} buyers left because you could only make ${r.capacity.toLocaleString('en-IN')}.`);
  if (r.bulkUnits) notes.push(`Bulk order filled: ${r.bulkUnits} units at ${inr(r.bulkPrice)}.`);
  if (r.seasonal > 1) notes.push(`Festive season lifted demand by ${Math.round((r.seasonal - 1) * 100)}%.`);
  if (r.costMult > 1) notes.push(`Supplier costs ran ${Math.round((r.costMult - 1) * 100)}% higher.`);
  if (r.moraleDelta < -4) notes.push(`The team is under strain (morale ${Math.round(r.moraleDelta)}).`);
  if (s.phase === 'ended') notes.push('The simulation has reached an ending.');
  modal(`<p class="eyebrow">${r.label} results</p><h2 class="rep-h ${pf ? 'good' : 'bad'}">${pf ? 'Profit' : 'Loss'} ${inr(r.profit)}</h2>
   <div class="rgrid">${line('Buyers wanted', r.demand.toLocaleString('en-IN'))}${line('Units sold', r.unitsSold.toLocaleString('en-IN'))}${line('Revenue', inr(r.revenue), 'good')}
  ${line('Materials', '-' + inr(r.cogs))}${line('Payroll', '-' + inr(r.salaries))}${line('Rent', '-' + inr(r.rent))}${line('Marketing', '-' + inr(r.marketingSpend))}${r.loanPayment ? line('Bank repayment', '-' + inr(r.loanPayment)) : ''}${r.oneoff ? line('Hiring and severance', '-' + inr(r.oneoff)) : ''}
   ${line('Cash now', inr(r.cash), r.cash < 300000 ? 'bad' : '')}${line('Awareness', pct(r.awareness))}</div>
   ${notes.length ? `<ul class="notes">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
   <div class="actions"><button class="btn" id="rep-next" autofocus>${s.phase === 'ended' ? 'See how it ended' : s.phase === 'event' ? 'Something happened...' : `On to ${C.monthNames[s.month - 1]}`}</button></div>`);
  $('#rep-next').onclick = () => { Sfx.play('click'); closeModal(); afterStep(); };
}
function afterStep() {
  const s = G.state;
  if (s.phase === 'ended') return toEnding();
  if (s.phase === 'event') return showEvent();
  const newHires = G.dec.hires;
  G.dec.hires = 0; save(); renderGame();
  if (newHires > 0) toast(`${newHires} new teammate${newHires > 1 ? 's' : ''} joined the studio!`, 'good');
}
function showEvent() {
  const ev = Engine.describeEvent(G.state); if (!ev) return afterStep();
  const cast = { investor: [5,'Meera Sen','your mentor','“An offer is only good if the company can live with it.”'], qualityComplaint: [5,'Tara Menon','quality lead','“The batch is ours. We have to own the fix.”'], breakdown: [0,'Ishaan Verma','workshop tech','“Give me one night and the right spare part.”'], supplier: [0,'Ishaan Verma','workshop tech','“The new quote is rough. I found one backup supplier.”'], viral: [1,'Kabir Sethi','growth lead','“Everyone saw the reel. Can we actually ship all those orders?”'], surpriseBulk: [4,'Aditi Rao','operations lead','“They want a rush batch. Let us check the team before we say yes.”'], priceWar: [5,'Meera Sen','your mentor','“Harsh wants a price fight. You get to decide whether to join.”'] }[ev.id] || [3,'Nisha Kulkarni','customer support','“The inbox is filling up. What should we tell people?”'];
  Sfx.play(ev.tag === 'good' ? 'good' : 'bad');
  modal(`<div class="event-signal"><i></i><span>FIELD REPORT</span><b>${C.monthNames[G.state.month - 1]} · MONTH ${String(G.state.month).padStart(2,'0')}</b></div><div class="event-character"><figure>${pixelSprite(cast[0])}</figure><div><p class="eyebrow">${esc(cast[1])} · ${esc(cast[2])}</p><p class="event-speech">${esc(cast[3])}</p></div></div><div class="ev-head ${ev.tag}"><span class="ev-ico">${icon(ev.icon)}</span><div><p class="eyebrow">${ev.tag === 'good' ? 'Opportunity' : 'Trouble'} · ${C.monthNames[G.state.month - 1]}</p><h2>${esc(ev.title)}</h2></div></div><p class="ev-desc">${esc(ev.desc)}</p>
   <div class="choice-heading"><b>YOUR CALL</b><span>Choose how the team responds</span></div><div class="choices">${ev.choices.map(c => `<button class="choice" data-c="${c.id}"><b>${esc(c.label)}</b><span>${esc(c.desc)}</span></button>`).join('')}</div>`);
  $('#dialog').classList.add('event-dialog', ev.tag === 'good' ? 'event-good' : 'event-bad');
  $('#overlay').classList.add('event-overlay');
  $$('.choice', $('#dialog')).forEach(b => { b.onclick = () => chooseEvent(b.dataset.c, ev); });
}
function chooseEvent(id, ev) {
  Sfx.play('click');
  const selected = ev.choices.find(c => c.id === id);
  modal(`<div class="event-character"><figure>${pixelSprite(1)}</figure><div><p class="eyebrow">CHOICE PREVIEW</p><p class="event-speech">“${esc(selected.label)}.”</p></div></div><div class="ev-head ${ev.tag}"><span class="ev-ico">${icon(ev.icon)}</span><div><p class="eyebrow">Before you decide</p><h2>${esc(selected.label)}</h2></div></div><p class="ev-desc">${esc(selected.desc)}</p><p class="choice-undo-note">Nothing changes until you confirm. You can go back and choose another option.</p><div class="actions"><button class="btn ghost" id="ev-change" type="button">Choose another option</button><button class="btn" id="ev-next" autofocus>Confirm choice</button></div>`);
  $('#dialog').classList.add('event-dialog', ev.tag === 'good' ? 'event-good' : 'event-bad');
  $('#overlay').classList.add('event-overlay');
  $('#ev-change').onclick = showEvent;
  $('#ev-next').onclick = () => {
    try { G.state = Engine.resolveEvent(G.state, id); } catch (e) { return toast(e.message, 'bad'); }
    save(); Sfx.play('good'); closeModal(); afterStep();
  };
}

// ---------- endings ----------
const END_COL = { bankrupt: '#ff4f8b', bootstrapped: '#ffc233', funded: '#9a86ff', zombie: '#6fe08a', acquihire: '#4cc9ff', burnout: '#ff6b35' };
function earnedBadges(s, pm) {
  const h = s.history, badges = [];
  if (h[0]?.profit >= 0) badges.push('First month in the green');
  if (h.length && h.every(x => x.fired === 0)) badges.push('Nobody left behind');
  if (s.loan && s.loan.monthsLeft === 0) badges.push('Loan paid in full');
  if (h.some(x => x.awareness >= .5)) badges.push('Word got around');
  if (pm.totals.units >= 1000) badges.push('One thousand cups');
  return badges.length ? badges : ['You made it to the final chapter'];
}
function investorVerdict(pm) {
  if (pm.totals.revenue >= 2500000 && pm.final.cash > 0) return '“Customers showed up and the company kept its footing. I would fund the next chapter—if you can prove those margins scale.”';
  if (pm.final.awareness >= .45) return '“The brand has a pulse. Now turn attention into repeat orders without letting payroll outrun the bank.”';
  if (pm.final.employees >= 6 && pm.final.cash < 300000) return '“You built a real team before you built enough runway. The next founder needs a tighter hiring plan.”';
  return '“The idea had a market, but the cash plan needed sharper timing. Keep the product, learn from the ledger, and make the next bet smaller.”';
}
function toEnding() {
  const s = G.state, pm = Engine.postMortem(s); if (!pm) return showTitle();
  show('scr-end'); const el = $('#scr-end'); el.style.setProperty('--end', END_COL[s.ending]);
  const reveal=$('#ending-reveal'); $('#ending-slam').textContent=pm.title; reveal.style.setProperty('--end',END_COL[s.ending]); reveal.classList.remove('active'); void reveal.offsetWidth; reveal.classList.add('active');
  Endings.start($('#cv-end'), s.ending); Sfx.play(['bootstrapped', 'funded', 'acquihire'].includes(s.ending) ? 'win' : 'lose');
  const st = (k, v) => `<div class="estat"><span>${k}</span><b>${v}</b></div>`;
  $('#end-card').innerHTML = `<p class="eyebrow">${esc(pm.kicker)}</p><h1 class="end-title">${esc(pm.title)}</h1><p class="end-narr">${esc(pm.narrative)}</p>
   <div class="estats">${st('Cash at the end', inrc(pm.final.cash))}${st('Total revenue', inrc(pm.totals.revenue))}${st('Total profit', inrc(pm.totals.profit))}${st('Units sold', pm.totals.units.toLocaleString('en-IN'))}${st('Team', pm.final.employees)}${st('Awareness', pct(pm.final.awareness))}${pm.final.funded ? st('Equity sold', Math.round(pm.final.equity * 100) + '%') : ''}${pm.final.payout ? st('Founder payout', inrc(pm.final.payout)) : ''}</div>
   <div class="end-cols"><section><h3>Decisions that shaped it</h3><ul>${pm.keyDecisions.map(d => `<li>${esc(d)}</li>`).join('')}</ul></section><section><h3>Lessons</h3><ul>${pm.lessons.map(d => `<li>${esc(d)}</li>`).join('')}</ul></section></div>
   <div class="grade"><b>${pm.grade}</b><span>Founder grade<br><small>${pm.score} / 100</small></span></div>
   <div class="badge-row" aria-label="Run achievements">${earnedBadges(s, pm).map(x => `<span>✦ ${esc(x)}</span>`).join('')}</div>
   <div class="actions"><button class="btn" id="btn-post">Read the post-mortem</button><button class="btn ghost" id="btn-again">Play again</button></div>`;
  $('#ending-charts').innerHTML = Charts.all(s);
  $('#ending-journal-content').innerHTML = journalMarkup(s);
  $('#archive-tab-analytics').onclick = () => { $('#ending-analytics').hidden = false; $('#ending-journal').hidden = true; $('#archive-tab-analytics').classList.add('on'); $('#archive-tab-journal').classList.remove('on'); };
  $('#archive-tab-journal').onclick = () => { $('#ending-analytics').hidden = true; $('#ending-journal').hidden = false; $('#archive-tab-journal').classList.add('on'); $('#archive-tab-analytics').classList.remove('on'); };
  $('#btn-post').onclick = () => { Sfx.play('click'); showPost(); };
  $('#btn-again').onclick = () => { Sfx.play('click'); clearSave(); showTitle(); };
}

function showPost() {
  const s = G.state, pm = Engine.postMortem(s); show('scr-post'); $('#scr-post').style.setProperty('--end', END_COL[s.ending]);
  const ul = a => `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
  const h = s.history;
  $('#post-body').innerHTML = `<header class="post-head"><p class="eyebrow">Post-mortem · ${esc(s.company)}</p><h1>${esc(pm.title)}</h1><p class="end-narr">${esc(pm.narrative)}</p></header>
  <div class="estats big">${[['Final cash', inr(pm.final.cash)], ['Total revenue', inr(pm.totals.revenue)], ['Total expenses', inr(pm.totals.expenses)], ['Net profit', inr(pm.totals.profit)], ['Units sold', pm.totals.units.toLocaleString('en-IN')], ['Buyers lost', pm.totals.lost.toLocaleString('en-IN')]].map(x => `<div class="estat"><span>${x[0]}</span><b>${x[1]}</b></div>`).join('')}</div>
  <div class="two"><article class="pm-card good"><p class="eyebrow">Highest-performing month</p><h3>${pm.best.label}: ${inr(pm.best.profit)}</h3><p>${pm.best.unitsSold.toLocaleString('en-IN')} units at ${inr(pm.best.price)}, team of ${pm.best.employees}, ${inrc(pm.best.marketingSpend)} of ads.</p></article>
  <article class="pm-card bad"><p class="eyebrow">Worst-performing month</p><h3>${pm.worst.label}: ${inr(pm.worst.profit)}</h3><p>${pm.worst.unitsSold.toLocaleString('en-IN')} units at ${inr(pm.worst.price)}, team of ${pm.worst.employees}, ${inrc(pm.worst.marketingSpend)} of ads.</p></article></div>
  <div class="two"><article class="pm-card bad"><p class="eyebrow">Biggest financial mistake</p><h3>${esc(pm.mistake.title)}</h3><p>${esc(pm.mistake.text)}</p></article><article class="pm-card good"><p class="eyebrow">Most effective decision</p><h3>${esc(pm.effective.title)}</h3><p>${esc(pm.effective.text)}</p></article></div>
  <h2 class="sec">Why it ended this way</h2>${ul(pm.reasons)}
  <article class="verdict-card"><p class="eyebrow">INVESTOR'S VERDICT</p><p>${esc(investorVerdict(pm))}</p></article>
  <h2 class="sec">The numbers behind it</h2><div class="charts">${Charts.card('Cash balance', 'Money in the bank at month end', { labels: h.map(x => x.label), fmt: inrc, series: [{ kind: 'area', color: 'sky', values: h.map(x => x.cash), name: 'cash' }] })}${Charts.card('Monthly profit / loss', 'Green earned, pink lost', { labels: h.map(x => x.label), fmt: inrc, series: [{ kind: 'bar', color: 'mint', signed: true, values: h.map(x => x.profit), name: 'profit' }] })}</div>
  <div class="three"><article class="pm-card"><h3>Hiring</h3>${ul(pm.hiring)}</article><article class="pm-card"><h3>Marketing</h3>${ul(pm.marketing)}</article><article class="pm-card"><h3>Pricing</h3>${ul(pm.pricing)}</article></div>
  <h2 class="sec">Events and their consequences</h2>${pm.events.length ? `<ul class="evlog">${pm.events.map(e => `<li class="${e.tag}"><b>${e.label} · ${esc(e.title)}</b><span>You chose: ${esc(e.choice)}</span><small>${esc(e.note)}</small></li>`).join('')}</ul>` : '<p class="muted">No events arrived before the end.</p>'}
  <h2 class="sec">Month by month</h2><div class="tablewrap"><table class="jt"><thead><tr><th>Month</th><th>Price</th><th>Team</th><th>Ads</th><th>Sold</th><th>Revenue</th><th>Profit</th><th>Cash</th><th>Morale</th></tr></thead><tbody>${h.map(x => `<tr><td>${x.label}</td><td>${inr(x.price)}</td><td>${x.employees}</td><td>${inrc(x.marketingSpend)}</td><td>${x.unitsSold}</td><td>${inrc(x.revenue)}</td><td class="${x.profit >= 0 ? 'pos' : 'neg'}">${inrc(x.profit)}</td><td>${inrc(x.cash)}</td><td>${Math.round(x.morale)}</td></tr>`).join('')}</tbody></table></div>
  <div class="actions"><button class="btn ghost" id="post-back">Back to the ending</button><button class="btn" id="post-again">Play again</button></div>`;
  $('#post-back').onclick = toEnding; $('#post-again').onclick = () => { clearSave(); showTitle(); };
}

// ---------- menu and help ----------
function help() {
  modal(`<p class="eyebrow">How to play</p><h2>Survive until March 31</h2><ul class="howto"><li><b>Pick three levers each month.</b> Price, team size and marketing. The forecast shows the exact result before you commit.</li><li><b>Demand</b> = market (3,000) x awareness x price effect x season. Lower prices sell more, with a margin cost.</li><li><b>Capacity</b> = people x 200 units, scaled by morale. New hires work at half speed for their first month.</li><li><b>Morale</b> falls when demand outruns your team or when you lay people off. Below 12 your people quit.</li><li><b>Events</b> arrive after each month with real trade-offs. Investors and buyers may offer ways to end the game early.</li><li>Cash below zero at month end means bankruptcy.</li></ul><div class="actions"><button class="btn" id="hp-ok" autofocus>Got it</button></div>`);
  $('#hp-ok').onclick = closeModal;
}
function menu() {
  modal(`<p class="eyebrow">Menu</p><h2>${esc(G.state ? G.state.company : 'VENTUREX')}</h2><div class="menu"><button class="btn ghost" id="mn-help">How to play</button><button class="btn ghost" id="mn-sound">${Sfx.on ? 'Turn sound off' : 'Turn sound on'}</button><button class="btn ghost" id="mn-title">Back to title (keeps this save)</button><button class="btn danger" id="mn-restart">Restart this company</button></div><div class="actions"><button class="btn ghost" id="mn-close">Close</button></div>`);
  $('#mn-help').onclick = help; $('#mn-close').onclick = closeModal;
  $('#mn-sound').onclick = () => { Sfx.toggle(); menu(); };
  $('#mn-title').onclick = () => { closeModal(); showTitle(); };
  let armed = false; $('#mn-restart').onclick = e => { if (!armed) { armed = true; e.target.textContent = 'Tap again to erase and restart'; return; } closeModal(); clearSave(); showTitle(); };
}

// ---------- wiring ----------
function boot(data) {
  const gameCursor = $('#game-cursor');
  const finePointer = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (gameCursor && finePointer && !reducedMotion) {
    let cursorFrame = 0, pointerPoint = null;
    const sparkLayer=$('#cursor-sparkles'), motionPreference=matchMedia('(prefers-reduced-motion: reduce)');
    const particles=sparkLayer && typeof Element.prototype.animate==='function' ? Array.from({length:32},()=>{
      const node=document.createElement('i'); node.className='cursor-particle'; sparkLayer.appendChild(node); return node;
    }) : [];
    const sparkColors=['#ffe6aa','#ff9fc8','#c5a6ff','#a2ead9'];
    let particleIndex=0, lastSpark=null;
    function spark(x,y,dx,dy,burst=false) {
      if(!particles.length || motionPreference.matches) return;
      const node=particles[particleIndex++%particles.length];
      if(node._sparkAnimation) node._sparkAnimation.cancel();
      const size=4+Math.random()*7;
      node.className='cursor-particle'+(Math.random()<.35?' shard':'');
      node.style.setProperty('--spark-size',`${size}px`);
      node.style.setProperty('--spark-color',sparkColors[Math.floor(Math.random()*sparkColors.length)]);
      const side=(Math.random()-.5)*(burst?70:24), travel=burst?12+Math.random()*36:8+Math.random()*19;
      const tx=dx*travel-dy*side, ty=dy*travel+dx*side;
      node._sparkAnimation=node.animate([
        {transform:`translate3d(${x}px,${y}px,0) scale(1)`,opacity:1},
        {transform:`translate3d(${x+tx*.45}px,${y+ty*.45}px,0) scale(.85)`,opacity:.9,offset:.45},
        {transform:`translate3d(${x+tx}px,${y+ty}px,0) scale(.15)`,opacity:0}
      ],{duration:burst?550:420,easing:'cubic-bezier(.12,.65,.35,1)'});
    }
    const drawCursor = () => {
      cursorFrame = 0;
      if (!pointerPoint) return;
      gameCursor.style.setProperty('--cursor-x', `${pointerPoint.x}px`);
      gameCursor.style.setProperty('--cursor-y', `${pointerPoint.y}px`);
    };
    document.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      if(!lastSpark) lastSpark={x:e.clientX,y:e.clientY};
      const dx=e.clientX-lastSpark.x, dy=e.clientY-lastSpark.y, distance=Math.hypot(dx,dy);
      if(distance>=9){
        const ux=dx/distance, uy=dy/distance, steps=Math.min(4,Math.floor(distance/9));
        for(let i=1;i<=steps;i++){
          const t=i/steps;
          spark(lastSpark.x+dx*t+5,lastSpark.y+dy*t+8,-ux,-uy);
        }
        gameCursor.style.setProperty('--cursor-tilt',`${Math.max(-8,Math.min(8,ux*8))}deg`);
        lastSpark={x:e.clientX,y:e.clientY};
      }
      pointerPoint = { x: e.clientX, y: e.clientY };
      document.body.classList.add('has-game-cursor');
      gameCursor.classList.remove('offscreen');
      if (!cursorFrame) cursorFrame = requestAnimationFrame(drawCursor);
    }, { passive: true });
    document.addEventListener('pointerdown',e=>{
      if(e.pointerType==='touch') return;
      for(let i=0;i<9;i++){const angle=i*Math.PI*2/9; spark(e.clientX+3,e.clientY+3,Math.cos(angle),Math.sin(angle),true);}
    },{passive:true});
    document.addEventListener('pointerover', e => {
      const target = e.target.closest?.('button,a,[role="button"],.difficulty-card,input[type="range"],select');
      const textTarget = e.target.closest?.('input:not([type="range"]):not([type="radio"]):not([type="checkbox"]),textarea,[contenteditable="true"]');
      gameCursor.classList.toggle('is-action', !!target);
      gameCursor.classList.toggle('is-text', !!textTarget);
    }, true);
    window.addEventListener('pointerleave', () => { gameCursor.classList.add('offscreen'); lastSpark=null; });
    window.addEventListener('pointerenter', () => gameCursor.classList.remove('offscreen'));
  }
  const titleScene = $('.title-office-scene');
  if (titleScene) {
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let pointerFrame = 0, pointerPoint = null;
    const paintDepth = () => {
      pointerFrame = 0;
      if (!pointerPoint) return;
      const r = titleScene.getBoundingClientRect();
      const x = (pointerPoint.x - r.left) / r.width - .5;
      const y = (pointerPoint.y - r.top) / r.height - .5;
      titleScene.style.setProperty('--far-x', `${-x * 3}px`);
      titleScene.style.setProperty('--far-y', `${-y * 2}px`);
      titleScene.style.setProperty('--mid-x', `${x * 5}px`);
      titleScene.style.setProperty('--mid-y', `${y * 4}px`);
      titleScene.style.setProperty('--near-x', `${x * 7}px`);
      titleScene.style.setProperty('--near-y', `${y * 5}px`);
    };
    const resetDepth = () => {
      pointerPoint = null;
      if (pointerFrame) cancelAnimationFrame(pointerFrame);
      pointerFrame = 0;
      ['far', 'mid', 'near'].forEach(layer => {
        titleScene.style.setProperty(`--${layer}-x`, '0px');
        titleScene.style.setProperty(`--${layer}-y`, '0px');
      });
    };
    titleScene.addEventListener('pointermove', e => {
      if (calm || e.pointerType === 'touch') return;
      pointerPoint = { x: e.clientX, y: e.clientY };
      if (!pointerFrame) pointerFrame = requestAnimationFrame(paintDepth);
    });
    titleScene.addEventListener('pointerleave', resetDepth);
  }
  $('#setup-form').addEventListener('submit', e => { e.preventDefault(); Sfx.play('click'); startNew(); });
  $('#btn-google-signin').addEventListener('click', async () => {
    Sfx.play('click');
    try {
      if (Cloud?.user) {
        await Cloud.signOut();
        updateSignInButton();
        showTitle();
        toast('Signed out. Your local save remains on this device.', 'good');
      } else {
        await Cloud?.signIn();
      }
    } catch (e) { toast(e.message || 'Google sign-in failed. Please try again.', 'bad'); }
  });
  $('#btn-continue').onclick = () => { Sfx.play('click'); resume(); };
  $$('.tab').forEach(b => { b.onclick = () => { Sfx.play('click'); setTab(b.dataset.tab); }; });
  $('#rg-price').addEventListener('input', e => { G.dec.price = +e.target.value; live(); });
  $('#rg-mkt').addEventListener('input', e => { G.dec.marketing = +e.target.value; live(); });
  $('#btn-hire-minus').onclick = () => { G.dec.hires--; G.dec = Engine.sanitize(G.state, G.dec); live(); };
  $('#btn-hire-plus').onclick = () => { G.dec.hires++; G.dec = Engine.sanitize(G.state, G.dec); live(); };
  $('#btn-run').onclick = () => { Sfx.play('click'); runMonth(); };
  $('#btn-help').onclick = help; $('#btn-menu').onclick = menu;
  $('#overlay').addEventListener('keydown', e => { if (e.key === 'Escape' && G.state?.phase !== 'event' && !$('#dialog').querySelector('.choice')) closeModal(); });
  if (data && data.state && data.state.v === 1) { G.state = data.state; G.dec = data.dec || G.dec; if (data.screen === 'game' && G.state.phase !== 'ended') { startPlay(); if (G.state.phase === 'event') showEvent(); return; } }
  showTitle();
}
try {
  const hot = window.claude && window.claude.hot;
  if (hot && typeof hot.snapshot === 'function') hot.snapshot(() => ({ state: G.state, dec: G.dec, screen: !$('#scr-game').hidden ? 'game' : 'title' }));
  const start = async d => {
    const result = await Cloud?.initialize();
    boot(d);
    updateSignInButton();
    if (result?.error) toast('Could not connect to cloud saves. You can still play on this device.', 'bad');
  };
  if (hot && typeof hot.ready === 'function') hot.ready(start); else start((hot && hot.data) || {});
} catch (e) { boot({}); }
