'use strict';
/* ---------- Quests mit Extra ----------
   In der Liste im Konto steht bei der Quest tool: 'reps' (Liegestütze: Anzahl, Rekord, Mitmachen im Tempo),
   'stretch' (Dehnübungen mit Timer) oder 'abs' (Bauchworkout mit Timer). */
const repsOf = (id, k) => state.reps[k]?.[id] || 0;
const bestReps = (id, except) => Object.entries(state.reps).reduce((m, [k, e]) => (k === except ? m : Math.max(m, e[id] || 0)), 0);
const lastReps = (id, before) => { const k = Object.keys(state.reps).filter(d => d < before && state.reps[d][id]).sort().at(-1); return k ? state.reps[k][id] : 0; };
function setReps(id, k, n) {
  if (n) (state.reps[k] ||= {})[id] = n;
  else if (state.reps[k]) { delete state.reps[k][id]; if (!Object.keys(state.reps[k]).length) delete state.reps[k]; }
}
const PLAY = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.500v11l9-5.500z"/></svg>';
function toolButton(h, k) {
  if (h.tool === 'reps' && isDone(h.id, k)) {
    const n = repsOf(h.id, k);
    return `<button class="tool" data-reps="${h.id}" aria-label="Anzahl ändern bei ${h.name}">${n ? `${nf(n)}<span class="long"> geschafft</span>` : 'Anzahl'}</button>`;
  }
  const text = { stretch: '<span class="long">Übungen</span> starten', abs: '<span class="long">Übungen</span> starten', reps: '<span class="long">Starten</span>' }[h.tool];
  return `<button class="tool" data-start="${h.id}" aria-label="${h.name} starten">${PLAY}${text}</button>`;
}
const repBox = document.getElementById('reps');
function openReps(id, n = 0) {
  const h = HABITS.find(x => x.id === id), k = key(today()), best = bestReps(id), last = lastReps(id, k), done = isDone(id, k);
  repBox.dataset.id = id;
  repBox.innerHTML = `<h2 id="repTitle">${h.name}</h2><p class="hint">Wie viele hast du geschafft?</p>
    <form class="rep-form" novalidate><div class="rep-num"><button type="button" class="ghost" data-step="-1" aria-label="Eine weniger">−</button>
    <input name="n" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="Anzahl" value="${n || repsOf(id, k) || last || 10}">
    <button type="button" class="ghost" data-step="1" aria-label="Eine mehr">+</button></div>
    <p class="rep-best">${best ? `Dein Rekord: <b>${nf(best)}</b>${last ? `, letztes Mal ${nf(last)}` : ''}` : 'Das wird dein erster Rekord.'}</p>
    <button class="btn">Speichern</button>${done ? '' : '<button type="button" class="ghost" data-plain>Ohne Zahl abhaken</button>'}<button type="button" class="ghost" data-no>Abbrechen</button></form>`;
  repBox.showModal();
}
function saveReps(n) {
  const id = repBox.dataset.id, k = key(today()), best = bestReps(id, k), rowOf = () => view.querySelector(`[data-t="${id}|${k}"]`);
  repBox.close();
  if (n) setReps(id, k, n);
  if (isDone(id, k)) { save(); holdRow(rowOf, render); } else toggle(id, k);
  if (n && best && n > best) toast(`Neuer Rekord: ${nf(n)} Stück. Vorher waren es ${nf(best)}.`);
}
repBox.addEventListener('click', e => {
  if (e.target === repBox) return repBox.close();
  const b = e.target.closest('button'), f = repBox.querySelector('form');
  if (!b) return;
  if (b.dataset.step) f.n.value = Math.min(9999, Math.max(1, (parseInt(f.n.value, 10) || 0) + +b.dataset.step));
  else if ('plain' in b.dataset) saveReps(0);
  else if ('no' in b.dataset) repBox.close();
});
repBox.addEventListener('close', () => setTimeout(nextParty, 400));
repBox.addEventListener('submit', e => {
  e.preventDefault();
  const n = parseInt(e.target.n.value, 10);
  if (n > 0) saveReps(Math.min(n, 9999)); else e.target.n.select();
});

/* ---------- Dehnübungen ----------
   Vom Nutzer bestätigte Liste, Reihenfolge nach seinem Video. Nr. 3 macht er im Stehen statt im Sitzen.
   sides: je Seite eine Runde. far = hinteres Bein/Arm (dunkler), body = vorne, hot = was gedehnt wird (blau). Boden ist y = 120. */
const VIDEO = 'https://www.youtube.com/watch?v=qL8AertTaSk';
const HOLD_SEC = 30;
const EX = [
  { name: 'Tiefe Hocke', text: 'Geh ganz tief in die Hocke. Beide Füße bleiben komplett am Boden.', head: [120, 41],
    far: 'M84 101L124 80 104 116H122', body: 'M80 100L104 58M104 58L126 72 146 62M80 100L117 86 97 116H115', hot: 'M80 100L117 86' },
  { name: 'Fersensitz', text: 'Setz dich auf deine Fersen, Knie und Füße nebeneinander. Lehn dich leicht zurück.', head: [80, 34],
    body: 'M88 100L82 54M82 54L68 78 62 102M88 100L128 112 82 116 66 117', hot: 'M88 100L128 112' },
  { name: 'Vorbeuge im Stehen', text: 'Beine gestreckt lassen, Oberkörper nach unten. Versuch, deine Füße zu berühren.', head: [127, 100],
    far: 'M92 58L98 88 102 115H118', body: 'M88 56L118 82M118 82L118 98 111 112M88 56L91 86 94 115H110', hot: 'M88 56L91 86 94 112' },
  { name: 'Frosch', text: 'Geh auf die Knie und schieb sie weit auseinander. Po langsam nach hinten, Unterarme auf den Boden.', head: [100, 88],
    far: 'M92 64H108', body: 'M92 64L46 114M108 64L154 114M84 84L74 114 88 116M116 84L126 114 112 116M84 84H116M92 64L84 84M108 64L116 84', hot: 'M92 64L46 114M108 64L154 114', arrows: 'M30 104H16M21 99L16 104 21 109M170 104H184M179 99L184 104 179 109' },
  { name: 'Taube', sides: ['Linkes Bein vorne', 'Rechtes Bein vorne'], text: 'Vorderes Bein angewinkelt ablegen, das andere nach hinten strecken. Oberkörper nach vorne legen.', head: [148, 86],
    far: 'M86 102L48 112 14 117', body: 'M88 102L128 82M128 82L140 113 166 116M88 102L128 113 98 118', hot: 'M88 102L128 113' },
  { name: 'Wade und Achillessehne', sides: ['Linkes Bein hinten', 'Rechtes Bein hinten'], text: 'Stütz dich vorne ab. Die hintere Ferse bleibt am Boden, beide Füße zeigen nach vorne.', head: [129, 20], wall: 'M174 10V120',
    far: 'M92 66L128 84 124 116H140', body: 'M90 66L118 34M118 34L144 50 169 46M90 66L64 92 38 116H54', hot: 'M64 92L38 116' },
  { name: 'Oberschenkel an der Wand', ready: 12, sides: ['Linkes Bein an der Wand', 'Rechtes Bein an der Wand'], text: 'Knie vor die Wand, Unterschenkel nach oben. Richte dich langsam auf. Ein Kissen unter dem Knie hilft.', head: [92, 18], wall: 'M34 10V120', pillow: true,
    far: 'M86 76L126 80 124 116H142', body: 'M86 76L88 34M88 34L106 58 122 76M86 76L58 110 44 74 44 58', hot: 'M86 76L58 110' },
];

