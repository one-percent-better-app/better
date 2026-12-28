'use strict';
/* ---------- Boss der Woche ----------
   Jede Quest macht so viel Schaden, wie sie XP bringt. Alles wird aus den Haken berechnet, nichts gespeichert.
   Wer am Sonntag noch lebt, kommt nächste Woche mit voller Kraft wieder. Erst nach einem Sieg folgt der nächste, stärkere Boss.
   Reihenfolge und Steigerung sind an Solo Leveling angelehnt, Namen und Zeichnungen sind eigene.
   Zeichnung: rechte Hälfte des Gesichts, die linke wird gespiegelt. b = Fläche, l = Linie, e = leuchtet, z = hell (Zähne, Hörner) */
const b = d => `<path class="b" d="${d}"/>`, l = d => `<path class="l" d="${d}"/>`, e = d => `<path class="e" d="${d}"/>`, z = d => `<path class="z" d="${d}"/>`;
const WOLF = b('M0-20L10-26 22-54 34-22 42 0 30 10 18 34 7 45 0 46') + l('M20-28L22-42 28-24M36 2L25 7M31-13L22-13M0-6L5 14 3 26') + e('M9-1L25-9 20 3Z') + z('M7 37L10 48 14 36Z') + e('M0 31H6L3 38 0 39Z');
const BOSSES = [
  { name: 'Goblin-Häuptling', rank: 'E', cat: 'gd', title: 'Goblin-Bezwinger', art: b('M0-32C14-32 24-23 27-11L56-26 42 4 28 6C26 20 14 34 0 38') + l('M34-9L46-17M0-24L8-20') + e('M7-5L22-12 20 0Z') + l('M0 0L5 9 0 11M0 22L15 17') + z('M7 20L10 9 13 18Z') },
  { name: 'Stahlwolf', rank: 'E', cat: 'gd', title: 'Wolfsjäger', art: WOLF },
  { name: 'Sumpfschlange', rank: 'D', cat: 'gd', title: 'Schlangentöter', art: b('M0-44C15-44 23-35 23-23C44-18 48 8 33 25C23 34 18 42 20 56H0') + e('M6-24L19-31 17-20Z') + z('M6-8L8 8 12-9Z') + l('M0-10H15M27-10C35 0 33 12 24 20M0 20H15M0 32H12M0 44H12') },
  { name: 'Höhlenspinne', rank: 'D', cat: 'gd', title: 'Netzbrecher', art: l('M14-8L34-34 50-6M18 4L44-8 57 26M18 16L41 15 50 48M12 28L27 37 30 57') + b('M0-24C13-24 19-13 17 1C28 8 27 34 0 40') + e('M3-12A3.500 3.500 0 1 0 10-12A3.500 3.500 0 1 0 3-12ZM10-4A2 2 0 1 0 14-4A2 2 0 1 0 10-4ZM3-3A2 2 0 1 0 7-3A2 2 0 1 0 3-3Z') + z('M3 4L6 15 9 3Z') },
  { name: 'Dreiköpfiger Höllenhund', rank: 'C', cat: 'bm', title: 'Torwächter', art: `<g transform="translate(35 13) rotate(17) scale(.56)">${WOLF}<g transform="scale(-1 1)">${WOLF}</g></g>`, front: WOLF },
  { name: 'Blutroter Ritter', rank: 'C', cat: 'bm', title: 'Klingenmeister', art: b('M0 26L28 22 56 32 60 58H0') + b('M0-46C19-46 28-31 27-10L25 16 11 35 0 40') + e('M4-5L24-12 22-3 4 1Z') + l('M0-46V-13M0 6V39M9 9L20 5M9 16L19 13M9 23L16 21M30 28L34 57') + z('M20-33C36-40 38-54 32-62 48-52 46-30 26-20Z') },
  { name: 'Frost-Elf', rank: 'B', cat: 'nn', title: 'Eisbrecher', art: b('M0-48C24-50 34-26 32 8L40 52 24 34 17-6 0-26') + b('M0-34C12-34 18-25 18-11L54-32 24 7C21 22 9 36 0 42') + e('M6-4L18-10 16-1Z') + l('M0-26L0-14M0 4L3 10M0 21H7M30-14L42-22') + z('M0-40L4-32 0-22Z') },
  { name: 'Ork-Schamane', rank: 'B', cat: 'bm', title: 'Fluchbrecher', art: z('M10-34L20-60 22-32ZM24-27L44-50 33-18Z') + b('M0-37C21-39 33-22 33-3L47 3 35 13C33 32 19 43 0 45') + e('M8-6L25-13 22-1Z') + l('M4-14L28-22M0 4L7 11M0 27H20M0-37V-22') + z('M11 28L16 6 21 28Z') },
  { name: 'Dämonenkönig', rank: 'A', cat: 'bm', title: 'Dämonenschlächter', art: z('M11-25C21-38 38-36 41-60 53-36 44-12 25-6Z') + b('M0-28C13-29 23-21 26-7L23 15 11 38 0 47') + e('M6-3L23-12 20 1Z') + l('M4-11L23-20M0 4L5 13M0 25L14 20M0 33L7 40M22-28L34-32') + z('M6 23L8 31 11 21Z') + e('M0-24L5-18 0-10Z') },
  { name: 'Ameisenkönig', rank: 'S', cat: 'bm', title: 'Schwarmkönig', art: l('M9-28L22-52 46-46') + b('M0-40L8-28C24-28 34-15 31 3L20 24 0 32') + e('M8-13C20-22 30-9 25 6 15 4 8-3 8-13Z') + z('M10 25C28 30 31 46 12 58 17 45 9 38 3 31Z') + l('M0-28V8M0 18H12M31 3L46-6 52 14') },
  { name: 'Frostmonarch', rank: 'S', cat: 'nn', title: 'Winterbezwinger', art: z('M0-60L8-30 18-56 23-28 40-46 31-10 0-18Z') + b('M0-22L22-22 30 0 17 31 0 42') + e('M6-3L24-10 20 5 9 6Z') + l('M0 8L4 16 0 18M0 27H12M4 23V31M9 23V30M25 8L16 14') + b('M0 46L17 36 48 48 56 60H0') },
  { name: 'Drachenkönig', rank: 'M', cat: 'bm', title: 'Monarch der Schatten', art: z('M12-26L30-62 35-32 60-46 39-4 27-10Z') + b('M0-26L13-30 32-14 26 6 17 28 10 47 0 50') + e('M7-6L26-15 21 3Z') + l('M0-20L7-10 0 0M5 4L9 20 6 32M20 4L28 14 22 20M0 42H8') + e('M3 35L8 31 7 37Z') + z('M10 40L16 52 15 36Z') },
];
const bossArt = (i, cls = '') => {
  const x = BOSSES[i];
  return `<svg class="boss-art ${x.cat} ${cls}" viewBox="-64 -66 128 130" aria-hidden="true"><g class="b-all">${x.art}<g transform="scale(-1 1)">${x.art}</g>${x.front ? `${x.front}<g transform="scale(-1 1)">${x.front}</g>` : ''}</g></svg>`;
};
// Lebenspunkte: ein Teil dessen, was in einer Woche ohne Training möglich ist. Der Anteil steigt mit jedem Boss.
const bossShare = i => Math.min(0.5 + i * 0.04, 0.95);
function bossHp(i, mon) {
  const from = firstDay(), days = range(mon, add(mon, 6)).filter(k => !from || k >= from).length;
  const daily = ALL.reduce((s, h) => { const a = at(h, key(mon)); return s + (a.cat !== '-' && !a.free ? XP[a.cat] : 0); }, 0);
  return Math.max(10, Math.round(daily * days * bossShare(i) / 10) * 10);
}
// Alle Kämpfe von der ersten Woche bis heute
function fights() {
  const out = [], now = monday(today()), f = firstDay();
  for (let m = f ? monday(parse(f)) : now, won = 0; m <= now; m = add(m, 7)) {
    const i = Math.min(won, BOSSES.length - 1), hp = bossHp(i, m), dmg = range(m, add(m, 6)).reduce((s, k) => s + xpFor(k), 0);
    out.push({ week: key(m), i, hp, dmg, dead: dmg >= hp });
    if (dmg >= hp) won++;
  }
  return out;
}
function bossPanel() {
  const f = fights().at(-1), x = BOSSES[f.i], left = Math.max(0, f.hp - f.dmg), days = 7 - (today().getDay() + 6) % 7, xp = xpFor(key(today()));
  const next = BOSSES[Math.min(f.i + 1, BOSSES.length - 1)];
  return `<section class="panel boss ${x.cat} ${f.dead ? 'dead' : ''} ${hitNow() ? 'hurt' : ''}" ${hitNow() ? `style="--wait:${REWARD[hitCat].ms - 350}ms;--from:${Math.min(100, (left + XP[hitCat]) / f.hp * 100)}%"` : ''}>
    <div class="boss-pic">${bossArt(f.i)}${hitNow() ? `<b class="dmg ${hitCat}">−${XP[hitCat]}</b>` : ''}</div>
    <div class="boss-main"><p class="boss-top"><span>Boss der Woche</span><span>${RANKS.find(r => r.id === x.rank).name}</span></p>
      <h2>${x.name}</h2>
      <div class="hp" role="progressbar" aria-label="Lebenspunkte von ${x.name}" aria-valuemin="0" aria-valuemax="${f.hp}" aria-valuenow="${left}"><i style="width:${left / f.hp * 100}%"></i></div>
      <p class="boss-sub">${f.dead ? `<b>Besiegt.</b><span>Ab Montag wartet: ${next.name}</span>` : `<b>${nf(left)} / ${nf(f.hp)} LP</b><span>${days === 1 ? 'Heute ist der letzte Tag' : `Noch ${days} Tage`}${xp ? `, heute ${nf(xp)} Schaden` : ''}</span>`}</p></div></section>`;
}
function bossGallery() {
  const all = fights(), won = new Set(all.filter(f => f.dead).map(f => f.i)), cur = all.at(-1).i;
  return `<section class="panel"><h2>Bosse <small>${won.size} von ${BOSSES.length} besiegt</small></h2>
    <p class="hint">Jede Quest macht so viel Schaden, wie sie XP bringt. Lebt der Boss am Sonntagabend noch, kommt er nächste Woche mit voller Kraft zurück.</p>
    <ol class="bosses">${BOSSES.map((x, i) => {
      const known = won.has(i) || i === cur;
      return `<li class="${won.has(i) ? 'won' : i === cur ? 'cur' : 'dark'}">${bossArt(i)}<b>${known ? x.name : 'Unbekannt'}</b><small>${won.has(i) ? 'Besiegt' : i === cur ? 'Kämpft gerade' : RANKS.find(r => r.id === x.rank).name}</small></li>`;
    }).join('')}</ol></section>`;
}

