'use strict';

/* ---------- Gewohnheiten ----------
   Die Liste steht nicht im öffentlichen Code. Sie kommt aus dem Konto (oder in der Mac-App zuerst aus habits.js). */
// HABITS sind die aktuellen Quests, ALL enthält auch entfernte. Deren Haken und XP bleiben erhalten.
let CATS = [], HABITS = [], ALL = [];
// beast: gehört in den roten "Beast Mode". free: zählt nur an Tagen, an denen es abgehakt ist (z. B. Training). log: siehe quests.js
function useHabits(list) {
  const groups = Array.isArray(list) ? list.filter(c => ['nn', 'gd', 'old'].includes(c.id) && Array.isArray(c.habits)) : [];
  ALL = groups.flatMap(c => c.habits.filter(h => /^[\w-]+$/.test(h.id)).map(h => ({ id: h.id, name: esc(String(h.name)), free: !!h.free, tool: ['reps', 'stretch', 'abs'].includes(h.tool) ? h.tool : '',
    cat: h.beast ? 'bm' : c.id === 'old' ? (h.cat === 'nn' ? 'nn' : 'gd') : c.id, gone: c.id === 'old', log: Array.isArray(h.log) ? h.log : [] })));
  HABITS = ['bm', 'nn', 'gd'].flatMap(id => ALL.filter(h => h.cat === id && !h.gone));
  CATS = ['bm', 'nn', 'gd'].map(id => ({ id, name: CAT_NAMES[id], habits: HABITS.filter(h => h.cat === id) })).filter(c => c.habits.length);
}
// Was galt für diese Quest an Tag k? cat "-" heißt: Es gab sie da nicht.
function at(h, k) {
  for (const [until, cat, free] of h.log) if (k < until) return { cat, free: !!free };
  return { cat: h.gone ? '-' : h.cat, free: h.free };
}
const catAt = (h, k) => { const c = at(h, k).cat; return c === '-' ? h.cat : c; };
const STRONG = 0.7; // ab 70 % zählt der Tag für Serie und Treppe

/* ---------- Level-System: hier Werte anpassen ---------- */
// Feste XP pro Quest je Kategorie: Beast Mode, höchste und niedrigere Priorität
const XP = { bm: 20, nn: 10, gd: 5 };
const xpFor = k => ALL.reduce((sum, h) => sum + (isDone(h.id, k) ? XP[catAt(h, k)] : 0), 0);
const need = due => Math.ceil(due * STRONG - 1e-9); // so viele Quests sind 70 %
// XP, die man auf Level n für das nächste Level braucht. Steigt mit jedem Level.
const cost = n => Math.round(5 * n ** 1.2) * 10;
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
let state = { done: {}, wins: [], journal: {}, reps: {}, peak: 0 }; // peak = höchstes schon gefeiertes Level
let storageOk = true;
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && typeof s === 'object') state = { done: s.done || {}, wins: s.wins || [], journal: s.journal || {}, reps: s.reps || {}, peak: s.peak || 0 };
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
const count = (k, cat) => ALL.filter(h => isDone(h.id, k) && (!cat || catAt(h, k) === cat)).length;
// So viele Quests zählen an diesem Tag. Freie (z. B. Training) nur, wenn sie gemacht wurden.
const counts = (h, k) => { if (isDone(h.id, k)) return true; const a = at(h, k); return a.cat !== '-' && !a.free; };
const due = (k, cat) => ALL.filter(h => counts(h, k) && (!cat || catAt(h, k) === cat)).length;
const ratio = k => count(k) / (due(k) || 1);
const pct = x => Math.round(x * 100);
const firstDay = () => Object.keys(state.done).filter(k => state.done[k].length).sort()[0];
function range(from, to) {
  const out = [];
  for (let d = from; d <= to; d = add(d, 1)) out.push(key(d));
  return out;
}
const allDays = () => { const f = firstDay(); return f ? range(parse(f), today()) : []; };

const level = () => levelFrom(allDays().reduce((sum, k) => sum + xpFor(k), 0));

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
  const done = days.reduce((s, k) => s + count(k, cat), 0), total = days.reduce((s, k) => s + due(k, cat), 0);
  return { done, total, r: total ? done / total : 0, days };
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