/* ---------- Bewegte Figur ----------
   Winkel in Grad: 0 = rechts, 90 = oben. Ein Ziel ist ein Punkt [x, y] oder ['a', Winkel, Abstand] vom Gelenk aus.
   Knie und Ellbogen werden berechnet, damit Arme und Beine immer gleich lang bleiben. */
const polar = (p, a, l) => [p[0] + Math.cos(a * Math.PI / 180) * l, p[1] - Math.sin(a * Math.PI / 180) * l];
const mix = (a, b, k) => (Array.isArray(a) ? a.map((x, i) => mix(x, b[i], k)) : typeof a === 'number' ? a + (b - a) * k : a && typeof a === 'object' ? Object.fromEntries(Object.keys(a).map(n => [n, mix(a[n], b[n] ?? a[n], k)])) : a);
const line = pts => 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L');
function limb2(a, b, l1, l2, side) {
  const dx = b[0] - a[0], dy = b[1] - a[1], real = Math.hypot(dx, dy) || 1, d = Math.min(l1 + l2 - 0.05, Math.max(Math.abs(l1 - l2) + 0.05, real));
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - x * x)) * side, ux = dx / real, uy = dy / real;
  return [a, [a[0] + ux * x - uy * h, a[1] + uy * x + ux * h], [a[0] + ux * d, a[1] + uy * d]];
}
// Aus einer Haltung werden Linien: [Art, Pfad], von hinten nach vorne, dazu der Kopf
function body(p) {
  const sh = polar(p.hip, p.t, 44), aim = (from, z) => (z[0] === 'a' ? polar(from, z[1], z[2]) : z);
  const arm = z => line(limb2(sh, aim(sh, z), 23, 22, p.elbow || 1));
  const leg = (z, toe) => { const l = limb2(p.hip, aim(p.hip, z), 36, 36, p.knee || 1); return line([...l, polar(l[2], toe, 11)]); };
  const mid = p.curl ? polar(mix(p.hip, sh, 0.5), p.t - 90, -p.curl) : mix(p.hip, sh, 0.5), pt = v => v.map(x => x.toFixed(1)).join(' ');
  const back = `M${pt(p.hip)}Q${pt(mid)} ${pt(sh)}`;
  const [n, f] = p.feet, [a, b] = p.hands, [tn, tf] = p.toes;
  return { parts: [['far', arm(b)], ['far', leg(f, tf)], [p.chest ? '' : 'hot', back], ['', leg(n, tn)], [p.chest ? 'hot' : '', arm(a)]], head: polar(sh, p.h, 18) };
}
const swing = (a, b) => k => body(mix(a, b, k));
const PLANK = { hip: [102, 96], t: 172, h: 172, hands: [[39, 115], [39, 115]], feet: [[174, 105], [174, 105]], toes: [-75, -75], elbow: -1 };
const SIDE = { hip: [101, 97], t: 162, h: 162, hands: [['a', 90, 46], [39, 115]], feet: [[174, 109], [174, 109]], toes: [-10, -10], elbow: -1 };
const PRESS = { hip: [97.5, 83], t: 163, h: 160, hands: [[54, 115.5], [54, 115.5]], feet: [[167, 104], [167, 104]], toes: [-75, -75], elbow: -1, chest: 1 };
const RUN_A = { ...PRESS, chest: 0, hip: [97, 82], feet: [[167, 104], [112, 108]], toes: [-75, -60] };
const BIKE_A = { hip: [104, 114], t: 153, h: 130, curl: 5, knee: -1, hands: [['a', 118, 13], ['a', 118, 13]], feet: [['a', 16, 73], ['a', 42, 34]], toes: [40, 40] };
// time = Sekunden für eine ganze Wiederholung (hin und zurück), daran orientiert sich der Nutzer. still = Halteübung, atmet nur leicht
const ABS = [
  { name: 'Crunches', time: 2.6, text: 'Schultern langsam vom Boden lösen, der untere Rücken bleibt liegen. Nicht am Kopf ziehen.',
    pose: swing({ hip: [104, 114], t: 180, h: 176, curl: 0, knee: -1, hands: [['a', 165, 14], ['a', 165, 14]], feet: [[142, 114], [142, 114]], toes: [0, 0] }, { hip: [104, 114], t: 152, h: 122, curl: 7, hands: [['a', 112, 14], ['a', 112, 14]] }) },
  { name: 'Beinheben', time: 3.4, text: 'Beine gestreckt hoch und langsam wieder runter, ohne sie abzulegen. Der untere Rücken bleibt am Boden.',
    pose: swing({ hip: [92, 114], t: 180, h: 178, hands: [['a', -1, 46], ['a', -1, 46]], feet: [['a', 7, 73], ['a', 7, 73]], toes: [60, 60] }, { feet: [['a', 84, 73], ['a', 84, 73]], toes: [110, 110] }) },
  { name: 'Fahrrad-Crunches', time: 2.4, text: 'Schultern oben lassen. Knie und gegenüberliegenden Ellbogen zueinander, das andere Bein strecken.',
    pose: swing(BIKE_A, { ...BIKE_A, feet: [BIKE_A.feet[1], BIKE_A.feet[0]] }) },
  { name: 'Unterarmstütz', still: true, text: 'Ellbogen unter die Schultern. Der Körper bleibt gerade wie ein Brett, der Bauch ist fest.', pose: swing(PLANK, { ...PLANK, t: 171 }) },
  { name: 'Russian Twist', time: 2.6, text: 'Lehn dich leicht zurück, Füße knapp über dem Boden. Dreh den Oberkörper im Wechsel nach links und rechts.',
    pose: k => {
      const w = k * 2 - 1, hand = [100 + w * 42, 102 - 18 * (1 - w * w)], l = [84 + w * 4, 62 - w * 2], r = [116 + w * 4, 62 + w * 2];
      return { parts: [['', line([l, r])], ['hot', line([[100 + w * 4, 64], [100, 104]])], ['', line([[92, 104], [108, 104]])],
        ['far', line([[92, 104], [80, 84], [88, 113]])], ['far', line([[108, 104], [120, 84], [112, 113]])], ['', line(limb2(l, hand, 26, 24, 1))], ['', line(limb2(r, hand, 26, 24, -1))]], head: [100 + w * 6, 42] };
    } },
  { name: 'V-Sitz', still: true, text: 'Sitz auf dem Po, Rücken gerade. Heb die gestreckten Beine hoch und halte sie oben.',
    pose: swing({ hip: [92, 112], t: 113, h: 104, hands: [['a', -8, 46], ['a', -8, 46]], feet: [['a', 28, 73], ['a', 28, 73]], toes: [75, 75] }, { feet: [['a', 30, 73], ['a', 30, 73]] }) },
  { name: 'Bergsteiger', time: 1.4, text: 'Hände unter die Schultern. Zieh die Knie im Wechsel zügig zur Brust, der Po bleibt unten.',
    pose: swing(RUN_A, { ...RUN_A, feet: [[112, 108], [167, 104]], toes: [-60, -75] }) },
  { name: 'Seitstütz', still: true, sides: ['Auf dem linken Arm', 'Auf dem rechten Arm'], text: 'Ellbogen unter die Schulter. Hüfte hoch, der Körper bildet eine gerade Linie.', pose: swing(SIDE, { ...SIDE, t: 161 }) },
];
const PUSHUP = { name: 'Liegestütze', pose: swing(PRESS, { hip: [94, 102], t: 178, h: 172 }) };
const TEMPO = { ruhig: ['Langsam', 3], normal: ['Normal', 2], schnell: ['Schnell', 1.4] };

