// Turns plan.csv into days with steps. Used by the app and by tools/plan.mjs.
export function steps(text) {
  const out = [], one = s => { const m = s.trim().match(/^(run|walk) ([\d.]+)$/); if (!m) throw Error('cannot read: ' + s); return { kind: m[1], min: +m[2] }; };
  for (const m of text.matchAll(/(\d+) x \(([^)]*)\)|((?:run|walk) [\d.]+)/g))
    if (m[3]) out.push(one(m[3])); else for (let i = 0; i < +m[1]; i++) out.push(...m[2].split('+').map(one));
  return out;
}
export const parse = csv => csv.trim().split(/\r?\n/).slice(1).map(l => {
  const [week, day, warm, text, cool, run, walk, total] = l.split(',');
  return { week: +week, day: +day, text, run: +run, walk: +walk, total: +total, steps: [{ kind: 'warm', min: +warm }, ...steps(text), { kind: 'cool', min: +cool }] };
});
export const names = { warm: 'Warm up', run: 'Run', walk: 'Walk', cool: 'Cool down' };
export const title = d => `Week ${d.week}, day ${d.day}`;
export const summary = d => d.text.replace(/ \+ /g, ', ').replace(/(\d+) x \(([^)]*)\)/g, '$1 times ($2)').replace(/^./, c => c.toUpperCase());
// The day as short rows: a repeated pair is one row. [what, how much]
export const rows = d => [[names.warm, d.steps[0].min + ' min'], ...[...d.text.matchAll(/(\d+) x \(([^)]*)\)|(run|walk) ([\d.]+)/g)].map(m => m[1]
  ? [m[2].replace(' + ', ', ').replace(/[\d.]+/g, '$& min').replace(/^./, c => c.toUpperCase()), m[1] + ' times'] : [names[m[3]], m[4] + ' min']), [names.cool, d.steps.at(-1).min + ' min']];
