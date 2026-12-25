// Puts the pages on screen, reacts to taps and runs the timer.
import { parse, title } from './plan.js';
import * as S from './store.js'; import * as T from './timer.js'; import * as V from './screens.js'; import * as sound from './sound.js';
import { ask, runForm, today } from './dialogs.js';
const page = document.body.appendChild(Object.assign(document.createElement('div'), { id: 'app' })); // apart from the dialogs, so a step change leaves an open question alone
const KEY = '5k-plan', P = parse(await (await fetch('plan.csv')).text());
const read = () => { try { return S.clean(JSON.parse(localStorage.getItem(KEY)), P.length); } catch { return null; } };
let s = read() || S.fresh(), view = { tab: 'today' }, shown = -1, noLock = false, late = 0;
// ?ahead=N on this PC only: each second counts N times, to test a whole run quickly.
const quick = location.hostname === 'localhost' ? +new URLSearchParams(location.search).get('ahead') || 1 : 1, t0 = Date.now(), now = () => t0 + (Date.now() - t0) * quick;
const standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches, iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent);

function set(next) { s = next; try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { if (!late++) ask('Progress is not saved', '<p>This phone has no room left, or private browsing is on.</p>', [['ok', 'OK']]); } }
function draw(focus) {
  const w = s.active && T.where(P[s.active.day].steps, T.elapsed(s.active, now()));
  page.innerHTML = w ? V.run(P, s, w, noLock) : view.done !== undefined ? V.finished(P, s, view.done) : view.page === 'settings' ? V.settings(s) : view.day !== undefined ? V.dayPage(P, s, view.day)
    : view.tab === 'plan' ? V.plan(P, s) : view.tab === 'progress' ? V.progress(P, s) : V.today(P, s, iPhone && !standalone);
  if (focus) { scrollTo(0, 0); document.querySelector('h1').focus({ preventScroll: true }); }
}
const go = v => { view = v; draw(true); if (v.tab === 'plan' && v.day === undefined) document.querySelector('.chip')?.closest('.row').scrollIntoView({ block: 'center' }); };

