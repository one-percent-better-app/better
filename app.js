'use strict';

/* ---------- Gewohnheiten ----------
   Die Liste steht nicht im öffentlichen Code. Sie kommt aus dem Konto (oder in der Mac-App zuerst aus habits.js). */
let CATS = [], HABITS = [];
function useHabits(list) {
  const ok = Array.isArray(list) ? list.filter(c => ['nn', 'gd'].includes(c.id) && Array.isArray(c.habits)) : [];
  CATS = ok.map(c => ({ id: c.id, name: esc(c.name), habits: c.habits.filter(h => /^[\w-]+$/.test(h.id)).map(h => ({ id: h.id, name: esc(h.name) })) }));
  HABITS = CATS.flatMap(c => c.habits.map(h => ({ ...h, cat: c.id })));
}
const STRONG = 0.7; // ab 70 % gibt es deutlich mehr XP, und der Tag zählt für die Serie

/* ---------- Level-System: hier Werte anpassen ---------- */
const PERFECT_BONUS = 50;
// Unter 70 %: 5 XP pro Quest (bei 13 Quests). Ab 70 %: 50 XP plus 5 XP pro weiterem Prozentpunkt, 100 % = 200 XP plus Bonus
const xpFor = r => r < STRONG ? Math.round(r * 65) : 50 + Math.round((r - STRONG) * 500) + (r === 1 ? PERFECT_BONUS : 0);
// XP, die man auf Level n für das nächste Level braucht. Steigt mit jedem Level.
const cost = n => Math.round(10 * n ** 1.2) * 10;
const RANKS = [
  { id: 'E', name: 'E-Rang', from: 1 }, { id: 'D', name: 'D-Rang', from: 5 },
  { id: 'C', name: 'C-Rang', from: 10 }, { id: 'B', name: 'B-Rang', from: 18 },
  { id: 'A', name: 'A-Rang', from: 26 }, { id: 'S', name: 'S-Rang', from: 35 },
  { id: 'M', name: 'Monarch', from: 50 },
];
const rankOf = n => RANKS.filter(r => n >= r.from).pop();
function levelFrom(xp) {
  let n = 1, rest = xp;
  while (rest >= cost(n)) rest -= cost(n++);
  return { n, xp, rest, need: cost(n), rank: rankOf(n), next: RANKS.find(r => r.from > n) };
}

/* ---------- Speicher ---------- */
const KEY = 'one-percent-better-v1';
let state = { done: {}, wins: [], journal: {}, peak: 0 }; // peak = höchstes schon gefeiertes Level
let storageOk = true;
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === 'object') state = { done: s.done || {}, wins: s.wins || [], journal: s.journal || {}, peak: s.peak || 0 };
  } catch { storageOk = false; }
  loadSync();
  if (HABITS.length) state.peak ||= level().n;
}
function save() {
  track();
  try { localStorage.setItem(KEY, JSON.stringify(state)); localStorage.setItem(SYNC_KEY, JSON.stringify(S)); }
  catch { toast('Speichern hat nicht geklappt. Ist der private Modus an?'); }
}

/* ---------- Datum ---------- */
const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const today = () => add(new Date(), 0);
const monday = d => add(d, -((d.getDay() + 6) % 7));
const fmt = (d, o) => d.toLocaleDateString('de-DE', o);
function weekNo(d) {
  const t = add(monday(d), 3), first = add(monday(new Date(t.getFullYear(), 0, 4)), 3);
  return 1 + Math.round((t - first) / 6048e5);
}

/* ---------- Auswertung ---------- */
const isDone = (id, k) => (state.done[k] || []).includes(id);
const count = (k, cat) => HABITS.filter(h => (!cat || h.cat === cat) && isDone(h.id, k)).length;
const ratio = k => count(k) / HABITS.length;
const pct = x => Math.round(x * 100);
const firstDay = () => Object.keys(state.done).filter(k => state.done[k].length).sort()[0];
function range(from, to) {
  const out = [];
  for (let d = from; d <= to; d = add(d, 1)) out.push(key(d));
  return out;
}
const allDays = () => { const f = firstDay(); return f ? range(parse(f), today()) : []; };

const level = () => levelFrom(allDays().reduce((sum, k) => sum + xpFor(ratio(k)), 0));

// Läufe von Tagen, die eine Bedingung erfüllen. Der heutige Tag bricht die Serie noch nicht ab.
function streak(ok) {
  let cur = 0, best = 0;
  const t = key(today());
  for (const k of allDays()) {
    if (ok(k)) best = Math.max(best, ++cur);
    else if (k !== t) cur = 0;
  }
  return { cur, best };
}
function weekStats(start, cat) {
  const days = range(start, add(start, 6)).filter(k => k <= key(today()));
  const n = cat ? CATS.find(c => c.id === cat).habits.length : HABITS.length;
  const done = days.reduce((s, k) => s + count(k, cat), 0);
  return { done, total: n * days.length, r: days.length ? done / (n * days.length) : 0, days };
}