/* Jede Linie dreifach: dunkler Rand, Farbe und Lichtkante. Dadurch wirkt die Figur räumlich. */
const limb = (cls, d) => `<path class="l-edge" d="${d}"/><path class="l-main ${cls}" d="${d}"/><path class="l-light ${cls}" d="${d}"/>`;
const headArt = ([x, y]) => `<g class="ex-head" transform="translate(${x.toFixed(1)} ${y.toFixed(1)})"><circle class="l-edge" r="11.500"/><circle class="l-main" r="10"/><circle class="l-light" cx="-2.200" cy="-2.600" r="5.500"/></g>`;
const breath = t => (1 - Math.cos(t * 2 * Math.PI)) / 2;
function exArt(x, flip, k = 1) {
  const p = x.pose?.(k), parts = p ? p.parts : [...(x.far ? [['far', x.far]] : []), ['', x.body], ['hot', x.hot]];
  return `<svg class="ex-art" viewBox="0 0 200 126" aria-hidden="true"><g ${flip ? 'transform="matrix(-1 0 0 1 200 0)"' : ''}>
  <ellipse class="ex-shade" cx="100" cy="122" rx="80" ry="3.500"/><path class="ex-floor" d="M4 122H196${x.wall || ''}"/>${x.pillow ? '<rect class="ex-pillow" x="46" y="113" width="32" height="8" rx="4"/>' : ''}
  <g class="${p ? 'ex-live' : 'ex-breath'}">${parts.map(([c, d]) => limb(c, d)).join('')}${headArt(p ? p.head : x.head)}</g>
  ${x.arrows ? `<path class="ex-arrow" d="${x.arrows}"/>` : ''}</g></svg>`;
}
function moveArt(x, k) {
  const g = sBox.querySelector('.ex-live');
  if (!g) return;
  const { parts, head } = x.pose(k), paths = g.querySelectorAll('path');
  parts.forEach(([, d], i) => { for (let j = 0; j < 3; j++) paths[i * 3 + j].setAttribute('d', d); });
  g.querySelector('.ex-head').setAttribute('transform', `translate(${head[0].toFixed(1)} ${head[1].toFixed(1)})`);
}

/* ---------- Abläufe ----------
   ready = Pause vor jeder Runde in Sekunden (beides Wunsch des Nutzers). choice = wo die Musikwahl gemerkt wird.
   Gezeichnet ist die rechte Körperseite, für links wird gespiegelt. */
const rounds = (ex, ready) => ex.flatMap(x => (x.sides || ['']).map((side, s) => ({ ...x, side, flip: x.sides && !s, ready: x.ready || ready })));
const POWER = ['beast', 'epic', 'drive', 'wave'];
const WORK = {
  stretch: { title: 'Dehnen', ex: EX, rounds: rounds(EX, 10), choice: 'music', tunes: ['lofi', 'ruhe', 'wave', 'piano'], video: VIDEO, done: 'Dehnen geschafft. Stark.' },
  abs: { title: 'Bauchworkout', ex: ABS, rounds: rounds(ABS, 8), choice: 'power', tunes: POWER, done: 'Bauchworkout geschafft. Stark.' },
  reps: { title: 'Liegestütze', choice: 'power', tunes: POWER },
};
let prog = WORK.stretch;
const tuneNow = () => seen[prog.choice] || prog.tunes[0];
const tempo = () => (TEMPO[seen.tempo] || TEMPO.normal)[1];

