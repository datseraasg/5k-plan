// Beeps and the phone's own voice, both without internet. start() must be called from a tap: iPhones allow sound only then.
let ctx, lock; const words = { warm: 'Warm up', run: 'Run', walk: 'Walk', cool: 'Cool down' };
export const spoken = m => { const w = Math.floor(m), half = m % 1 !== 0; return half ? (w ? `${w} and a half minutes` : 'half a minute') : `${w} minute${w === 1 ? '' : 's'}`; };
export function start() { try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); } catch { ctx = null; } }
function beeps(list) { if (!ctx) return; start(); let t = ctx.currentTime + 0.05;
  for (const [hz, sec] of list) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = hz; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.6, t + 0.02); g.gain.setValueAtTime(0.6, t + sec - 0.04); g.gain.exponentialRampToValueAtTime(0.0001, t + sec); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + sec); t += sec + 0.1; } }
function say(text) { if (!('speechSynthesis' in window)) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.lang = 'en-US'; speechSynthesis.speak(u); }
function play(cue, tones, text) { if (cue === 'off') return; const both = cue === 'both'; if (cue !== 'voice') beeps(tones); if (cue !== 'beep') both ? setTimeout(() => say(text), 700) : say(text); }
export const step = (cue, s) => play(cue, s.kind === 'run' ? [[880, 0.18], [880, 0.18], [1175, 0.3]] : [[660, 0.25], [440, 0.35]], `${words[s.kind]}, ${spoken(s.min)}`);
export const half = cue => play(cue, [[660, 0.12], [660, 0.12]], 'Halfway');
export const end = cue => play(cue, [[660, 0.18], [880, 0.18], [1320, 0.5]], 'Run finished');
export const hush = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };
// Keeps the screen on during a run. Says whether it worked.
export async function awake(on) { try { if (!on) { const l = lock; lock = null; await l?.release(); return true; } if (!lock || lock.released) lock = await navigator.wakeLock.request('screen'); return true; } catch { return false; } }