/* ---------- Bausteine ---------- */
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
const ICONS = {
  dashboard: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3"/><path d="M12 3.5v3M20.5 12h-3M12 20.5v-3M3.5 12h3"/>',
  track: '<rect x="3.5" y="3.5" width="17" height="17" rx="2"/><path d="M8 12.5l3 3 5.5-7"/>',
  wins: '<path d="M7.5 4h9v5a4.5 4.5 0 01-9 0zM7.5 5.5H4c0 3 1.2 4.7 3.8 5M16.5 5.5H20c0 3-1.2 4.7-3.8 5M12 13.5V20M8.5 20h7"/>',
  coach: '<path d="M4 5h16v11h-8.5L7 20v-4H4z"/><path d="M8.5 10.5h7"/>',
};
const NAV = [['dashboard', 'Dashboard'], ['track', 'Track'], ['wins', 'Wins'], ['coach', 'Coach']];
const segs = (n, on, cls) => `<div class="segs ${cls}" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < on ? 'on' : ''}"></i>`).join('')}</div>`;

/* ---------- Motivation unter dem Ring: eine Stufe pro erledigter Quest (0 bis 13) ---------- */
const HYPE = [
  'Dein Tag wartet. Hol dir die erste Quest.',
  'Der Anfang ist gemacht.',
  'Du bist im Spiel.',
  'Du kommst ins Rollen.',
  'Jetzt läuft es.',
  'Du wirst gerade stärker.',
  'Nicht nachlassen, du bist mittendrin.',
  'Jetzt erst recht.',
  'Du bist im Tunnel. Weiter so.',
  'Gleich wird es ein starker Tag.',
  'Starker Tag. Jetzt gibt es richtig XP.',
  'Beast Mode. Andere hätten längst aufgehört.',
  'Endgegner. Bring es zu Ende.',
  'Unaufhaltbar.',
];
const hype = r => HYPE[Math.floor(r * (HYPE.length - 1) + 1e-9)];

/* ---------- Reaktor: ein Segment pro Gewohnheit ---------- */
function arc(r, a0, a1) {
  const p = a => { const t = (a - 90) * Math.PI / 180; return `${(160 + r * Math.cos(t)).toFixed(2)} ${(160 + r * Math.sin(t)).toFixed(2)}`; };
  return `M${p(a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`;
}
function reactor(k) {
  const step = 360 / HABITS.length, r = pct(ratio(k));
  const parts = HABITS.map((h, i) =>
    `<path class="seg ${h.cat} ${isDone(h.id, k) ? 'on' : ''} ${justDone === h.id ? 'pop' : ''}" d="${arc(124, i * step + 2, (i + 1) * step - 2)}"><title>${h.name}</title></path>`).join('');
  return `<svg class="reactor" viewBox="0 0 320 320" role="img" aria-label="Heute ${count(k)} von ${HABITS.length} erledigt, ${r} Prozent">
    <circle class="ticks" cx="160" cy="160" r="149"/>
    ${parts}
    <circle class="hair" cx="160" cy="160" r="101"/>
    <circle class="sweep" cx="160" cy="160" r="101"/>
    <circle class="ticks fine" cx="160" cy="160" r="91"/>
    <text class="r-num" x="160" y="176">${r}<tspan class="r-pct" dx="3">%</tspan></text>
    <text class="r-sub" x="160" y="204">${count(k)} von ${HABITS.length}</text>
  </svg>`;
}

/* ---------- Treppe: jeder Tag ab 70 % ist eine Stufe, eine Stufe ist 1 % ---------- */
const steps = () => allDays().filter(k => ratio(k) >= STRONG).length;
const STAGE = 10, STEP_W = 40, STEP_H = 17; // Stufen pro Etappe, Maße einer Stufe
// Männchen aus Gelenken, bewegt wird es in styles.css. Nullpunkt sind die Füße.
const leg = c => `<g transform="translate(-1 -20)"><g class="leg ${c}"><path d="M0 0V10"/><g transform="translate(0 10)"><g class="shin ${c}"><path d="M0 0V8"/></g></g></g></g>`;
const arm = c => `<g transform="translate(1 -34)"><g class="arm ${c}"><path d="M0 0V9L9 6"/></g></g>`;
const HEAD = '<circle cx="2" cy="-46" r="6.5"/>', STAND = '<path d="M0-36L-1-20M-1-20L5-11 5-3M-1-20L-5-11-7-3"/>';
const over = d => `<path class="out" d="${d}"/><path d="${d}"/>`; // Arm mit dunklem Rand, damit er vor dem Kopf sichtbar bleibt
const POSES = {
  run: `<g class="bob">${arm('b')}${leg('b')}<path d="M1-36L-1-20"/><circle cx="3" cy="-46" r="6.5"/>${leg('a')}${arm('a')}</g>`,
  stand: `${STAND}<g class="breath"><path d="M0-34L-7-27-6-18M0-34L7-27 9-19"/>${HEAD}</g>`,
  wipe: `${STAND}<path d="M0-34L-7-27-6-18"/>${HEAD}<path d="M0-34L11-39"/><g transform="translate(11 -39)"><g class="fore">${over('M0 0L-8-9')}</g></g>
    <circle class="drop" cx="10" cy="-51" r="1.8"/><circle class="drop two" cx="9" cy="-53" r="1.5"/>`,
  breathe: `<path d="M-5-19L2-11-1-3M-5-19L-7-11-9-3"/><g class="pant"><path d="M6-32L-5-19M6-32L8-22 2-13"/><circle cx="12" cy="-38" r="6.5"/></g><circle class="drip" cx="17" cy="-31" r="1.8"/>`,
  look: `${STAND}<g class="gaze"><path d="M0-34L-9-28-3-21"/>${HEAD}${over('M0-34L11-38 7-50 14-51')}</g>`,
  proud: `<path d="M0-36V-20L6-11 7-3M0-20L-6-11-7-3"/><g class="breath"><circle cy="-46" r="6.5"/><path d="M0-34L10-28 3-21M0-34L-10-28-3-21"/></g>`,
  cheer: '<g class="jump"><path d="M0-36V-20L6-11 7-3M0-20L-6-11-7-3"/><circle cy="-46" r="6.5"/><g transform="translate(0 -34)"><g class="wave a"><path d="M0 0L10-8 12-18"/></g><g class="wave b"><path d="M0 0L-10-8-12-18"/></g></g></g>',
};
// Ablauf je nach Stand: [Bewegung, Sekunden, neuer Spruch?]. Ein Durchgang dauert 20 Sekunden:
// Das Männchen bleibt kurz stehen und sagt etwas Neues, dann bewegt es sich weiter.
const SAY_SEC = 20;
const MOODS = {
  work: [['stand', 2, true], ['run', 18], ['stand', 2, true], ['wipe', 5], ['run', 13],
    ['stand', 2, true], ['look', 5], ['run', 13], ['stand', 2, true], ['breathe', 5], ['run', 13]],
  done: [['stand', 2, true], ['cheer', 4.5], ['proud', 4], ['cheer', 4.5], ['run', 5],
    ['stand', 2, true], ['cheer', 4], ['run', 5], ['cheer', 4], ['proud', 5]],
  flag: [['stand', 2, true], ['cheer', 4.5], ['look', 4], ['proud', 4.5], ['wipe', 5],
    ['stand', 2, true], ['look', 5], ['cheer', 4], ['proud', 5], ['wipe', 4]], // auf der Fahnenstufe, heute noch keine 70 %
};
/* Sprüche in der Sprechblase, alle vom Nutzer: kurz halten, höchstens etwa 32 Zeichen */
const SAY = {
  work: ['Sky is the limit!', 'Immer weiter!', 'Von nichts kommt nichts.', 'Aufgeben ist keine Option.'],
  done: ['Weiteren Tag geschafft!', 'Innerer Schweinehund? No chance!', 'Genau so weiter!', 'Everyday, keep going!', 'Keep showing up. Always.'],
  flag: ['Harte Arbeit zahlt sich aus!', 'Never doubt yourself!', 'Discipline is key!', 'Nobody cares, work harder!', 'Discipline > Motivation'],
};
let said = []; // schon gesagt: Erst wenn alle dran waren, geht es von vorn los
function phrase(name) {
  const n = steps(), pool = SAY[n && n % STAGE === 0 ? 'flag' : name];
  let fresh = pool.filter(t => !said.includes(t));
  if (!fresh.length) {
    fresh = pool.filter(t => t !== said[said.length - 1]);
    said = said.filter(t => !pool.includes(t));
  }
  const text = fresh[Math.floor(Math.random() * fresh.length)];
  said.push(text);
  return text;
}
// Sprechblase über dem Kopf. Sie bleibt im Bild und links von der Fahne.
function speak(text, age = 0) {
  const g = document.getElementById('bubble');
  if (!g) return;
  if (!text) { g.innerHTML = ''; return; }
  g.innerHTML = `<g class="say" style="animation-duration:${SAY_SEC}s;animation-delay:${-age}ms"><path/><text y="-79">${text}</text></g>`;
  const [path, label] = g.firstChild.children, x = +g.dataset.x, w = label.getComputedTextLength() + 24;
  const left = Math.min(Math.max(x - w * x / 440, 2, x + 20 - w), 440 - w) - x, right = left + w;
  label.setAttribute('x', left + w / 2);
  path.setAttribute('d', `M${left + 7}-100H${right - 7}q7 0 7 7v16q0 7-7 7H8L2-63-3-70H${left + 7}q-7 0-7-7v-16q0-7 7-7z`);
}
let moodName, moodKey, moodAt = 0, moodSince = 0, moodTimer, sayText, saySince = 0;
function mood(next) {
  clearTimeout(moodTimer);
  const el = document.getElementById('hero'), n = steps(), now = Date.now();
  if (!el) return;
  const name = ratio(key(today())) >= STRONG ? 'done' : n && n % STAGE === 0 ? 'flag' : 'work';
  const list = MOODS[name], k = `${name} ${count(key(today()))}`;
  let fresh = next;
  if (k !== moodKey || (!next && now - moodSince > list[moodAt][1] * 1000)) {
    // Neuer Stand (z. B. Quest abgehakt) oder länger weg gewesen: Durchgang mit neuem Spruch beginnen
    if (name !== moodName) moodAt = 0;
    while (!list[moodAt][2]) moodAt--;
    moodName = name; moodKey = k; fresh = true;
  } else if (next) moodAt = (moodAt + 1) % list.length;
  const [pose, sec, talk] = list[moodAt];
  if (fresh) moodSince = now;
  if (fresh && talk) { sayText = phrase(name); saySince = now; }
  el.dataset.pose = pose;
  if ((fresh && talk) || !document.querySelector('.say')) speak(sayText, now - saySince);
  moodTimer = setTimeout(mood, Math.max(0, sec * 1000 - (now - moodSince)), true);
}
// Zielflagge: 4 x 3 Karos, jedes zweite hell auf lila Grund
const CHECKS = Array.from({ length: 12 }, (_, i) => [i % 4, Math.floor(i / 4)]).filter(([c, r]) => (c + r) % 2).map(([c, r]) => `M${c * 7} ${r * 7}h7v7h-7z`).join('');
function stairs() {
  const n = steps(), base = n ? Math.floor((n - 1) / STAGE) * STAGE : 0, pos = n - base, goal = base + STAGE;
  const y = i => 244 - i * STEP_H, atTop = pos === STAGE;
  const blocks = Array.from({ length: STAGE + 1 }, (_, i) => {
    const w = i === STAGE ? 72 : STEP_W, cls = i <= pos ? 'done' : i === pos + 1 ? 'next' : '';
    return `<g class="${cls}" style="--s:${(i / STAGE).toFixed(1)}"><rect x="${i * STEP_W}" y="${y(i)}" width="${w - 3}" height="${262 - y(i)}"/><path d="M${i * STEP_W} ${y(i) + 1.5}h${w - 3}"/></g>`;
  }).join('');
  const missing = Math.ceil(HABITS.length * STRONG) - count(key(today()));
  return `<svg class="stairs" viewBox="0 -28 472 290" role="img" aria-label="${n} Prozent besser als am Start, die Fahne steht bei ${goal} Prozent">
      ${blocks}
      <g class="flag"><path d="M443 ${y(STAGE)}v-58"/><g transform="translate(443 ${y(STAGE) - 57})"><g class="cloth"><rect width="28" height="21" rx="1"/><path d="${CHECKS}"/></g></g></g>
      ${Array.from({ length: Math.min(pos, STAGE - 1) + 1 }, (_, i) => `<text class="${i === pos ? 't-now' : 't-done'}" x="${i * STEP_W + 18.5}" y="${y(i) + (i ? 20 : 15)}">${base + i}%</text>`).join('')}
      ${atTop ? '' : `<text class="t-next" x="${(pos + 1) * STEP_W + 18.5}" y="${y(pos + 1) - 8}">+1%</text>`}
      <text class="t-goal" x="${STAGE * STEP_W + 34.5}" y="${y(STAGE) + 25}">${goal}%</text>
      <g transform="translate(${pos * STEP_W + 17} ${y(pos)})"><g class="hero" id="hero">${Object.entries(POSES).map(([k, p]) => `<g class="pose ${k}">${p}</g>`).join('')}</g><g id="bubble" data-x="${pos * STEP_W + 17}"></g></g>
    </svg>
    <div class="st-info"><b>+${n} %</b><span>besser als am Start</span><span>${atTop ? `Etappe ${goal / STAGE} geschafft` : `Noch ${goal - n} % bis zur Fahne`}</span></div>
    <p class="hint">${missing > 0 ? `Heute noch ${plural(missing, 'Quest', 'Quests')}, dann steigst du 1 % höher.` : 'Heute geschafft: 1 % besser als gestern.'}</p>`;
}
// Das Männchen steigt sichtbar von der alten auf die neue Stufe (oder wieder herunter),
// aber erst, wenn die Treppe auf dem Bildschirm zu sehen ist.
let climbFrom = null, climbWatch;
function climb() {
  climbWatch?.disconnect();
  const el = document.getElementById('hero');
  if (!el || climbFrom === null) return;
  const d = steps() - climbFrom;
  if (!d || matchMedia('(prefers-reduced-motion: reduce)').matches) { climbFrom = null; return; }
  const x = -d * STEP_W, y = d * STEP_H;
  const move = el.animate([
    { transform: `translate(${x}px, ${y}px)` },
    { transform: `translate(${x / 2}px, ${Math.min(y, 0) - 16}px)`, offset: 0.55 },
    { transform: 'translate(0, 0)' },
  ], { duration: 900, delay: 300, easing: 'ease-in-out', fill: 'backwards' });
  move.pause();
  move.onfinish = () => { climbFrom = null; moodName = moodKey = null; mood(); };
  climbWatch = new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); clearTimeout(moodTimer); el.dataset.pose = 'run'; speak(); move.play(); } }, { threshold: 0.6 });
  climbWatch.observe(el.closest('svg'));
}
function heatmap() {
  const t = today(), start = add(monday(t), -7 * 15), tk = key(t);
  const cells = range(start, add(start, 111)).map(k => {
    if (k > tk) return '<i class="off"></i>';
    const r = ratio(k);
    return `<i class="${k === tk ? 'now' : ''}" style="--v:${r.toFixed(2)}" title="${fmt(parse(k), { weekday: 'short', day: 'numeric', month: 'short' })}: ${pct(r)} %"></i>`;
  }).join('');
  return `<div class="heat" role="img" aria-label="Erfüllung der letzten 16 Wochen">${cells}</div>
    <div class="legend"><span>Vor 16 Wochen</span><span>Heute</span></div>`;
}

/* ---------- Zitat und Level ---------- */
function quoteBlock() {
  const q = quoteFor(today());
  return `<figure class="quote"><blockquote>${q.name ? `„${q.text}“` : q.text}</blockquote>${q.name ? `<figcaption>${q.name}</figcaption>` : ''}</figure>`;
}
const badge = (r, cls = '') => `<svg class="rank ${cls}" viewBox="0 0 64 72" aria-hidden="true"><path class="r-out" d="M32 2l28 16v36L32 70 4 54V18z"/><path class="r-in" d="M32 9l22 12.5v29L32 63 10 50.5v-29z"/><text x="32" y="46">${r.id}</text></svg>`;
const nf = x => x.toLocaleString('de-DE');
function levelPanel() {
  const l = level(), n = count(key(today())), got = xpFor(n / HABITS.length);
  const next = xpFor((n + 1) / HABITS.length) - got;
  const msg = n === HABITS.length ? `Heute +${got} XP. Alle Quests geschafft` : `Heute +${got} XP. <span class="nw">Nächste Quest: +${next} XP</span>`;
  return `<section class="panel level">
    ${badge(l.rank)}
    <div class="lv-main">
      <div class="lv-top"><h2>Level ${l.n}</h2><span>${l.rank.name}</span><b>${nf(l.rest)} / ${nf(l.need)} XP</b></div>
      <div class="xp" role="progressbar" aria-label="XP bis Level ${l.n + 1}" aria-valuemin="0" aria-valuemax="${l.need}" aria-valuenow="${l.rest}"><i style="width:${l.rest / l.need * 100}%"></i></div>
      <div class="lv-sub"><span>${msg}</span>${l.next ? `<span>${l.next.name} ab Level ${l.next.from}</span>` : ''}</div>
    </div></section>`;
}
function ranksPanel() {
  const l = level();
  return `<section class="panel"><h2>Ränge <small>${nf(l.xp)} XP gesamt</small></h2>
    <p class="hint">Jede Quest bringt XP. Ab ${pct(STRONG)} % am Tag gibt es deutlich mehr, bei 100 % sind es ${xpFor(1)} XP. Jedes Level braucht mehr XP als das davor.</p>
    <ol class="ranks">${RANKS.map(r => `<li class="${l.n >= r.from ? 'got' : ''}" ${r === l.rank ? 'aria-current="step"' : ''}>${badge(r)}<b>${r.name}</b><small>Level ${r.from}</small></li>`).join('')}</ol></section>`;
}
function celebrate(before) {
  const l = level();
  if (l.n <= state.peak) return false;
  state.peak = l.n; save();
  const up = l.rank !== rankOf(before), d = document.getElementById('levelup');
  d.innerHTML = `<p class="lu-sys">System</p>${badge(l.rank)}
    <h2 id="luTitle">${up ? `Aufstieg: ${l.rank.name}` : 'Level Up'}</h2>
    <p class="lu-n"><span>${before}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg><b>${l.n}</b></p>
    <p>${up ? 'Du hast einen neuen Rang erreicht.' : 'Du bist stärker als gestern.'} Noch ${nf(l.need - l.rest)} XP bis Level ${l.n + 1}.</p>
    <form method="dialog"><button>Weiter</button></form>`;
  d.showModal();
  return true;
}

/* ---------- Seiten ---------- */
let weekStart = monday(today()), justDone = null;

const head = (title, sub, extra = '') => `<div class="head"><div><h1>${title}</h1><p>${sub}</p></div>${extra}</div>`;

function vDashboard() {
  const t = today(), k = key(t), s = streak(d => ratio(d) >= STRONG), w = weekStats(monday(t)), prev = weekStats(add(monday(t), -7));
  const left = HABITS.length - count(k), nnLeft = CATS[0].habits.length - count(k, 'nn');
  const msg = !left ? 'Alles erledigt. Perfekter Tag.'
    : !nnLeft ? `Höchste Priorität geschafft. Noch ${left} für den perfekten Tag.`
    : `Noch ${plural(nnLeft, 'Quest', 'Quests')} mit höchster Priorität offen.`;
  const list = CATS.map(c => `<div class="quick ${c.id}">
      <h3>${c.name}<b>${count(k, c.id)}/${c.habits.length}</b></h3>
      ${c.habits.map(h => `<button class="chk" data-t="${h.id}|${k}" aria-pressed="${isDone(h.id, k)}"><span class="box ${justDone === h.id ? 'pop' : ''}">${CHECK}</span>${h.name}</button>`).join('')}
    </div>`).join('');
  return quoteBlock() + head('Dashboard', fmt(t, { weekday: 'long', day: 'numeric', month: 'long' })) + levelPanel() + `
  <section class="focus panel hud">
    <div class="core" style="--p:${ratio(k).toFixed(2)}">${reactor(k)}<p class="hype ${justDone ? 'pop' : ''}">${hype(ratio(k))}</p><p class="open">${msg}</p></div>
    <div class="quicks">${list}</div>
  </section>
  <section class="stats panel">
    <div><span>Serie</span><b>${s.cur}</b><small>${s.cur === 1 ? 'Tag' : 'Tage'} ab ${pct(STRONG)} %, Rekord ${s.best}</small></div>
    <div><span>Diese Woche</span><b>${pct(w.r)}<em>%</em></b><small>${prev.done ? `Letzte Woche ${pct(prev.r)} %` : `${w.done} von ${w.total} Quests`}</small></div>
    <div><span>Perfekte Tage</span><b>${allDays().filter(d => ratio(d) === 1).length}</b><small>Alle ${HABITS.length} Gewohnheiten</small></div>
    <div><span>Quests gesamt</span><b>${total()}</b><small>Seit dem ersten Tag</small></div>
  </section>
  <div class="two">
    <section class="panel"><h2>1 Stufe = 1 % besser</h2><p class="hint">An jedem Tag ab ${pct(STRONG)} % steigst du eine Stufe höher.</p>${stairs()}</section>
    <section class="panel"><h2>Verlauf</h2><p class="hint">Je heller, desto mehr hast du an dem Tag geschafft.</p>${heatmap()}</section>
  </div>`;
}
const total = () => HABITS.reduce((s, h) => s + Object.values(state.done).filter(a => a.includes(h.id)).length, 0);

function vTrack() {
  const t = today(), tk = key(t), days = range(weekStart, add(weekStart, 6)), end = add(weekStart, 6);
  const current = key(weekStart) === key(monday(t));
  const nav = `<div class="weeknav">
    <button data-w="-7" aria-label="Vorherige Woche"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5"/></svg></button>
    <button data-w="0" class="now" ${current ? 'disabled' : ''}>Diese Woche</button>
    <button data-w="7" aria-label="Nächste Woche" ${current ? 'disabled' : ''}><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg></button></div>`;
  const cols = days.map((k, i) => {
    const f = k > tk, p = pct(ratio(k));
    return `<th scope="col" class="${k === tk ? 'today' : ''} ${f ? 'future' : ''}"><span>${DAYS[i]}</span><small>${parse(k).getDate()}.</small><b>${f ? '–' : p + '<em>%</em>'}</b><i class="bar"><u style="width:${f ? 0 : p}%"></u></i></th>`;
  }).join('');
  const body = CATS.map(c => `<tbody class="${c.id}">
    <tr class="cat"><th colspan="8" scope="rowgroup"><span>${c.name}</span></th></tr>
    ${c.habits.map(h => `<tr><th scope="row">${h.name}</th>${days.map(k => `<td class="${k === tk ? 'today' : ''}"><button class="cell ${justDone === h.id + k ? 'pop' : ''}" data-t="${h.id}|${k}" aria-pressed="${isDone(h.id, k)}" ${k > tk ? 'disabled' : ''} aria-label="${h.name}, ${fmt(parse(k), { weekday: 'long', day: 'numeric', month: 'long' })}">${CHECK}</button></td>`).join('')}</tr>`).join('')}
  </tbody>`).join('');
  const cards = CATS.map(c => {
    const s = weekStats(weekStart, c.id);
    const per = c.habits.map(h => ({ name: h.name, n: s.days.filter(k => isDone(h.id, k)).length })).sort((a, b) => b.n - a.n);
    const hi = per[0], lo = per[per.length - 1];
    return `<section class="panel sum ${c.id}">
      <h2>${c.name}</h2>
      <div class="sum-main"><b>${pct(s.r)}<em>%</em></b><span>${s.done} von ${s.total} erledigt</span></div>
      ${segs(28, Math.round(s.r * 28), c.id)}
      <dl><div><dt>Stärkste</dt><dd>${hi.n ? `${hi.name} <i>${hi.n}×</i>` : 'Noch keine'}</dd></div>
      <div><dt>Braucht Fokus</dt><dd>${!s.done ? 'Noch offen' : lo.n === s.days.length ? 'Keine, alles erledigt' : `${lo.name} <i>${lo.n}×</i>`}</dd></div></dl>
    </section>`;
  }).join('');
  return head('Track', `KW ${weekNo(weekStart)}, ${fmt(weekStart, { day: 'numeric', month: 'short' })} bis ${fmt(end, { day: 'numeric', month: 'short', year: 'numeric' })}`, nav) + `
    <section class="panel gridwrap"><table class="week"><thead><tr><th class="corner" scope="col">Tagesquote</th>${cols}</tr></thead>${body}</table></section>
    <div class="two">${cards}</div>`;
}

function milestones() {
  const days = allDays(), strong = streak(d => ratio(d) >= STRONG).best, nn = streak(d => count(d, 'nn') === CATS[0].habits.length).best;
  const perfect = days.filter(d => ratio(d) === 1).length, sum = total();
  return [
    ['Erster Schritt', 'Erste Gewohnheit abgehakt', sum, 1],
    ['Fundament', 'Alle Quests mit höchster Priorität an einem Tag', nn, 1],
    ['Perfekter Tag', `Alle ${HABITS.length} Gewohnheiten an einem Tag`, perfect, 1],
    ['Momentum', `3 Tage am Stück ab ${pct(STRONG)} %`, strong, 3],
    ['Eiserne Woche', '7 Tage am Stück alles mit höchster Priorität', nn, 7],
    ['Dreistellig', '100 Quests geschafft', sum, 100],
    ['Neuer Standard', `30 Tage am Stück ab ${pct(STRONG)} %`, strong, 30],
    ['Maschine', '1.000 Quests geschafft', sum, 1000],
  ];
}
/* Journal: pro Tag { wins: 3 Texte, plan: 3 Vorhaben für diesen Tag, ok: erledigte Vorhaben } */
let journalDay = today();
const entry = k => ({ wins: ['', '', ''], plan: ['', '', ''], ok: [false, false, false], ...state.journal[k] });
function saveEntry(k, e) {
  if ([...e.wins, ...e.plan].some(t => t.trim())) state.journal[k] = e;
  else delete state.journal[k];
  save();
}
const WIN_HINTS = ['Was ist dir gelungen?', 'Was hat dich weitergebracht?', 'Worauf bist du stolz?'];
const PLAN_HINTS = ['Das Wichtigste zuerst', 'Was bringt dich weiter?', 'Was macht den Tag perfekt?'];
const three = (k, field, hints, label) => `<ol class="three ${field}">${entry(k)[field].map((t, i) =>
  `<li><span aria-hidden="true">${i + 1}</span><input data-j="${k}|${field}|${i}" value="${esc(t)}" maxlength="160" autocomplete="off" enterkeyhint="${i < 2 ? 'next' : 'done'}" placeholder="${hints[i]}" aria-label="${label} ${i + 1}"></li>`).join('')}</ol>`;
function journalPanel() {
  const k = key(journalDay), next = add(journalDay, 1), isToday = k === key(today()), e = entry(k);
  const short = d => fmt(d, { weekday: 'short', day: 'numeric', month: 'short' });
  const planned = e.plan.map((t, i) => t.trim() ? `<button class="chk" data-plan="${i}" aria-pressed="${!!e.ok[i]}"><span class="box">${CHECK}</span>${esc(t)}</button>` : '').join('');
  return `<section class="panel journal">
    <div class="j-head"><h2>${isToday ? 'Meine 3 Wins heute' : 'Meine 3 Wins'} <small>${short(journalDay)}</small></h2>
      <div class="weeknav"><button data-jd="-1" aria-label="Vorheriger Tag"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5"/></svg></button>
      <button data-jd="1" aria-label="Nächster Tag" ${isToday ? 'disabled' : ''}><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg></button></div></div>
    ${planned ? `<div class="planned gd"><h3>Das hattest du dir vorgenommen</h3>${planned}</div>` : ''}
    ${three(k, 'wins', WIN_HINTS, 'Win')}
    <h2 class="j-plan">${isToday ? 'Meine 3 Wins für morgen' : 'Geplant für den Tag danach'} <small>${short(next)}</small></h2>
    ${three(key(next), 'plan', PLAN_HINTS, 'Geplanter Win')}
    <p class="hint">Speichert automatisch. Dein Plan erscheint am nächsten Tag hier zum Abhaken.</p>
  </section>`;
}
function historyPanel() {
  const shown = key(journalDay), days = {};
  for (const [k, e] of Object.entries(state.journal)) if (k !== shown && k <= key(today())) {
    const list = e.wins.filter(t => t.trim());
    if (list.length) days[k] = list.map(t => `<li>${esc(t)}</li>`);
  }
  // Einzelne Wins aus der ersten Version der App
  for (const w of state.wins) (days[w.date] ||= []).push(`<li>${esc(w.text)}<button data-del="${w.id}" aria-label="Win löschen: ${esc(w.text)}"><svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8"/></svg></button></li>`);
  const keys = Object.keys(days).sort().reverse();
  return `<section class="panel"><h2>Rückblick</h2>${keys.length ? `<div class="history">${keys.map(k =>
    `<div><button class="h-day" data-day="${k}" aria-label="${fmt(parse(k), { day: 'numeric', month: 'long' })} öffnen">${fmt(parse(k), { day: 'numeric', month: 'short' })}</button><ul>${days[k].join('')}</ul></div>`).join('')}</div>`
    : '<p class="empty">Ab morgen findest du hier deine Wins der vergangenen Tage.</p>'}</section>`;
}
function vWins() {
  const ms = milestones(), got = ms.filter(m => m[2] >= m[3]).length;
  return head('Wins', 'Drei Erfolge am Tag festhalten, drei für morgen planen.') + `
  <div class="two wins">
    ${journalPanel()}
    <div class="stack">${historyPanel()}
    <section class="panel"><h2>Meilensteine <small>${got} von ${ms.length}</small></h2>
      <ul class="miles">${ms.map(([n, d, v, g]) => `<li class="${v >= g ? 'got' : ''}"><span class="badge">${CHECK}</span><div><b>${n}</b><small>${d}</small>${v >= g ? '' : `<i class="bar"><u style="width:${v / g * 100}%"></u></i>`}</div><em>${v >= g ? 'Erreicht' : `${v}/${g.toLocaleString('de-DE')}`}</em></li>`).join('')}</ul>
    </section></div>
  </div>` + ranksPanel();
}
// Vorhaben abhaken: Es rückt als Win ins erste freie Feld, beim Zurücknehmen verschwindet es dort wieder.
function togglePlan(i) {
  const k = key(journalDay), e = entry(k), text = e.plan[i];
  e.ok = [...e.ok]; e.wins = [...e.wins];
  e.ok[i] = !e.ok[i];
  const at = e.wins.indexOf(text), free = e.wins.findIndex(t => !t.trim());
  if (e.ok[i] && at < 0 && free >= 0) e.wins[free] = text;
  if (!e.ok[i] && at >= 0) e.wins[at] = '';
  saveEntry(k, e);
  render();
  view.querySelector(`[data-plan="${i}"]`)?.focus({ preventScroll: true });
}

function vCoach() {
  return head('Coach', 'Kommt später') + `<section class="panel hud coach">
    <svg viewBox="0 0 320 320" aria-hidden="true"><circle class="ticks" cx="160" cy="160" r="149"/><circle class="hair" cx="160" cy="160" r="124"/><circle class="sweep" cx="160" cy="160" r="101"/><circle class="ticks fine" cx="160" cy="160" r="70"/></svg>
    <div><h2>Dein Coach ist noch offline</h2>
    <p>Hier soll später ein persönlicher Coach einziehen, der deine Daten auswertet. Geplante Ideen:</p>
    <ul><li>Wochenrückblick mit deinen stärksten und schwächsten Gewohnheiten</li><li>Hinweise, an welchen Tagen du oft auslässt</li><li>Ein konkreter Fokus für die nächste Woche</li></ul>
    <a class="btn" href="#track">Bis dahin: Daten sammeln</a></div></section>`;
}

/* ---------- Anzeige ---------- */
const VIEWS = { dashboard: vDashboard, track: vTrack, wins: vWins, coach: vCoach };
const view = document.getElementById('view');
const route = () => { const r = location.hash.slice(1); return Object.hasOwn(VIEWS, r) ? r : 'dashboard'; };
let shownDay = key(today());
function render() {
  document.body.classList.toggle('gate', !HABITS.length);
  showSync();
  if (!HABITS.length) { clearTimeout(moodTimer); view.innerHTML = gate(); view.dataset.page = 'gate'; document.title = 'Anmelden | 1% Better Everyday'; return; }
  const r = route();
  view.innerHTML = VIEWS[r]();
  view.dataset.page = r;
  document.title = `${NAV.find(n => n[0] === r)[1]} | 1% Better Everyday`;
  document.getElementById('nav').innerHTML = NAV.map(([id, n]) =>
    `<a href="#${id}" ${id === r ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg><span>${n}</span></a>`).join('');
  mood();
  climb();
}
let toastTimer;
function toast(text, undo) {
  const el = document.getElementById('toast');
  el.textContent = text;
  if (undo) {
    const b = document.createElement('button');
    b.textContent = 'Rückgängig';
    b.onclick = () => { undo(); el.classList.remove('show'); };
    el.append(b);
  }
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 5000);
}
function toggle(id, k) {
  const list = state.done[k] || [], on = !list.includes(id), before = count(k), oldLevel = level().n, oldSteps = steps();
  state.done[k] = on ? [...list, id] : list.filter(x => x !== id);
  if (!state.done[k].length) delete state.done[k];
  save();
  if (steps() !== oldSteps) climbFrom ??= oldSteps;
  justDone = on ? (route() === 'track' ? id + k : id) : null;
  render();
  justDone = null;
  view.querySelector(`[data-t="${id}|${k}"]`)?.focus({ preventScroll: true });
  if (!on) document.getElementById('toast').classList.remove('show');
  const leveled = on && celebrate(oldLevel);
  if (!leveled && on && before === HABITS.length - 1) toast('Perfekter Tag: alle Gewohnheiten erledigt.');
}
view.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.t) toggle(...b.dataset.t.split('|'));
  else if (b.dataset.w) {
    const n = +b.dataset.w;
    weekStart = n ? add(weekStart, n) : monday(today());
    render();
    (view.querySelector(`[data-w="${n}"]:not(:disabled)`) || view.querySelector('[data-w="-7"]')).focus({ preventScroll: true });
  } else if (b.dataset.plan) togglePlan(+b.dataset.plan);
  else if (b.dataset.jd) {
    journalDay = add(journalDay, +b.dataset.jd);
    render();
    (view.querySelector(`[data-jd="${b.dataset.jd}"]:not(:disabled)`) || view.querySelector('[data-jd="-1"]')).focus({ preventScroll: true });
  } else if (b.dataset.day) {
    journalDay = parse(b.dataset.day);
    render(); scrollTo(0, 0);
    view.querySelector('[data-jd="-1"]').focus({ preventScroll: true });
  } else if (b.dataset.del) {
    const w = state.wins.find(x => x.id === +b.dataset.del);
    state.wins = state.wins.filter(x => x !== w);
    save(); render();
    toast('Win gelöscht.', () => { state.wins.push(w); save(); render(); });
  }
});
view.addEventListener('input', ev => {
  if (!ev.target.dataset.j) return;
  const [k, field, i] = ev.target.dataset.j.split('|'), e = entry(k);
  e[field] = [...e[field]];
  e[field][i] = ev.target.value;
  if (field === 'plan') { e.ok = [...e.ok]; e.ok[i] = false; }
  saveEntry(k, e);
});
// Enter springt ins nächste Feld
view.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || !e.target.dataset.j) return;
  const all = [...view.querySelectorAll('[data-j]')], next = all[all.indexOf(e.target) + 1];
  next ? next.focus() : e.target.blur();
});
addEventListener('hashchange', () => { render(); scrollTo(0, 0); view.focus({ preventScroll: true }); });
// Änderungen aus einem zweiten Tab übernehmen
addEventListener('storage', e => { if (e.key === KEY || e.key === SYNC_KEY) { load(); render(); } });
// Nach Mitternacht auf den neuen Tag umschalten
function checkDay() {
  const k = key(today());
  if (k === shownDay) return;
  if (key(weekStart) === key(monday(parse(shownDay)))) weekStart = monday(today());
  if (key(journalDay) === shownDay) journalDay = today();
  shownDay = k; render();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDay(); });
setInterval(checkDay, 60000);

load();
render();
startSync();

// Offline-Start, sobald die App im Web liegt
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