/* ---------- Titel und Abzeichen: [Kennung, Name, Bedingung, Stand, Ziel, Farbe] ---------- */
function badges() {
  const days = allDays(), strong = streak(d => ratio(d) >= STRONG).best, nn = streak(d => due(d, 'nn') > 0 && count(d, 'nn') === due(d, 'nn')).best;
  const flawless = streak(d => ratio(d) === 1), sum = total(), beasts = days.reduce((s, d) => s + count(d, 'bm'), 0), climbed = steps(), won = fights().filter(f => f.dead).length;
  const written = Object.values(state.journal).filter(j => (j.wins || []).filter(t => t.trim()).length === 3).length, p = pct(STRONG);
  const times = h => Object.values(state.done).filter(a => a.includes(h.id)).length;
  return [
    ['start', 'Erster Schritt', 'Erste Quest geschafft', sum, 1, 'gd'],
    ['base', 'Fundament', 'Höchste Priorität an einem Tag komplett', nn, 1, 'nn'],
    ['perfect', 'Perfekter Tag', 'Alle Quests eines Tages', flawless.best, 1, 'nn'],
    ['s3', 'Momentum', `3 Tage am Stück ab ${p} %`, strong, 3, 'gd'],
    ['s7', 'Feuer gefangen', `7 Tage am Stück ab ${p} %`, strong, 7, 'nn'],
    ['iron', 'Eiserne Woche', '7 Tage höchste Priorität komplett', nn, 7, 'nn'],
    ['s14', 'Unnachgiebig', `14 Tage am Stück ab ${p} %`, strong, 14, 'nn'],
    ['s30', 'Neuer Standard', `30 Tage am Stück ab ${p} %`, strong, 30, 'bm'],
    ['s100', 'Unaufhaltbar', `100 Tage am Stück ab ${p} %`, strong, 100, 'bm'],
    ['week', 'Makellos', '7 perfekte Tage am Stück', flawless.best, 7, 'bm'],
    ['q100', 'Dreistellig', '100 Quests geschafft', sum, 100, 'gd'],
    ['q500', 'Arbeitstier', '500 Quests geschafft', sum, 500, 'nn'],
    ['q1000', 'Maschine', '1.000 Quests geschafft', sum, 1000, 'bm'],
    ['f10', 'Erste Fahne', '10 Stufen erreicht', climbed, 10, 'gd'],
    ['f50', 'Halber Berg', '50 Stufen erreicht', climbed, 50, 'nn'],
    ['f100', 'Gipfelstürmer', '100 Stufen erreicht', climbed, 100, 'bm'],
    ['b10', 'Biest erwacht', '10 Quests im Beast Mode', beasts, 10, 'bm'],
    ['w1', 'Bosskiller', 'Ersten Boss besiegt', won, 1, 'gd'],
    ['w5', 'Jäger', '5 Bosse besiegt', won, 5, 'nn'],
    ['w12', 'Herr der Schatten', `Alle ${BOSSES.length} Bosse besiegt`, won, BOSSES.length, 'bm'],
    ['j7', 'Chronist', 'An 7 Tagen drei Wins notiert', written, 7, 'gd'],
    ...HABITS.filter(h => h.cat === 'bm').map(h => {
      const n = times(h), goal = [10, 50, 100, 250, 500].find(g => n < g) || 1000, last = [500, 250, 100, 50, 10].find(g => n >= g);
      return [`h-${h.id}-${last || 0}`, `${h.name} ×${last || goal}`, last ? `Nächste Stufe: ${goal} Mal` : `${goal} Mal geschafft`, last ? goal : n, goal, 'bm', n];
    }),
  ].map(([id, name, text, v, goal, cat, n]) => ({ id, name, text, v, goal, cat, n: n ?? v, got: v >= goal }));
}
// Aktueller Titel: vom stärksten besiegten Boss, davor vom besten Abzeichen
function title() {
  const won = fights().filter(f => f.dead).at(-1);
  if (won) return BOSSES[won.i].title;
  const got = badges().filter(x => x.got && !x.id.startsWith('h-'));
  return (['bm', 'nn', 'gd'].map(c => got.filter(x => x.cat === c).at(-1)).find(Boolean) || {}).name || '';
}
const BADGE_ART = { s: 'M13-15L-5 3H4L-2 16 13-3H4z', q: 'M-10 1L-3 8 11-8', f: 'M-6 14V-14M-6-13H11L6-7 11-1H-6', w: 'M-11-11L10 12M11-11L-10 12M-13 5L-5 13M13 5L5 13', b: 'M-10-12L-4 12M0-13L5 13M10-12L13 8', h: 'M-14 0H14M-10-7V7M10-7V7M-14-4V4M14-4V4', j: 'M-9-12H7V12H-9ZM-4-5H3M-4 1H3' };
const badgeArt = x => `<svg class="medal ${x.cat}" viewBox="-32 -36 64 72" aria-hidden="true"><path class="m-out" d="M0-34L28-18V18L0 34-28 18V-18z"/><path class="m-in" d="M0-27L22-14.500V14.500L0 27-22 14.500V-14.500z"/><path class="m-ic" d="${({ start: BADGE_ART.q, base: BADGE_ART.f, perfect: BADGE_ART.q, iron: BADGE_ART.h, week: BADGE_ART.s })[x.id] || BADGE_ART[x.id[0]]}"/></svg>`;
function badgePanel() {
  const all = badges(), got = all.filter(x => x.got), open = all.filter(x => !x.got).sort((a, c) => c.v / c.goal - a.v / a.goal), t = title();
  return `<section class="panel"><h2>Titel und Abzeichen <small>${got.length} von ${all.length}</small></h2>
    <p class="hint">${t ? `Dein Titel: <b class="my-title">${t}</b>` : 'Mit dem ersten Abzeichen bekommst du auch deinen ersten Titel.'}</p>
    <ul class="medals">${[...got, ...open].map(x => `<li class="${x.got ? 'got' : ''}">${badgeArt(x)}<b>${x.name}</b><small>${x.text}</small>${x.got ? '' : `<span class="bar ${x.cat}"><u style="width:${x.v / x.goal * 100}%"></u></span><em>${nf(x.v)} / ${nf(x.goal)}</em>`}</li>`).join('')}</ul></section>`;
}