/* ---------- Motivation unter dem Ring: eine Stufe pro erledigter Quest (über den Tag verteilt) ---------- */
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
  'Starker Tag. Die Stufe gehört dir.',
  'Andere hätten längst aufgehört.',
  'Endgegner. Bring es zu Ende.',
  'Unaufhaltbar.',
];
/* Zweite Zeile unter dem Ring: wechselt mit jeder Quest und jeden Tag, je weiter der Tag, desto stärker */
const PUSH = {
  start: ['Eine einzige Quest reicht, um loszulegen.', 'Nicht nachdenken. Einfach anfangen.', 'Der erste Schritt schlägt jede Ausrede.', 'Dein Tag gehört dir. Hol ihn dir.', 'Fang klein an, aber fang jetzt an.'],
  low: ['Sauber. Und jetzt gleich die nächste.', 'Jede Quest macht dich stärker.', 'Bleib dran, der Schwung ist da.', 'So fangen starke Tage an.', 'Du tust, was du gesagt hast.', 'Eine nach der anderen. Genau so.', 'Disziplin sieht genau so aus.'],
  mid: ['Du ziehst das gerade wirklich durch.', 'Jetzt trennt sich Wollen von Machen.', 'Dein Ich von gestern kommt nicht mehr mit.', 'Kein Stopp jetzt, du bist voll drin.', 'Hier geben die meisten auf. Du nicht.', 'Genau diese Quests machen den Unterschied.', 'Müde zählt nicht. Weiter.'],
  high: ['Die Stufe hast du. Jetzt hol dir alles.', 'Das ist dein Level. Zeig es.', 'So sieht jemand aus, der es ernst meint.', 'Fast perfekt. Lass nichts liegen.', 'Du bist nicht zu bremsen.', 'Heute gewinnst du. Mach den Deckel drauf.', 'Zieh durch bis zum Schluss.'],
  full: ['Alles erledigt. Perfekter Tag.', 'Alles geschafft. Sei stolz auf dich.', 'Hundert Prozent. Mehr geht nicht.'],
};
function push(k) {
  const n = count(k), r = ratio(k), pool = PUSH[!n ? 'start' : r >= 1 ? 'full' : r >= STRONG ? 'high' : r >= 0.35 ? 'mid' : 'low'];
  return pool[(Math.round(parse(k) / 864e5) + n) % pool.length];
}
const hype = r => HYPE[Math.floor(r * (HYPE.length - 1) + 1e-9)];

/* ---------- Blitze nach dem Abhaken: Rot am stärksten, Blau mittel, Lila am sanftesten ---------- */
const BEAST_MS = 5000;
let beastAt = 0;
// Anzahl der Blitze, wie weit sie reichen und wie stark sie zacken. Dicke und Leuchten stehen als --pow in styles.css.
const BOLTS = { bm: { n: 7, to: 176, wide: 9 }, nn: { n: 5, to: 168, wide: 8 }, gd: { n: 4, to: 158, wide: 7 } };
let hitAt = 0, hitCat = '';
const hitNow = () => Date.now() - hitAt < 1500;
// Gezackter Blitz zwischen zwei Punkten, jedes Mal etwas anders
function zigzag(x0, y0, x1, y1, n, wide) {
  const len = Math.hypot(x1 - x0, y1 - y0), nx = (y0 - y1) / len, ny = (x1 - x0) / len;
  return 'M' + Array.from({ length: n + 1 }, (_, i) => {
    const mid = i && i < n, t = (i + (mid ? Math.random() * 0.8 - 0.4 : 0)) / n, off = mid ? (i % 2 ? 1 : -1) * wide * (0.15 + Math.random() * 0.85) : 0;
    return `${(x0 + (x1 - x0) * t + nx * off).toFixed(1)} ${(y0 + (y1 - y0) * t + ny * off).toFixed(1)}`;
  }).join('L');
}
const bolt = (d, wait) => `<g class="bolt" style="--w:${wait}ms"><path class="b-glow" pathLength="1" d="${d}"/><path class="b-core" pathLength="1" d="${d}"/></g>`;
// Die Blitze schlagen aus der Mitte durch den Ring nach außen
const ringBolts = ({ n, to, wide }) => Array.from({ length: n }, (_, i) => {
  const a = (i * 360 / n + Math.random() * 24 - 90) * Math.PI / 180, p = r => [160 + r * Math.cos(a), 160 + r * Math.sin(a)];
  return bolt(zigzag(...p(62), ...p(to), 6, wide), 60 + (i * 3 % n) * 35);
}).join('');
// Ein Blitz läuft durch die abgehakte Zeile
const rowBolt = () => `<svg class="row-bolt" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">${bolt(zigzag(0, 20, 200, 20, 11, 15), 0)}</svg>`;

/* ---------- Reaktor: ein Segment pro Quest, die heute zählt ---------- */
function arc(r, a0, a1) {
  const p = a => { const t = (a - 90) * Math.PI / 180; return `${(160 + r * Math.cos(t)).toFixed(2)} ${(160 + r * Math.sin(t)).toFixed(2)}`; };
  return `M${p(a0)}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${p(a1)}`;
}
function reactor(k) {
  const list = ALL.filter(h => counts(h, k)).sort((a, b) => 'bng'.indexOf(a.cat[0]) - 'bng'.indexOf(b.cat[0])), step = 360 / list.length, r = pct(ratio(k));
  const parts = list.map((h, i) =>
    `<path class="seg ${h.cat} ${isDone(h.id, k) ? 'on' : ''} ${justDone === h.id ? 'pop' : ''}" d="${arc(124, i * step + 2, (i + 1) * step - 2)}"><title>${h.name}</title></path>`).join('');
  return `<svg class="reactor" viewBox="0 0 320 320" style="--p:${ratio(k).toFixed(2)}" role="img" aria-label="Heute ${count(k)} von ${list.length} erledigt, ${r} Prozent">
    <defs><radialGradient id="glow"><stop offset="0" stop-color="#1cb8ff" stop-opacity=".34"/><stop offset=".55" stop-color="#1cb8ff" stop-opacity=".13"/><stop offset="1" stop-color="#1cb8ff" stop-opacity="0"/></radialGradient></defs>
    <circle class="aura" cx="160" cy="160" r="100" style="fill:url(#glow)"/>
    <circle class="ticks" cx="160" cy="160" r="149"/>
    <circle class="orbit" cx="160" cy="160" r="141"/>
    ${parts}
    <circle class="hair" cx="160" cy="160" r="101"/>
    <circle class="sweep" cx="160" cy="160" r="101"/>
    <circle class="sweep back" cx="160" cy="160" r="82"/>
    <circle class="ticks fine" cx="160" cy="160" r="91"/>
    ${hitNow() ? `<g class="hit ${hitCat}"><circle class="blast" cx="160" cy="160" r="124"/>${ringBolts(BOLTS[hitCat])}</g>` : ''}
    <text class="r-num" x="160" y="176">${r}<tspan class="r-pct" dx="3">%</tspan></text>
    <text class="r-sub" x="160" y="204">${count(k)} von ${list.length}</text>
  </svg>`;
}

