'use strict';
/* ---------- Konto und Abgleich ----------
   Jeder Haken und jedes Journalfeld ist ein eigener Eintrag mit Zeitstempel. Der neuere Stand gewinnt.
   Ohne Internet wird weiter lokal gespeichert und später nachgereicht.
   Der Schlüssel unten ist öffentlich gedacht. Geschützt sind die Daten durch die Anmeldung und die Regeln in der Datenbank. */
const API = 'https://ywbkeoamebriikwabzif.supabase.co', API_KEY = 'sb_publishable_KtDHvEhTS3Lm9qiWgOsudA_Zrh5i3Qz';
const SIGNUP = false; // das Konto besteht, neue sind auch in der Datenbank gesperrt
const SYNC_KEY = 'one-percent-better-sync', AUTH_KEY = 'one-percent-better-auth';
let S = { v: {}, t: {}, dirty: {}, cursor: '' }; // Werte, Zeitstempel, noch nicht gesendet, zuletzt geholt
let auth = null, syncing = null, syncTimer, syncInfo = '', renderLater = false;

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
// Zustand der App in einzelne Einträge zerlegen
function flatten() {
  const f = {};
  for (const [d, ids] of Object.entries(state.done)) for (const id of ids) f[`d|${d}|${id}`] = true;
  for (const [d, e] of Object.entries(state.journal)) for (const field of ['wins', 'plan', 'ok'])
    (e[field] || []).forEach((x, i) => { if (x) f[`j|${d}|${field}|${i}`] = x; });
  for (const [d, e] of Object.entries(state.reps)) for (const [id, n] of Object.entries(e)) f[`r|${d}|${id}`] = n;
  for (const w of state.wins) f[`w|${w.id}`] = [w.date, w.text];
  if (state.peak) f.peak = state.peak;
  return f;
}
// Einträge wieder zum Zustand zusammensetzen
function unflatten() {
  const s = { done: {}, wins: [], journal: {}, reps: {}, peak: 0 };
  for (const k of Object.keys(S.v).sort()) {
    const v = S.v[k], [kind, a, b, c] = k.split('|');
    if (v == null || v === false) continue;
    if (kind === 'd') (s.done[a] ||= []).push(b);
    else if (kind === 'j' && ['wins', 'plan', 'ok'].includes(b)) {
      const e = s.journal[a] ||= { wins: ['', '', ''], plan: ['', '', ''], ok: [false, false, false] };
      if (+c >= 0 && +c < 3) e[b][+c] = b === 'ok' ? true : String(v);
    } else if (kind === 'w' && Array.isArray(v)) s.wins.push({ id: +a, date: String(v[0]), text: String(v[1]) });
    else if (kind === 'r' && +v > 0) (s.reps[a] ||= {})[b] = +v;
    else if (kind === 'peak') s.peak = +v || 0;
  }
  s.wins.sort((x, y) => x.id - y.id);
  return s;
}
// Geänderte Einträge vormerken. Unbekannte Arten (aus einer neueren Fassung der App) bleiben unberührt. time ist nur beim ersten Übernehmen alter Daten gesetzt.
function track(time) {
  const f = flatten();
  let changed = false;
  for (const k of new Set([...Object.keys(f), ...Object.keys(S.v)])) {
    if (!/^([djwr]\||peak$)/.test(k) || same(f[k], S.v[k])) continue;
    S.v[k] = f[k] ?? null;
    S.t[k] = time || Math.max(Date.now(), (S.t[k] || 0) + 1);
    S.dirty[k] = 1;
    changed = true;
  }
  if (changed) syncSoon();
}
function loadSync() {
  try {
    const s = JSON.parse(localStorage.getItem(SYNC_KEY));
    S = s && s.v ? s : { v: {}, t: {}, dirty: {}, cursor: '' };
    auth = JSON.parse(localStorage.getItem(AUTH_KEY));
    if (!s) track(1);
  } catch { /* privater Modus: läuft ohne Speicher weiter */ }
  // Neue Fassung der Liste aus der Mac-App übernehmen. Ist die im Konto neuer, gewinnt sie beim Abgleich.
  if (typeof SEED_HABITS !== 'undefined' && (!S.v.habits || (S.t.habits || 0) < SEED_TIME)) { S.v.habits = SEED_HABITS; S.t.habits = SEED_TIME; S.dirty.habits = 1; }
  useHabits(S.v.habits);
}
function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); localStorage.setItem(SYNC_KEY, JSON.stringify(S)); } catch { /* siehe save() */ }
}
function setAuth(a) {
  auth = a;
  try { a ? localStorage.setItem(AUTH_KEY, JSON.stringify(a)) : localStorage.removeItem(AUTH_KEY); } catch { /* bleibt bis zum Schließen angemeldet */ }
}