/* ---------- Feiern: nach der Belohnung nacheinander Boss, Level und Abzeichen ----------
   Was schon gefeiert wurde, merkt sich jedes Gerät selbst. */
const SEEN_KEY = 'one-percent-better-seen';
let seen = { badges: [], weeks: [], review: '', mute: false }, party = [];
try { seen = { ...seen, ...JSON.parse(localStorage.getItem(SEEN_KEY)) }; } catch { /* egal */ }
function keepSeen() { try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch { /* egal */ } }
const fresh = () => ({ got: badges().filter(x => x.got && !seen.badges.includes(x.id)), won: fights().filter(f => f.dead && !seen.weeks.includes(f.week)) });
// Beim Start oder nach einem Abgleich nicht nachträglich feiern
function settle() {
  if (!HABITS.length || levelBefore !== null) return;
  const { got, won } = fresh();
  if (!got.length && !won.length) return;
  seen.badges.push(...got.map(x => x.id)); seen.weeks.push(...won.map(f => f.week)); keepSeen();
}
function celebrateAll(before) {
  const { got, won } = fresh();
  for (const f of won) {
    const x = BOSSES[f.i];
    party.push(['boss', `win ${x.cat}`, `<p class="lu-sys">Boss besiegt</p>${bossArt(f.i, 'fall')}<h2 id="luTitle">${x.name}</h2>
      <p class="new-title">Neuer Titel: <b>${x.title}</b></p><p>${f.i < BOSSES.length - 1 ? `Nächste Woche wartet ein stärkerer Gegner: ${BOSSES[f.i + 1].name}.` : 'Du hast den stärksten Boss bezwungen.'}</p>`]);
  }
  const lv = levelCard(before);
  if (lv) party.push(['level', '', lv]);
  if (got.length) party.push(['badge', 'win nn', `<p class="lu-sys">${got.length > 1 ? 'Neue Abzeichen' : 'Neues Abzeichen'}</p><div class="new-medals">${got.slice(0, 4).map(x => `<div>${badgeArt(x)}<b>${x.name}</b><small>${x.text}</small></div>`).join('')}</div><h2 id="luTitle" class="sr">Abzeichen</h2>`]);
  seen.badges.push(...got.map(x => x.id)); seen.weeks.push(...won.map(f => f.week)); keepSeen();
  nextParty();
}
function nextParty() {
  const d = document.getElementById('levelup');
  if (d.open || !party.length) return;
  const [kind, cls, html] = party.shift();
  d.className = `levelup ${cls}`;
  d.innerHTML = `${html}<form method="dialog"><button>Weiter</button></form>`;
  d.showModal();
  sound(kind);
}
document.getElementById('levelup').addEventListener('close', () => setTimeout(nextParty, 150));

