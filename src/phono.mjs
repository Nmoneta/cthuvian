// Звуки, алфавиты и правила строения корня. Источник правил: docs/1-phonology.md
export const PREFIXES = ['ah', 'oth', 'ph', 'n', 'y', 'sh', 'ug'];
export const CASES = ['og', 'ya', 'ai', 'nagl', 'ulh', 'eth', 'ugn'];
export const SUFFIXES = ['or', ...CASES, ...CASES.map(c => 'or' + c), 'nafh', 'nog', 'lui'];

const L2C = { a: 'а', e: 'е', i: 'и', o: 'о', u: 'у', b: 'б', d: 'д', g: 'г', k: 'к', l: 'л', m: 'м', n: 'н', r: 'р', s: 'с', t: 'т', z: 'з', f: 'ф', h: 'х', p: 'п', w: 'в' };
const C2L = Object.fromEntries(Object.entries(L2C).map(([a, b]) => [b, a]));
Object.assign(C2L, { 'кт': 'cth', 'ш': 'sh', 'ж': 'zh', 'ь': 'y', 'й': 'y' });
// Застывшие написания: целые слова, которые не следуют побуквенной таблице.
const FIXED = [['iä', 'йа'], ['yog-sothoth', 'йог-сотот']];
const capLike = (s, up) => (up ? s[0].toUpperCase() + s.slice(1) : s);
const isUp = ch => ch !== ch.toLowerCase();