/* ---------- Treppe: jeder Tag ab 70 % ist eine Stufe, eine Stufe ist 1 % ---------- */
const steps = () => allDays().filter(k => ratio(k) >= STRONG).length;
const STAGE = 10, STEP_W = 40, STEP_H = 17; // Stufen pro Etappe, Maße einer Stufe
// Männchen aus Gelenken, bewegt wird es in styles.css. Nullpunkt sind die Füße.
const leg = c => `<g transform="translate(-3 -19)"><g class="leg ${c}"><path d="M0 0V10"/><g transform="translate(0 10)"><g class="shin ${c}"><path d="M0 0V8"/></g></g></g></g>`;
const HEAD = '<circle cx="2" cy="-46" r="6.5"/>', STAND = '<path d="M0-36L-1-20M-1-20L5-11 5-3M-1-20L-5-11-7-3"/>';
const over = d => `<path class="out" d="${d}"/><path d="${d}"/>`; // Arm mit dunklem Rand, damit er vor dem Kopf sichtbar bleibt
const HOLD = over('M0-34L5-27 11-30'); // eine Hand an der Kugel
const POSES = {
  // Mit der Kugel: schieben, stemmen, mit dem Rücken halten, mit einer Hand halten (dabei wischen oder hochschauen)
  push: `${leg('b')}<g class="strain"><path d="M1-32L-3-19"/>${over('M1-32L9-37')}<circle cx="0" cy="-43.500" r="6.5"/></g>${leg('a')}<g class="strain">${over('M1-32L4-23 13-26')}</g>`,
  shove: `${leg('b')}<g class="strain"><path d="M1-29L-3-19"/>${over('M1-29L9-34')}<circle cx="-2" cy="-40" r="6.5"/></g>${leg('a')}<g class="strain">${over('M1-29L5-20 13-24')}</g><circle class="drip" cx="-9" cy="-37" r="1.8"/>`,
  rest: `<g transform="translate(2 0)"><path d="M4-12L-3-9-2-3"/><g class="brace">${over('M4-31L17-19')}<path d="M4-31L4-13"/><g class="pant"><path d="M4-31L-3-25-9-19"/><circle cx="-1" cy="-41.500" r="6.5"/></g></g><path d="M4-12L-9-14-10-3"/><circle class="drip" cx="-6" cy="-39" r="1.8"/></g>`,
  leanwipe: `${STAND}${HEAD}<g transform="scale(-1 1)"><path d="M0-34L11-39"/><g transform="translate(11 -39)"><g class="fore">${over('M0 0L-8-9')}</g></g><circle class="drop" cx="8" cy="-51" r="1.8"/><circle class="drop two" cx="7" cy="-53" r="1.5"/></g>${HOLD}`,
  leanlook: `${STAND}<g class="gaze">${HEAD}${over('M0-34L-9-39-3-49 3-51')}</g>${HOLD}`,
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
  work: [['push', 2, true], ['push', 8], ['shove', 4], ['rest', 6],
    ['push', 2, true], ['push', 6], ['leanwipe', 4], ['shove', 8],
    ['push', 2, true], ['shove', 8], ['rest', 6], ['push', 4],
    ['push', 2, true], ['push', 6], ['leanlook', 4], ['shove', 4], ['push', 4],
    ['push', 2, true], ['rest', 6], ['push', 8], ['shove', 4]],
  done: [['stand', 2, true], ['cheer', 4.5], ['proud', 3], ['cheer', 4.5], ['push', 6],
    ['stand', 2, true], ['cheer', 4], ['rest', 6], ['cheer', 4], ['proud', 4]],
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
  g.innerHTML = `<g class="say" style="animation-duration:${SAY_SEC}s;animation-delay:${-age}ms"><path/><text y="${-79 - g.dataset.up}">${text}</text></g>`;
  const [path, label] = g.firstChild.children, x = +g.dataset.x, up = +g.dataset.up, w = label.getComputedTextLength() + 24;
  const left = Math.min(Math.max(x - w * x / 440, 2, x + 20 - w), 440 - w) - x, right = left + w;
  label.setAttribute('x', left + w / 2);
  path.setAttribute('d', `M${left + 7} ${-100 - up}H${right - 7}q7 0 7 7v16q0 7-7 7H8L2 ${-63 - up / 2}-3 ${-70 - up}H${left + 7}q-7 0-7-7v-16q0-7 7-7z`);
}
let moodName, moodKey, moodAt = 0, moodSince = 0, moodTimer, sayText, saySince = 0;
// Immer nur die aktuelle Bewegung einsetzen: Nur ein- und ausgeblendet starten die Beine in Safari und der Mac-App manchmal nicht.
function draw(p) {
  const el = document.getElementById('hero');
  if (el.dataset.pose !== p) el.innerHTML = `<g class="${p}">${dress(POSES[p], level().rank.id)}</g>`;
  el.dataset.pose = document.getElementById('rock').dataset.pose = p;
}
function setPose(p) {
  const top = document.getElementById('rock').classList.contains('top');
  draw(top && WITH_BALL.includes(p) ? 'proud' : p); // oben gibt es nichts mehr zu schieben
}
function mood(next) {
  clearTimeout(moodTimer);
  const el = document.getElementById('hero'), n = steps(), now = Date.now();
  if (!el) return;
  const party = beastAt + BEAST_MS - now;
  if (party > 0) { // Beast-Quest geschafft: erst einmal jubeln
    setPose('cheer');
    if (sayText && !document.querySelector('.say')) speak(sayText, now - saySince);
    moodTimer = setTimeout(mood, party);
    return;
  }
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
  setPose(pose);
  if ((fresh && talk) || !document.querySelector('.say')) speak(sayText, now - saySince);
  moodTimer = setTimeout(mood, Math.max(0, sec * 1000 - (now - moodSince)), true);
}
// Die Kugel liegt auf der Kante zur nächsten Stufe, das Männchen hält sie von unten.
// Auf der Fahnenstufe ist sie oben und liegt neben der Fahne. Nullpunkt ist ihre Mitte.
// Ab 70 % liegt sie sicher ein Stück weiter oben (FREE Pixel), damit das Männchen beide Hände zum Jubeln frei hat.
const BALL = '<circle r="22.800"/>', FREE = 9;
const WITH_BALL = ['push', 'shove', 'rest', 'leanwipe', 'leanlook'];
const stairY = i => 244 - i * STEP_H;
const heroAt = p => [p * STEP_W + (p === STAGE ? 9 : 5), stairY(p)];
const rockAt = p => p === STAGE ? [450, stairY(p) - 24] : [p * STEP_W + 38, stairY(p) - 41];
// Zielflagge: 4 x 3 Karos, jedes zweite hell auf lila Grund
const CHECKS = Array.from({ length: 12 }, (_, i) => [i % 4, Math.floor(i / 4)]).filter(([c, r]) => (c + r) % 2).map(([c, r]) => `M${c * 7} ${r * 7}h7v7h-7z`).join('');
function stairs() {
  const n = steps(), base = n ? Math.floor((n - 1) / STAGE) * STAGE : 0, pos = n - base, goal = base + STAGE;
  const y = stairY, atTop = pos === STAGE, place = atTop ? 'top' : ratio(key(today())) >= STRONG ? 'free' : '', [hx, hy] = heroAt(pos), [rx, ry] = rockAt(pos);
  const blocks = Array.from({ length: STAGE + 1 }, (_, i) => {
    const w = i === STAGE ? 72 : STEP_W, cls = i <= pos ? 'done' : i === pos + 1 ? 'next' : '';
    return `<g class="${cls}" style="--s:${(i / STAGE).toFixed(1)}"><rect x="${i * STEP_W}" y="${y(i)}" width="${w - 3}" height="${262 - y(i)}"/><path d="M${i * STEP_W} ${y(i) + 1.5}h${w - 3}"/></g>`;
  }).join('');
  const missing = need(due(key(today()))) - count(key(today()));
  return `<svg class="stairs" viewBox="0 -28 472 290" role="img" aria-label="${n} Prozent besser als am Start, die Fahne steht bei ${goal} Prozent">
      ${blocks}
      <g class="flag"><path d="M443 ${y(STAGE)}v-80"/><g transform="translate(443 ${y(STAGE) - 79})"><g class="cloth"><rect width="28" height="21" rx="1"/><path d="${CHECKS}"/></g></g></g>
      ${Array.from({ length: Math.min(pos, STAGE - 1) + 1 }, (_, i) => `<text class="${i === pos ? 't-now' : 't-done'}" x="${i * STEP_W + 18.5}" y="${y(i) + (i ? 20 : 15)}">${base + i}%</text>`).join('')}
      ${atTop ? '' : `<text class="t-next" x="${pos === STAGE - 1 ? STAGE * STEP_W + 34.5 : (pos + 1) * STEP_W + 18.5}" y="${y(pos + 1) + (pos === STAGE - 1 ? 48 : 21)}">+1%</text>`}
      <text class="t-goal" x="${STAGE * STEP_W + 34.5}" y="${y(STAGE) + 25}">${goal}%</text>
      <g transform="translate(${rx} ${ry})"><g class="rock ${place}" id="rock"><g class="heave">${BALL}</g></g></g>
      <g transform="translate(${hx} ${hy})"><g class="hero ${place}" id="hero"></g><g id="bubble" data-x="${hx}" data-up="${Math.min(16, hy - 70)}"></g></g>
    </svg>
    <div class="st-info"><b>+${n} %</b><span>besser als am Start</span><span>${atTop ? `Etappe ${goal / STAGE} geschafft` : `Noch ${goal - n} % bis zur Fahne`}</span></div>
    <p class="hint">${missing > 0 ? `Heute noch ${plural(missing, 'Quest', 'Quests')}, dann steigst du 1 % höher.` : 'Heute geschafft: 1 % besser als gestern.'}</p>`;
}
// Das Männchen rollt die Kugel sichtbar eine Stufe höher und steigt nach (oder wieder herunter),
// aber erst, wenn die Treppe auf dem Bildschirm zu sehen ist.
let climbFrom = null, climbWatch;
function climb() {
  climbWatch?.disconnect();
  const el = document.getElementById('hero');
  if (!el || climbFrom === null) return;
  const d = steps() - climbFrom;
  if (!d || matchMedia('(prefers-reduced-motion: reduce)').matches) { climbFrom = null; return; }
  const n = steps(), pos = n ? (n - 1) % STAGE + 1 : 0, rock = document.getElementById('rock');
  const opt = { duration: 1500, delay: 300, easing: 'ease-in-out', fill: 'backwards' };
  const way = at => { const a = at(pos - d), b = at(pos); return [a[0] - b[0], a[1] - b[1]]; };
  const [x, y] = way(heroAt), [rx, ry] = way(rockAt);
  const shift = pos !== STAGE && pos - d !== STAGE ? FREE * d : 0; // vorher lag die Kugel noch ohne diesen Abstand
  // Die Kugel rollt erst über die Stufe und dann auf die nächste Kante, das Männchen schiebt hinterher
  const moves = [
    el.animate([{ transform: `translate(${x - shift}px, ${y}px)` }, { transform: `translate(${x * .5}px, ${d > 0 ? y * .85 : y * .15}px)`, offset: .5 }, { transform: 'none' }], opt),
    rock.animate([{ transform: `translate(${rx - shift}px, ${ry}px)` }, { transform: `translate(${rx * .45}px, ${d > 0 ? ry : ry * .4}px)`, offset: .55 }, { transform: 'none' }], opt),
  ];
  moves.forEach(m => m.pause());
  moves[0].onfinish = () => { climbFrom = null; moodName = moodKey = null; rock.classList.remove('rolling'); mood(); };
  climbWatch = new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); clearTimeout(moodTimer); draw('push'); rock.classList.add('rolling'); speak(); moves.forEach(m => m.play()); } }, { threshold: 0.6 });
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
const DRIFT_SPEED = 14, DRIFT_MIN = 24; // höchstens 14 Pixel pro Sekunde, ein Durchgang dauert mindestens 24 Sekunden
function quoteBlock() {
  const q = quoteFor(today());
  // Der Spruch wandert langsam von links nach rechts. Die Uhrzeit bestimmt die Stelle, damit er beim Abhaken nicht neu anfängt.
  return `<figure class="quote"><div class="drift"><blockquote>${q.name ? `„${q.text}“` : q.text}</blockquote>${q.name ? `<figcaption>${q.name}</figcaption>` : ''}</div></figure>`;
}
// Kasten genau so breit wie der Text machen, damit der ganze übrige Platz zum Wandern da ist
function fitQuote() {
  const b = view.querySelector('.drift blockquote');
  if (!b) return;
  b.style.width = '';
  const range = document.createRange();
  range.selectNodeContents(b);
  const zoom = b.getBoundingClientRect().width / b.offsetWidth || 1;
  b.style.width = `${Math.ceil(range.getBoundingClientRect().width / zoom) + 2}px`;
  const d = b.parentElement, way = d.parentElement.clientWidth - d.offsetWidth;
  const ms = Math.round(Math.max(DRIFT_MIN, way / DRIFT_SPEED) * 1000);
  d.style.animationDuration = `${ms}ms`;
  const a = d.getAnimations()[0];
  if (a) a.startTime = document.timeline.currentTime - Date.now() % ms;
}
addEventListener('resize', fitQuote);
const badge = (r, cls = '') => `<svg class="rank ${cls}" viewBox="0 0 64 72" aria-hidden="true"><path class="r-out" d="M32 2l28 16v36L32 70 4 54V18z"/><path class="r-in" d="M32 9l22 12.5v29L32 63 10 50.5v-29z"/><text x="32" y="46">${r.id}</text></svg>`;
const nf = x => x.toLocaleString('de-DE');
function levelPanel() {
  const l = level(), k = key(today()), left = HABITS.filter(h => !h.free && !isDone(h.id, k)).reduce((sum, h) => sum + XP[h.cat], 0);
  const msg = `Heute +${xpFor(k)} XP. <span class="nw">${left ? `Noch ${left} XP offen` : 'Perfekter Tag'}</span>`;
  return `<section class="panel level">
    ${badge(l.rank)}
    <div class="lv-main">
      <div class="lv-top"><h2>Level ${l.n}</h2><span>${l.rank.name}${title() ? `<em>${title()}</em>` : ''}</span><b>${nf(l.rest)} / ${nf(l.need)} XP</b></div>
      <div class="xp" role="progressbar" aria-label="XP bis Level ${l.n + 1}" aria-valuemin="0" aria-valuemax="${l.need}" aria-valuenow="${l.rest}"><i style="width:${l.rest / l.need * 100}%"></i></div>
      <div class="lv-sub"><span>${msg}</span>${l.next ? `<span>${l.next.name} ab Level ${l.next.from}</span>` : ''}</div>
    </div></section>`;
}
function ranksPanel() {
  const l = level();
  return `<section class="panel"><h2>Ränge <small>${nf(l.xp)} XP gesamt</small></h2>
    <p class="hint">Beast Mode bringt ${XP.bm} XP pro Quest, höchste Priorität ${XP.nn}, niedrigere Priorität ${XP.gd}. Jedes Level braucht mehr XP als das davor. Mit jedem Rang bekommt dein Männchen etwas Neues.</p>
    <ol class="ranks">${RANKS.map(r => `<li class="${l.n >= r.from ? 'got' : ''}" ${r === l.rank ? 'aria-current="step"' : ''}>${badge(r)}<b>${r.name}</b><small>Level ${r.from}</small>${figure(r.id)}<small>${GEAR[r.id]}</small></li>`).join('')}</ol></section>`;
}
// Inhalt des Fensters für ein neues Level, oder nichts
function levelCard(before) {
  const l = level();
  if (l.n <= before) return '';
  if (l.n > state.peak) { state.peak = l.n; save(); }
  // Blitze und Druckwellen schießen hinter dem Rang-Zeichen hervor
  const rays = Array.from({ length: 12 }, (_, i) => {
    const a = (i * 30 + Math.random() * 14) * Math.PI / 180, p = d => [200 + d * Math.cos(a), 200 + d * Math.sin(a)];
    return `<path class="${i % 3 ? '' : 'gd'}" pathLength="1" style="animation-delay:${200 + (i * 5 % 12) * 55}ms" d="${zigzag(...p(50), ...p(150 + Math.random() * 45), 7, 12)}"/>`;
  }).join('');
  const burst = `<svg class="lu-burst" viewBox="0 0 400 400" aria-hidden="true"><circle cx="200" cy="200" r="60"/><circle class="two" cx="200" cy="200" r="60"/>${rays}</svg>`;
  const up = l.rank !== rankOf(before);
  return `<p class="lu-sys">System</p><div class="lu-art">${burst}${up ? `<div class="lu-rank">${badge(l.rank)}${figure(l.rank.id)}</div>` : badge(l.rank)}</div>
    <h2 id="luTitle">${up ? `Aufstieg: ${l.rank.name}` : 'Level Up'}</h2>
    <p class="lu-n"><span>${before}</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 8h11M9 4l4 4-4 4"/></svg><b>${l.n}</b></p>
    <p>${up ? `Neu für dein Männchen: ${GEAR[l.rank.id]}.` : 'Du bist stärker als gestern.'} Noch ${nf(l.need - l.rest)} XP bis Level ${l.n + 1}.</p>`;
}