/* ---------- Verbindung ---------- */
async function call(path, { method = 'POST', body, token } = {}) {
  let r;
  try {
    r = await fetch(API + path, { method, signal: AbortSignal.timeout(15000),
      headers: { apikey: API_KEY, 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
      body: body && JSON.stringify(body) });
  } catch { throw Object.assign(new Error('offline'), { offline: true }); }
  const data = await r.json().catch(() => null);
  if (!r.ok) throw Object.assign(new Error(data?.msg || data?.message || r.status), { status: r.status, code: data?.error_code || data?.code });
  return data;
}
const session = d => ({ token: d.access_token, refresh: d.refresh_token, until: Date.now() + d.expires_in * 1000, user: d.user.id, email: d.user.email });
// force: Der Server hat den Zugang abgelehnt, also auf jeden Fall erneuern
async function token(force) {
  if (!force && auth.until - Date.now() > 60000) return auth.token;
  // Ein zweites Fenster kann schon erneuert haben
  try { const other = JSON.parse(localStorage.getItem(AUTH_KEY)); if (other && other.token !== auth.token && other.until - Date.now() > 60000) return (auth = other).token; } catch { /* egal */ }
  try { setAuth(session(await call('/auth/v1/token?grant_type=refresh_token', { body: { refresh_token: auth.refresh } }))); }
  catch (e) {
    if (e.status >= 400 && e.status < 500 && e.status !== 429) { setAuth({ ...auth, token: '', refresh: '', expired: true, until: 0 }); e.expired = true; }
    throw e;
  }
  return auth.token;
}

/* ---------- Abgleich ---------- */
// Einen Eintrag vom Server übernehmen
function take(r) {
  if (!same(S.v[r.k], r.v)) { S.v[r.k] = r.v; return true; }
  return false;
}
async function syncOnce() {
  let changed = false;
  const who = auth.user;
  for (let keys; (keys = Object.keys(S.dirty)).length;) {
    const part = keys.slice(0, 500), sent = Object.fromEntries(part.map(k => [k, S.t[k]]));
    const rows = await call('/rest/v1/rpc/push_items', { token: await token(), body: { items: part.map(k => ({ k, v: S.v[k] ?? null, t: S.t[k] })) } });
    if (auth?.user !== who) return;
    for (const r of rows) if (S.t[r.k] === sent[r.k]) { // sonst wurde der Eintrag inzwischen hier geändert
      changed = take(r) || changed; S.t[r.k] = r.t; delete S.dirty[r.k];
    }
    if (rows.length < part.length) throw new Error('unvollständig');
  }
  const from = S.cursor ? new Date(Date.parse(S.cursor) - 120000).toISOString() : '1970-01-01T00:00:00Z';
  for (let at = 0, rows; ; at += rows.length) {
    rows = await call(`/rest/v1/items?select=k,v,t,updated_at&updated_at=gte.${encodeURIComponent(from)}&order=updated_at,k&limit=1000&offset=${at}`, { method: 'GET', token: await token() });
    if (auth?.user !== who) return;
    for (const r of rows) {
      if (r.t >= (S.t[r.k] || 0)) { changed = take(r) || changed; S.t[r.k] = r.t; delete S.dirty[r.k]; }
      if (!S.cursor || Date.parse(r.updated_at) > Date.parse(S.cursor)) S.cursor = r.updated_at;
    }
    if (rows.length < 1000) break;
  }
  if (changed) adopt(); else persist();
}
// Neuen Stand anzeigen. Wer gerade ins Journal tippt, wird nicht gestört.
function adopt() {
  const had = HABITS.length, before = had ? steps() : 0;
  state = unflatten();
  useHabits(S.v.habits);
  if (HABITS.length) state.peak = Math.max(state.peak, level().n);
  track(); persist(); settle();
  if (had && steps() > before) climbFrom ??= before;
  if (document.activeElement?.dataset?.j) renderLater = true; else render();
}
document.addEventListener('focusout', () => setTimeout(() => {
  if (renderLater && !document.activeElement?.dataset?.j) { renderLater = false; render(); }
}));
function sync() {
  if (!auth || auth.expired) { showSync(); return Promise.resolve(false); }
  return syncing ||= (async () => {
    try {
      try { await syncOnce(); }
      catch (e) { if (e.status !== 401 || e.expired) throw e; await token(true); await syncOnce(); }
      syncInfo = ''; return true;
    }
    catch (e) { syncInfo = e.offline ? 'offline' : e.expired ? '' : 'error'; return false; }
    finally { syncing = null; showSync(); }
  })();
}
function syncSoon() { clearTimeout(syncTimer); syncTimer = setTimeout(sync, 700); }
function startSync() {
  sync();
  setInterval(() => { if (!document.hidden) sync(); }, 15000);
  document.addEventListener('visibilitychange', () => { sync(); }); // beim Öffnen holen, beim Weglegen noch senden
  addEventListener('online', sync);
}

/* ---------- Anzeige ---------- */
function syncText() {
  if (!auth) return ['', 'Anmelden'];
  if (auth.expired) return ['bad', 'Neu anmelden'];
  if (syncInfo === 'offline') return ['wait', 'Offline'];
  if (syncInfo) return ['bad', 'Abgleich gestört'];
  return [Object.keys(S.dirty).length ? 'wait' : 'ok', 'Konto']; // der Punkt daneben zeigt, ob alles abgeglichen ist
}
function showSync() {
  const b = document.getElementById('acct'), [cls, text] = syncText();
  b.dataset.s = cls; b.lastElementChild.textContent = text;
  b.setAttribute('aria-label', text === 'Konto' ? text : `Konto: ${text}`);
  const line = document.getElementById('acState');
  if (line) line.textContent = stateLine();
}
const stateLine = () => ({ ok: 'Alles ist auf dem neuesten Stand.', wait: syncInfo ? 'Gerade kein Internet. Deine Haken sind hier gespeichert und werden später abgeglichen.' : 'Wird gerade abgeglichen.', bad: 'Der Abgleich klappt gerade nicht. Deine Haken sind auf diesem Gerät gespeichert.' })[syncText()[0]] || '';
const loginForm = () => `<form class="login" data-login novalidate>
    <label>E-Mail<input name="email" type="email" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(auth?.email || '')}" required></label>
    <label>Passwort<input name="password" type="password" autocomplete="current-password" required></label>
    <p class="login-msg" role="alert"></p>
    <button>Anmelden</button><button type="button" class="textlink" data-forgot>Passwort vergessen?</button>${SIGNUP ? '<button type="button" class="ghost" data-signup>Neues Konto anlegen</button>' : ''}</form>`;
const gate = () => auth && !auth.expired
  ? '<section class="panel gate-box"><h1>Gleich geht’s los</h1><p class="hint">Deine Daten werden geholt.</p></section>'
  : `<section class="panel hud gate-box"><h1>Willkommen zurück</h1><p class="hint">Melde dich an, dann sind deine Quests auf jedem Gerät gleich.</p>${loginForm()}</section>`;
const box = document.getElementById('account');
document.getElementById('acct').addEventListener('click', () => {
  if (!HABITS.length && !auth) { view.querySelector('input')?.focus(); return; }
  box.innerHTML = auth && !auth.expired
    ? `<h2 id="acTitle">Dein Konto</h2><p>${esc(auth.email)}</p><p class="hint" id="acState">${stateLine()}</p><section id="reminder" class="ac-part"></section><section id="bgmusic" class="ac-part"></section><section id="loud" class="ac-part"></section><section id="backup" class="ac-part"></section><div class="ac-row"><button class="btn" data-close>Fertig</button><button class="ghost" data-logout>Abmelden</button></div>`
    : `<h2 id="acTitle">Anmelden</h2><p class="hint">Danach sind deine Haken auf jedem Gerät gleich. Was hier schon abgehakt ist, wird übernommen.</p>${loginForm()}<button class="ghost" data-close>Abbrechen</button>`;
  box.showModal();
  drawReminder();
  drawBackup();
  drawBg(); drawLoud();
  sync();
});
box.addEventListener('click', async e => {
  if (e.target === box || e.target.closest('[data-close]')) box.close();
  else if (e.target.closest('[data-logout]')) {
    if (!await sync() || Object.keys(S.dirty).length) { document.getElementById('acState').textContent = 'Abmelden geht erst, wenn alles abgeglichen ist. Bitte prüfe dein Internet.'; return; }
    await dropReminder().catch(() => {});
    const t = auth.token;
    setAuth(null);
    call('/auth/v1/logout?scope=local', { token: t }).catch(() => {});
    try { localStorage.removeItem(KEY); localStorage.removeItem(SYNC_KEY); } catch { /* egal */ }
    state = { done: {}, wins: [], journal: {}, reps: {}, peak: 0 };
    box.close(); load(); render();
  }
});
const AUTH_ERRORS = { invalid_credentials: 'E-Mail oder Passwort stimmt nicht.', email_not_confirmed: 'Bitte bestätige zuerst den Link in der E-Mail von Supabase.',
  weak_password: 'Das Passwort ist zu schwach. Nimm mindestens 10 Zeichen.', same_password: 'Das ist dein altes Passwort. Nimm ein anderes.', user_already_exists: 'Dieses Konto gibt es schon. Bitte melde dich an.',
  signup_disabled: 'Neue Konten sind gesperrt.', over_email_send_rate_limit: 'Zu viele E-Mails in kurzer Zeit. Versuch es in einer Stunde noch einmal.', over_request_rate_limit: 'Zu viele Versuche. Warte ein paar Minuten.' };
async function login(form, signup) {
  const msg = form.querySelector('.login-msg'), email = form.email.value.trim(), password = form.password.value;
  const say = (t, good) => { msg.textContent = t; msg.classList.toggle('good', !!good); };
  if (!email || !password) return say('Bitte E-Mail und Passwort eingeben.');
  if (signup && password.length < 10) return say('Bitte mindestens 10 Zeichen für das Passwort.');
  const buttons = form.querySelectorAll('button');
  buttons.forEach(b => { b.disabled = true; });
  say('Einen Moment …', true);
  try {
    const d = await call(signup ? '/auth/v1/signup' : '/auth/v1/token?grant_type=password', { body: { email, password } });
    if (!d.access_token) return say('Fast fertig: Klick auf den Link in der E-Mail, die gerade kommt. Danach hier anmelden.', true);
    if (auth && auth.user !== d.user.id) { S = { v: {}, t: {}, dirty: {}, cursor: '' }; state = unflatten(); } // anderes Konto: nichts vermischen
    setAuth(session(d));
    if (box.open) box.close();
    render();
    const ok = await sync();
    if (!HABITS.length) view.innerHTML = `<section class="panel gate-box"><h1>${ok ? 'Noch keine Gewohnheiten' : 'Keine Verbindung'}</h1><p class="hint">${ok ? 'Melde dich zuerst in der Mac-App an. Danach erscheinen sie hier von allein.' : 'Sobald du Internet hast, werden deine Daten geholt.'}</p></section>`;
    else toast('Angemeldet. Deine Haken werden jetzt überall abgeglichen.');
  } catch (e) { say(e.offline ? 'Keine Verbindung. Bitte prüfe dein Internet.' : AUTH_ERRORS[e.code] || 'Das hat nicht geklappt. Versuch es gleich noch einmal.'); }
  finally { buttons.forEach(b => { b.disabled = false; }); }
}
document.addEventListener('submit', e => { if (e.target.matches('[data-login]')) { e.preventDefault(); login(e.target); } });
document.addEventListener('click', e => { if (e.target.closest('[data-signup]')) login(e.target.closest('form'), true); });