const sBox = document.getElementById('stretch');
let run = null, sTimer, wake = null, leftAt = null; // leftAt: heute abgebrochen bei Runde i. run.el = Sekunden in der laufenden Phase
const mmss = s => `${Math.floor(s / 60)}:${pad(Math.floor(s % 60))}`;
function openWorkout(id) {
  const h = HABITS.find(x => x.id === id);
  if (!WORK[h?.tool]) return;
  prog = WORK[h.tool]; sBox.dataset.id = id;
  drawIntro();
  sBox.showModal(); sBox.scrollTop = 0;
  requestAnimationFrame(demo);
  if (tuneNow() !== 'aus') loop(tuneNow()).catch(() => {});
}
const pick = (list, now, attr) => list.map(([v, name]) => `<button type="button" data-${attr}="${v}" aria-pressed="${v === now}">${name}</button>`).join('');
function drawIntro() {
  const id = sBox.dataset.id, h = HABITS.find(x => x.id === id), push = prog === WORK.reps, R = prog.rounds, best = bestReps(id);
  const more = !push && leftAt?.day === key(today()) && leftAt.id === id ? leftAt.i : 0;
  const what = push
    ? `<p class="hint">Mach im Tempo der Figur mit. So viele, wie du schaffst.</p><div class="st-demo">${exArt(PUSHUP, false, 0)}</div>
      <p class="rep-best">${best ? `Dein Rekord: <b>${nf(best)}</b>` : 'Heute setzt du deinen ersten Rekord.'}</p>
      <fieldset class="music"><legend>Tempo</legend>${pick(Object.entries(TEMPO).map(([v, [n]]) => [v, n]), TEMPO[seen.tempo] ? seen.tempo : 'normal', 'tempo')}</fieldset>`
    : `<p class="hint">${R.length} Runden mit je ${HOLD_SEC} Sekunden, zusammen etwa ${Math.round(R.reduce((s, r) => s + HOLD_SEC + r.ready, 0) / 60)} Minuten.</p>
      <ol class="ex-list">${prog.ex.map(x => `<li>${exArt(x)}<div><b>${x.name}</b><small>${x.sides ? `Links und rechts je ${HOLD_SEC} Sekunden` : `${HOLD_SEC} Sekunden`}</small></div></li>`).join('')}</ol>`;
  sBox.className = 'stretch intro';
  sBox.innerHTML = `<div class="st-top"><h2 id="stTitle">${h.name}</h2><button class="ghost" data-s="close">Schließen</button></div>${what}
    <fieldset class="music"><legend>Musik</legend>${pick([...prog.tunes.map(m => [m, MUSIC[m].name]), ['aus', 'Keine']], tuneNow(), 'music')}
    <p class="hint">${seen.mute ? 'Der Ton der App ist gerade aus. <button type="button" class="textlink" data-s="unmute">Ton einschalten</button>' : 'Tippe zum Reinhören. Mit „Keine“ läuft Spotify weiter.'}</p></fieldset>
    <div class="st-go">${more ? `<button class="btn" data-s="more">Weiter ab Runde ${more + 1}</button><button class="ghost" data-s="start">Von vorne</button>` : '<button class="btn" data-s="start">Los geht’s</button>'}
    ${prog.video ? `<a href="${prog.video}" target="_blank" rel="noopener">Video ansehen</a>` : ''}</div>`;
}
// Vorschau: Die Figur zeigt schon vor dem Start das gewählte Tempo
function demo(now) {
  if (run || !sBox.open || !sBox.querySelector('.st-demo')) return;
  moveArt(PUSHUP, breath(now / 1000 / tempo()));
  requestAnimationFrame(demo);
}
function startRun(i) {
  stopBg();
  const push = prog === WORK.reps;
  run = { i, push, phase: 'ready', left: push ? 5 : prog.rounds[i].ready, el: 0, reps: 0, paused: false, last: performance.now(), said: 0, talk: Math.floor(Math.random() * TALK.length) };
  audioOn(); playMusic(tuneNow(), 0.35); stayAwake(); drawRun();
  clearInterval(sTimer); sTimer = setInterval(tick, 100);
  requestAnimationFrame(frame);
}
// Bewegt die Figur. Sie hängt an derselben Uhr wie der Timer und das Zählen, deshalb bleibt alles im Takt
function frame(now) {
  if (!run) return;
  requestAnimationFrame(frame);
  const x = run.push ? PUSHUP : prog.rounds[run.i];
  if (!x.pose || run.paused) return;
  const el = run.el + Math.max(0, now - run.last) / 1000;
  moveArt(x, breath(el / (run.push ? tempo() : x.time || 4)));
}
const TALK = SPRUECHE.filter(t => t.length <= 62);
const clockArt = label => `<div class="st-clock" role="timer"><svg viewBox="0 0 160 160" aria-hidden="true"><circle cx="80" cy="80" r="72"/><circle class="st-ring" cx="80" cy="80" r="72" pathLength="1"/></svg><b></b><small>${label}</small></div>`;
function drawRun() {
  const hold = run.phase === 'hold';
  sBox.className = `stretch run ${run.phase} ${run.push ? 'push' : ''} ${run.paused ? 'paused' : ''}`;
  if (run.push) {
    sBox.innerHTML = `<div class="st-top"><p>${HABITS.find(x => x.id === sBox.dataset.id).name}</p><button class="ghost" data-s="close">Beenden</button></div>
      <div class="st-main">${exArt(PUSHUP, false, 0)}<div class="st-text"><p class="st-phase">${hold ? '' : 'Geh in Position, los in <span></span>'}</p><h2 id="stTitle" class="st-talk"></h2><p class="st-side"></p></div></div>
      ${clockArt('Stück')}<div class="st-ctl"><button class="ghost wide" data-s="pause">${run.paused ? 'Weiter' : 'Pause'}</button><button class="btn" data-s="done">Fertig</button></div>`;
    return showTime();
  }
  const R = prog.rounds, r = R[run.i];
  sBox.innerHTML = `<div class="st-top"><p>Runde ${run.i + 1} von ${R.length}</p><button class="ghost" data-s="close">Beenden</button></div>
    <div class="st-bar" aria-hidden="true">${R.map((_, i) => `<i class="${i < run.i ? 'done' : i === run.i ? 'now' : ''}"></i>`).join('')}</div>
    <div class="st-main">${exArt(r, r.flip, 0)}<div class="st-text"><p class="st-phase">${hold ? (r.time ? 'Im Tempo der Figur' : 'Halten') : `${run.i ? 'Wechseln' : 'Mach dich bereit'}, los in <span></span>`}</p><h2 id="stTitle">${r.name}</h2><p class="st-side">${r.side}</p><p class="st-how">${r.text}</p></div></div>
    ${clockArt('Sekunden')}
    <div class="st-ctl"><button class="ghost" data-s="prev" ${run.i ? '' : 'disabled'} aria-label="Runde zurück"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5"/></svg></button>
    <button class="btn" data-s="pause">${run.paused ? 'Weiter' : 'Pause'}</button><button class="ghost" data-s="next" aria-label="Überspringen"><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5"/></svg></button></div>`;
  showTime();
}
function showTime() {
  // Im Kreis stehen immer die 30 Sekunden (Wunsch des Nutzers). Die Zeit zum Wechseln läuft nur klein im Text darüber.
  const s = Math.max(0, Math.ceil(run.left)), hold = run.phase === 'hold', $ = q => sBox.querySelector(q), ring = $('.st-ring').style;
  if (!hold) $('.st-phase span').textContent = s;
  if (!run.push) {
    $('.st-clock b').textContent = hold ? s : HOLD_SEC;
    ring.strokeDashoffset = hold ? 1 - Math.max(0, run.left) / HOLD_SEC : 0;
    return;
  }
  // Liegestütze: Der Kreis füllt sich bis zum Rekord
  const best = bestReps(sBox.dataset.id);
  $('.st-clock b').textContent = run.reps;
  ring.strokeDashoffset = best ? 1 - Math.min(1, run.reps / best) : 0;
  $('.st-talk').textContent = TALK[(run.talk + Math.floor(run.el / 10) * hold) % TALK.length];
  $('.st-side').textContent = `${best ? (run.reps > best ? `Neuer Rekord! Vorher ${nf(best)}` : `Dein Rekord: ${nf(best)}`) : 'Dein erster Rekord'} · Zeit ${mmss(hold ? run.el : 0)}`;
  if (hold) $('.st-phase').textContent = run.el % tempo() < tempo() / 2 ? 'Runter' : 'Hoch';
}
function tick() {
  if (!run) return;
  const now = performance.now(), dt = (now - run.last) / 1000;
  run.last = now;
  if (run.paused) return;
  run.el += dt;
  if (run.push && run.phase === 'hold') {
    const n = Math.floor(run.el / tempo());
    if (n > run.reps) { run.reps = n; beep(n % 10 ? 420 : 880, 0.09, 0.2); }
    return showTime();
  }
  run.left -= dt;
  const s = Math.ceil(run.left);
  if (s <= 3 && s >= 1 && run.said !== s) { run.said = s; beep(660, 0.12, 0.16); }
  if (run.left > 0) return showTime();
  if (run.phase === 'ready') { Object.assign(run, { phase: 'hold', left: HOLD_SEC, said: 0, el: 0 }); beep(1175, 0.7, 0.3); musicLevel(1); drawRun(); }
  else if (run.i + 1 < prog.rounds.length) { beep(784, 0.8, 0.3); beep(1047, 0.8, 0.22, 0.12); goTo(run.i + 1); }
  else finish();
}
function goTo(i) { Object.assign(run, { i, phase: 'ready', left: prog.rounds[i].ready, el: 0, said: 0, last: performance.now() }); musicLevel(0.35); drawRun(); }
function setPause(p) {
  if (!run || run.paused === p) return;
  run.paused = p; run.last = performance.now();
  if (p) musicLevel(0); else { audioOn(); playMusic(tuneNow(), run.phase === 'hold' ? 1 : 0.35); stayAwake(); }
  drawRun(); sBox.querySelector('[data-s=pause]').focus();
}
function finish() {
  const id = sBox.dataset.id, k = key(today()), { push, reps } = run;
  run = null;
  if (!push) leftAt = null;
  sBox.close();
  if (push) openReps(id, reps); // Anzahl der Figur ist vorgeschlagen und lässt sich ändern
  else if (!isDone(id, k)) toggle(id, k); else toast(prog.done);
}
// Der Bildschirm soll beim Dehnen nicht ausgehen
async function stayAwake() {
  try { if (!wake || wake.released) wake = await navigator.wakeLock?.request('screen'); if (!run) { wake?.release(); wake = null; } } catch { /* dann eben nicht */ }
}
document.addEventListener('visibilitychange', () => { if (!sBox.open) return; if (document.hidden) setPause(true); }); // die Musik stoppt dabei über dropAudio
sBox.addEventListener('close', () => {
  if (run && !run.push && run.i) leftAt = { id: sBox.dataset.id, day: key(today()), i: run.i };
  setTimeout(nextParty, 400);
  run = null; clearInterval(sTimer); stopMusic(); restSoon(); playBg(); wake?.release().catch(() => {}); wake = null;
});
sBox.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.music) {
    seen[prog.choice] = b.dataset.music; keepSeen();
    for (const x of sBox.querySelectorAll('[data-music]')) x.setAttribute('aria-pressed', x === b);
    audioOn(); playMusic(tuneNow(), 1);
  }
  if (b.dataset.tempo) {
    seen.tempo = b.dataset.tempo; keepSeen();
    for (const x of sBox.querySelectorAll('[data-tempo]')) x.setAttribute('aria-pressed', x === b);
  }
  const s = b.dataset.s;
  if (s === 'close') sBox.close();
  else if (s === 'start') startRun(0);
  else if (s === 'more') startRun(leftAt.i);
  else if (s === 'done') finish();
  else if (s === 'pause') setPause(!run.paused);
  else if (s === 'prev') { goTo(run.i - 1); }
  else if (s === 'next') { run.i + 1 < prog.rounds.length ? goTo(run.i + 1) : sBox.close(); }
  else if (s === 'unmute') { seen.mute = false; keepSeen(); showMute(); drawIntro(); }
});

