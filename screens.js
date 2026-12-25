// What each page looks like. Only text here; main.js acts on the data-do names.
import { names, title, summary, rows } from './plan.js';
import { isDone, history } from './store.js';
import { clock } from './timer.js';
export const mins = n => n >= 60 ? `${Math.floor(n / 60)} h ${Math.round(n % 60)} min` : `${n} min`;
export const day = d => d ? new Date(d + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', ...(d.slice(0, 4) === String(new Date().getFullYear()) ? {} : { year: 'numeric' }) }) : 'No date';
const head = (h, back, act = '') => `<header class="top">${back ? '<button class="act" data-do="back">Back</button>' : ''}<h1 tabindex="-1">${h}</h1>${act}</header>`;
const nav = on => `<nav aria-label="Tabs"><div>${[['today', 'Today'], ['plan', 'Plan'], ['progress', 'Progress']].map(([k, t]) => `<button data-do="tab" data-v="${k}"${k === on ? ' aria-current="page"' : ''}>${t}</button>`).join('')}</div></nav>`;
const group = x => `<div class="group">${x}</div>`, h2 = t => `<h2>${t}</h2>`;
const steps = d => h2('Steps') + group(rows(d).map(([a, b]) => `<div class="row slim"><span>${a}</span><span class="value">${b}</span></div>`).join(''));
const runRow = (P, r) => `<button class="row" data-do="edit" data-v="${r.id}"><span>${title(P[r.day])}<small>${day(r.date)}</small></span><span class="value">${P[r.day].total} min</span></button>`;

export function today(P, s, install) {
  const d = P[s.next], tip = install ? `<div class="strip warn"><span>Add this to your Home Screen first<small>Tap Share, then Add to Home Screen. Runs logged here in Safari don't move along.</small></span></div>` : '';
  const top = head('Today', false, '<button class="act" data-do="open" data-v="settings">Settings</button>');
  if (!d) return top + `<main>${tip}<div class="strip"><span><b>You finished the plan</b><small>You can run any day again: pick it under Plan</small></span></div></main>` + nav('today');
  return top + `<main>${tip}<div class="strip"><span><b>${title(d)}</b><small>${d.total} min, of which ${d.run} running</small></span><button class="other" data-do="tab" data-v="plan">Change day</button></div>
    ${steps(d)}<div class="buttons"><button class="main wide" data-do="start">Start</button><button class="other wide" data-do="log" data-v="${s.next}">I did this one already</button></div></main>` + nav('today');
}
export function plan(P, s) {
  let out = head('Plan') + '<main><p class="note">Tap a day to make it your next run, or to log it.</p>';
  for (let w = 0; w < P.length / 3; w++) out += h2(`Week ${w + 1}`) + group(P.slice(w * 3, w * 3 + 3).map((d, k) => { const i = w * 3 + k;
    return `<button class="row" data-do="day" data-v="${i}"><span>${isDone(s, i) ? '✓ ' : ''}Day ${d.day}<small>${summary(d)}</small></span>${i === s.next ? '<span class="chip">Next</span>' : ''}<span class="value">${d.total} min</span></button>`; }).join(''));
  return out + '</main>' + nav('plan');
}
export function dayPage(P, s, i) {
  const d = P[i], runs = history(s).filter(r => r.day === i), next = i === s.next;
  return head(title(d), true) + `<main><div class="strip"><span><b>${next ? 'Your next run' : runs.length ? 'Done' : 'Not done yet'}</b><small>${d.total} min, of which ${d.run} running</small></span></div>
    <div class="buttons">${next ? '' : `<button class="main wide" data-do="goto" data-v="${i}">Make this my next run</button>`}<button class="other wide" data-do="log" data-v="${i}">Log this run</button></div>
    ${runs.length ? h2('Logged') + group(runs.map(r => runRow(P, r)).join('')) : ''}${steps(d)}</main>`;
}
export function progress(P, s) {
  const done = P.filter((_, i) => isDone(s, i)).length, ran = s.runs.reduce((a, r) => a + P[r.day].run, 0), list = history(s);
  return head('Progress') + `<main>${group(`<div class="row"><span>Days done</span><span class="value">${done} of ${P.length}</span><span class="meter"><i style="width:${done / P.length * 100}%"></i></span></div>
    <div class="row"><span>Time running<small>Warm up and walks not counted</small></span><span class="value">${mins(ran)}</span></div>`)}
    ${h2('Runs')}<div class="group"><button class="row" data-do="log" data-v="${Math.min(s.next, P.length - 1)}"><span class="value">Log a run</span></button>${list.map(r => runRow(P, r)).join('')}</div>
    ${list.length ? '<p class="note">Tap a run to change or delete it.</p>' : ''}</main>` + nav('progress');
}
export function run(P, s, w, noLock) {
  const d = P[s.active.day], c = d.steps[w.i], n = d.steps[w.i + 1], paused = s.active.paused !== null;
  return head(title(d)) + `<main><div class="ring" style="--share:${w.share}"><div><span class="kind">${names[c.kind]}</span><b id="left" role="timer">${clock(w.left)}</b><small>${paused ? 'paused' : 'left'}</small></div></div>
    <div class="strip"><span>${n ? `Next: ${names[n.kind].toLowerCase()}, ${n.min} min` : 'This is the last step'}<small id="all">${clock(w.all)} left in total</small></span></div>
    ${noLock ? '<div class="strip warn"><span>Keep the screen on during the run<small>The sounds stop when the phone locks</small></span></div>' : ''}
    <div class="buttons mid"><button class="main" data-do="${paused ? 'resume' : 'pause'}">${paused ? 'Go on' : 'Pause'}</button><button class="other" data-do="skip">Skip step</button><button class="other" data-do="stop">End run</button></div></main>`;
}
export const finished = (P, s, i) => head(title(P[i])) + `<main><div class="strip"><span><b>Run finished</b><small>Logged for today, ${P[i].run} min of running</small></span></div>
  <p class="note">${s.next < P.length ? `Next: ${title(P[s.next]).toLowerCase()}, ${P[s.next].total} min` : 'That was the last day of the plan. You can now run for 35 minutes.'}</p><div class="buttons"><button class="main wide" data-do="tab" data-v="today">Done</button></div></main>`;
export const settings = s => head('Settings', true) + `<main>${h2('When a step changes')}<div class="group" role="radiogroup">${[['both', 'Beep and voice'], ['beep', 'Beep'], ['voice', 'Voice'], ['off', 'No sound']].map(([k, t]) => `<button class="row" role="radio" aria-checked="${s.cue === k}" data-do="cue" data-v="${k}"><span>${t}</span><span class="value">${s.cue === k ? '✓' : ''}</span></button>`).join('')}</div>
  <div class="group"><button class="row" role="switch" aria-checked="${s.half}" data-do="half"><span>Say when I'm halfway</span><span class="switch"></span></button><button class="row" data-do="try"><span>Try the sound<small>Hear nothing? Check the volume and silent mode</small></span></button></div>
  ${h2('Your progress')}<div class="group"><button class="row" data-do="save"><span>Save a copy<small>In case the phone is lost or cleared</small></span></button><button class="row" data-do="load"><span>Load a copy</span></button></div>
  <div class="group"><button class="row red" data-do="reset"><span>Start over</span></button></div></main>`;
