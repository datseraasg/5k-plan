// The timer counts from clock times, not ticks, so it stays right when the phone sleeps or the page is reloaded.
export const begin = (day, now) => ({ day, start: now, lost: 0, skipped: 0, paused: null, half: false });
export const elapsed = (a, now) => (a.paused ?? now) - a.start - a.lost + a.skipped;
export const pause = (a, now) => a.paused === null ? { ...a, paused: now } : a;
export const resume = (a, now) => a.paused === null ? a : { ...a, lost: a.lost + now - a.paused, paused: null };
export const length = steps => steps.reduce((t, s) => t + s.min * 60000, 0);
// Where in the steps: i, ms left in the step, ms left in all, share of the step left. i = steps.length when finished.
export function where(steps, ms) {
  const all = Math.max(0, length(steps) - ms); let end = 0;
  for (let i = 0; i < steps.length; i++) { const len = steps[i].min * 60000; end += len; if (ms < end) return { i, left: end - ms, all, share: Math.min(1, (end - ms) / len) }; }
  return { i: steps.length, left: 0, all: 0, share: 0 };
}
export const skip = (a, steps, now) => ({ ...a, skipped: a.skipped + where(steps, elapsed(a, now)).left });
export const clock = ms => { const s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