/* ---------- Musik ----------
   Kurze Stücke, die sich nahtlos wiederholen. Sie werden auf dem Gerät berechnet, es gibt also keine fremden Aufnahmen und keine Downloads. */
const hz = n => 440 * 2 ** ((n - 69) / 12); // Notennummer in Tonhöhe
const MUSIC = {
  lofi: { name: 'Lo-Fi', bpm: 76, bars: 8, hall: 0.22, play(m) {
    const chords = [[53, 60, 64, 69], [52, 59, 62, 67], [50, 57, 60, 65], [48, 55, 59, 64], [53, 60, 64, 69], [55, 59, 62, 65], [57, 60, 64, 67], [55, 59, 62, 65]];
    const tune = [[0.5, 76], [1.5, 72], [2.5, 69], [5, 71], [6.5, 67], [9, 72], [10.5, 69], [12, 67], [14, 64], [16.5, 72], [17.5, 76], [19, 74], [21, 71], [24.5, 72], [26, 69], [27, 67], [29, 69], [30.5, 71]];
    chords.forEach((c, i) => {
      const t = i * 4;
      c.forEach((n, j) => { m.keys(n, t + j * 0.03, 2.4, 0.085); m.keys(n, t + 2.5 + j * 0.02, 1.4, 0.055); });
      m.bass(c[0] - 12, t, 1.6, 0.26); m.bass(c[0] - 12, t + 2.5, 1.1, 0.2);
      m.kick(t, 0.5); m.kick(t + 2.5, 0.4); m.snare(t + 1, 0.15); m.snare(t + 3, 0.15);
      for (let h = 0; h < 8; h++) m.hat(t + h / 2 + (h % 2 ? 0.09 : 0), h % 2 ? 0.026 : 0.045);
    });
    tune.forEach(([t, n]) => m.keys(n, t, 1.3, 0.075));
  } },
  ruhe: { name: 'Ruhig', bpm: 60, bars: 8, hall: 0.7, play(m) {
    [[45, 57, 60, 64, 71], [41, 57, 60, 65, 69], [48, 55, 60, 64, 67], [43, 55, 59, 62, 69]].forEach((c, i) => c.forEach((n, j) => m.pad(n, i * 8, 9.5, j ? 0.05 : 0.09)));
    [[1, 76], [3, 83], [5.5, 79], [9, 77], [11.5, 84], [14, 81], [17, 79], [19.5, 76], [22, 84], [25, 74], [27, 81], [29.5, 79]].forEach(([t, n]) => m.bell(n, t, 3.5, 0.06));
  } },
  wave: { name: 'Synthwave', bpm: 96, bars: 8, hall: 0.25, play(m) {
    [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]].forEach((c, i) => {
      for (let b = 0; b < 8; b++) {
        const t = i * 8 + b;
        m.kick(t, 0.5); if (b % 2) m.snare(t, 0.17); m.hat(t + 0.5, 0.05);
        m.saw(c[0] - 12, t, 0.42, 0.17, 700); m.saw(c[0] - 12, t + 0.5, 0.42, 0.13, 520);
        for (let s = 0; s < 4; s++) m.saw(c[1 + (b * 4 + s) % 3] + (s === 3 ? 24 : 12), t + s / 4, 0.2, 0.045, 1500 + 900 * Math.sin((t * 4 + s) / 20));
      }
      c.slice(1).forEach(n => m.pad(n, i * 8, 8.3, 0.04));
    });
  } },
  piano: { name: 'Klavier', bpm: 72, bars: 8, hall: 0.4, play(m) {
    [[48, 55, 64, 67], [43, 55, 62, 71], [45, 57, 64, 72], [41, 53, 60, 69], [48, 55, 64, 72], [43, 55, 62, 67], [41, 53, 60, 65], [43, 55, 59, 62]].forEach((c, i) => {
      const t = i * 4;
      m.piano(c[0], t, 4, 0.17); m.piano(c[0] - 12, t, 4, 0.09);
      [1, 2, 3, 2, 1, 2, 3, 2].forEach((j, s) => m.piano(c[j], t + s / 2, 2, s % 4 ? 0.065 : 0.09));
    });
    [[0, 79], [2, 76], [3, 74], [4, 74], [7, 71], [8, 76], [10, 72], [11, 74], [12, 72], [16, 79], [18, 84], [19, 83], [20, 79], [23, 74], [24, 77], [26, 76], [27, 74], [28, 74], [30, 71]].forEach(([t, n]) => m.piano(n, t, 3, 0.13));
  } },
  beast: { name: 'Phonk', bpm: 132, bars: 16, hall: 0.16, play(m) {
    const root = [33, 33, 29, 31], tune = [[0, 69], [0.75, 72], [1.5, 69], [2, 76], [2.5, 74], [3, 72], [3.5, 67]];
    for (let b = 0; b < 16; b++) {
      const t = b * 4, r = root[(b >> 1) % 4];
      m.sub(r, t, 0.75, 0.42); m.sub(r, t + 1.5, 0.4, 0.36); m.sub(r + (b % 2 ? 3 : 0), t + 2.5, 0.6, 0.38);
      [0, 1.5, 2.5].forEach(x => m.kick(t + x, 0.6)); m.clap(t + 1, 0.26); m.clap(t + 3, 0.26);
      for (let h = 0; h < 8; h++) m.hat(t + h / 2, h % 2 ? 0.04 : 0.065);
      if (b % 4 === 3) [3.25, 3.375, 3.625, 3.75, 3.875].forEach(x => m.hat(t + x, 0.05));
      if (b >= 2) tune.forEach(([x, n]) => m.bell2(n + (r === 29 ? -4 : r === 31 ? -2 : 0) + (b >= 8 && x === 2 ? 12 : 0), t + x, 0.085));
      if (b % 8 === 0) m.crash(t, 0.13);
    }
  } },
  epic: { name: 'Kampfgeist', bpm: 116, bars: 16, hall: 0.45, play(m) {
    const ch = [[45, 52, 57, 60], [41, 48, 57, 60], [48, 55, 60, 64], [43, 50, 55, 59]], horn = [[0, 57], [3, 60], [4, 64], [8, 65], [11, 64], [12, 60], [16, 64], [19, 67], [20, 72], [24, 71], [27, 67], [28, 62]];
    for (let b = 0; b < 16; b++) {
      const t = b * 4, c = ch[(b >> 1) % 4];
      for (let s = 0; s < 8; s++) { const n = c[[0, 1, 2, 1, 3, 1, 2, 1][s]]; m.saw(n + 12, t + s / 2, 0.24, s % 4 ? 0.05 : 0.08, 1700); m.saw(n, t + s / 2, 0.24, 0.06, 900); }
      m.drum(t, 0.6); m.drum(t + 1.5, 0.34); m.drum(t + 2, 0.5); m.drum(t + 3, 0.34); if (b % 2) { m.drum(t + 3.5, 0.4); m.drum(t + 3.75, 0.45); }
      if (b >= 8) { m.snare(t + 1, 0.16); m.snare(t + 3, 0.16); }
      if (b % 2 === 0) c.forEach(n => m.pad(n, t, 8.3, 0.035));
      if (b % 8 === 0) m.crash(t, 0.16);
    }
    horn.forEach(([t, n]) => { m.horn(n, t + 32, 2.6, 0.1); m.horn(n - 12, t + 32, 2.6, 0.08); });
  } },
  drive: { name: 'Vollgas', bpm: 142, bars: 16, hall: 0.2, play(m) {
    const ch = [[40, 64, 67, 71], [36, 64, 67, 72], [43, 62, 67, 71], [38, 62, 66, 69]];
    for (let b = 0; b < 16; b++) {
      const c = ch[(b >> 1) % 4];
      for (let q = 0; q < 4; q++) {
        const t = b * 4 + q;
        m.kick(t, 0.62); m.hat(t + 0.5, 0.085); if (q % 2) m.clap(t, 0.18);
        [0.25, 0.5, 0.75].forEach(x => m.saw(c[0] - 12, t + x, 0.13, 0.2, 600));
        if (b >= 4) [0, 0.5].forEach((x, i) => m.saw(c[1 + (q * 2 + i) % 3] + 12, t + x, 0.2, 0.06, 2400));
      }
      if (b % 2 === 0) c.slice(1).forEach(n => m.pad(n, b * 4, 8.2, 0.035));
      if (b % 8 === 0) m.crash(b * 4, 0.14);
    }
  } },
};
/* Leise Hintergrundmusik für die ganze App (Wunsch des Nutzers, 02.01.2027): treibender Elektro-Sound im Stil von Geometry Dash, eigene Melodien.
   32 Takte: Auftakt, Melodie, volle Stelle, Variante. ch: Grundton und drei Akkordtöne je Takt, lead: Melodie über vier Takte */