/* ---------- Ausrüstung des Männchens: mit jedem Rang kommt etwas dazu ---------- */
const GEAR = { E: 'Ohne Ausrüstung', D: 'Stirnband', C: 'Umhang', B: 'Blaue Aura', A: 'Leuchtende Augen', S: 'Lila Flammen', M: 'Krone der Schatten' };
function dress(pose, rank) {
  const n = RANKS.findIndex(r => r.id === rank);
  if (n < 1) return pose;
  const flame = 'M-15 0C-21-14-13-22-15-36-9-31-7-42-3-58 2-46 7-44 9-52 11-40 17-36 14-24 21-16 19-7 15 0z';
  const back = n >= 5 ? `<g class="flames"><path class="g-flame" d="${flame}"/><path class="g-flame two" d="${flame}"/></g>` : n >= 3 ? '<ellipse class="g-aura" cx="0" cy="-28" rx="21" ry="32"/>' : '';
  return back + pose.replace(/<circle (?:cx="(-?[\d.]+)" )?cy="(-?[\d.]+)" r="6.5"\/>/, (circle, cx = '0', cy) => {
    const cape = n >= 2 ? `<g transform="translate(${cx} ${+cy + 9})"><path class="g-cape" d="M2-1C-6 1-13 10-17 24L-11 22-8 27-3 23 0 14z"/></g>` : '';
    return `${cape}${circle}<g transform="translate(${cx} ${cy})"><path class="g-band" d="M-6.300-2.200L6.300-2.200"/><path class="g-tail" d="M-6-2L-13-5M-6-2L-12 1"/>${n >= 4 ? '<path class="g-eye" d="M1.500 1.200H5"/>' : ''}${n >= 6 ? '<path class="g-crown" d="M-7-5L-8-14-3-9 0-16 3-9 8-14 7-5z"/>' : ''}</g>`;
  });
}
const figure = rank => `<svg class="fig stairs" viewBox="-26 -66 52 70" aria-hidden="true"><g class="hero"><g class="proud">${dress(POSES.proud, rank)}</g></g></svg>`;