/* ---------- Seiten ---------- */
let weekStart = monday(today()), justDone = null;

const head = (title, sub, extra = '') => `<div class="head"><div><h1>${title}</h1><p>${sub}</p></div>${extra}</div>`;

function vDashboard() {
  const t = today(), k = key(t), s = streak(d => ratio(d) >= STRONG), w = weekStats(monday(t)), prev = weekStats(add(monday(t), -7));
  const list = CATS.map(c => `<div class="quick ${c.id}">
      <h3>${c.name}${c.habits.some(h => h.free) ? '<small>Training zählt nur, wenn du es machst</small>' : ''}${c.id === 'bm' ? '' : `<i>${c.habits.filter(h => isDone(h.id, k)).length}/${c.habits.length}</i>`}<b>+${XP[c.id]} XP</b></h3>
      <div class="q-list">${c.habits.map(h => `${h.tool ? '<div class="q-tool">' : ''}<button class="chk" data-t="${h.id}|${k}" aria-pressed="${isDone(h.id, k)}"><span class="box ${justDone === h.id ? 'pop' : ''}">${CHECK}</span>${h.name}${justDone === h.id ? rowBolt() : ''}</button>${h.tool ? `${toolButton(h, k)}</div>` : ''}`).join('')}</div>
    </div>`).join('');
  return quoteBlock() + head('Dashboard', fmt(t, { weekday: 'long', day: 'numeric', month: 'long' })) + levelPanel() + `
  <section class="focus panel hud ${hitNow() ? `strike ${hitCat}` : ''}">
    <div class="core" style="--p:${ratio(k).toFixed(2)}">${reactor(k)}<p class="hype ${justDone ? 'pop' : ''}">${hype(ratio(k))}</p><p class="open ${justDone ? 'pop' : ''}">${push(k)}</p><button class="edit" data-edit>Quests bearbeiten</button></div>
    <div class="quicks">${list}</div>
  </section>
  <section class="stats panel">
    <div><span>Serie</span><b>${s.cur}</b><small>${s.cur === 1 ? 'Tag' : 'Tage'} ab ${pct(STRONG)} %, Rekord ${s.best}</small></div>
    <div><span>Diese Woche</span><b>${pct(w.r)}<em>%</em></b><small>${prev.done ? `Letzte Woche ${pct(prev.r)} %` : `${w.done} von ${w.total} Quests`}</small></div>
    <div><span>Perfekte Tage</span><b>${allDays().filter(d => ratio(d) === 1).length}</b><small>100 % geschafft</small></div>
    <div><span>Quests gesamt</span><b>${total()}</b><small>Seit dem ersten Tag</small></div>
  </section>
  <div class="two">
    <section class="panel"><h2>1 Stufe = 1 % besser</h2><p class="hint">An jedem Tag ab ${pct(STRONG)} % steigst du eine Stufe höher.</p>${stairs()}</section>
    ${bossPanel()}
    <section class="panel"><h2>Verlauf</h2><p class="hint">Je heller, desto mehr hast du an dem Tag geschafft.</p>${heatmap()}</section>
  </div>`;
}
const total = () => ALL.reduce((s, h) => s + Object.values(state.done).filter(a => a.includes(h.id)).length, 0);