const techno = (ch, lead, gallop) => m => {
  for (let b = 0; b < 32; b++) {
    const t = b * 4, c = ch[b % 4], part = b >> 3, full = part > 1;
    for (let q = 0; q < 4; q++) {
      if (part || b > 3) m.kick(t + q, full ? 0.6 : 0.45);
      m.hat(t + q + 0.5, full ? 0.09 : 0.05);
      if (part && q % 2) m.clap(t + q, full ? 0.2 : 0.12);
      (gallop ? [0.25, 0.5, 0.75] : [0.5]).forEach(x => m.saw(c[0] - 12, t + q + x, gallop ? 0.12 : 0.24, full ? 0.2 : 0.13, full ? 800 : 420));
      for (let s = 0; s < (part === 1 ? 2 : 4); s++) m.saw(c[1 + (q + s) % 3] + 12 + (s === 3 ? 12 : 0), t + q + s / (part === 1 ? 2 : 4), 0.13, part ? 0.035 : 0.06, [1100 + b * 130, 1500, 2600, 3000][part]);
    }
    if (full) c.slice(1).forEach(n => m.saw(n, t, 0.5, 0.05, 1600));
    if (b === 15 || b === 31) for (let s = 0; s < 8; s++) m.snare(t + 2 + s / 4, 0.05 + s * 0.015);
    if (b === 8 || b === 16 || b === 24) m.crash(t, 0.12);
  }
  for (let round = 2; round < 8; round++) for (const [t, n] of lead) {
    m.lead(n, round * 16 + t, 0.3, round < 4 ? 0.05 : 0.075);
    if (round > 5) m.lead(n + 12, round * 16 + t + 0.25, 0.16, 0.022); // Echo eine Oktave höher
  }
};
Object.assign(MUSIC, {
  neon: { name: 'Neon', bpm: 138, bars: 32, hall: 0.2, play: techno([[40, 59, 64, 67], [36, 60, 64, 67], [43, 59, 62, 67], [38, 57, 62, 66]],
    [[0, 76], [0.75, 79], [1.5, 83], [2.5, 81], [3, 79], [4, 76], [4.75, 79], [5.5, 84], [6.5, 83], [7, 79], [8, 74], [8.75, 79], [9.5, 83], [10.5, 86], [11, 83], [12, 81], [12.75, 78], [13.5, 74], [14.5, 78], [15, 81]]) },
  sprung: { name: 'Sprung', bpm: 128, bars: 32, hall: 0.24, play: techno([[41, 57, 60, 65], [43, 59, 62, 67], [45, 57, 60, 64], [36, 60, 64, 67]],
    [[0, 72], [0.5, 77], [1, 81], [2, 79], [2.5, 77], [3.5, 72], [4, 74], [4.5, 79], [5, 83], [6, 81], [6.5, 79], [7.5, 74], [8, 76], [8.5, 81], [9, 84], [10, 83], [10.5, 81], [11.5, 76], [12, 79], [12.5, 84], [13, 88], [14, 86], [14.5, 84], [15.5, 79]]) },
  turbo: { name: 'Turbo', bpm: 150, bars: 32, hall: 0.16, play: techno([[38, 57, 62, 65], [34, 58, 62, 65], [41, 57, 60, 65], [36, 55, 60, 64]],
    [[74, 74, 77, 74, 81, 79, 77, 72], [74, 74, 77, 74, 82, 81, 77, 74], [72, 72, 77, 72, 81, 79, 77, 72], [72, 72, 76, 72, 79, 77, 76, 72]].flatMap((bar, i) => bar.map((n, j) => [i * 4 + [0, 0.75, 1, 1.5, 2, 2.75, 3, 3.5][j], n])), true) },
});
const loops = {};
// Rechnet ein Stück einmal aus, in Abschnitten von vier Takten (das geht viel schneller als am Stück).
// Der Nachklang vom Ende wird auf den Anfang gelegt, damit man die Wiederholung nicht hört.
const loop = name => loops[name] ||= (async () => {
  const x = MUSIC[name], beat = 60 / x.bpm, len = Math.round(x.bars * 4 * beat * RATE), tail = 4 * RATE;
  const make = n => new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, n, RATE), first = make(1), out = first.createBuffer(2, len, RATE);
  const ir = first.createBuffer(2, 2.6 * RATE, RATE), noise = first.createBuffer(1, RATE, RATE), nd = noise.getChannelData(0);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0, l = 0; i < d.length; i++) { l += 0.3 * (Math.random() * 2 - 1 - l); d[i] = l * Math.min(1, i / 600) * (1 - i / d.length) ** 3; } }
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  for (let from = 0; from < x.bars * 4; from += 16) {
  const size = Math.min(16, x.bars * 4 - from), c = make(Math.ceil(size * beat * RATE) + tail), bus = c.createGain(), hall = c.createConvolver(), wet = c.createGain();
  hall.buffer = ir; wet.gain.value = x.hall; bus.connect(c.destination); bus.connect(hall); hall.connect(wet); wet.connect(c.destination);
  // Ein Klang: Quelle, wahlweise Filter, Hüllkurve. Zeiten in Schlägen, Dauer in Sekunden
  const put = (src, t, dur, vol, attack, cut, type = 'lowpass') => {
    const g = c.createGain(), s = t * beat;
    g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(vol, s + attack); g.gain.exponentialRampToValueAtTime(vol * 0.001, s + dur);
    if (cut) { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = cut; src.connect(f); f.connect(g); } else src.connect(g);
    g.connect(bus); src.start(s); src.stop(s + dur + 0.05);
  };
  const osc = (type, f, off = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = off; return o; };
  const hiss = () => { const n = c.createBufferSource(); n.buffer = noise; n.loop = true; return n; };
  const band = {
    keys(n, t, d, v) { put(osc('sine', hz(n)), t, d, v, 0.012); put(osc('sine', hz(n) * 2, 4), t, d * 0.6, v * 0.35, 0.008); put(osc('triangle', hz(n), -5), t, d * 0.8, v * 0.4, 0.015, 1400); },
    piano(n, t, d, v) { [1, 2, 3, 4, 5].forEach((h, i) => put(osc('sine', hz(n) * h * (1 + 0.0004 * h * h)), t, d / (1 + i * 0.55), v * [1, 0.45, 0.2, 0.12, 0.06][i], 0.005)); },
    bell(n, t, d, v) { put(osc('sine', hz(n)), t, d, v, 0.02); put(osc('sine', hz(n) * 2.76), t, d * 0.35, v * 0.2, 0.01); },
    bass(n, t, d, v) { put(osc('sine', hz(n)), t, d, v, 0.015); put(osc('triangle', hz(n) * 2), t, d * 0.7, v * 0.28, 0.015, 700); },
    saw(n, t, d, v, cut) { put(osc('sawtooth', hz(n), 6), t, d, v, 0.006, cut); put(osc('sawtooth', hz(n), -6), t, d, v, 0.006, cut); },
    pad(n, t, d, v) {
      const s = t * beat, g = c.createGain(), f = c.createBiquadFilter();
      g.gain.setValueAtTime(0, s); g.gain.linearRampToValueAtTime(v, s + d * beat * 0.3); g.gain.setValueAtTime(v, s + d * beat * 0.7); g.gain.linearRampToValueAtTime(0, s + d * beat);
      f.type = 'lowpass'; f.frequency.value = 900; f.connect(g); g.connect(bus);
      [-7, 0, 7].forEach(o => { const w = osc('sawtooth', hz(n), o); w.connect(f); w.start(s); w.stop(s + d * beat + 0.05); });
    },
    kick(t, v) { const o = osc('sine', 120), s = t * beat; o.frequency.setValueAtTime(130, s); o.frequency.exponentialRampToValueAtTime(46, s + 0.12); put(o, t, 0.3, v, 0.004); },
    snare(t, v) { put(hiss(), t, 0.2, v, 0.004, 1900, 'bandpass'); put(osc('triangle', 190), t, 0.11, v * 0.7, 0.003); },
    sub(n, t, d, v) { const s = t * beat, o = osc('sine', hz(n)); o.frequency.setValueAtTime(hz(n) * 1.8, s); o.frequency.exponentialRampToValueAtTime(hz(n), s + 0.05); put(o, t, d, v, 0.005); put(osc('square', hz(n)), t, d * 0.8, v * 0.22, 0.005, 320); },
    bell2(n, t, v) { put(osc('square', hz(n)), t, 0.28, v, 0.003, 1500, 'bandpass'); put(osc('square', hz(n) * 1.48), t, 0.2, v * 0.7, 0.003, 2400, 'bandpass'); },
    clap(t, v) { [0, 0.012, 0.024].forEach(o => put(hiss(), t + o / beat, 0.16, v, 0.002, 1500, 'bandpass')); },
    drum(t, v) { const o = osc('sine', 90), s = t * beat; o.frequency.setValueAtTime(115, s); o.frequency.exponentialRampToValueAtTime(52, s + 0.18); put(o, t, 0.65, v, 0.004); put(hiss(), t, 0.09, v * 0.25, 0.002, 500); },
    crash(t, v) { put(hiss(), t, 1.8, v, 0.004, 5000, 'highpass'); },
    horn(n, t, d, v) { [-8, 0, 8].forEach(o => put(osc('sawtooth', hz(n), o), t, d, v * 0.6, 0.06, 1300)); },
    lead(n, t, d, v) { [-7, 7].forEach(o => put(osc('square', hz(n), o), t, d, v, 0.004, 3200)); },
    hat(t, v) { put(hiss(), t, 0.06, v, 0.002, 7500, 'highpass'); },
  };
  // Nur die Klänge dieses Abschnitts spielen, von seinem Anfang an gezählt. Bei Schlagzeug steht die Zeit vorn, sonst an zweiter Stelle
  const part = {};
  for (const [name, play] of Object.entries(band)) {
    const at = ['kick', 'snare', 'clap', 'drum', 'crash', 'hat'].includes(name) ? 0 : 1;
    part[name] = (...a) => { a[at] -= from; if (a[at] >= 0 && a[at] < size) play(...a); };
  }
  x.play(part);
  const raw = await c.startRendering(), start = Math.round(from * beat * RATE);
  for (let ch = 0; ch < 2; ch++) { const a = raw.getChannelData(ch), b = out.getChannelData(ch); for (let i = 0; i < a.length; i++) b[(start + i) % len] += a[i]; }
  }
  let sum = 0, peak = 0;
  for (let ch = 0; ch < 2; ch++) {
    const b = out.getChannelData(ch);
    for (let i = 0; i < len; i++) { sum += b[i] * b[i]; peak = Math.max(peak, Math.abs(b[i])); }
  }
  const k = Math.min(0.1 / Math.sqrt(sum / len / 2), 0.85 / peak); // alle Stücke etwa gleich laut
  for (let ch = 0; ch < 2; ch++) { const b = out.getChannelData(ch); for (let i = 0; i < len; i++) b[i] *= k; }
  return out;
})().catch(e => { delete loops[name]; throw e; });