/* ---------- Töne: im Browser erzeugt, keine Dateien ---------- */
let audio;
/* Blitzeinschlag: kurzes Zischen, harter Knall mit Nachschlägen, Knistern, dann rollender Donner.
   Rot laut und lang, Blau mittel, Lila klein, aber gut hörbar. Der Donner liegt bewusst nicht nur im tiefen Bass,
   den geben Laptop- und Handy-Lautsprecher kaum wieder. */
const STRIKE = {
  boss: { sec: 4.2, cracks: 9, spread: 0.5, body: 0.14, tear: 0.5, roll: 1.5, vol: 0.98 },
  bm: { sec: 3.6, cracks: 7, spread: 0.38, body: 0.11, tear: 0.42, roll: 1.25, vol: 0.98 },
  nn: { sec: 1.8, cracks: 4, spread: 0.2, body: 0.065, tear: 0.22, roll: 0.75, vol: 0.62 },
  gd: { sec: 1.1, cracks: 3, spread: 0.13, body: 0.04, tear: 0.13, roll: 0.45, vol: 0.46 },
};
function strike(kind, rate) {
  const c = STRIKE[kind], n = Math.floor(c.sec * rate), out = new Float32Array(n), hiss = () => Math.random() * 2 - 1, pole = f => 1 - Math.exp(-2 * Math.PI * f / rate);
  // Schläge: der erste ist der stärkste, die anderen folgen unregelmäßig und schwächer
  const hits = Array.from({ length: c.cracks }, (_, i) => i ? [0.05 + c.spread * (i / c.cracks + Math.random() * 0.12), 0.75 * Math.random() ** 0.5 * (1 - i / c.cracks * 0.6)] : [0.05, 1.25]);
  for (const [at, amp] of hits) {
    const from = Math.floor(at * rate), len = Math.min(n - from, Math.floor(c.body * 6 * rate)), p = pole(1100);
    for (let i = 0, low = 0; i < len; i++) {
      const t = i / rate, x = hiss();
      low += p * (x - low);
      out[from + i] += amp * (x * Math.exp(-t / 0.012) * 1.3 + low * 3.2 * Math.exp(-t / c.body)); // scharfer Knall und Wucht dahinter
    }
  }
  // Zischen vor dem Einschlag und Knistern danach: einzelne kurze Funken
  for (let i = 0, spark = 0, last = 0; i < n; i++) {
    const t = i / rate, dense = t < 0.05 ? 700 : 900 * Math.exp(-(t - 0.05) / c.tear);
    if (Math.random() < dense / rate) spark = 0.35 + Math.random() * 0.65;
    const x = hiss(); out[i] += (x - last) * spark * 0.55 * (t < 0.05 ? 0.35 : Math.exp(-(t - 0.05) / c.tear)); last = x; spark *= 0.994;
  }
  // Donner: viele überlagerte Wellen, die nach und nach dumpfer werden
  const waves = Array.from({ length: Math.ceil(c.sec * 5) }, (_, i) => [0.07 + i * 0.17 + Math.random() * 0.14, 0.45 + Math.random() * 0.75, 0.09 + Math.random() * 0.16]);
  for (let i = 0, a = 0, b2 = 0, dc = 0, env = 0; i < n; i++) {
    const t = i / rate;
    if (i % 64 === 0) { env = 0; for (const [at, amp, d] of waves) if (t > at) env += amp * Math.min(1, (t - at) / 0.02) * Math.exp(-(t - at) / d); }
    const p = pole(230 + 1000 * Math.exp(-t / 0.5));
    a += p * (hiss() - a); b2 += p * (a - b2); dc += pole(70) * (b2 - dc);
    out[i] += (b2 - dc) * env * 5.5 * Math.exp(-t / c.roll);
  }
  let peak = 0;
  for (let i = 0; i < n; i++) { out[i] = Math.tanh(out[i] * 1.5) * Math.min(1, (n - i) / (rate * 0.35)); peak = Math.max(peak, Math.abs(out[i])); }
  for (let i = 0; i < n; i++) out[i] *= c.vol / peak;
  return out;
}
// Etwas Vorrat, damit der Ton ohne Verzögerung kommt. Danach wird ein neuer berechnet, kein Einschlag klingt genau gleich.
const RATE = 44100, loaded = {};
const prepare = (kind, ms) => setTimeout(() => { loaded[kind] = strike(kind, RATE); }, ms);
['gd', 'nn', 'bm'].forEach((k, i) => prepare(k, 1500 + i * 400));
function sound(kind) {
  if (seen.mute) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume?.();
    const t0 = audio.currentTime + 0.02, out = audio.createDynamicsCompressor();
    out.connect(audio.destination);
    const env = (vol, t, dur, attack = 0.005) => {
      const g = audio.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      g.connect(out); return g;
    };
    const tone = (f, t, dur, vol, type = 'sine', to) => {
      const o = audio.createOscillator();
      o.type = type; o.frequency.setValueAtTime(f, t0 + t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + t + dur);
      o.connect(env(vol, t0 + t, dur)); o.start(t0 + t); o.stop(t0 + t + dur + 0.05);
    };
    if (STRIKE[kind]) {
      const n = audio.createBufferSource(), data = loaded[kind] || strike(kind, RATE), buf = audio.createBuffer(1, data.length, RATE);
      buf.getChannelData(0).set(data); n.buffer = buf; n.connect(audio.destination); n.start(); prepare(kind, 3000);
    }
    if (kind === 'boss') [196, 262, 330, 392, 523].forEach((f, i) => { tone(f, 0.9 + i * 0.13, 1, 0.13, 'sawtooth'); tone(f * 2, 0.9 + i * 0.13, 1, 0.06, 'triangle'); });
    else if (kind === 'level') [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.55, 0.15, 'triangle'));
    else if (kind === 'badge') [659, 880, 1319].forEach((f, i) => tone(f, i * 0.1, 0.6, 0.12));
  } catch { /* ohne Ton geht es auch */ }
}
const muteBtn = document.getElementById('mute');
function showMute() {
  muteBtn.setAttribute('aria-pressed', !seen.mute);
  muteBtn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/>${seen.mute ? '<path d="M16 9.500l5 5M21 9.500l-5 5"/>' : '<path d="M15.500 9a4.200 4.200 0 010 6M18 6.500a8 8 0 010 11"/>'}</svg><span>${seen.mute ? 'Ton aus' : 'Ton an'}</span>`;
}
muteBtn.addEventListener('click', () => { seen.mute = !seen.mute; keepSeen(); showMute(); sound('nn'); });
showMute();

/* ---------- Wochenrückblick ---------- */
let reviewStart = null; // null = passende Woche selbst wählen
const active = mon => range(mon, add(mon, 6)).some(k => (state.done[k] || []).length);
function reviewWeek() {
  const now = monday(today()), last = add(now, -7);
  return reviewStart || (today().getDay() === 0 || !active(last) ? now : last);
}
// Am Sonntag und Montag weist ein Punkt im Menü auf den neuen Rückblick hin
const reviewKey = () => ({ 0: key(monday(today())), 1: key(add(monday(today()), -7)) })[today().getDay()];
const reviewNew = () => { const k = reviewKey(); return !!k && seen.review !== k && active(parse(k)); };
function weekData(mon) {
  const f = firstDay(), days = range(mon, add(mon, 6)), past = days.filter(k => k <= key(today()) && (!f || k >= f));
  const done = past.reduce((s, k) => s + count(k), 0), all = past.reduce((s, k) => s + due(k), 0);
  const per = HABITS.map(h => ({ h, n: past.filter(k => isDone(h.id, k)).length, of: past.filter(k => counts(h, k)).length }));
  const must = per.filter(p => !p.h.free && p.of).sort((a, c) => c.n / c.of - a.n / a.of || c.n - a.n);
  return { days, past, done, all, r: all ? done / all : 0, xp: past.reduce((s, k) => s + xpFor(k), 0), strong: past.filter(k => ratio(k) >= STRONG).length, must, beast: per.filter(p => p.h.cat === 'bm' && p.n) };
}
// Fokus: die schwächste Quest einer Woche, in der nächsten zwei Mal öfter
function focusOf(w) {
  const p = w.done && w.must.at(-1);
  return p && p.n < p.of ? { h: p.h, goal: Math.min(7, p.n + 2) } : null;
}
function weakDay() {
  const days = allDays().filter(k => k < key(today())).slice(-56);
  if (days.length < 14) return null;
  const avg = DAYS.map((_, i) => { const l = days.filter(k => (parse(k).getDay() + 6) % 7 === i); return l.reduce((s, k) => s + ratio(k), 0) / l.length; });
  const all = avg.reduce((s, x) => s + x, 0) / 7, low = Math.min(...avg);
  return all - low >= 0.1 ? { i: avg.indexOf(low), low, all } : null;
}
const points = n => plural(n, 'Prozentpunkt', 'Prozentpunkte');
function vCoach() {
  const mon = reviewWeek(), now = monday(today()), current = key(mon) === key(now), sunday = today().getDay() === 0, w = weekData(mon), before = add(mon, -7), p = active(before) ? weekData(before) : null;
  if (reviewNew() && key(mon) === reviewKey()) { seen.review = key(mon); keepSeen(); }
  const f = fights().find(x => x.week === key(mon)), diff = p ? pct(w.r) - pct(p.r) : 0, best = w.past.filter(k => count(k)).sort((a, c) => ratio(c) - ratio(a))[0];
  const nav = `<div class="weeknav"><button data-r="-7" aria-label="Vorherige Woche"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5"/></svg></button><button data-r="7" aria-label="Nächste Woche" ${current ? 'disabled' : ''}><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg></button></div>`;
  const top = head(current && !sunday ? 'Zwischenstand' : 'Wochenrückblick', `KW ${weekNo(mon)}, ${fmt(mon, { day: 'numeric', month: 'short' })} bis ${fmt(add(mon, 6), { day: 'numeric', month: 'short' })}${current && !sunday ? '. Der fertige Rückblick kommt am Sonntag.' : ''}`, nav);
  if (!w.done) return `${top}<section class="panel hud"><h2>${current ? 'Diese Woche ist noch offen' : 'In dieser Woche gibt es keine Einträge'}</h2><p class="hint">${current ? 'Sobald du die erste Quest abhakst, wertet dein Coach die Woche hier aus.' : 'Blättere eine Woche weiter.'}</p></section>`;
  const old = p && focusOf(p), next = focusOf(w), did = old ? w.past.filter(k => isDone(old.h.id, k)).length : 0, weak = weakDay();
  const notes = [
    p ? diff > 0 ? `Du bist <b>${points(diff)} besser</b> als in der Woche davor.` : diff < 0 ? `Du liegst ${points(-diff)} unter der Woche davor.` : 'Du hältst genau das Niveau der Woche davor.' : 'Das ist deine erste Woche. Ab der nächsten siehst du hier den Vergleich.',
    `${w.strong} von ${w.past.length} ${w.past.length === 1 ? 'Tag' : 'Tagen'} ab ${pct(STRONG)} %, das ${w.strong === 1 ? 'ist' : 'sind'} ${plural(w.strong, 'Stufe', 'Stufen')} nach oben.`,
    best && w.past.length > 1 ? `Dein stärkster Tag war ${fmt(parse(best), { weekday: 'long' })} mit ${pct(ratio(best))} %.` : '',
    weak ? `Am ${DAY_NAMES[weak.i]} lässt du am meisten liegen: im Schnitt ${pct(weak.low)} % statt ${pct(weak.all)} %. Plane diesen Tag bewusster.` : '',
    old ? `Dein Fokus war <b>${old.h.name}</b>: ${did} von ${old.goal} Mal geschafft${did >= old.goal ? '. Stark.' : '.'}` : '',
  ].filter(Boolean);
  const wins = w.days.flatMap(k => (state.journal[k]?.wins || []).filter(t => t.trim()).map(t => `<li><span>${fmt(parse(k), { weekday: 'short' })}</span>${esc(t)}</li>`));
  const row = x => `<li><span>${x.h.name}</span><i class="bar ${x.h.cat}"><u style="width:${x.n / x.of * 100}%"></u></i><em>${x.n}/${x.of}</em></li>`;
  const strong = w.must.filter(x => x.n).slice(0, 3), low = w.must.filter(x => x.n < x.of && !strong.includes(x)).slice(-3).reverse();
  return `${top}<section class="panel hud rv-main">
      <div class="rv-score"><b>${pct(w.r)}<em>%</em></b><p>${w.done} von ${w.all} Quests${p ? `<span class="${diff >= 0 ? 'up' : ''}">${diff > 0 ? '+' : diff < 0 ? '−' : '±'}${Math.abs(diff)} zur Vorwoche</span>` : ''}</p></div>
      <div class="rv-days">${w.days.map((k, i) => { const on = w.past.includes(k), r = on ? ratio(k) : 0; return `<div class="${r >= STRONG ? 'strong' : ''}"><small>${on ? `${pct(r)}` : ''}</small><i><u style="height:${pct(r)}%"></u></i><span>${DAYS[i]}</span></div>`; }).join('')}</div>
      <ul class="rv-facts"><li><b>${nf(w.xp)}</b><span>XP gesammelt</span></li><li><b>${w.strong}</b><span>${w.strong === 1 ? 'Stufe' : 'Stufen'} höher</span></li><li><b>${w.beast.reduce((s, x) => s + x.n, 0)}</b><span>Mal Beast Mode</span></li></ul></section>
    <div class="two rv">
      <section class="panel rv-notes"><h2>Das sagt dein Coach</h2><ul class="notes">${notes.map(t => `<li>${t}</li>`).join('')}</ul></section>
      <section class="panel rv-boss ${BOSSES[f.i].cat} ${f.dead ? 'dead' : ''}">${bossArt(f.i)}<div><h2>${BOSSES[f.i].name}</h2><p class="hint">${f.dead ? `Besiegt mit ${nf(f.dmg)} Schaden. Titel: ${BOSSES[f.i].title}.` : current ? `Noch ${nf(f.hp - f.dmg)} Lebenspunkte bis zum Sieg.` : `Entkommen mit ${nf(f.hp - f.dmg)} Lebenspunkten. Er kam mit voller Kraft zurück.`}</p></div></section>
      <section class="panel"><h2>Das lief stark</h2><ul class="rv-list">${strong.map(row).join('')}</ul></section>
      <section class="panel"><h2>Da geht mehr</h2>${low.length ? `<ul class="rv-list">${low.map(row).join('')}</ul>` : '<p class="hint">Nichts. Du hast alles durchgezogen.</p>'}</section>
      <section class="panel rv-focus"><h2>${current && !sunday ? 'Fokus, wenn es so bleibt' : current ? 'Dein Fokus für die nächste Woche' : key(add(mon, 7)) === key(now) ? 'Dein Fokus für diese Woche' : 'Fokus für die Woche danach'}</h2>${next ? `<p class="big">${next.h.name}</p><p class="hint">Ziel: mindestens ${next.goal} Mal. Diese Quest hatte in dieser Woche die niedrigste Quote.</p>` : '<p class="big">Halte das Niveau</p><p class="hint">Du hast keine einzige tägliche Quest ausgelassen.</p>'}</section>
      <section class="panel rv-w"><h2>Deine Wins der Woche <small>${wins.length || ''}</small></h2>${wins.length ? `<ul class="rv-wins">${wins.join('')}</ul>` : '<p class="hint">Noch keine notiert. Unter Wins kannst du jeden Tag drei festhalten.</p>'}</section>
    </div>`;
}
const DAY_NAMES = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