async function lock() { const ok = await sound.awake(true); if (noLock !== !ok) { noLock = !ok; if (s.active) draw(); } }
function finish() { const i = s.active.day; sound.end(s.cue); sound.awake(false); set({ ...S.logRun(s, i, today()), active: null }); shown = -1; navigator.storage?.persist?.(); go({ tab: 'today', done: i }); }
function tick() {
  if (!s.active || s.active.paused !== null) return;
  const st = P[s.active.day].steps, ms = T.elapsed(s.active, now()), w = T.where(st, ms);
  if (w.i >= st.length) return finish();
  if (w.i !== shown) { shown = w.i; sound.step(s.cue, st[w.i]); draw(); }
  else if (s.half && !s.active.half && ms >= T.length(st) / 2) { set({ ...s, active: { ...s.active, half: true } }); sound.half(s.cue); }
  document.getElementById('left').textContent = T.clock(w.left); document.getElementById('all').textContent = T.clock(w.all) + ' left in total'; document.querySelector('.ring').style.setProperty('--share', w.share);
}
async function log(day, id) {
  const old = s.runs.find(r => r.id === id), r = await runForm(P, s, old || { day }); if (!r) return;
  if (r.remove) { const after = S.removeRun(s, id), back = after.next !== s.next ? ` Your next run will be ${title(P[after.next]).toLowerCase()}.` : '';
    if (await ask('Delete this run?', `<p>${title(P[old.day])}, ${V.day(old.date).replace('No', 'no')}.${back}</p>`, [['cancel', 'Cancel'], ['yes', 'Delete', 'red']])) set(after); }
  else set(old ? S.editRun(s, id, r.day, r.date) : S.logRun(s, r.day, r.date));
  draw();
}
const acts = {
  tab: v => { if (view.tab === v && view.day === undefined && !view.page && view.done === undefined) scrollTo({ top: 0, behavior: 'smooth' }); else go({ tab: v }); },
  open: v => go({ tab: view.tab, page: v }), day: v => go({ tab: 'plan', day: +v }), back: () => go({ tab: view.tab }),
  log: v => log(+v), edit: v => log(0, +v),
  async goto(v) { const i = +v, n = S.missedBefore(s, i).length; let tick = false;
    if (n && i > s.next) { const r = await ask(`Go to ${title(P[i]).toLowerCase()}?`, `<p>${n === 1 ? '1 earlier day is' : n + ' earlier days are'} not ticked off. Did you run ${n === 1 ? 'it' : 'them'}?</p>`, [['cancel', 'Cancel'], ['no', 'No, just go'], ['yes', 'Yes, tick off']]); if (!r) return; tick = r.answer === 'yes'; }
    set(S.goTo(s, i, tick)); go({ tab: 'today' }); },
  start() { sound.start(); set({ ...s, active: T.begin(s.next, now()) }); shown = -1; tick(); scrollTo(0, 0); lock(); },
  pause() { set({ ...s, active: T.pause(s.active, now()) }); sound.hush(); draw(); },
  resume() { sound.start(); set({ ...s, active: T.resume(s.active, now()) }); draw(); lock(); },
  skip() { sound.start(); const st = P[s.active.day].steps, a = T.skip(s.active, st, now()); set({ ...s, active: a }); const w = T.where(st, T.elapsed(a, now())); if (w.i >= st.length) return finish(); if (a.paused !== null) { shown = w.i; draw(); } else tick(); },
  async stop() { const r = await ask('End this run?', '<p>You can still log it as done.</p>', [['cancel', 'Keep going'], ['no', "Don't log", 'red'], ['yes', 'Log it']]); if (!r || !s.active) return;
    if (r.answer === 'yes') return finish(); sound.hush(); sound.awake(false); set({ ...s, active: null }); shown = -1; go({ tab: 'today' }); },
  cue: v => { set({ ...s, cue: v }); draw(); }, half: () => { set({ ...s, half: !s.half }); draw(); }, try: () => { sound.start(); sound.step(s.cue === 'off' ? 'both' : s.cue, { kind: 'run', min: 1.5 }); },
  async save() { const f = new File([JSON.stringify({ ...s, active: null })], `5k-plan-${today()}.json`, { type: 'application/json' });
    if (iPhone && navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); },
  load() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json'; i.onchange = async () => { let x = null; try { x = S.clean(JSON.parse(await i.files[0].text()), P.length); } catch { /* not ours */ }
    if (!x) return ask("This file can't be used", '<p>Pick a copy that was saved by this app.</p>', [['ok', 'OK']]);
    if (await ask('Replace your progress?', `<p>The copy has ${x.runs.length} logged run${x.runs.length === 1 ? '' : 's'}. You have ${s.runs.length} now.</p>`, [['cancel', 'Cancel'], ['yes', 'Replace', 'red']])) { set({ ...x, active: null }); go({ tab: 'progress' }); } }; i.click(); },
  async reset() { if (await ask('Start over?', `<p>This deletes all ${s.runs.length} logged runs and goes back to week 1, day 1. Save a copy first if you may want them.</p>`, [['cancel', 'Cancel'], ['yes', 'Delete all', 'red']])) { set({ ...S.fresh(), cue: s.cue, half: s.half }); go({ tab: 'today' }); } },
};
document.addEventListener('click', e => { const b = e.target.closest('[data-do]'); if (b) acts[b.dataset.do](b.dataset.v); });

// The text size and dark mode chosen on the phone.
const probe = document.createElement('span'); probe.style.cssText = 'font:-apple-system-body;position:absolute;visibility:hidden'; document.documentElement.append(probe);
const size = () => { const px = CSS.supports('font', '-apple-system-body') ? parseFloat(getComputedStyle(probe).fontSize) : 17; document.documentElement.style.setProperty('--z', Math.min(1.8, Math.max(1, px / 17)).toFixed(2)); };
const dark = matchMedia('(prefers-color-scheme: dark)'), shade = () => document.documentElement.classList.toggle('dark', dark.matches); dark.onchange = shade; shade(); size();
document.addEventListener('visibilitychange', () => { if (document.hidden) return; size(); if (s.active) { sound.start(); tick(); if (s.active && s.active.paused === null) lock(); } });

// A run that ended while the app was closed: ask, don't guess.
if (s.active) { const a = s.active, d = P[a.day], over = T.elapsed(a, now()) - T.length(d.steps);
  if (over > 0) { set({ ...s, active: null }); draw(); if (await ask('Did you finish this run?', `<p>${title(d)} was still going when the app closed.</p>`, [['no', 'No'], ['yes', 'Yes, log it']]).then(r => r?.answer === 'yes')) await log(a.day); }
  else { shown = T.where(d.steps, T.elapsed(a, now())).i; lock(); } }
draw(); setInterval(tick, 200);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