function vTrack() {
  const t = today(), tk = key(t), days = range(weekStart, add(weekStart, 6)), end = add(weekStart, 6);
  const current = key(weekStart) === key(monday(t));
  const nav = `<div class="weeknav">
    <button data-w="-7" aria-label="Vorherige Woche"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5"/></svg></button>
    <button data-w="0" class="now" ${current ? 'disabled' : ''}>Diese Woche</button>
    <button data-w="7" aria-label="Nächste Woche" ${current ? 'disabled' : ''}><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg></button><button data-edit>Quests bearbeiten</button></div>`;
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
    const per = c.habits.map(h => ({ name: h.name, free: h.free, n: s.days.filter(k => isDone(h.id, k)).length })).sort((a, b) => b.n - a.n);
    const hi = per[0], must = per.filter(p => !p.free), lo = must[must.length - 1] || hi;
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
    <div class="two cards">${cards}</div>`;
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
  return head('Wins', 'Drei Erfolge am Tag festhalten, drei für morgen planen.') + `
  <div class="two wins">
    ${journalPanel()}
    <div class="stack">${historyPanel()}
    ${ranksPanel()}</div>
  </div>` + bossGallery() + badgePanel();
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
  holdRow(() => view.querySelector(`[data-plan="${i}"]`), render);
  if (!noMouse.matches) view.querySelector(`[data-plan="${i}"]`)?.focus({ preventScroll: true });
}

/* ---------- Anzeige ---------- */
const VIEWS = { dashboard: vDashboard, track: vTrack, wins: vWins, coach: vCoach };
const view = document.getElementById('view');
const route = () => { const r = location.hash.slice(1); return Object.hasOwn(VIEWS, r) ? r : 'dashboard'; };
let shownDay = key(today());
/* Neuen Stand in die offene Seite einsetzen. Die Quest-Listen bleiben dabei stehen und nur Geändertes wird getauscht.
   Würde alles neu aufgebaut, springt die Seite auf dem iPhone beim Abhaken weg. */
function patch(old, neu) {
  if (old.isEqualNode(neu)) return;
  if (old.nodeType !== 1 || old.nodeName !== neu.nodeName || !old.matches('#view, .two, .focus, .quicks, .quick, .q-list, .q-tool, .chk, .gridwrap, .gridwrap :is(table, tbody, tr, td, .cell)')) return old.replaceWith(neu);
  if (neu.classList.contains('strike')) { old.classList.remove('strike'); void old.offsetWidth; } // Blitz neu starten
  if (old !== view) for (const n of new Set([...old.getAttributeNames(), ...neu.getAttributeNames()]))
    neu.hasAttribute(n) ? old.setAttribute(n, neu.getAttribute(n)) : old.removeAttribute(n);
  const a = [...old.childNodes], b = [...neu.childNodes];
  if (a.length === b.length) a.forEach((x, i) => patch(x, b[i])); else old.replaceChildren(...b);
}
// Diese Zeile bleibt beim Neuzeichnen genau dort, wo sie auf dem Bildschirm ist
let holdStop = null;
function holdRow(find, draw) {
  holdStop?.();
  const top = find()?.getBoundingClientRect().top;
  draw();
  if (top === undefined || !find()) return;
  const fix = () => { const el = find(), d = el ? el.getBoundingClientRect().top - top : 0; if (Math.abs(d) > 1) scrollBy({ top: d, behavior: 'instant' }); };
  fix();
  const end = performance.now() + 500;
  let on = true;
  const stop = holdStop = () => { on = false; for (const e of ['touchstart', 'wheel', 'keydown', 'hashchange']) removeEventListener(e, stop); };
  for (const e of ['touchstart', 'wheel', 'keydown', 'hashchange']) addEventListener(e, stop, { passive: true });
  requestAnimationFrame(function again() { if (!on) return; fix(); performance.now() < end ? requestAnimationFrame(again) : stop(); });
}
function render() {
  document.body.classList.toggle('gate', !HABITS.length);
  showSync();
  if (!HABITS.length) { clearTimeout(moodTimer); view.innerHTML = gate(); view.dataset.page = 'gate'; document.title = 'Anmelden | 1% Better Everyday'; return; }
  const r = route();
  if (view.dataset.page === r && (r === 'dashboard' || r === 'track')) {
    const neu = document.createElement('main');
    neu.innerHTML = VIEWS[r]();
    patch(view, neu);
  } else view.innerHTML = VIEWS[r]();
  view.dataset.page = r;
  document.title = `${NAV.find(n => n[0] === r)[1]} | 1% Better Everyday`;
  document.getElementById('nav').innerHTML = NAV.map(([id, n]) =>
    `<a href="#${id}" ${id === r ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[id]}</svg><span>${n}</span>${id === 'coach' && reviewNew() ? '<i class="dot" title="Neuer Wochenrückblick"></i>' : ''}</a>`).join('');
  // Beim Neuzeichnen soll der leuchtende Kasten unter der Maus nicht kurz blinken
  view.classList.add('still');
  setTimeout(() => view.classList.remove('still'), 80);
  fitQuote();
  mood();
  climb();
  midPanel();
}
/* Ohne Maus (iPhone, iPad) leuchtet der Kasten, der gerade in der Mitte des Bildschirms ist.
   Ganz oben und ganz unten wandert die Linie mit, damit auch der erste und letzte Kasten drankommt. */
const noMouse = matchMedia('(hover: none)');
let midFrame = 0;
function midPanel() {
  midFrame = 0;
  if (!noMouse.matches) return;
  const h = innerHeight, y = scrollY, rest = document.documentElement.scrollHeight - h - y;
  const line = Math.max(Math.min(h / 2, h * 0.28 + y), h * 0.8 - rest);
  const all = [...view.querySelectorAll('.panel')].map(el => { const r = el.getBoundingClientRect(); return { el, off: Math.max(r.top - line, line - r.bottom, 0) }; });
  const best = Math.min(...all.map(a => a.off));
  for (const a of all) a.el.classList.toggle('mid', a.off <= best + 1);
}
const midSoon = () => { midFrame ||= requestAnimationFrame(midPanel); };
addEventListener('scroll', midSoon, { passive: true });
addEventListener('resize', midSoon);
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
/* ---------- Belohnung in der Bildschirmmitte: Rot groß, Blau mittel, Lila klein und kurz ----------
   Verschwindet von allein und blockiert nichts: Man kann darunter weiter abhaken. */
const REWARD = { bm: { ms: 2800, rays: 9, reach: 165 }, nn: { ms: 2000, rays: 6, reach: 145 }, gd: { ms: 1500, rays: 5, reach: 125 } };
let rewardTimer, rewardCount, levelTimer, levelBefore = null;
function hideReward() {
  clearTimeout(rewardTimer); clearInterval(rewardCount);
  document.getElementById('reward').className = '';
}
function reward({ name, cat }) {
  const { ms, rays: n, reach } = REWARD[cat], big = cat === 'bm';
  const el = document.getElementById('reward'), rays = Array.from({ length: n }, (_, i) => {
    const a = (i * 360 / n + Math.random() * 18 - 80) * Math.PI / 180, p = d => [200 + d * Math.cos(a), 200 + d * Math.sin(a)];
    return bolt(zigzag(...p(62), ...p(reach + Math.random() * 30), 7, 12), 100 + (i * 4 % n) * 40);
  }).join('');
  hideReward();
  el.innerHTML = `<div class="rw">
    <svg class="rw-art" viewBox="0 0 400 400" aria-hidden="true"><circle class="rw-wave" cx="200" cy="200" r="70"/>${big ? '<circle class="rw-wave two" cx="200" cy="200" r="70"/>' : ''}${rays}
      <g class="rw-badge"><path class="rw-hex" d="M200 134l57 33v66l-57 33-57-33v-66z"/><path class="rw-in" d="M200 146l46.500 27v54L200 254l-46.500-27v-54z"/><path class="rw-flash" d="M209 160l-32 46h20l-7 36 34-48h-21z"/></g></svg>
    <p class="rw-title">${big ? 'Beast Mode' : name}</p>${big ? `<p class="rw-quest">${name}</p>` : ''}
    <p class="rw-xp">+<span>0</span> XP</p>${big ? '<p class="rw-sub">Das war eine große Quest.</p>' : ''}</div>`;
  void el.offsetWidth; // Bewegung auch bei zwei Quests kurz hintereinander neu starten
  el.className = `show ${cat}`;
  el.style.setProperty('--t', `${ms}ms`);
  const num = el.querySelector('.rw-xp span');
  let xp = 0;
  rewardCount = setInterval(() => { num.textContent = ++xp; if (xp >= XP[cat]) clearInterval(rewardCount); }, ms / 3 / XP[cat]);
  rewardTimer = setTimeout(hideReward, ms);
}
function toggle(id, k) {
  const list = state.done[k] || [], on = !list.includes(id), before = ratio(k), cat = HABITS.find(h => h.id === id)?.cat, beast = cat === 'bm', oldLevel = level().n, oldSteps = steps();
  state.done[k] = on ? [...list, id] : list.filter(x => x !== id);
  if (!state.done[k].length) delete state.done[k];
  if (!on) setReps(id, k, 0);
  save();
  if (steps() !== oldSteps) climbFrom ??= oldSteps;
  hitAt = on && cat ? Date.now() : 0; hitCat = cat;
  if (beast) beastAt = hitAt;
  justDone = on ? (route() === 'track' ? id + k : id) : null;
  holdRow(() => view.querySelector(`[data-t="${id}|${k}"]`), render);
  justDone = null;
  if (!on) document.getElementById('toast').classList.remove('show');
  if (!on) hideReward();
  // Erst kommt die Belohnung, ein Level Up danach
  if (on && cat) {
    reward(HABITS.find(h => h.id === id));
    sound(cat);
    levelBefore ??= oldLevel;
    clearTimeout(levelTimer);
    levelTimer = setTimeout(() => { celebrateAll(levelBefore); levelBefore = null; }, REWARD[cat].ms);
  }
  if (on && before < 1 && ratio(k) === 1) toast('Perfekter Tag: alle Quests erledigt.');
}
view.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.t) {
    const [id, k] = b.dataset.t.split('|');
    // Liegestütze: erst nach der Anzahl fragen, dann abhaken
    if (b.matches('.q-tool .chk[aria-pressed=false]') && HABITS.find(h => h.id === id)?.tool === 'reps') openReps(id); else toggle(id, k);
  }
  else if (b.dataset.reps) openReps(b.dataset.reps);
  else if (b.dataset.start) openWorkout(b.dataset.start);
  else if ('edit' in b.dataset) openQuests();
  else if (b.dataset.r) {
    reviewStart = add(reviewWeek(), +b.dataset.r);
    render();
    (view.querySelector(`[data-r="${b.dataset.r}"]:not(:disabled)`) || view.querySelector('[data-r="-7"]')).focus({ preventScroll: true });
  }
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
settle();
render();
startSync();

// Offline-Start, sobald die App im Web liegt
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