function wordL2C(w) {
  const allUp = w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase();
  const out = w.replace(/cth|sh|zh|[a-z]/gi, (t, i) => {
    const l = t.toLowerCase(), up = isUp(t[0]);
    if (l === 'cth') return capLike('кт', up);
    if (l === 'sh') return capLike('ш', up);
    if (l === 'zh') return capLike('ж', up);
    if (l === 'y') return capLike(i > 0 && /[bcdfghklmnprstwz]/i.test(w[i - 1]) ? 'ь' : 'й', up);
    return L2C[l] ? capLike(L2C[l], up) : t;
  });
  return allUp ? out.toUpperCase() : out;
}
function wordC2L(w) {
  const allUp = w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase();
  const out = w.replace(/кт|[а-яё]/gi, t => {
    const l = t.toLowerCase();
    return C2L[l] ? capLike(C2L[l], isUp(t[0])) : t;
  });
  return allUp ? out.toUpperCase() : out;
}
const fixed = (w, from, to) => {
  const hit = FIXED.find(f => f[from] === w.toLowerCase());
  if (!hit) return null;
  const s = hit[to];
  if (w.length > 2 && w === w.toUpperCase()) return s.toUpperCase();
  return isUp(w[0]) ? s.replace(/(^|-)(.)/g, (_, a, b) => a + b.toUpperCase()) : s;
};
export const toCyr = text => text.replace(/[a-zä]+(?:['’-][a-zä]+)*['’]?/gi, w => fixed(w, 0, 1) ?? wordL2C(w));
export const toLat = text => text.replace(/[а-яё]+(?:['’-][а-яё]+)*['’]?/gi, w => fixed(w, 1, 0) ?? wordC2L(w));

export const ON_SIMPLE = 'b d g k l m n r t z w y h sh zh th kh gh fh ng'.split(' ');
export const ON_COMPLEX = 'br dl dr fht gl gn ghr khr kr lh ly mn mr ngl ny rh thl thr wg zy ghl gr'.split(' ');
export const CODA_SIMPLE = 'b d g l m n r w h th kh gh sh ng'.split(' ');
export const CODA_COMPLEX = 'gn gl ln lth lg rb rgh rl'.split(' ');
export const VOWELS = ['a', 'e', 'i', 'o', 'u', 'ai', 'au', 'ui'];
const alt = a => [...a].sort((x, y) => y.length - x.length).join('|');
const SYL = `(?:${alt([...ON_SIMPLE, ...ON_COMPLEX])})?(?:${alt(VOWELS)})(?:${alt([...CODA_SIMPLE, ...CODA_COMPLEX])})?`;
const ONE = new RegExp(`^${SYL}$`), TWO = new RegExp(`^${SYL}${SYL}$`);
export const VOWELLESS = ['mglw'];

export const segments = r => r.match(/ng|[szktgpf]h|ai|au|ui|./g) || [];
export const syllables = r => (r.match(/ai|au|ui|[aeiou]/g) || []).length;
export function distance(a, b) {
  const x = segments(a), y = segments(b);
  let prev = y.map((_, j) => j + 1); prev.unshift(0);
  for (let i = 1; i <= x.length; i++) {
    const cur = [i];
    for (let j = 1; j <= y.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x[i - 1] !== y[j - 1] ? 1 : 0));
    prev = cur;
  }
  return prev[y.length];
}

// Неприличное и оскорбительное в обоих алфавитах. Проверяется и вместе с приставками и суффиксами.
const BAD_LAT = /hu[iey]|nig+[aeu]|n[ie]gr|fuk|fuc|shit|kunt|fag|kok|dik|pusi|puss|slut|whor|anal|anus|rape|nazi|hitl|kike|gook|spik|tit|boob|kum|sex|porn|retar|homo|pedo|pido|dago|kkk|allah|islam|jew|zhid/;
const BAD_CYR = /ху[ийея]|хуе|пизд|пезд|бля|бляд|еба|ебл|ебн|ебу|муд[аоие]|мудл|гандон|гондон|пидо|педи|педо|сука|сук$|сра[тлк]|говн|жоп|жид|ниг[ае]|негр|хер|хрен|манд[аы]|дроч|залуп|сперм|гнид|чмо|урод|трах|наци|гитл|аллах|ислам|член|пенис|анал|анус|кака|ссат|ссал/;
export const isBad = form => {
  const l = form.toLowerCase(), c = toCyr(l);
  return BAD_LAT.test(l.replace(/'/g, '')) || BAD_CYR.test(c) || BAD_CYR.test(c.replace(/'/g, ''));
};
// Известные чужие имена и названия.
const FAMOUS = 'orc orkh nazgul sauron mordor gandalf azog gothmog balrog smaug uthar azeroth thrall gul gron ulthar leng lloig dhole groot thor loki odin hodor khal drogon khorne khorn gork mork zerg yoda darth goku zelda ganon link kratos doom diablo baal shrek hagrid dobby minas moria rohan gondor durin thanos hulk logan ghoul rune mana'.split(' ');
// pos ограничивает проверку реальными формами: приставки бывают только у глаголов, суффиксов нет у служебных слов.
export function rootProblems(r, pos) {
  const pre = !pos || pos === 'verb' ? PREFIXES : ['ug'], suf = ['conj', 'interj'].includes(pos) ? [] : SUFFIXES;
  const p = [];
  if (!VOWELLESS.includes(r) && !ONE.test(r) && !TWO.test(r)) p.push('строение');
  if (/k(t|th)/.test(r.replace(/kh/g, 'X'))) p.push('кт');
  if (/y(?![aeiou])/.test(r)) p.push('y без гласной');
  if (/ia/.test(r) || r === 'ya') p.push('йа');
  if (SUFFIXES.includes(r) || (PREFIXES.includes(r) && r !== 'ug')) p.push('аффикс');
  if (FAMOUS.includes(r)) p.push('известное имя');
  const bad = [r, ...pre.map(x => x + "'" + r), ...pre.map(x => x + "'ug'" + r), ...suf.map(x => r + "'" + x)].filter(isBad);
  if (bad.length) p.push('неприлично: ' + bad[0]);
  return p;
}
export const fnv = s => { let h = 0x811c9dc5; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d) >>> 0; h ^= h >>> 12; return h >>> 0; };
export const rng = seed => () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
