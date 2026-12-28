'use strict';
/* ---------- Erinnerung am Abend ----------
   Das iPhone meldet sich beim Push-Dienst von Apple an, die Adresse dafür liegt im Konto (Tabelle reminders).
   Verschickt wird von Supabase (server/erinnern), auch wenn die App zu ist. Jedes Gerät hat seine eigene Uhrzeit. */
const PUSH_KEY = 'BGodFE6EQoua2j8ce8Xai4b5DCIx-MxtOdbyCL-wrAn_DO9G5OI0SuHrBeIxg62vfVzoXd3B-KSy9r0bOjm0MXk'; // öffentlicher Teil, der geheime liegt nur in der Datenbank
const canPush = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const apple = /iPhone|iPad/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const deadline = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('Zeit')), ms))]);
const pushSub = async () => (await deadline(navigator.serviceWorker.ready, 5000)).pushManager.getSubscription();
const pushCall = async (path, opt) => call(path, { ...opt, token: await token() });
const times = Array.from({ length: 13 }, (_, i) => `${17 + Math.floor(i / 2)}:${i % 2 ? '30' : '00'}`);

async function storeReminder(sub, at) {
  const j = sub.toJSON(), row = { p256dh: j.keys.p256dh, auth: j.keys.auth, at, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Europe/Berlin' };
  const where = `/rest/v1/reminders?endpoint=eq.${encodeURIComponent(sub.endpoint)}`;
  const old = await pushCall(`${where}&select=at`, { method: 'GET' });
  if (old.length) await pushCall(where, { method: 'PATCH', body: row });
  else await pushCall('/rest/v1/reminders', { body: { endpoint: sub.endpoint, ...row } });
}
async function dropReminder() {
  if (!canPush()) return;
  const sub = await pushSub();
  if (!sub) return;
  await pushCall(`/rest/v1/reminders?endpoint=eq.${encodeURIComponent(sub.endpoint)}`, { method: 'DELETE' });
  await sub.unsubscribe();
}
async function drawReminder(note = '') {
  const el = document.getElementById('reminder');
  if (!el) return;
  const text = t => { el.innerHTML = `<h3>Erinnerung am Abend</h3><p class="hint">${t}</p>`; };
  if (!canPush()) return text(apple ? 'Geht nur, wenn du die App über das Symbol auf dem Home-Bildschirm öffnest.' : 'Kannst du auf dem iPhone oder iPad einschalten: dort in der App oben rechts auf dein Konto tippen.');
  if (Notification.permission === 'denied') return text('Mitteilungen sind für diese App gesperrt. Erlaube sie in den Einstellungen deines Geräts unter Mitteilungen.');
  let at = '';
  try {
    const sub = Notification.permission === 'granted' && await pushSub();
    if (sub) at = (await pushCall(`/rest/v1/reminders?endpoint=eq.${encodeURIComponent(sub.endpoint)}&select=at`, { method: 'GET' }))[0]?.at.slice(0, 5) || '';
  } catch { return text('Das geht gerade nicht. Prüfe dein Internet und öffne dein Konto noch einmal.'); }
  el.innerHTML = `<h3>Erinnerung am Abend</h3><p class="hint">${at ? 'Eingeschaltet. Du bekommst eine Nachricht, wenn noch Quests offen sind.' : 'Ich melde mich, wenn abends noch Quests offen sind.'}</p>
    <div class="ac-row"><select id="remindAt" aria-label="Uhrzeit">${times.map(t => `<option value="${t}" ${t === (at || '20:00') ? 'selected' : ''}>${t} Uhr</option>`).join('')}</select>
    ${at ? '<button class="ghost" data-remind="test">Probe schicken</button><button class="ghost" data-remind="off">Aus</button>' : '<button class="btn" data-remind="on">Einschalten</button>'}</div>
    <p class="login-msg good" role="status">${note}</p>`;
}
box.addEventListener('click', async e => {
  const b = e.target.closest('[data-remind]');
  if (!b) return;
  const at = document.getElementById('remindAt').value, what = b.dataset.remind;
  // Die Erlaubnis muss direkt nach dem Tippen erfragt werden, sonst zeigt das iPhone nichts an
  const asked = what === 'on' ? Notification.requestPermission() : null;
  b.disabled = true;
  try {
    if (what === 'on') {
      if (await asked !== 'granted') return drawReminder('Ohne Erlaubnis kann ich dich nicht erinnern.');
      const reg = await deadline(navigator.serviceWorker.ready, 8000);
      const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: PUSH_KEY });
      await storeReminder(sub, at);
      await pushCall('/rest/v1/rpc/test_reminder', { body: { target: sub.endpoint } });
      await drawReminder(`Fertig. Gleich kommt eine Probe-Nachricht, danach jeden Abend um ${at} Uhr.`);
    } else if (what === 'test') {
      const ok = await pushCall('/rest/v1/rpc/test_reminder', { body: { target: (await pushSub()).endpoint } });
      await drawReminder(ok ? 'Unterwegs. Sie sollte in ein paar Sekunden da sein.' : 'Warte kurz, die letzte Probe ist gerade erst raus.');
    } else { await dropReminder(); await drawReminder('Ausgeschaltet.'); }
  } catch { await drawReminder('Das hat nicht geklappt. Versuch es gleich noch einmal.'); }
});
box.addEventListener('change', async e => {
  if (e.target.id !== 'remindAt' || !box.querySelector('[data-remind=off]')) return;
  const at = e.target.value;
  try { await storeReminder(await pushSub(), at); await drawReminder(`Gespeichert: ${at} Uhr.`); }
  catch { await drawReminder('Das hat nicht geklappt. Versuch es gleich noch einmal.'); }
});
