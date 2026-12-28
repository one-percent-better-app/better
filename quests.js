'use strict';
/* ---------- Quests bearbeiten ----------
   Die Liste liegt als ein Eintrag ("habits") im Konto. Jede Quest merkt sich in "log", was früher galt:
   [Tag, Kategorie, frei] heißt: vor diesem Tag galt diese Kategorie ("-" = gab es nicht).
   So bleiben alte Tage, XP und Stufen unverändert, wenn sich heute etwas ändert. */
const CAT_NAMES = { bm: 'Beast Mode', nn: 'Höchste Priorität', gd: 'Niedrigere Priorität' };
const questBox = document.getElementById('quests');
let editing = null; // id der offenen Quest, "neu" oder null

const rawHabits = () => JSON.parse(JSON.stringify(S.v.habits || []));
const rawCat = (group, h) => (h.beast ? 'bm' : group === 'old' ? h.cat || 'gd' : group);
// Liste als flache Reihe mit Kategorie, entfernte Quests am Ende
function flatHabits() {
  const all = rawHabits().flatMap(g => (g.habits || []).map(h => ({ ...h, cat: rawCat(g.id, h), gone: g.id === 'old' })));
  return [...all.filter(h => !h.gone), ...all.filter(h => h.gone)];
}
function storeHabits(flat) {
  const pack = ({ gone, cat, beast, ...h }) => ({ ...h, ...(cat === 'bm' && { beast: true }), ...(gone && { cat }) });
  const names = Object.fromEntries(rawHabits().map(g => [g.id, g.name]));
  const group = (id, list) => ({ id, name: names[id] || CAT_NAMES[id] || 'Entfernt', habits: list.map(pack) });
  S.v.habits = [group('nn', flat.filter(h => !h.gone && h.cat !== 'gd')), group('gd', flat.filter(h => !h.gone && h.cat === 'gd')), group('old', flat.filter(h => h.gone))];
  S.t.habits = Math.max(Date.now(), (S.t.habits || 0) + 1);
  S.dirty.habits = 1;
  useHabits(S.v.habits);
  persist(); syncSoon(); render();
}
// Festhalten, was bis gestern galt. Mehrere Änderungen am selben Tag brauchen nur einen Eintrag.
function remember(h) {
  const t = key(today()), log = h.log || [];
  if (log.at(-1)?.[0] !== t) h.log = [...log, [t, h.gone ? '-' : h.cat, h.free ? 1 : 0]];
}
function changeQuest(id, fn) {
  const flat = flatHabits(), h = flat.find(x => x.id === id);
  if (!h) return;
  remember(h); fn(h, flat);
  storeHabits(flat);
}
function moveQuest(id, dir) {
  const flat = flatHabits(), i = flat.findIndex(h => h.id === id), step = dir < 0 ? -1 : 1;
  let j = i + step;
  while (flat[j] && (flat[j].cat !== flat[i].cat || flat[j].gone)) j += step;
  if (!flat[j]) return;
  [flat[i], flat[j]] = [flat[j], flat[i]];
  storeHabits(flat);
}

