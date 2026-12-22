// Русский язык: разбор форм и обратная сборка. Данные: data/ru-morph.json, data/ru-guess.json
const CS = ['n', 'g', 'd', 'a', 'i', 'l'], GN = ['m', 'f', 'n'];
const norm = s => s.toLowerCase().replace(/ё/g, 'е');

export const PREP = {
  'в': { l: "'nagl", a: "'ai" }, 'во': { l: "'nagl", a: "'ai" }, 'на': { l: "'nagl", a: "'ai" }, 'из': { g: "'ulh" }, 'изо': { g: "'ulh" }, 'от': { g: "'ulh" }, 'ото': { g: "'ulh" }, 'с': { g: "'ulh", i: "'eth" }, 'со': { g: "'ulh", i: "'eth" },
  'без': { g: "'ugn" }, 'безо': { g: "'ugn" }, 'для': { g: "'ai" }, 'к': { d: "'ai" }, 'ко': { d: "'ai" }, 'у': { g: "'nagl" }, 'при': { l: "'nagl" },
  'под': { i: 'под', a: 'под' }, 'подо': { i: 'под', a: 'под' }, 'над': { i: 'над' }, 'за': { i: 'за', a: 'за' }, 'перед': { i: 'перед' }, 'передо': { i: 'перед' }, 'между': { i: 'между', g: 'между' }, 'около': { g: 'около' }, 'возле': { g: 'около' }, 'через': { a: 'через' }, 'сквозь': { a: 'через' }, 'после': { g: 'после' }, 'до': { g: 'до' }, 'о': { l: 'о' }, 'об': { l: 'о' }, 'обо': { l: 'о' }, 'про': { a: 'о' }, 'против': { g: 'против' }, 'среди': { g: 'среди' }, 'вокруг': { g: 'вокруг' }, 'вместо': { g: 'вместо' }, 'кроме': { g: 'кроме' }, 'ради': { g: 'ради' }, 'по': { d: 'по' }, 'внутри': { g: 'внутри' }, 'вне': { g: 'вне' }, 'снаружи': { g: 'вне' }, 'согласно': { d: 'согласно' }, 'благодаря': { d: 'благодаря' }, 'напротив': { g: 'напротив' }, 'из-за': { g: 'благодаря' }, 'из-под': { g: "'ulh" },
};
const PRON = [['я', 'я', '', '1s', 'я меня мне меня мной мне'], ['ты', 'ты', '', '2s', 'ты тебя тебе тебя тобой тебе'], ['он', 'он', '', '3s', 'он его ему его им нем', 'm'], ['она', 'он', '', '3s', 'она ее ей ее ей ней', 'f'], ['оно', 'он', '', '3s', 'оно его ему его им нем', 'n'], ['мы', 'я', 'p', '1p', 'мы нас нам нас нами нас'], ['вы', 'ты', 'p', '2p', 'вы вас вам вас вами вас'], ['они', 'он', 'p', '3p', 'они их им их ими них'], ['себя', 'себя', '', '', '- себя себе себя собой себе'], ['кто', 'кто', '', '3s', 'кто кого кому кого кем ком', 'm'], ['что', 'что', '', '3s', 'что чего чему что чем чем', 'n'], ['никто', 'никто', '', '3s', 'никто никого никому никого никем ком', 'm'], ['ничто', 'ничто', '', '3s', 'ничто ничего ничему ничего ничем чем', 'n'], ['кто-то', 'кто-то', '', '3s', 'кто-то кого-то кому-то кого-то кем-то ком-то', 'm'], ['что-то', 'что-то', '', '3s', 'что-то чего-то чему-то что-то чем-то чем-то', 'n']];
const AFTERPREP = { 'него': 'его', 'нее': 'ее', 'них': 'их', 'нему': 'ему', 'ней': 'ей', 'ним': 'им', 'ними': 'ими', 'мною': 'мной', 'тобою': 'тобой' };
const ADJEND = { hard: 'ый ого ому ый ым ом|ая ой ой ую ой ой|ое ого ому ое ым ом|ые ых ым ые ыми ых' };
const PADJ = {
  // притяжательные и указательные: лемма → [основа, суффикс притяжания, формы м|ж|с|мн]
  'мой': ['я', "'ya", 'мой моего моему мой моим моем|моя моей моей мою моей моей|мое моего моему мое моим моем|мои моих моим мои моими моих'],
  'твой': ['ты', "'ya", 'твой твоего твоему твой твоим твоем|твоя твоей твоей твою твоей твоей|твое твоего твоему твое твоим твоем|твои твоих твоим твои твоими твоих'],
  'свой': ['себя', "'ya", 'свой своего своему свой своим своем|своя своей своей свою своей своей|свое своего своему свое своим своем|свои своих своим свои своими своих'],
  'наш': ['я', "'orya", 'наш нашего нашему наш нашим нашем|наша нашей нашей нашу нашей нашей|наше нашего нашему наше нашим нашем|наши наших нашим наши нашими наших'],
  'ваш': ['ты', "'orya", 'ваш вашего вашему ваш вашим вашем|ваша вашей вашей вашу вашей вашей|ваше вашего вашему ваше вашим вашем|ваши ваших вашим ваши вашими ваших'],
  'чей': ['кто', "'ya", 'чей чьего чьему чей чьим чьем|чья чьей чьей чью чьей чьей|чье чьего чьему чье чьим чьем|чьи чьих чьим чьи чьими чьих'],
  'этот': ['это', '', 'этот этого этому этот этим этом|эта этой этой эту этой этой|это этого этому это этим этом|эти этих этим эти этими этих'],
  'тот': ['то', '', 'тот того тому тот тем том|та той той ту той той|то того тому то тем том|те тех тем те теми тех'],
  'весь': ['весь', '', 'весь всего всему весь всем всем|вся всей всей всю всей всей|все всего всему все всем всем|все всех всем все всеми всех'],
  'сам': ['сам', '', 'сам самого самому сам самим самом|сама самой самой саму самой самой|само самого самому само самим самом|сами самих самим сами самими самих'],
};
const FULLADJ = { 'который': 'который', 'каждый': 'каждый', 'другой': 'другой', 'иной': 'другой', 'такой': 'такой', 'любой': 'любой', 'некоторый': 'некоторый', 'какой': 'что', 'самый': '#most' };
const adjForms = w => { const st = w.slice(0, -2); let e = ADJEND.hard; if (/[гкх]$/.test(st)) e = e.replace(/ы/g, 'и'); let f = e.split('|').map(x => x.split(' ').map(y => st + y)); f[0][0] = f[0][3] = w; return f; };
const NUM = { 'один': 'один одного одному один одним одном|одна одной одной одну одной одной|одно одного одному одно одним одном|одни одних одним одни одними одних', 'два': 'два двух двум два двумя двух|две двух двум две двумя двух', 'три': 'три трех трем три тремя трех', 'четыре': 'четыре четырех четырем четыре четырьмя четырех', 'сто': 'сто ста ста сто ста ста', 'сорок': 'сорок сорока сорока сорок сорока сорока', 'тысяча': 'тысяча тысячи тысяче тысячу тысячей тысяче|тысячи тысяч тысячам тысячи тысячами тысячах', 'миллион': 'миллион миллиона миллиону миллион миллионом миллионе|миллионы миллионов миллионам миллионы миллионами миллионах' };
const MODAL = { 'можно': ['мочь', 0], 'нельзя': ['мочь', 1], 'надо': ['долженствовать', 0], 'нужно': ['долженствовать', 0], 'должен': ['долженствовать', 0], 'должна': ['долженствовать', 0], 'должно': ['долженствовать', 0], 'должны': ['долженствовать', 0], 'невозможно': ['мочь', 1] };