let tune = null, wanted = ''; // laufendes Stück
function audioOn() {
  if (seen.mute) return;
  // Nur mit Musik aus der App hält Spotify an, bei „Keine“ läuft es weiter
  try { openAudio(tuneNow() !== 'aus'); } catch { /* ohne Ton geht es auch */ }
}
function stopMusic(sec = 0.6) {
  wanted = '';
  if (!tune) return;
  const { src, gain } = tune; tune = null;
  gain.gain.setTargetAtTime(0, audio.currentTime, sec / 4); src.stop(audio.currentTime + sec * 1.5);
}
let musicVol = 1;
function musicLevel(v) { musicVol = v; tune?.gain.gain.setTargetAtTime(v, audio.currentTime, 0.35); }
async function playMusic(name, vol) {
  musicVol = vol;
  if (seen.mute || name === 'aus' || !MUSIC[name]) return stopMusic();
  if (tune?.name === name) return musicLevel(vol);
  stopMusic(0.4); wanted = name; stopBg();
  try {
    const buf = await loop(name);
    if (wanted !== name || !sBox.open || !audio) return; // inzwischen anders gewählt oder geschlossen
    const src = audio.createBufferSource(), gain = audio.createGain();
    src.buffer = buf; src.loop = true; gain.gain.value = 0; src.connect(gain); gain.connect(audio.destination); src.start();
    tune = { name, src, gain }; musicLevel(musicVol);
  } catch { /* ohne Musik geht es auch */ }
}