const radio = (name, value, label, on, cls = '') => `<label class="pick ${cls}"><input type="radio" name="${name}" value="${value}" ${on ? 'checked' : ''}><span>${label}</span></label>`;
function questForm(h) {
  return `<form class="q-form" data-quest="${h ? h.id : 'neu'}">
    <label class="q-name">Name<input name="name" value="${h ? esc(h.name) : ''}" maxlength="40" autocomplete="off" placeholder="Zum Beispiel: 10 Minuten lesen" required></label>
    <fieldset><legend>Kategorie</legend>${Object.entries(CAT_NAMES).map(([id, n]) => radio('cat', id, `${n} <b>+${XP[id]} XP</b>`, (h ? h.cat : 'gd') === id, id)).join('')}</fieldset>
    <fieldset><legend>Wann zählt sie?</legend>${radio('free', '', 'Jeden Tag', !h?.free)}${radio('free', '1', 'Nur an Tagen, an denen ich sie mache', !!h?.free)}</fieldset>
    <div class="q-row"><button>${h ? 'Speichern' : 'Quest anlegen'}</button><button type="button" class="ghost" data-q-cancel>Abbrechen</button>
    ${h ? `<span class="q-move"><button type="button" class="ghost" data-q-move="-1" aria-label="Nach oben"><svg viewBox="0 0 16 16"><path d="M3 10l5-5 5 5"/></svg></button><button type="button" class="ghost" data-q-move="1" aria-label="Nach unten"><svg viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg></button></span><button type="button" class="ghost q-del" data-q-del>Entfernen</button>` : ''}</div>
  </form>`;
}
function drawQuests() {
  const flat = flatHabits(), gone = flat.filter(h => h.gone);
  questBox.innerHTML = `<div class="q-head"><h2 id="qTitle">Quests bearbeiten</h2><button class="ghost" data-q-close>Fertig</button></div>
    <p class="hint">Änderungen gelten ab heute. Deine bisherigen Tage, XP und Stufen bleiben, wie sie sind.</p>
    ${editing === 'neu' ? questForm() : '<button class="btn q-new" data-q-open="neu">Neue Quest</button>'}
    ${Object.entries(CAT_NAMES).map(([id, n]) => {
      const list = flat.filter(h => !h.gone && h.cat === id);
      return `<section class="${id}"><h3>${n}</h3>${list.length ? `<ul>${list.map(h => `<li>${editing === h.id ? questForm(h) : `<button class="q-item" data-q-open="${h.id}"><span>${esc(h.name)}</span>${h.free ? '<small>Nur wenn gemacht</small>' : ''}<em>Ändern</em></button>`}</li>`).join('')}</ul>` : '<p class="hint">Noch keine Quest in dieser Kategorie.</p>'}</section>`;
    }).join('')}
    ${gone.length ? `<section><h3>Entfernt</h3><ul>${gone.map(h => `<li><button class="q-item" data-q-back="${h.id}"><span>${esc(h.name)}</span><em>Zurückholen</em></button></li>`).join('')}</ul></section>` : ''}`;
}
function openQuests() { editing = null; drawQuests(); questBox.showModal(); questBox.scrollTop = 0; }
questBox.addEventListener('click', e => {
  if (e.target === questBox) return questBox.close();
  const b = e.target.closest('button');
  if (!b) return;
  const id = b.closest('form')?.dataset.quest, d = b.dataset;
  if ('qClose' in d) return questBox.close();
  if (d.qOpen) { editing = d.qOpen; drawQuests(); questBox.querySelector(editing === 'neu' ? '[name=name]' : '.q-form button')?.focus({ preventScroll: editing !== 'neu' }); }
  else if ('qCancel' in d) { editing = null; drawQuests(); }
  else if (d.qMove) { moveQuest(id, +d.qMove); drawQuests(); questBox.querySelector(`[data-q-move="${d.qMove}"]`)?.focus(); }
  else if ('qDel' in d) {
    if (HABITS.length < 2) return toast('Eine Quest muss bleiben.');
    changeQuest(id, h => { h.gone = true; });
    editing = null; drawQuests();
  } else if (d.qBack) { changeQuest(d.qBack, h => { h.gone = false; }); drawQuests(); }
});
questBox.addEventListener('submit', e => {
  e.preventDefault();
  const f = e.target, id = f.dataset.quest, name = f.elements.name.value.trim().replace(/\s+/g, ' ');
  if (!name) return f.elements.name.focus();
  const cat = f.elements.cat.value, free = !!f.elements.free.value;
  if (id === 'neu') {
    const flat = flatHabits();
    flat.push({ id: `q${Date.now().toString(36)}`, name, cat, free, gone: false, log: [[key(today()), '-', 0]] });
    storeHabits(flat);
  } else changeQuest(id, h => { Object.assign(h, { name, cat, free }); });
  editing = null; drawQuests();
});
