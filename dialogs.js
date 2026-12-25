// The questions the app asks. One <dialog>, filled each time.
import { title } from './plan.js';
import { nextAfterLog, isDate } from './store.js';
export const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
// Resolves to the clicked button's value, or null when closed. buttons: [[value, label, class]]
export function ask(head, body, buttons, ready) {
  return new Promise(done => {
    const d = document.createElement('dialog'); d.setAttribute('aria-labelledby', 'ask');
    d.innerHTML = `<h3 id="ask">${head}</h3>${body}<div>${buttons.map(([v, l, c = '']) => `<button class="act ${c}" value="${v}">${l}</button>`).join('')}</div>`;
    // Acts on the tap itself: the browser's close event can come late. That event is only for Escape.
    let over = false; const end = a => { if (over) return; over = true; const form = Object.fromEntries([...d.querySelectorAll('select,input')].map(i => [i.name, i.value])); if (d.open) d.close(); d.remove(); done(!a || a === 'cancel' ? null : { answer: a, ...form }); };
    d.onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) end(b.value); };
    d.onclose = () => end(null);
    document.body.append(d); ready?.(d); d.showModal();
  });
}
// Log a run, or change one: { day, date } or { remove: true } or null.
export async function runForm(plan, state, { day, date = today(), id }) {
  const r = await ask(id ? 'Change this run' : 'Log a run', `<label>Which run<select name="day">${plan.map((d, i) => `<option value="${i}"${i === day ? ' selected' : ''}>${title(d)}</option>`).join('')}</select></label>
    <label>Date<input type="date" name="date" value="${date || ''}" max="${today()}"></label><p class="hint" role="status"></p>`,
    [...(id ? [['remove', 'Delete', 'red left']] : []), ['cancel', 'Cancel'], ['save', 'Save']], d => {
      const [s, i, h, b] = ['select', 'input', '.hint', '[value=save]'].map(q => d.querySelector(q));
      const check = () => { const ok = i.value ? isDate(i.value) && i.value <= today() : !!id && !date, n = nextAfterLog(state, +s.value); b.disabled = !ok; h.classList.toggle('red', !ok);
        h.textContent = !ok ? (i.value ? 'Pick today or an earlier date' : 'Pick a date') : id ? 'Your next run stays the same' : n >= plan.length ? 'This finishes the plan' : `Your next run ${n === state.next ? 'stays' : 'will be'} ${title(plan[n]).toLowerCase()}`; };
      s.oninput = i.oninput = check; check();
    });
  return r && (r.answer === 'remove' ? { remove: true } : { day: +r.day, date: r.date || null });
}
