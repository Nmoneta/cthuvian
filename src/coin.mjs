// Подбор звучания: одинаковый ключ всегда даёт одинаковое слово.
import { ON_SIMPLE, ON_COMPLEX, CODA_SIMPLE, CODA_COMPLEX, rootProblems, distance, fnv, rng } from './phono.mjs';

const cache = new Map();
const problems = w => { if (!cache.has(w)) cache.set(w, rootProblems(w).length); return cache.get(w); };

const THEMES = {
  water: [['l', 'ly', 'gl', 'w', 'lh', 'n'], ['l', 'gl', 'th', 'lg', 'w']],
  dark: [['m', 'mn', 'mr', 'ng', 'n', 'gn'], ['gh', 'rgh', 'w', 'm', 'rb']],
  sky: [['z', 'zy', 'lh', 'ny', 'y'], ['r', 'th', 'n', 'rl', 'l']],
  magic: [['sh', 'th', 'zh', 'thr', 'y', 'thl'], ['th', 'sh', 'gh', 'gn', 'lth']],
  body: [['kh', 'khr', 'k', 'gr', 'h'], ['r', 'kh', 'b', 'd', 'gn']],
  time: [['fh', 'fht', 'y', 'n'], ['gn', 'n', 'th', 'ln']],
  earth: [['d', 'dr', 'gr', 'ghr', 'br', 'g'], ['rgh', 'd', 'r', 'lg', 'g']],
  beast: [['mr', 'g', 'khr', 'wg', 'rh', 'h'], ['w', 'r', 'gh', 'g', 'rl']],
  act: [['k', 'd', 'dl', 'kr', 't', 'th', 'gh'], ['g', 'r', 'kh', 'n', 'gn', 'd']],
  mind: [['n', 'y', 'th', 'w', 'lh', 'ny'], ['n', 'l', 'th', 'ln', 'm']],
  thing: [['b', 'g', 't', 'k', 'd', 'br', 'dl'], ['b', 'g', 'd', 'rb', 'gl', 'n']],
};
const VOW = [['a', 26], ['o', 23], ['u', 17], ['e', 12], ['i', 9], ['ai', 4], ['au', 5], ['ui', 1]];
const pick = (r, list) => { const s = list.reduce((a, x) => a + x[1], 0); let k = r() * s; for (const [v, w] of list) { k -= w; if (k < 0) return v; } return list[0][0]; };
const ONS = [...ON_SIMPLE.map(x => [x, 6]), ...ON_COMPLEX.map(x => [x, x === 'fht' ? 0.6 : x === 'wg' || x === 'ngl' ? 1.2 : 3.2]), ['', 5]];
const CODS = [...CODA_SIMPLE.map(x => [x, x === 'h' || x === 'w' ? 2 : x === 'ng' || x === 'sh' ? 4 : 6]), ...CODA_COMPLEX.map(x => [x, x === 'gn' ? 5 : 2.4]), ['', 5]];
const heavy = x => (x.length > 2 ? 2 : ON_COMPLEX.includes(x) || CODA_COMPLEX.includes(x) || /h$/.test(x) ? 1 : 0);
const theme = (r, base, t) => (t && r() < 0.67 ? base.map(([x]) => x).filter(x => t.includes(x)).map(x => [x, 1]) : base);

function syllable(r, t, light) {
  for (;;) {
    const o = pick(r, theme(r, ONS, t && t[0])), v = pick(r, VOW), c = pick(r, theme(r, CODS, t && t[1]));
    if (heavy(o) + heavy(c) > (light ? 1 : 2)) continue;
    if (!o && !c) continue;
    if (o.replace(/h$/, '') && o === c) continue;
    return o + v + c;
  }
}
/** key — строка-ключ; taken — все корни; near — корни той же темы. */
export function coin(key, { topic, syl = 1, taken = new Set(), near = [], blocked = new Set() } = {}) {
  const t = THEMES[topic];
  for (let n = syl; n <= 2; n++) {
    const r = rng(fnv(key + '#' + n));
    for (let i = 0; i < (n === 1 ? 4000 : 6000); i++) {
      let w;
      if (n === 1) { w = syllable(r, t, false); if (w.length < 3) continue; }
      else {
        const a = pick(r, theme(r, ONS, t && t[0])) + pick(r, VOW), b = syllable(r, t, true);
        w = r() < 0.6 ? a + b : a + pick(r, [['r', 4], ['l', 4], ['n', 4], ['g', 3], ['m', 3], ['z', 0]]) + b;
        if (w.length < 5 || w.length > 9 || /[bcdfghklmnprstwz]{5}/.test(w) || /[aeiou]{2}[aeiou]/.test(w)) continue;
      }
      if (taken.has(w) || blocked.has(w)) continue;
      if (near.some(x => Math.abs(x.length - w.length) < 4 && distance(x, w) < 2)) continue;
      if (problems(w)) continue;
      return w;
    }
  }
  throw Error('не удалось подобрать слово: ' + key);
}