export class Russian {
  constructor(dict, morph, guess) {
    this.dict = dict; this.m = morph; this.g = guess; this.index = new Map(); this.multi = new Map(); this.byLemma = new Map();
    for (const e of dict) this.addEntry(e);
    this.closed();
  }
  put(form, a) { if (!form) return; const k = norm(form); const l = this.index.get(k); if (l) l.push(a); else this.index.set(k, [a]); }
  forms(key) { const x = this.m.lex[key] || this.analog(key); return x ? this.unpack(key.slice(2), x) : null; }
  /** Незнакомое слово склоняется как самое похожее по окончанию известное. */
  analog(key) {
    this.an ??= new Map(); if (this.an.has(key)) return this.an.get(key); const w = key.slice(2), p = key[0]; let best = null, n = 1; if (this.autoKeys?.has(w)) for (const k in this.m.lex) { if (k[0] !== p) continue; const v = k.slice(2); let c = 0; while (c < w.length && c < v.length && w[w.length - 1 - c] === v[v.length - 1 - c]) c++; const tail = v.length - this.m.lex[k][1]; if (c > n && c >= tail) { n = c; best = this.m.lex[k]; best = [best[0], w.length - tail, ...best.slice(2)]; } } this.an.set(key, best); return best;
  }
  unpack(word, x) { const st = word.slice(0, x[1]); return { kind: x[0], f: this.m.paradigms[x[2]].map(s => (s === null ? '' : st + s)), x }; }
  addEntry(e) {
    e.ru.forEach((r, rank) => {
      const lk = r + '|' + e.pos; if (!this.byLemma.has(r)) this.byLemma.set(r, e); if (!this.byLemma.has(lk)) this.byLemma.set(lk, e);
      const key = e.pos[0] + ':' + r, mw = this.m.multi[key];
      if (mw || r.includes(' ')) { this.addMulti(e, r, mw); return; }
      const u = this.forms(key);
      if (!u) { if (!['pron'].includes(e.pos)) this.put(r, { e, pos: e.pos, lemma: r }); return; }
      this.addForms(e, r, rank, u);
    });
  }
  addForms(e, r, rank, u, extra = {}) {
    const { f, x } = u, base = { e, lemma: r, rank, ...extra };
    if (u.kind === 'n') f.forEach((w, i) => this.put(w, { ...base, pos: 'noun', c: CS[i % 6], num: i < 6 ? 's' : 'p', g: x[3][0], an: x[4] }));
    if (u.kind === 'a') {
      for (let g = 0; g < 4; g++) for (let c = 0; c < 6; c++) { const a = { ...base, pos: 'adj', c: CS[c], num: g === 3 ? 'p' : 's', g: g === 3 ? '' : GN[g] }; this.put(f[g * 6 + c], a); }
      this.put(f[1], { ...base, pos: 'adj', c: 'a', num: 's', g: 'm', anim: 1 }); this.put(f[19], { ...base, pos: 'adj', c: 'a', num: 'p', g: '', anim: 1 });
      for (let g = 0; g < 4; g++) this.put(f[24 + g], { ...base, pos: 'adj', short: 1, num: g === 3 ? 'p' : 's', g: GN[g] || '' });
      this.put(f[28], { ...base, pos: 'adj', comp: 1 }); if (f[28]) this.put(f[28].replace(/ее$/, 'ей'), { ...base, pos: 'adj', comp: 1 });
      this.put(f[29], { ...base, pos: 'adv' });
    }
    if (u.kind === 'v') {
      const pf = x[3], tr = x[4], v = { ...base, pos: 'verb', pf, tr };
      this.put(f[0], { ...v, t: 'inf' });
      ['1s', '2s', '3s', '1p', '2p', '3p'].forEach((p, i) => this.put(f[1 + i], { ...v, t: pf ? 'fut' : 'pres', p }));
      for (let g = 0; g < 4; g++) this.put(f[7 + g], { ...v, t: 'past', num: g === 3 ? 'p' : 's', g: GN[g] || '' });
      this.put(f[11], { ...v, t: 'imp' }); this.put(f[12], { ...v, t: 'imp' }); this.put(f[13], { ...v, pos: 'adv', part: 1 });
      const pt = (w, act) => { if (!w) return; const refl = w.endsWith('ся'), b = refl ? w.slice(0, -2) : w; const st = b.slice(0, -2); const soft = /[щш]$/.test(st); const e4 = soft ? 'ий его ему ий им ем|ая ей ей ую ей ей|ее его ему ее им ем|ие их им ие ими их' : ADJEND.hard; e4.split('|').forEach((row, g) => row.split(' ').forEach((en, c) => { this.put(st + en + (refl ? 'ся' : ''), { ...base, pos: 'adj', part: 1, act, c: CS[c], num: g === 3 ? 'p' : 's', g: GN[g] || '' }); })); };
      pt(f[14], 0); for (let g = 0; g < 4; g++) this.put(f[15 + g], { ...base, pos: 'adj', part: 1, short: 1, num: g === 3 ? 'p' : 's', g: GN[g] || '' });
      pt(f[19], 1); pt(f[20], 1); pt(f[21], 0);
    }
  }
  addMulti(e, r, mw) {
    const add = (toks, a) => { const k = norm(toks[0]); const l = this.multi.get(k) || []; l.push({ toks: toks.map(norm), a }); l.sort((p, q) => q.toks.length - p.toks.length); this.multi.set(k, l); };
    if (e.pos === 'postposition') { add(r.split(' '), { pos: 'prep', lemma: r, gov: r.endsWith(' с') ? { i: e.ru[0] } : { g: e.ru[0] } }); return; }
    if (!mw || mw[1] < 0 || !mw[2]) { add(r.split(' '), { e, pos: e.pos, lemma: r }); return; }
    const [toks, head, h, mods] = mw, u = this.unpack(toks[head], h), x = h;
    if (h[0] === 'n') u.f.forEach((w, i) => { if (!w) return; const g = i < 6 ? ({ m: 0, f: 1, n: 2 })[x[3][0]] ?? 0 : 3; const t = toks.slice(); t[head] = w; for (const [mi, mx] of mods) if (mx) t[mi] = this.unpack(toks[mi], mx).f[g * 6 + (i % 6 === 3 && x[4] && (g === 0 || g === 3) ? 1 : i % 6)]; add(t, { e, pos: 'noun', lemma: r, c: CS[i % 6], num: i < 6 ? 's' : 'p', g: x[3][0], an: x[4] }); });
    else { const tmp = new Map(), keep = this.index; this.index = tmp; this.addForms(e, r, 0, u); this.index = keep; for (const [w, as] of tmp) for (const a of as) { const t = toks.slice(); t[head] = w; add(t, a); } }
  }
  closed() {
    const L = r => this.byLemma.get(r);
    for (const [w, base, pl, p, fs, g] of PRON) fs.split(' ').forEach((f, i) => { if (f !== '-') this.put(f, { e: L(base), pos: 'pron', lemma: w, c: CS[i], num: pl || (p && p[1]) || 's', plural: pl === 'p', p, g: g || '', an: 1 }); });
    for (const [a, b] of Object.entries(AFTERPREP)) this.index.set(a, [...(this.index.get(a) || []), ...this.index.get(b).filter(x => x.pos === 'pron').map(x => ({ ...x, ap: 1 }))]);
    for (const [w, [base, suf, fs]] of Object.entries(PADJ)) fs.split('|').forEach((row, g) => row.split(' ').forEach((f, c) => { this.put(f, { e: L(base), pos: 'adj', det: 1, suf, lemma: w, c: CS[c], num: g === 3 ? 'p' : 's', g: GN[g] || '' }); if (c === 1 && (g === 0 || g === 3)) this.put(f, { e: L(base), pos: 'adj', det: 1, suf, lemma: w, c: 'a', num: g === 3 ? 'p' : 's', g: GN[g] || '' }); }));
    for (const [w, suf] of [['его', "'ya"], ['ее', "'ya"], ['их', "'orya"]]) this.put(w, { e: L('он'), pos: 'adj', det: 1, suf, lemma: w, any: 1 });
    this.put('это', { e: L('это'), pos: 'pron', lemma: 'это', c: 'n', num: 's', g: 'n', p: '3s' }); this.put('это', { e: L('это'), pos: 'pron', lemma: 'это', c: 'a', num: 's', g: 'n' });
    this.put('все', { e: L('весь'), pos: 'pron', lemma: 'все', c: 'n', num: 'p', p: '3p', g: '' }); this.put('всех', { e: L('весь'), pos: 'pron', lemma: 'все', c: 'a', num: 'p', g: '' }); this.put('всем', { e: L('весь'), pos: 'pron', lemma: 'все', c: 'd', num: 'p', g: '' });
    for (const [w, ref] of Object.entries(FULLADJ)) adjForms(w).forEach((row, g) => row.forEach((f, c) => { const a = { e: ref === '#most' ? null : L(ref), most: ref === '#most' ? 1 : 0, pos: ref === 'который' ? 'rel' : 'adj', det: 1, suf: '', lemma: w, c: CS[c], num: g === 3 ? 'p' : 's', g: GN[g] || '' }; this.put(f, a); if (c === 1 && (g === 0 || g === 3)) this.put(f, { ...a, c: 'a' }); }));
    for (const [w, fs] of Object.entries(NUM)) fs.split('|').forEach((row, g) => row.split(' ').forEach((f, c) => this.put(f, { e: L(w), pos: 'num', lemma: w, c: CS[c], g: w === 'один' ? GN[g] || '' : '' })));
    for (const w of this.dict.filter(e => e.pos === 'num')) for (const r of w.ru) { if (NUM[r]) continue; this.index.delete(norm(r)); for (const c of ['n', 'a']) this.put(r, { e: w, pos: 'num', lemma: r, c, g: '' }); if (r.endsWith('ь')) { for (const c of ['g', 'd', 'l']) this.put(r.slice(0, -1).replace(/восем$/, 'восьм') + 'и', { e: w, pos: 'num', lemma: r, c, g: '' }); this.put(r + 'ю', { e: w, pos: 'num', lemma: r, c: 'i', g: '' }); } }
    for (const r of ['много', 'мало', 'сколько', 'столько']) this.put(r, { e: L(r), pos: 'num', lemma: r, c: 'n', g: '', quant: 1 }), this.put(r, { e: L(r), pos: 'num', lemma: r, c: 'a', g: '', quant: 1 });
    for (const p of Object.keys(PREP)) { const l = this.index.get(p); if (l) this.index.set(p, l.filter(a => a.pos !== 'postposition')); }
    for (const [r, w] of Object.entries({ 'лес': 'лесу', 'сад': 'саду', 'ад': 'аду', 'рай': 'раю', 'снег': 'снегу', 'край': 'краю', 'берег': 'берегу', 'пол': 'полу', 'мост': 'мосту', 'шкаф': 'шкафу', 'глаз': 'глазу', 'угол': 'углу', 'нос': 'носу', 'рот': 'рту', 'год': 'году', 'лёд': 'льду', 'пруд': 'пруду', 'лоб': 'лбу', 'ряд': 'ряду', 'порт': 'порту', 'пар': 'пару', 'дым': 'дыму' })) { const e = L(r + '|noun'); if (e) this.put(w, { e, pos: 'noun', lemma: r, c: 'l', num: 's', g: 'm', an: 0 }); }
    for (const [w, r] of Object.entries({ 'старше': 'старый', 'младше': 'молодой', 'моложе': 'молодой', 'дальше': 'дальний', 'глубже': 'глубокий', 'ближе': 'ближний', 'богаче': 'богатый', 'меньше': 'маленький' })) if (!(this.index.get(w) || []).some(a => a.comp)) this.put(w, { e: L(r + '|adj') || L(r), pos: 'adj', comp: 1, lemma: r });
    this.index.set('достаточно', [{ e: L('достаточно'), pos: 'num', lemma: 'достаточно', c: 'n', g: '', quant: 1 }]); this.index.set('недостаточно', [{ e: L('достаточно'), pos: 'num', lemma: 'достаточно', c: 'n', g: '', quant: 1, un: 1 }]);
    [['уверен', 'm'], ['уверена', 'f'], ['уверено', 'n'], ['уверены', '']].forEach(([w, g]) => this.put(w, { e: L('уверенный'), pos: 'adj', lemma: 'уверенный', short: 1, num: g ? 's' : 'p', g }));
    for (const [w, l] of [['чаю', 'чай'], ['сахару', 'сахар'], ['супу', 'суп'], ['мёду', 'мёд'], ['сыру', 'сыр'], ['народу', 'народ']]) { const e = L(l + '|noun'); if (e) this.put(w, { e, pos: 'noun', lemma: l, c: 'g', num: 's', g: 'm', an: 0 }); } // «налей чаю»
    this.put('лет', { e: L('год'), pos: 'noun', lemma: 'год', c: 'g', num: 'p', g: 'm', an: 0 }); for (const c of ['g', 'd', 'l']) this.put('полуночи', { e: L('полночь'), pos: 'noun', lemma: 'полночь', c, num: 's', g: 'f', an: 0 });
    for (const [p, mm] of Object.entries(PREP)) this.put(p, { pos: 'prep', lemma: p, gov: mm });
    for (const [w, [v, neg]] of Object.entries(MODAL)) this.index.set(norm(w), [{ e: L(v), pos: 'verb', t: 'pres', modal: 1, neg, lemma: w, tr: 0 }]);
    const be = L('быть'); const B = (w, o) => this.put(w, { e: be, pos: 'verb', lemma: 'быть', be: 1, tr: 0, ...o });
    ['буду 1s', 'будешь 2s', 'будет 3s', 'будем 1p', 'будете 2p', 'будут 3p'].forEach(x => { const [w, p] = x.split(' '); this.index.delete(w); B(w, { t: 'fut', p }); });
    for (const [w, num, g] of [['был', 's', 'm'], ['была', 's', 'f'], ['было', 's', 'n'], ['были', 'p', '']]) { this.index.delete(w); B(w, { t: 'past', num, g }); }
    this.index.delete('быть'); B('быть', { t: 'inf' }); B('есть', { t: 'pres' });
    for (const w of ['не', 'ни']) this.index.set(w, [{ pos: 'neg', lemma: w, e: w === 'ни' ? L('ни') : null }]);
    for (const w of ['бы', 'б']) this.index.set(w, [{ pos: 'would', lemma: 'бы' }]);
    for (const w of ['пусть', 'пускай', 'давай', 'давайте']) this.index.set(w, [{ pos: 'let', lemma: w }]);
    for (const w of ['ли', 'же', 'ка', 'разве', 'неужели']) this.index.set(w, [{ pos: 'part', lemma: w, q: w !== 'же' && w !== 'ка' }]);
    for (const w of ['вечно', 'вовеки', 'извечно']) this.index.set(w, [{ e: L('вечный'), pos: 'adv', lemma: w, ever: 1 }]);
    this.index.set('как', [{ e: L('как'), pos: 'like', lemma: 'как' }]); this.index.set('чем', [...this.index.get('чем').filter(a => a.pos === 'pron'), { e: L('чем'), pos: 'like', lemma: 'чем' }]);
    this.put('больше', { e: L('более'), pos: 'num', lemma: 'больше', c: 'n', quant: 1 }); this.put('меньше', { e: L('менее'), pos: 'num', lemma: 'меньше', c: 'n', quant: 1 });
    for (const w of ['более', 'менее']) this.index.set(w, [{ e: L(w), pos: 'deg', lemma: w }]);
    for (const w of ['очень', 'слишком', 'почти', 'совсем']) this.index.set(w, [{ e: L(w), pos: 'deg', lemma: w }]);
    this.index.set('что', [...this.index.get('что').filter(a => a.pos === 'pron'), { e: L('который'), pos: 'conj', lemma: 'что' }]);
    this.index.set('нет', [{ e: L('нет'), pos: 'none', lemma: 'нет' }]);
    this.index.set('да', [{ e: L('да'), pos: 'interj', lemma: 'да' }]);
    this.index.set('пока', [{ e: this.byLemma.get('пока|conj'), pos: 'conj', lemma: 'пока' }]);
    for (const [w, r] of [['лучше', 'хороший'], ['хуже', 'плохой'], ['люди', ''], ['ль', '']]) if (r) this.put(w, { e: L(r), pos: 'adj', comp: 1, lemma: r });
    for (const [w, c] of [['люди', 'n'], ['людей', 'g'], ['людей', 'a'], ['людям', 'd'], ['людьми', 'i'], ['людях', 'l']]) { if (c === 'n' || c === 'g') this.index.delete(w); this.put(w, { e: L('человек'), pos: 'noun', lemma: 'человек', c, num: 'p', g: 'm', an: 1 }); }
    for (const [w, c] of [['детей', 'g'], ['детей', 'a'], ['дети', 'n'], ['детям', 'd'], ['детьми', 'i'], ['детях', 'l']]) { if (c === 'n' || c === 'g') this.index.delete(w); this.put(w, { e: L('ребёнок'), pos: 'noun', lemma: 'ребёнок', c, num: 'p', g: 'm', an: 1 }); }
  }
  analyse(w) { return this.index.get(norm(w)) || []; }
  /** Предположение для незнакомого слова: часть речи и начальная форма по окончанию. */
  guessWord(w) {
    const l = w.toLowerCase().replace(/ё/g, 'е');
    for (let L = Math.min(4, l.length - 1); L > 0; L--) {
      const t = this.g.table[l.slice(-L)] ?? this.g.table[w.toLowerCase().slice(-L)]; if (!t) continue;
      const seen = [];
      for (const i of t) {
        const [a, cut, add] = this.g.codes[i].split('|'); if (+cut >= l.length - 1) continue; const lemma = l.slice(0, l.length - +cut) + add;
        const o = { lemma, unknown: 1, prior: -0.5 * seen.length };
        if (a[0] === 'N') Object.assign(o, { pos: 'noun', c: a[1], num: a[2], g: a[3], an: a[4] === 'a' ? 1 : 0 });
        else if (a[0] === 'A') Object.assign(o, { pos: 'adj', c: a[1], num: a[2], g: a[3] === '-' ? '' : a[3] });
        else if (a[0] === 'S') Object.assign(o, { pos: 'adj', short: 1, num: a[1], g: '' });
        else if (a[0] === 'I') Object.assign(o, { pos: 'verb', t: 'inf', tr: 1 });
        else if (a[0] === 'D') Object.assign(o, { pos: 'adv' });
        else if (a[1] === 'p') Object.assign(o, { pos: 'verb', t: 'past', num: a[2], g: a[3] === '-' ? '' : a[3], tr: 1 });
        else if (a[1] === 'i') Object.assign(o, { pos: 'verb', t: 'imp', tr: 1 });
        else Object.assign(o, { pos: 'verb', t: a[1] === 'f' ? 'fut' : 'pres', p: a[3] + a[2], tr: 1 });
        seen.push(o);
        if (o.pos === 'noun' && !o.an && o.c === 'n') seen.push({ ...o, c: 'a', prior: o.prior - 0.1 });
      }
      const nn = (lemma, c, g, num = 's', prior = -0.3) => { if (!seen.some(o => o.pos === 'noun' && o.lemma === lemma && o.c === c && o.num === num)) seen.push({ lemma, unknown: 1, pos: 'noun', c, num, g, an: 0, prior }); };
      if (seen.length && seen[0].pos !== 'verb' && seen[0].pos !== 'adv') { const b = l.slice(0, -1); if (/[ая]$/.test(l)) nn(l, 'n', 'f'); else if (/[бвгджзклмнпрстфхцчшщй]$/.test(l)) nn(l, 'n', 'm'); if (/[уы]$/.test(l)) nn(b + 'а', l.endsWith('у') ? 'a' : 'g', 'f', 's', -0.5); }
      if (seen.length) return seen;
    }
    return [{ lemma: l, unknown: 1, pos: 'noun', c: 'n', num: 's', g: 'm', an: 0 }];
  }
  // ——— сборка русских форм ———
  noun(e, c, num) { const r = e.ru[0], mw = this.m.multi['n:' + r]; const ci = CS.indexOf(c); if (mw && mw[2] && mw[2][0] === 'n') { const [toks, h, x, mods] = mw, u = this.unpack(toks[h], x), t = toks.slice(); const g = num === 'p' ? 3 : ({ m: 0, f: 1, n: 2 })[x[3][0]] ?? 0; t[h] = u.f[(num === 'p' ? 6 : 0) + ci] || t[h]; for (const [mi, mx] of mods) if (mx) t[mi] = this.unpack(toks[mi], mx).f[g * 6 + (c === 'a' && x[4] && (g === 0 || g === 3) ? 1 : ci)]; return t.join(' '); } const u = this.forms('n:' + r); if (!u) return r; return u.f[(num === 'p' ? 6 : 0) + ci] || u.f[6 + ci] || u.f[ci] || r; }
  nounInfo(e) { const r = e.ru[0], x = this.m.lex['n:' + r] || (this.m.multi['n:' + r] || [])[2] || this.analog('n:' + r); if (!x || x[0] !== 'n') return { g: 'm', an: 0, pl: false }; return { g: x[3] === 'plur' ? '' : x[3][0], an: x[4], pl: x[3] === 'plur' || !this.m.paradigms[x[2]][0] && this.m.paradigms[x[2]][0] !== '' }; }
  adjRow(f, c, num, g, an) { const gi = num === 'p' ? 3 : ({ m: 0, f: 1, n: 2 })[g] ?? 0; const ci = c === 'a' && an && (gi === 0 || gi === 3) ? 1 : CS.indexOf(c); return [gi, ci]; }
  adj(e, c, num, g, an) { const u = this.forms('a:' + e.ru[0]); if (!u) return e.ru[0]; const [gi, ci] = this.adjRow(u.f, c, num, g, an); return u.f[gi * 6 + ci] || e.ru[0]; }
  adjComp(e) { const s = { 'хороший': 'лучше', 'плохой': 'хуже' }[e.ru[0]]; const u = this.forms('a:' + e.ru[0]); return s || (u && u.f[28]) || 'более ' + e.ru[0]; }
  adverb(e) { const u = this.forms('a:' + e.ru[0]); return (u && u.f[29]) || e.ru[0]; }
  participle(e, c, num, g, an) { // сваренный, спящий
    let best = null; for (const r of e.ru) { const u = this.forms('v:' + r); if (u && u.x[4] && u.f[14]) best = u.f[14]; } if (!best) for (const r of e.ru) { const u = this.forms('v:' + r); if (u && (u.f[19] || u.f[20])) { best = u.f[19] || u.f[20]; break; } }
    if (!best) return e.ru[0]; const refl = best.endsWith('ся'), b = refl ? best.slice(0, -2) : best, st = b.slice(0, -2), soft = /[щш]$/.test(st); const rows = (soft ? 'ий его ему ий им ем|ая ей ей ую ей ей|ее его ему ее им ем|ие их им ие ими их' : ADJEND.hard).split('|').map(r => r.split(' ')); const [gi, ci] = this.adjRow(null, c, num, g, an); return st + rows[gi][ci] + (refl ? 'ся' : ''); }
  det(lemma, c, num, g, an) { const rows = PADJ[lemma] ? PADJ[lemma][2].split('|').map(r => r.split(' ')) : adjForms(lemma); const [gi, ci] = this.adjRow(null, c, num, g, an); return (rows[gi] || rows[0])[ci].replace(/^все$/, num === 'p' ? 'все' : 'всё').replace(/^(мо|тво|сво)е(го|му)?$/, (s, a, b) => (b ? s : a + 'ё')).replace(/^(наш|ваш)е$/, '$1е'); }
  pron(lemma, c, prep) { const row = PRON.find(p => p[0] === lemma); if (!row) return lemma; let f = row[4].split(' ')[CS.indexOf(c)]; if (prep && /^(он|она|оно|они)$/.test(lemma) && !/^н/.test(f)) f = 'н' + f; return ({ 'ее': 'её', 'нее': 'неё', 'нем': 'нём' })[f] || f; }
  /** Глагол: вид выбирается под время. */
  verb(e, t, { p = '3s', num = 's', g = 'm', want = '' } = {}) {
    const L = e.ru.map(r => [r, this.verbForms(r)]).filter(x => x[1]); if (!L.length) return e.ru[0];
    const im = L.find(x => !x[1].x[3]), pf = L.find(x => x[1].x[3]);
    if (e.ru[0] === 'быть') { if (t === 'past') return num === 'p' ? 'были' : { m: 'был', f: 'была', n: 'было' }[g] || 'был'; if (t === 'fut') return { '1s': 'буду', '2s': 'будешь', '3s': 'будет', '1p': 'будем', '2p': 'будете', '3p': 'будут' }[p]; if (t === 'inf') return 'быть'; if (t === 'imp') return 'будь'; return 'есть'; }
    if (e.ru[0] === 'долженствовать') { const d = num === 'p' ? 'должны' : { m: 'должен', f: 'должна', n: 'должно' }[g] || 'должен'; return t === 'past' ? d + ' ' + (num === 'p' ? 'были' : { m: 'был', f: 'была', n: 'было' }[g]) : t === 'fut' ? d + ' ' + { '1s': 'буду', '2s': 'будешь', '3s': 'будет', '1p': 'будем', '2p': 'будете', '3p': 'будут' }[p] : d; }
    const pi = ['1s', '2s', '3s', '1p', '2p', '3p'].indexOf(p), gi = num === 'p' ? 3 : ({ m: 0, f: 1, n: 2 })[g] ?? 0;
    if (t === 'pres') { const v = im || pf; return v[1].f[1 + pi] || v[1].f[3] || v[0]; }
    if (t === 'fut') { if (pf && want !== 'im') return pf[1].f[1 + pi] || pf[1].f[3] || pf[0]; return { '1s': 'буду', '2s': 'будешь', '3s': 'будет', '1p': 'будем', '2p': 'будете', '3p': 'будут' }[p] + ' ' + im[0]; }
    const v = (want === 'pf' ? pf || im : im || pf);
    if (t === 'past') return v[1].f[7 + gi] || v[0]; if (t === 'imp') return v[1].f[num === 'p' ? 12 : 11] || v[0]; return v[0];
  }
  verbForms(r) { const mw = this.m.multi['v:' + r]; if (mw && mw[2] && mw[2][0] === 'v') { const u = this.unpack(mw[0][mw[1]], mw[2]); return { x: u.x, f: u.f.map(w => (w ? mw[0].map((t, i) => (i === mw[1] ? w : t)).join(' ') : '')) }; } return this.forms('v:' + r); }
  isTrans(e) { return e.ru.some(r => { const u = this.verbForms(r); return u && u.x[4]; }); }
}
