// The progress: which day is next, the logged runs and the settings. No screens here, so it can be tested.
// { next: index of the next day (length of the plan = finished), runs: [{ id, day: index, date: 'YYYY-MM-DD' or null }], cue, half, active }
export const fresh = () => ({ v: 1, next: 0, runs: [], cue: 'both', half: true, active: null });
export const isDate = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(new Date(d + 'T12:00')) && new Date(d + 'T12:00Z').toISOString().slice(0, 10) === d;
const newId = s => s.runs.reduce((a, r) => Math.max(a, r.id), 0) + 1;
export const isDone = (s, day) => s.runs.some(r => r.day === day);
// The next day moves on when the next run or a later one is logged. An earlier, forgotten one leaves it alone.
export const nextAfterLog = (s, day) => day >= s.next ? day + 1 : s.next;
export const logRun = (s, day, date) => ({ ...s, next: nextAfterLog(s, day), runs: [...s.runs, { id: newId(s), day, date }] });
export const editRun = (s, id, day, date) => ({ ...s, runs: s.runs.map(r => r.id === id ? { id, day, date } : r) });
// Removing the run that moved the plan on moves it back, unless that day was run another time too.
export const removeRun = (s, id) => {
  const gone = s.runs.find(r => r.id === id), t = { ...s, runs: s.runs.filter(r => r.id !== id) };
  return gone && gone.day === s.next - 1 && !isDone(t, gone.day) ? { ...t, next: gone.day } : t;
};
export const missedBefore = (s, day) => [...Array(day).keys()].filter(i => !isDone(s, i));
export const goTo = (s, day, tick = false) => {
  const t = { ...s, next: day };
  return tick ? missedBefore(s, day).reduce((a, i) => ({ ...a, runs: [...a.runs, { id: newId(a), day: i, date: null }] }), t) : t;
};
// Newest first; runs without a date last, by day.
export const history = s => [...s.runs].sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.day - a.day || b.id - a.id);
// Checks stored or loaded data; null when it isn't ours.
export function clean(x, days) {
  if (!x || typeof x !== 'object' || x.v !== 1 || !Array.isArray(x.runs)) return null;
  const isDay = d => Number.isInteger(d) && d >= 0 && d < days;
  if (!Number.isInteger(x.next) || x.next < 0 || x.next > days || !x.runs.every(r => r && isDay(r.day) && (r.date === null || isDate(r.date)))) return null;
  const a = x.active, num = Number.isFinite;
  return { v: 1, next: x.next, runs: x.runs.map((r, i) => ({ id: i + 1, day: r.day, date: r.date })), cue: ['beep', 'voice', 'both', 'off'].includes(x.cue) ? x.cue : 'both', half: x.half !== false,
    active: a && isDay(a.day) && num(a.start) && num(a.lost) && num(a.skipped) && (a.paused === null || num(a.paused)) ? { day: a.day, start: a.start, lost: a.lost, skipped: a.skipped, paused: a.paused, half: !!a.half } : null };
}
