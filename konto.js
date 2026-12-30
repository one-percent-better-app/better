'use strict';
/* ---------- Datensicherung ----------
   Speichert alles aus dem Konto als Datei. Beim Zurückholen wird nur ergänzt, was fehlt. Es wird nie etwas gelöscht oder überschrieben. */
const BACKUP_APP = 'one-percent-better';
let backupFile = null; // gelesene Sicherung, die auf das Ergänzen wartet
const deDate = k => k.split('-').reverse().join('.');
const amount = (n, one, many) => `${n.toLocaleString('de-DE')} ${n === 1 ? one : many}`;

function backupText() {
  const items = Object.fromEntries(Object.entries(S.v).filter(([, v]) => v != null && v !== false));
  return JSON.stringify({ app: BACKUP_APP, version: 1, saved: key(today()), items }, null, 1);
}
// Gibt true zurück, wenn gespeichert wurde, false bei „Abbrechen“
async function saveBackup() {
  const name = `1-Prozent-besser-Sicherung-${key(today())}.json`, text = backupText();
  const mac = window.webkit?.messageHandlers?.sichern; // Mac-App: eigenes Sichern-Fenster
  if (mac) return !!await mac.postMessage({ name, text });
  const file = new File([text], name, { type: 'application/json' });
  if (apple && navigator.canShare?.({ files: [file] })) { // iPhone und iPad: Teilen-Fenster mit „In Dateien sichern“
    try { await navigator.share({ files: [file] }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; throw e; }
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  return true;
}
const isDay = k => /^\d{4}-\d\d-\d\d$/.test(k);
const cleanQuest = h => ({ id: h.id, name: String(h.name).slice(0, 80), ...(h.free && { free: true }), ...(h.beast && { beast: true }), ...(['reps', 'stretch', 'abs'].includes(h.tool) && { tool: h.tool }), ...(['nn', 'gd'].includes(h.cat) && { cat: h.cat }),
  ...(Array.isArray(h.log) && { log: h.log.filter(l => Array.isArray(l) && isDay(l[0]) && ['bm', 'nn', 'gd', '-'].includes(l[1])).map(l => [l[0], l[1], l[2] ? 1 : 0]) }) });
// Nur bekannte Einträge annehmen, alles andere in der Datei wird übergangen
function readBackup(text) {
  const d = JSON.parse(text);
  if (d?.app !== BACKUP_APP || !d.items || typeof d.items !== 'object') throw new Error('fremde Datei');
  const items = {};
  for (const [k, v] of Object.entries(d.items)) {
    const [kind, a, b, c, more] = k.split('|');
    if (more !== undefined) continue;
    if (kind === 'd' && isDay(a) && /^[\w-]+$/.test(b) && c === undefined && v === true) items[k] = true;
    else if (kind === 'r' && isDay(a) && /^[\w-]+$/.test(b) && c === undefined && Number.isInteger(v) && v > 0) items[k] = v;
    else if (kind === 'j' && isDay(a) && /^[012]$/.test(c)) {
      if (b === 'ok' && v === true) items[k] = true;
      else if ((b === 'wins' || b === 'plan') && typeof v === 'string' && v) items[k] = v;
    } else if (kind === 'w' && /^\d+$/.test(a) && b === undefined && Array.isArray(v) && isDay(v[0]) && typeof v[1] === 'string') items[k] = [v[0], v[1]];
    else if (k === 'peak' && Number.isInteger(v) && v > 0) items[k] = v;
  }
  const habits = (Array.isArray(d.items.habits) ? d.items.habits : []).filter(g => ['nn', 'gd', 'old'].includes(g?.id) && Array.isArray(g.habits))
    .map(g => ({ id: g.id, name: String(g.name || ''), habits: g.habits.filter(h => h && /^[\w-]+$/.test(h.id) && h.name).map(cleanQuest) }));
  return { saved: isDay(d.saved) ? d.saved : '', items, habits };
}
// Was aus der Sicherung fehlt hier?
function missing(b) {
  const now = S.v, add = {};
  for (const [k, v] of Object.entries(b.items)) {
    if (k === 'peak' ? v <= (now.peak || 0) : now[k] != null && now[k] !== false) continue;
    // Ein Haken am Plan gehört zum Text daneben
    if (/^j\|.*\|ok\|/.test(k)) { const p = k.replace('|ok|', '|plan|'); if (!b.items[p] || (now[p] ?? b.items[p]) !== b.items[p]) continue; }
    add[k] = v;
  }
  const have = new Set((now.habits || []).flatMap(g => (g.habits || []).map(h => h.id)));
  const quests = b.habits.map(g => ({ ...g, habits: g.habits.filter(h => !have.has(h.id)) })).filter(g => g.habits.length);
  const n = f => Object.keys(add).filter(f).length;
  return { add, quests, done: n(k => k[0] === 'd'), reps: n(k => k[0] === 'r'), texts: n(k => k[0] === 'w' || /^j\|.*\|(wins|plan)\|/.test(k)), lists: quests.reduce((s, g) => s + g.habits.length, 0) };
}
function restore(b) {
  const m = missing(b), put = (k, v) => { S.v[k] = v; S.t[k] = Math.max(Date.now(), (S.t[k] || 0) + 1); S.dirty[k] = 1; };
  for (const [k, v] of Object.entries(m.add)) put(k, v);
  if (m.quests.length) {
    const list = rawHabits();
    for (const g of m.quests) { const old = list.find(x => x.id === g.id); old ? (old.habits ||= []).push(...g.habits) : list.push(g); }
    put('habits', list);
  }
  adopt(); syncSoon();
}
function drawBackup(note = '', good = true) {
  const el = document.getElementById('backup');
  if (!el) return;
  if (backupFile) {
    const m = missing(backupFile), parts = [m.done && amount(m.done, 'abgehakte Quest', 'abgehakte Quests'), m.reps && amount(m.reps, 'Anzahl von Liegestützen', 'Anzahlen von Liegestützen'), m.texts && amount(m.texts, 'Eintrag aus dem Journal', 'Einträge aus dem Journal'), m.lists && amount(m.lists, 'Quest in deiner Liste', 'Quests in deiner Liste')].filter(Boolean);
    const when = backupFile.saved ? ` vom ${deDate(backupFile.saved)}` : '';
    if (parts.length) {
      el.innerHTML = `<h3>Datensicherung</h3><p>Aus der Sicherung${when} fehlen hier:</p><ul>${parts.map(p => `<li>${p}</li>`).join('')}</ul><p class="hint">Alles, was du jetzt hast, bleibt erhalten.</p>
        <div class="ac-row"><button class="btn" data-backup="restore">Ergänzen</button><button class="ghost" data-backup="cancel">Abbrechen</button></div>`;
      return;
    }
    backupFile = null; note = `Alles aus der Sicherung${when} ist schon da.`;
  }
  el.innerHTML = `<h3>Datensicherung</h3><p class="hint">Speichert deine Quests, Haken und Wins als Datei.${seen.backup ? ` Zuletzt auf diesem Gerät: ${deDate(seen.backup)}.` : ''}</p>
    <div class="ac-row"><button class="btn" data-backup="save">Sichern</button><button class="ghost" data-backup="open">Zurückholen</button></div>
    <input type="file" id="backupFile" accept=".json,application/json" hidden><p class="login-msg ${good ? 'good' : ''}" role="status">${note}</p>`;
}
box.addEventListener('click', async e => {
  const what = e.target.closest('[data-backup]')?.dataset.backup;
  if (what === 'save') {
    try {
      if (!await saveBackup()) return;
      seen.backup = key(today()); keepSeen();
      drawBackup('Gesichert. Bewahre die Datei gut auf, sie enthält deine persönlichen Einträge.');
    } catch { drawBackup('Das Sichern hat nicht geklappt. Versuch es noch einmal.', false); }
  } else if (what === 'open') document.getElementById('backupFile').click();
  else if (what === 'restore') { const b = backupFile; backupFile = null; restore(b); drawBackup('Fertig. Alles Fehlende ist wieder da.'); }
  else if (what === 'cancel') { backupFile = null; drawBackup(); }
});
box.addEventListener('change', async e => {
  if (e.target.id !== 'backupFile' || !e.target.files[0]) return;
  try { backupFile = readBackup(await e.target.files[0].text()); drawBackup(); }
  catch { backupFile = null; drawBackup('Das ist keine Sicherung aus dieser App.', false); }
});
box.addEventListener('close', () => { backupFile = null; });

/* ---------- Passwort vergessen ----------
   Supabase schickt einen Link per E-Mail. Er öffnet die App im Browser, dort wird das neue Passwort gesetzt. */
const APP_URL = 'https://one-percent-better-app.github.io/better/';
async function forgot(form) {
  const msg = form.querySelector('.login-msg'), email = form.email.value.trim(), b = form.querySelector('[data-forgot]');
  const say = (t, good) => { msg.textContent = t; msg.classList.toggle('good', !!good); };
  if (!form.email.checkValidity()) { say('Gib zuerst oben deine E-Mail ein.'); return form.email.focus(); }
  b.disabled = true; say('Einen Moment …', true);
  try {
    await call(`/auth/v1/recover?redirect_to=${encodeURIComponent(APP_URL)}`, { body: { email } });
    say('Wenn es das Konto gibt, kommt gleich eine E-Mail. Öffne den Link darin und leg ein neues Passwort fest. Schau auch im Spam nach.', true);
  } catch (e) { say(e.offline ? 'Keine Verbindung. Bitte prüfe dein Internet.' : AUTH_ERRORS[e.code] || 'Das hat nicht geklappt. Versuch es gleich noch einmal.'); }
  finally { b.disabled = false; }
}
document.addEventListener('click', e => { const b = e.target.closest('[data-forgot]'); if (b) forgot(b.closest('form')); });

// Rückkehr über den Link. Der Zugang aus der Adresse wird sofort entfernt und nur für das neue Passwort benutzt.
const linkBack = new URLSearchParams(location.hash.slice(1));
if (linkBack.has('access_token') || linkBack.has('error_code')) {
  history.replaceState(null, '', location.pathname + location.search);
  document.addEventListener('DOMContentLoaded', () => newPassword(linkBack.get('type') === 'recovery' && linkBack.get('access_token')));
}
async function newPassword(access) {
  const old = '<h2 id="acTitle">Link abgelaufen</h2><p>Der Link gilt nur kurz und nur einmal. Tippe beim Anmelden auf „Passwort vergessen“, dann kommt ein neuer.</p><div class="ac-row"><button class="btn" data-close>Fertig</button></div>';
  let user;
  try { user = access && await call('/auth/v1/user', { method: 'GET', token: access }); }
  catch (e) { if (e.offline) { box.innerHTML = '<h2 id="acTitle">Keine Verbindung</h2><p>Prüfe dein Internet und öffne den Link aus der E-Mail noch einmal.</p><div class="ac-row"><button class="btn" data-close>Fertig</button></div>'; return box.showModal(); } }
  if (!user?.email) { box.innerHTML = old; return box.showModal(); }
  box.innerHTML = `<h2 id="acTitle">Neues Passwort</h2><p class="hint">Für ${esc(user.email)}. Mindestens 10 Zeichen.</p><form class="login" data-newpass novalidate>
    <input type="email" autocomplete="username" value="${esc(user.email)}" hidden readonly>
    <label>Neues Passwort<input name="password" type="password" autocomplete="new-password" required></label>
    <label>Noch einmal<input name="again" type="password" autocomplete="new-password" required></label>
    <p class="login-msg" role="alert"></p><button>Speichern</button></form>`;
  box.showModal();
  box.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, msg = f.querySelector('.login-msg'), b = f.querySelector('button'), say = t => { msg.textContent = t; };
    if (f.password.value.length < 10) return say('Bitte mindestens 10 Zeichen.');
    if (f.password.value !== f.again.value) return say('Die beiden Passwörter sind nicht gleich.');
    b.disabled = true; say('');
    try {
      await call('/auth/v1/user', { method: 'PUT', token: access, body: { password: f.password.value } });
      call('/auth/v1/logout?scope=local', { token: access }).catch(() => {});
      box.innerHTML = '<h2 id="acTitle">Passwort geändert</h2><p>Öffne jetzt die App und melde dich mit dem neuen Passwort an. Auf deinen anderen Geräten kann das auch einmal nötig sein.</p><div class="ac-row"><button class="btn" data-close>Fertig</button></div>';
    } catch (err) {
      if (err.status === 401 || err.status === 403) { box.innerHTML = old; return; }
      say(err.offline ? 'Keine Verbindung. Bitte prüfe dein Internet.' : AUTH_ERRORS[err.code] || 'Das hat nicht geklappt. Versuch es gleich noch einmal.');
      b.disabled = false;
    }
  });
}