/* ---------- Hintergrundmusik: läuft immer, außer bei Training und Trainingsmusik. Stück oder „Aus“ im Konto-Fenster (seen.bg) ---------- */
const BG = ['neon', 'sprung', 'turbo'], BG_VOL = 0.3;
const bgName = () => seen.bg || BG[0], bgOn = () => !seen.mute && bgName() !== 'aus';
const training = () => !!(run || tune || wanted); // dann gehört der Ton dem Training
function stopBg() {
  if (!bg) return;
  const { src, gain, ctx } = bg; bg = null;
  gain.gain.cancelScheduledValues(ctx.currentTime); gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12); src.stop(ctx.currentTime + 0.7);
}
async function playBg() {
  if (!bgOn() || training() || document.hidden) return stopBg();
  const name = bgName();
  try {
    openAudio();
    if (bg?.name === name) return;
    stopBg();
    const buf = await loop(name);
    if (bg || bgName() !== name || !bgOn() || training() || document.hidden || !audio) return; // inzwischen anders gewählt oder App verlassen
    const src = audio.createBufferSource(), gain = audio.createGain();
    src.buffer = buf; src.loop = true; gain.gain.value = 0; src.connect(gain); gain.connect(audio.destination); src.start();
    gain.gain.setTargetAtTime(BG_VOL, audio.currentTime, 0.6);
    bg = { name, src, gain, ctx: audio };
  } catch { /* ohne Musik geht es auch */ }
}
// Beim Abhaken kurz leiser, damit der Ton gut herauskommt
function duckBg(sec) {
  if (!bg) return;
  const g = bg.gain.gain, t = audio.currentTime;
  g.cancelScheduledValues(t); g.setTargetAtTime(BG_VOL * 0.3, t, 0.04); g.setTargetAtTime(BG_VOL, t + sec, 0.5);
}
// Ohne Tippen erlaubt das iPhone keinen Ton: Jedes Tippen startet die Musik, falls sie an ist und gerade nicht läuft
document.addEventListener('click', () => { if (bgOn() && !bg) playBg(); }, true);
if (bgOn()) setTimeout(() => loop(bgName()).catch(() => {}), 1200); // schon ausrechnen, damit sie beim Tippen gleich da ist
function drawBg() {
  const el = document.getElementById('bgmusic');
  if (el) el.innerHTML = `<fieldset class="music"><legend>Hintergrundmusik</legend>${['aus', ...BG].map(x => `<button type="button" data-bg="${x}" aria-pressed="${bgName() === x}">${x === 'aus' ? 'Aus' : MUSIC[x].name}</button>`).join('')}
    <p class="hint">${seen.mute ? 'Der Ton der App ist gerade aus. Mit einer Auswahl schaltest du ihn wieder ein.' : 'Läuft leise, solange die App offen ist. Beim Training macht sie Pause.'}</p></fieldset>`;
}
document.getElementById('account').addEventListener('click', e => {
  const b = e.target.closest('[data-bg]');
  if (!b) return;
  seen.bg = b.dataset.bg;
  if (seen.bg !== 'aus') { seen.mute = false; showMute(); }
  keepSeen(); drawBg(); playBg(); restSoon();
  document.querySelector(`[data-bg=${seen.bg}]`).focus();
});
function beep(f, dur, vol, wait = 0) {
  if (seen.mute || !audio) return;
  const t = audio.currentTime + wait, o = audio.createOscillator(), g = audio.createGain();
  o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + dur + 0.05);
}

