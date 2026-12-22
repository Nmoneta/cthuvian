// Перевод русский/английский ↔ ктувийский. Правила: docs/2-grammar.md
import { toCyr, toLat, fnv } from './phono.mjs';
import { coin } from './coin.mjs';
import { Russian } from './ru.mjs';
import * as EN from './en.mjs';

const TENSE = { past: 'ah', fut: 'oth', ever: 'ph', imp: 'n', opt: 'y', cond: 'sh' };
const TNAME = Object.fromEntries(Object.entries(TENSE).map(([a, b]) => [b, a]));
const CASESUF = ['og', 'ya', 'ai', 'nagl', 'ulh', 'eth', 'ugn'];
const DER = ['nafh', 'nog', 'lui'];
export const AFFIX = {
  "ah'": ['прошлое', 'past'], "oth'": ['будущее', 'future'], "ph'": ['вечно', 'eternally'], "n'": ['приказ', 'command'], "y'": ['пусть', 'let'], "sh'": ['бы', 'would'], "ug'": ['не', 'not'],
  "'or": ['мн. число', 'plural'], "'og": ['кого/что', 'object'], "'ya": ['чей', 'of'], "'ai": ['кому/куда', 'to'], "'nagl": ['где', 'in/at'], "'ulh": ['откуда', 'from'], "'eth": ['с кем/чем', 'with'], "'ugn": ['без', 'without'], "'nafh": ['признак', 'quality'], "'nog": ['кто делает', 'doer'], "'lui": ['понятие', 'notion'],
};
const NAMES = { cthulhu: ['Ктулху', 'Cthulhu'], "r'lyeh": ["Р'льех", "R'lyeh"], 'yog-sothoth': ['Йог-Сотот', 'Yog-Sothoth'], dagon: ['Дагон', 'Dagon'] };
const TOKEN = /\$?\{[^{}]*\}%?|%[-+0-9.]*[a-zA-Z%]|<[^<>]*>|https?:\/\/\S+|[+-]?\d[\d.,]*\d*(?:[a-zA-Zа-яА-Я]{1,3}\b)?%?|[A-Za-zА-Яа-яЁёÄä]+(?:['’-][A-Za-zА-Яа-яЁёÄä]+)*|\s+|./gsu;
const isWord = t => /^[A-Za-zА-Яа-яЁёÄä]/.test(t);
const isRaw = t => /^(\$?\{|%|<.*>$|https?:|[+-]?\d)/s.test(t);
const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : s);
const NAMELIST = /^(агат[аыуе]|ан[ня]\S?|алекс\S*|алис\S*|андре\S*|антон\S*|борис\S*|вадим\S*|вас[яи]\S*|викто\S*|влад\S*|гал[яи]\S*|григор\S*|дар[ьи]\S*|дим[аеуы]|дмитри\S*|евген\S*|екатерин\S*|елен\S*|иван\S*|игор\S*|ирин\S*|кат[яеию]|костя|лен[аеуы]|маргарит\S*|мар[ияю]\S*|маш[аеуи]|миха\S*|морган\S*|наст\S*|никол\S*|олег\S*|ольг\S*|павел|петр\S*|петя|роман\S*|саш[аеуи]|светлан\S*|серге\S*|соф[ьи]\S*|татьян\S*|юл[ия]\S*|agatha|alice|anna|anne|arthur|ben|bob|charlie|daniel|david|edward|elizabeth|emma|eve|george|henry|jack|james|jane|john|kate|lucy|mary|maria|merlin|michael|morgana|nick|oliver|paul|peter|robert|salem|sam|sarah|sophia|thomas|tom|victor|william)$/i;
const NOMINAL = new Set(['noun', 'adj', 'pron', 'num', 'rel']);

export class Translator {
  constructor({ dict, morph, guess, auto = [] }) {
    this.dict = dict; this.byWord = new Map(); this.taken = new Set(dict.map(e => e.word)); this.autoMap = new Map();
    const reg = e => { const l = this.byWord.get(e.word); if (l) l.push(e); else this.byWord.set(e.word, [e]); };
    this.reg = reg; dict.forEach(reg);
    this.ru = new Russian(dict, morph, guess); this.L = r => this.ru.byLemma.get(r);
    this.en = new EN.English(dict, this.L);
    for (const a of auto) this.addAuto(a);
  }
  addAuto(a) { if (this.autoMap.has(a.key)) return; this.autoMap.set(a.key, a); this.ru.an?.clear(); this.taken.add(a.word); this.reg(a); if (!a.name) (this.ru.autoKeys ??= new Set()).add(a.ru[0]); }
  /** Убирает временные слова, например от недописанного текста. */
  forget(list) { for (const a of list) { if (!this.autoMap.delete(a.key)) continue; const l = (this.byWord.get(a.word) || []).filter(e => e !== a); if (l.length) this.byWord.set(a.word, l); else { this.byWord.delete(a.word); this.taken.delete(a.word); } } }
  get auto() { return [...this.autoMap.values()]; }
  /** Новое слово для незнакомого: одинаковый вход всегда даёт одинаковый результат. */
  invent(lemma, pos, lang) {
    const key = lang + ':' + lemma; if (this.autoMap.has(key)) return this.autoMap.get(key);
    const e = { word: coin('auto|' + key, { syl: 2, taken: this.taken }), pos, ru: [lemma], en: [lemma], topic: 'auto', origin: 'auto', key };
    this.addAuto(e); return e;
  }
  nameForms(t) {
    const l = t.toLowerCase(), o = (lemma, c, g, prior = 0) => ({ pos: 'noun', lemma, c, num: 's', g, an: 1, prior }), b = l.slice(0, -1), res = [o(l, 'n', /[ая]$/.test(l) ? 'f' : 'm', 0.4)];
    if (/у$/.test(l)) res.push(o(b + 'а', 'a', 'f', 0.2), o(b, 'd', 'm')); if (/ю$/.test(l)) res.push(o(b + 'я', 'a', 'f', 0.2)); if (/[ыи]$/.test(l)) res.push(o(b + 'а', 'g', 'f', 0.2)); if (/е$/.test(l)) res.push(o(b + 'а', 'd', 'f', 0.2), o(b + 'а', 'l', 'f'), o(b, 'l', 'm')); if (/[оеё]й$/.test(l)) res.push(o(l.slice(0, -2) + 'а', 'i', 'f', 0.3)); if (/[^аеиоуыэюя]а$/.test(l)) res.push(o(b, 'g', 'm'), o(b, 'a', 'm')); if (/ом$/.test(l)) res.push(o(l.slice(0, -2), 'i', 'm', 0.2)); return res;
  }
  nameWord(src, lang) {
    let s = src.toLowerCase().replace(/ё/g, 'йо');
    if (lang === 'ru') s = s.replace(/[а-я]/g, c => ({ а: 'a', б: 'b', в: 'w', г: 'g', д: 'd', е: 'e', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'fh', х: 'kh', ц: 'ts', ч: 'tsh', ш: 'sh', щ: 'sh', ъ: '', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya' })[c]);
    else s = s.replace(/sch|tch|ch/g, 'tsh').replace(/ck|q/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/j/g, 'zh').replace(/v/g, 'w').replace(/x/g, 'kh').replace(/ph|f/g, 'fh').replace(/y(?![aeiou])/g, 'i');
    s = s.replace(/k(?=t)/g, 'kh').replace(/(.)\1/g, '$1').replace(/fhh/g, 'fh');
    const lat = lang === 'ru' ? src.toLowerCase().replace(/[а-яё]/g, c => ({ а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'kh', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya' })[c]) : src;
    const e = { word: s, pos: 'noun', ru: [cap(src)], en: [cap(lat)], topic: 'name', origin: 'name', name: 1, key: 'name:' + s };
    if (!this.autoMap.has(e.key) && !this.byWord.has(s)) this.addAuto(e); return this.autoMap.get(e.key) || e;
  }

  // ————————————————— в ктувийский —————————————————
  toCth(text, lang = 'ru') {
    const before = this.autoMap.size, tk = text.match(TOKEN) || [], out = [], words = [];
    let buf = [], start = true;
    const caps = /[A-ZА-Я]{2}/.test(text) && text === text.toUpperCase();
    // собираем предложения целиком, чтобы знать про вопрос
    const sents = []; let cur = [];
    tk.forEach((t, i) => { cur.push(t); if (/^[.!?…\n]$/.test(t) || /^\s*\n/.test(t)) { if (!/^[.!?…]$/.test(tk[i + 1] || '')) { sents.push(cur); cur = []; } } }); if (cur.length) sents.push(cur);
    for (const s of sents) {
      const q = s.includes('?'); let firstClause = true;
      const flush = () => {
        const lead = []; while (buf.length && /^\s+$/.test(buf[0])) lead.push(buf.shift()); const tail = []; while (buf.length && /^\s+$/.test(buf.at(-1))) tail.unshift(buf.pop());
        out.push(...lead); if (buf.length) { const toks = buf.filter(t => !/^\s+$/.test(t)); const capital = toks.find(isWord); const parts = this.clauses(toks, lang); const res = []; parts.forEach((p, i) => { const ws = this.clause(p.toks, lang, { q: q && firstClause && i === 0, sole: s.filter(isWord).length === 1, first: start, caps, conj: p.conj }); res.push((p.comma ? ', ' : i ? ' ' : '') + ws.map(w => w.w).join(' ')); words.push(...ws); }); let r = res.join('').replace(/ ,/g, ','); if (capital && /^[A-ZА-ЯЁ]/.test(capital)) r = r.replace(/^([^A-Za-z{<%$\d]*)([a-z])/, (_, a, b) => a + b.toUpperCase()); out.push(caps ? r.toUpperCase() : r); firstClause = false; start = false; }
        out.push(...tail); buf = [];
      };
      for (let i = 0; i < s.length; i++) { const t = s[i]; if (isWord(t) || isRaw(t) || /^\s+$/.test(t) && !t.includes('\n')) buf.push(t); else if (/^[—–-]$/.test(t) && /^\s/.test(s[i - 1] || '') && buf.some(isWord)) buf.push('—'); else { flush(); out.push(t); } }
      flush(); start = true;
    }
    const latin = out.join('');
    return { latin, cyr: toCyr(latin), words: words.filter(w => w.w), fresh: this.auto.slice(before) };
  }
  look(t, lang) { return lang === 'ru' ? this.ru.analyse(t) : this.en.analyse(t); }
  /** Делит отрезок без знаков препинания на простые предложения по союзам. */
  clauses(toks, lang) {
    if (lang === 'en') toks = toks.flatMap((t, i) => EN.expand(t)?.map((x, j) => (j === 0 && /^[A-Z]/.test(t) ? cap(x) : x)) ?? [t]);
    const fin = t => isWord(t) && this.look(t, lang).some(a => a.pos === 'verb' && (lang === 'ru' ? a.t !== 'inf' : a.t !== 'ing' && a.t !== 'pp') || a.pos === 'aux' || a.pos === 'none') && !(lang === 'en' && this.look(t, lang).some(a => a.pos === 'noun' || a.pos === 'adj') && !this.look(t, lang).some(a => a.be));
    const co = lang === 'ru' ? /^(и|а|но|или|либо)$/i : /^(and|but|or)$/i;
    const sub = lang === 'ru' ? /^(если|когда|чтобы|хотя|пока|который|которая|которое|которые|которого|которую|которым|поэтому)$/i : /^(if|when|because|although|while|who|which|so)$/i;
    const parts = []; let cur = [];
    const vb = t => { const l = this.look(t || '', lang); return l.some(a => a.pos === 'verb' && ['past', 's', 'base'].includes(a.t)) && !l.some(a => a.pos === 'noun' || a.pos === 'adj'); };
    for (let i = 0; i < toks.length; i++) {
      if (lang === 'en' && cur.rel && cur.some(vb) && (vb(toks[i]) && !/^(to|not|and|or)$/i.test(toks[i - 1]) && !this.look(toks[i - 1], lang).some(a => a.pos === 'aux' || a.pos === 'verb') || this.look(toks[i], lang)[0]?.pos === 'adv' && vb(toks[i + 1]))) { parts.push({ toks: cur }); cur = []; cur.after = 1; }
      const rest = toks.slice(i + 1);
      const v2 = lang === 'en' && rest.length && isWord(rest[0]) && this.look(rest[0], lang).some(a => a.pos === 'verb') && cur.some(t => this.look(t, lang).some(a => a.pos === 'verb')) && !this.look(rest[0], lang).every(a => a.pos !== 'verb');
      if (cur.length && co.test(toks[i]) && ((cur.some(fin) && rest.some(fin)) || (v2 && cur.length > 1))) { parts.push({ toks: cur }); cur = [toks[i]]; }
      else if (lang === 'en' && toks[i] === 'to' && cur.length && this.look(rest[0] || '', lang).some(a => a.pos === 'verb') && (() => { const vs = cur.flatMap(t => this.look(t, lang).filter(a => a.pos === 'verb')); return vs.length && !vs.some(a => a.be || a.have || /^(want|begin|start|try|learn|need|forget|remember|promise|decide|love|like|hate|fear|wish|agree|refuse|help|continue|dream|hope|teach|ask|order|force|allow|forbid)$/.test(a.e?.en[0])); })()) { parts.push({ toks: cur }); cur = ['so', 'that']; cur.goal = 1; }
      else if (cur.length && sub.test(toks[i]) && (rest.some(fin) || lang === 'en')) { parts.push({ toks: cur }); cur = [toks[i]]; if (/^(who|which|котор)/i.test(toks[i])) cur.rel = 1; }
      else cur.push(toks[i]);
    }
    if (cur.length) parts.push({ toks: cur });
    return parts.map((p, i) => ({ ...p, comma: i > 0 && (sub.test(p.toks[0]) || p.toks.goal || p.toks.after) }));
  }
  multi(toks, i, index) {
    const l = index.get(toks[i]?.toLowerCase().replace(/ё/g, 'е')); if (!l) return null; const hits = [];
    for (const m of l) if (m.toks.every((t, j) => (toks[i + j] || '').toLowerCase().replace(/ё/g, 'е') === t)) { if (hits.length && m.toks.length < hits[0].toks.length) break; hits.push(m); }
    return hits.length ? { n: hits[0].toks.length, an: hits.map(h => h.a) } : null;
  }
  clause(toks, lang, o) {
    const items = [];
    for (let i = 0; i < toks.length;) {
      const t = toks[i];
      if (lang === 'ru' && !i && /^что$/i.test(t) && !o.first && toks.length > 1) { items.push({ t, an: this.look(t, lang).filter(a => a.pos === 'conj') }); i++; continue; }
      if (lang === 'ru' && !i && /^слава$/i.test(t) && toks[1]) { items.push({ t, an: this.unknown('йа', lang, o) }); i++; continue; }
      if (lang === 'en' && !i && /^who$/i.test(t) && !o.q && toks.length > 1) { items.push({ t, an: this.look(t, lang).filter(a => a.rel) }); i++; continue; }
      if (lang === 'en' && /^not$/i.test(t) && /^enough$/i.test(toks[i + 1] || '') || lang === 'en' && /^enough$/i.test(t) && toks[i + 1]) { const n = /^not$/i.test(t); items.push({ t, an: [{ pos: 'det', suf: '', e: this.L('достаточно'), un: n ? 1 : 0, lemma: 'enough' }] }); i += n ? 2 : 1; continue; }
      if (t === '—') { items.push({ t, an: [{ pos: 'dash' }] }); i++; continue; }
      if (isRaw(t)) { const n = /^([+-]?\d|\$?\{)/.test(t) && !t.endsWith('%'); items.push({ t, an: [n ? { pos: 'num', raw: t, c: 'n', one: /(^|[^1])1$/.test(t), few: /(^|[^1])[234]$/.test(t), lemma: t } : { pos: 'raw', raw: t }] }); i++; continue; }
      const mw = this.multi(toks, i, lang === 'ru' ? this.ru.multi : this.en.multi);
      if (mw) { items.push({ t: toks.slice(i, i + mw.n).join(' '), an: mw.an }); i += mw.n; continue; }
      const nm = Object.entries(NAMES).find(([k, v]) => v.some(x => x.toLowerCase() === t.toLowerCase().replace(/’/g, "'")) || (lang === 'ru' && k === "r'lyeh" && /^р['’]?льех[аеу]?(ом)?$/i.test(t)));
      if (nm) { const c = /а$/i.test(t) ? 'g' : /е$/i.test(t) ? 'l' : 'n'; items.push({ t, an: [{ pos: 'noun', name: 1, e: { word: nm[0], name: 1, ru: [nm[1][0]], en: [nm[1][1]] }, c, num: 's', g: 'm', an: 1, lemma: t }] }); i++; continue; }
      let an = this.look(t, lang);
      if (lang === 'en' && /'s?$/.test(t) && !an.length) { const b = t.replace(/['’]s?$/, ''), a = this.look(b, lang).filter(x => x.pos === 'noun' || x.pos === 'pron'); an = (a.length ? a : [this.unknown(b, lang, o, items.length === 0)[0]]).map(x => ({ ...x, posses: 1 })); }
      if (!an.length) an = this.unknown(t, lang, o, items.length === 0, toks);
      items.push({ t, an }); i++;
    }
    const st = lang === 'ru' ? this.parseRu(items, o) : this.parseEn(items, o);
    return this.emit(st);
  }
  unknown(t, lang, o, first, toks = []) {
    if (lang === 'ru') { const neg = /^(не|без|бес)(?=.{4})/i.exec(t); if (neg) { const b = t.slice(neg[0].length), x = this.look(b, lang).filter(a => a.pos === 'adj' || a.pos === 'adv'); if (x.length) return x.map(a => ({ ...a, un: 1 })); } }
    if (/^(iä|йа)$/i.test(t)) return [{ pos: 'interj', e: { word: 'iä', ru: ['славься'], en: ['hail'] } }];
    if (lang === 'ru' && t.includes('-')) { const [a, b] = t.split(/-(?=[^-]*$)/); if (/^(то|ка|таки)$/i.test(b)) { const x = this.look(a, lang); if (x.length) return x; } const y = this.look(b, lang); if (y.length && a.length > 2) return y; }
    const other = /^[A-Za-z]/.test(t) !== (lang === 'en');
    const isName = /^[A-ZА-ЯЁ]/.test(t) && !o.caps && !(first && !NAMELIST.test(t)) || other;
    const g = lang === 'ru' && !other ? this.ru.guessWord(t) : lang === 'en' && !other ? this.en.guessWord(t) : [{ pos: 'noun', lemma: t, c: 'n', num: 's', g: 'm', unknown: 1 }];
    if (isName) { return (lang === 'ru' && !other ? this.nameForms(t) : [{ pos: 'noun', lemma: t.toLowerCase(), c: 'n', num: 's', g: '', any: 1, an: 1 }]).map(x => ({ ...x, num: 's', name: 1, unknown: 0, mk: () => this.nameWord(x.num === 'p' ? t : x.lemma, other ? (lang === 'ru' ? 'en' : 'ru') : lang) })); }
    if (lang === 'ru') { const neg = /^(не|без|бес)(?=.{4})/i.exec(t); if (neg) { const b = t.slice(neg[0].length), x = this.look(b, lang).filter(a => a.pos === 'adj' || a.pos === 'adv'); if (x.length) return x.map(a => ({ ...a, un: 1 })); } }
    else { const b = t.toLowerCase().replace(/^(un|in|im)(?=.{4})/, ''), x = b !== t.toLowerCase() ? this.look(b, lang).filter(a => a.pos === 'adj') : []; if (x.length) return x.map(a => ({ ...a, un: 1 })); }
    return g.map(x => ({ ...x, mk: () => this.invent(x.lemma, x.pos, lang) }));
  }
  word(a) { const e = a.e || (a.mk && a.mk()); if (!e) return null; let w = e.word; if (a.part && a.pos === 'adj') w += "'nafh"; else if (a.pos === 'adv' && a.part) w += "'nafh"; if (a.un) w = "ug'" + w; return { w: e.name ? cap(w).replace(/-(.)/g, (_, c) => '-' + c.toUpperCase()) : w, e, src: a.lemma }; }

  // ——— разбор русского ———
  viterbi(items, unary, trans) {
    let prev = items[0].an.map(a => ({ s: unary(a, items, 0), path: [a] }));
    // Для каждого варианта слова храним несколько лучших начал: сказуемое в конце может поменять выбор подлежащего.
    for (let i = 1; i < items.length; i++) prev = items[i].an.flatMap(b => prev.map(p => ({ s: p.s + trans(p.path.at(-1), b, p.path, i, items), path: p.path })).sort((p, q) => q.s - p.s).slice(0, 4).map(p => ({ s: p.s + unary(b, items, i), path: [...p.path, b] })));
    return prev.reduce((a, b) => (b.s > a.s ? b : a)).path;
  }
  parseRu(items, o) {
    const hasFin = items.some(x => x.an.some(a => a.pos === 'verb' && a.t !== 'inf'));
    const price = items.some(x => x.an.some(a => /^(сколько|столько|дорогой|дешёвый)$/.test(a.lemma))) || items.some((x, i) => x.an.some(a => /^(монета|рубль)$/.test(a.lemma)) && i && items[i - 1].an.some(a => a.pos === 'num' || a.pos === 'raw')); // «стоит» про цену, а не «стоит в углу»
    const unary = (a, it, i) => (a.prior || 0) + (a.lemma === 'стоить' ? (price ? 1.2 : -1.5) : 0) + (a.pos === 'noun' && a.g === 'p' && a.num === 'p' ? 0.1 : 0) + (i === 0 && a.t === 'past' && a.num === 's' && !a.be ? -0.2 : 0) - 0.15 * (a.rank || 0) + (a.c === 'a' ? -0.1 : a.c === 'g' ? -0.15 : a.c && a.c !== 'n' ? -0.25 : 0) + (a.t === 'imp' ? -0.6 : 0) + (a.short ? -0.3 : 0) + (a.part ? -0.2 : 0) + (a.pos === 'pron' || a.pos === 'num' ? 0.3 : 0) + (a.e?.core ? 0.2 : 0) + (a.ap ? -0.5 : 0) + (a.quant ? 0.4 : 0);
    const agree = (a, b) => a.any || (a.c === b.c && a.num === b.num && (!a.g || !b.g || a.g === b.g || a.num === 'p') && !(a.c === 'a' && a.anim && !b.an) && !(a.c === 'a' && !a.anim && !a.det && b.an && (a.g === 'm' || a.num === 'p')));
    const trans = (a, b, path) => {
      const nb = NOMINAL.has(b.pos) && !b.short && !b.comp;
      if (a.pos === 'prep') return nb ? (b.any || b.raw ? 2 : a.gov[b.c] ? 4 + (b.ap ? 1 : 0) + (b.c === 'l' ? 0.3 : 0) : b.det && b.any ? 1 : -4) : b.pos === 'raw' ? 0 : b.pos === 'deg' ? 0 : -4; /* предлог требует имени */
      let s = 0;
      if (b.c === 'l' && nb && !(['adj', 'num', 'rel'].includes(a.pos) && a.c === 'l') && !(a.pos === 'conj' || a.any)) s -= 4;
      if (b.ap) s -= 2;
      if (a.pos === 'adj' && !a.short && !a.comp) { if (b.pos === 'noun') s += agree(a, b) ? 3 : -1.5; else if (b.pos === 'adj' && !b.short) s += b.any ? 1 : agree(a, b) ? 1 : -1; else if (b.pos === 'num') s += 0.3; }
      if (a.pos === 'num' && nb) { if (a.lemma === 'один' || a.one) s += b.c === a.c || a.raw ? 1.5 : -1; else if (a.c === 'n' || a.c === 'a') s += b.c === 'g' ? (a.few || /^(два|три|четыре)$/.test(a.lemma) ? (b.num === 's' ? 3 : 2) : b.num === 'p' ? 3 : 2) : -1; else s += b.c === a.c ? 3 : -1; }
      if (a.comp && nb) s += b.c === 'g' ? 2 : -0.5; if (a.pos === 'noun' && b.name) s += b.c === a.c ? 1.6 : b.c === 'g' ? 0.9 : 0; else if (a.pos === 'noun' && nb) s += b.c === 'g' ? 1.2 : b.c === 'n' ? -0.5 : 0;
      if (a.pos === 'verb' && nb) { if (a.be) s += b.c === 'i' ? 1.5 : b.c === 'n' ? 0.8 : 0; else if (a.tr) s += b.c === 'a' ? 0.9 : b.c === 'g' ? (path.some(x => x.pos === 'neg') ? 1.1 : -0.3) : b.c === 'n' ? -0.1 : 0; else s += b.c === 'a' ? -0.8 : b.c === 'n' ? 0.4 : 0; }
      if (b.pos === 'verb' && b.t !== 'inf' && b.t !== 'imp' && !b.modal) { const subj = [...path].reverse().find((x, k, arr) => (x.pos === 'noun' || x.pos === 'pron' || x.pos === 'rel') && x.c === 'n'); if (subj) { const p3 = subj.p || (subj.num === 'p' ? '3p' : '3s'); const ok = b.p ? b.p === p3 || (b.be && !b.p) : b.num ? b.num === subj.num && (b.num === 'p' || !subj.g || !b.g || b.g === subj.g || /^[12]s/.test(p3)) || (p3 === '2p' && b.num === 'p') : true; s += ok ? 1.5 : -1.5; } else if (b.t === 'pres' && !b.be) s -= 0.1; }
      if (a.pos === 'verb' && (b.pos === 'noun' || b.pos === 'pron') && b.c === 'n' && a.t !== 'inf' && !a.modal) { const p3 = b.p || (b.num === 'p' ? '3p' : '3s'); const ok = a.p ? a.p === p3 : a.num ? a.num === b.num && (a.num === 'p' || !b.g || !a.g || a.g === b.g) : a.be; s += ok ? 0.5 : -1.2; }
      if (b.c === 'n' && (b.pos === 'noun' || b.pos === 'pron') && a.pos !== 'conj' && a.pos !== 'noun' && a.pos !== 'like' && path.some(x => x.c === 'n' && (x.pos === 'noun' || x.pos === 'pron')) && path.some(x => x.pos === 'verb' && !x.be)) s -= 1.2;
      if (b.pos === 'verb' && b.t === 'inf') s += a.pos === 'verb' ? 1.2 : 0; if (b.be && !b.t.startsWith('p') && a.pos === 'verb') s -= 1;
      if (b.lemma === 'есть' && a.pos !== 'verb') s -= 0.8;
      if (b.t === 'imp' && (a.pos === 'noun' || a.pos === 'pron')) s -= 1;
      if (a.pos === 'neg') s += b.pos === 'verb' ? 1 : 0;
      return s;
    };
    const A = this.viterbi(items, unary, trans);
    const st = { lead: [], conj: null, q: o.q, adv: [], obl: [], dat: [], verbs: [], nps: [], pred: [], raw: [] };
    let neg = false, deg = [], i = 0, wh = false;
    const both = k => { const l = items[k].an, a = A[k]; return (a.c === 'n' || a.c === 'a') && l.some(x => x.c === 'n' && x.pos === a.pos && x.num === a.num && x.lemma === a.lemma) && l.some(x => x.c === 'a' && x.pos === a.pos && x.num === a.num && x.lemma === a.lemma); };
    const parseNP = (k, inGen) => {
      const np = { mods: [], poss: [], head: null, plural: false }, k0 = k; let count = null, c = null, na = false, most = 0, d = [];
      for (; k < A.length; k++) {
        const a = A[k];
        if (a.pos === 'deg') { d.push(this.word(a)); continue; }
        if (a.pos === 'adj' && !a.short) {
          if (a.comp && c) break;
          if (c && !a.any && a.c !== c && !count) break; if (!a.any && !count) c = c || a.c; na ||= both(k); np.g = a.g; np.num = a.num;
          if (a.det && a.suf) np.poss.push({ w: a.e.word + a.suf, e: a.e, src: a.lemma }); else if (a.most) most = 1; else { if (most) np.mods.push(this.word({ e: this.L('весь') }), this.word({ e: this.L('более') })), most = 0; if (a.comp) np.mods.push(this.word({ e: this.L('более') })); np.mods.push(...d, this.word(a)); d = []; }
          np.adjOnly = true; continue;
        }
        if (a.pos === 'num') { if (c && a.c !== c && c !== 'n' && c !== 'a' && !a.raw) break; count = a; if (a.raw) np.priced = 1; if (!a.raw || !c) c = c || a.c; np.mods.push(a.raw ? { w: a.raw } : this.word(a)); na ||= both(k) || a.raw || a.quant; np.numOnly = true; continue; }
        if (a.pos === 'raw') { np.mods.push({ w: a.raw }); continue; }
        if (a.pos === 'noun') { if (np.head) break; if (c && !count && a.c !== c) break; np.head = { ...this.word(a) }; np.a = a; c = count && a.lemma !== 'один' ? c : a.c; if (count && (count.c === 'n' || count.c === 'a') && a.c !== 'g' && !count.raw) c = a.c; if (!count) na = both(k) || (a.name && a.any); np.plural = a.num === 'p' && !count; np.name = !!(a.name); k++; break; }
        if (a.pos === 'pron' || a.pos === 'rel') { if (k > k0 && !d.length && !np.mods.length) break; np.head = this.word(a); np.a = a; np.pron = true; c = a.c; np.plural = !!a.plural || (a.pos === 'pron' && a.lemma === 'все'); na = both(k); if (a.pos === 'pron' && A[k + 1]?.pos === 'adj' && A[k + 1].e === this.L('сам')) { np.mods.push(this.word(A[k + 1])); k++; } k++; break; }
        break;
      }
      if (!np.head) { if (!np.mods.length && !np.poss.length) return null; np.head = np.mods.pop() || np.poss.pop(); } else { np.adjOnly = false; np.numOnly = false; }
      if (np.a && !np.pron) while (k < A.length && NOMINAL.has(A[k].pos) && A[k].pos !== 'pron' && (A[k].c === 'g' || A[k].any && A[k + 1]?.c === 'g') && !A[k].short && !A[k].comp) { const sub = parseNP(k, true); if (!sub) break; np.poss.unshift({ np: sub.np }); k = sub.k; }
      if (np.a && !np.pron && A[k]?.raw && A[k].pos === 'num' && !(A[k + 1] && NOMINAL.has(A[k + 1].pos))) { np.label = A[k].raw; k++; }
      if (np.a && !np.pron && !np.name && A[k]?.name && A[k].c === (np.a.c === 'n' || !na ? np.a.c : A[k].c)) { np.app = this.word(A[k]); k++; }
      const r = { np, c: c || 'n', na: na && !(np.app && c === 'n'), k, at: k0 };
      if (A[k]?.pos === 'conj' && /^(и|или)$/.test(A[k].lemma) && A[k + 1] && !inGen) { const n = A[k + 1]; if (NOMINAL.has(n.pos) && !n.short && (n.c === r.c || (r.na && both(k + 1)) || n.any)) { const s = parseNP(k + 1); if (s && !(s.np.adjOnly && !np.adjOnly)) { np.coord = [this.word(A[k]), s.np]; r.k = s.k; r.many = true; } } }
      return r;
    };
    while (i < A.length) {
      const a = A[i];
      if (a.pos === 'conj') { const w = this.word(a); if (!st.verbs.length && !st.nps.length && !st.adv.length && !st.conj) { st.conj = w; st.cl = a.lemma; } else st.adv.push(w); i++; }
      else if (a.pos === 'part') { if (a.q) st.q = true; i++; }
      else if (a.pos === 'let') { st.let = true; i++; } else if (a.pos === 'would') { st.would = true; i++; }
      else if (a.pos === 'neg') { neg = true; if (a.lemma === 'ни' && a.e) { st.adv.push(this.word(a)); neg = false; } i++; }
      else if (a.pos === 'none') { if (A.length === 1 || i === 0 && A[1]?.pos === 'interj') { st.lead.push(this.word(a)); } else { st.none = true; } i++; }
      else if (a.pos === 'dash') { st.dash = true; i++; } else if (a.pos === 'raw') { const p = parseNP(i); if (p && p.np.a) { st.nps.push(p); i = p.k; } else { st.raw.push({ w: a.raw }); i++; } }
      else if (a.pos === 'interj') { st.lead.push(this.word(a)); i++; }
      else if (a.pos === 'verb') { st.verbs.push({ a, neg: neg || !!a.neg, i }); neg = false; i++; }
      else if (a.pos === 'adv') { if (a.ever) st.ever = this.word(a); else { if (/^(где|куда|откуда|почему|зачем|сколько|как именно)$/.test(a.lemma)) wh = true; const w = this.word(a); if (neg) { w.w = "ug'" + w.w; neg = false; } st.adv.push(...deg, w); deg = []; } i++; }
      else if (a.pos === 'deg') { const n = A[i + 1]; if (n && (n.pos === 'adj' && !n.short)) { const p = parseNP(i); if (p) { st.nps.push(p); i = p.k; continue; } } deg.push(this.word(a)); i++; if (!n || !['adv', 'adj'].includes(n.pos)) { st.adv.push(...deg); deg = []; } }
      else if (a.pos === 'like') { const p = NOMINAL.has(A[i + 1]?.pos) ? parseNP(i + 1) : null; if (p) { st.obl.push({ np: p.np, post: this.word(a) }); i = p.k; } else { if (st.q && !st.verbs.length || st.q) st.adv.push(this.word({ e: this.L('как именно') })); else st.adv.push(this.word(a)); i++; } }
      else if (a.pos === 'prep') {
        const p = parseNP(i + 1); if (!p) { const x = Object.values(a.gov)[0]; st.adv.push(x[0] === "'" ? { w: x } : this.word({ e: this.L(x) })); i++; continue; }
        let g = a.gov[p.c] || Object.values(a.gov)[0]; const ent = p.np.a?.e;
        if (a.lemma === 'у' && ent && !p.np.pron && !p.np.a.an) g = 'около'; if (a.lemma === 'за' && p.c === 'a' && !p.np.priced && !A.some(x => x.pos === 'verb')) g = "'ai"; else if (a.lemma === 'за' && p.np.priced) g = "'eth"; else if (a.lemma === 'за' && p.c === 'a' && ent && /^(human|concept|verbs)$/.test(ent.topic) && !p.np.a.an) g = 'благодаря'; if (g === "'ai" && /^во?$/.test(a.lemma) && p.c === 'a' && ent && this.isTime(ent)) g = "'nagl";
        st.obl.push({ np: p.np, ...(g[0] === "'" ? { suf: g.slice(1) } : { post: this.word({ e: this.L(g) }) }), own: a.lemma === 'у' && g !== 'около', k: i }); i = p.k;
      } else if (a.pos === 'adj' && a.short) { const w = this.word(a); if (neg) { w.w = "ug'" + w.w; neg = false; } st.pred.push(...deg, w); deg = []; i++; }
      else if (a.pos === 'adj' && a.comp) { st.pred.push(this.word({ e: this.L('более') }), this.word(a)); i++; const p = A[i] && NOMINAL.has(A[i].pos) && A[i].c === 'g' ? parseNP(i) : null; if (p) { st.obl.push({ np: p.np, post: this.word({ e: this.L('чем') }) }); i = p.k; } }
      else { const p = parseNP(i); if (!p) { st.adv.push(this.word(a) || { w: '' }); i++; continue; } if (neg) { p.neg = true; neg = false; } st.nps.push(p); i = Math.max(p.k, i + 1); }
    }
    return this.rolesRu(st, wh, items, o);
  }
  isTime(e) { return ['секунда', 'век', 'весна', 'лето', 'осень', 'зима', 'сумерки', 'рассвет', 'закат', 'январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь', 'сутки', 'день', 'ночь', 'утро', 'вечер', 'час', 'минута', 'полночь', 'полдень', 'понедельник', 'вторник', 'среда', 'четверг', 'пятница', 'суббота', 'воскресенье', 'время', 'раз', 'миг', 'год', 'неделя', 'месяц', 'праздник', 'полнолуние', 'новолуние', 'эпоха', 'срок'].includes(e.ru[0]); }
  rolesRu(st, wh, items, o) {
    const V = st.verbs, fin = V.find(v => v.a.t !== 'inf'), main = fin || V[0]; st.subj = null; st.obj = [];
    const P = st.nps; const cop = !V.length || (fin && fin.a.be && !V.some(v => !v.a.be));
    const own = st.obl.find(x => x.own);
    if (own && (st.none || cop) && (st.none || fin || P.some(p => p.c === 'n' || p.na)) && P.length) { // у меня есть кот
      st.obl = st.obl.filter(x => x !== own); st.subj = own.np; st.obj = P.map(p => p.np); st.v = { w: this.L('иметь'), t: fin && fin.a.t !== 'pres' ? fin.a.t : 'pres', neg: st.none || !!(fin && fin.neg) }; return st;
    }
    // «мне нужно больше крови» → я кровь нуждаться
    const need = V.length && V.every(v => v.a.be || v.a.modal) && V.find(v => /^(нужно|надо)$/.test(v.a.lemma)), nd = P.find(p => p.c === 'd');
    const needAdj = nd && st.pred.find(w => w.e === this.L('нужный'));
    if ((need && nd) || needAdj) { const b = V.find(v => v.a.be); st.pred = st.pred.filter(w => w !== needAdj); st.subj = nd.np; st.obj = P.filter(p => p !== nd).map(p => p.np); st.v = { w: this.L('нуждаться'), t: b ? b.a.t : 'pres', neg: V.some(v => v.neg) || /^ug'/.test(needAdj?.w || '') }; return st; }
    if (st.none) { st.subj = P[0]?.np || null; st.v = { w: this.L('быть'), t: 'pres', neg: true }; st.obj = P.slice(1).map(p => p.np); return st; }
    const time = p => p.np.a && this.isTime(p.np.a.e || { ru: [] });
    for (const p of P) { if (p.c === 'd') { st.dat.push({ np: p.np, suf: 'ai' }); p.used = 1; } else if (p.c === 'i') { if (V.some(v => v.a.lemma === 'стать' || v.a.be) || fin && (fin.a.be || /^(стать|казаться|показаться|являться)$/.test(fin.a.lemma)) || p.np.adjOnly) st.predNP = p.np; else st.obl.push({ np: p.np, suf: 'eth' }); p.used = 1; } else if (p.c === 'l') { st.obl.push({ np: p.np, suf: 'nagl' }); p.used = 1; } }
    let R = P.filter(p => !p.used);
    if (!V.length || cop) {
      const noms = R.filter(p => p.c === 'n' || p.na), rest = R.filter(p => !noms.includes(p));
      if (noms[0] && !(noms[0].np.adjOnly && noms.length > 1 && !noms[1].np.adjOnly && st.q !== true && false)) st.subj = noms[0].np;
      const pr = noms.slice(1); if (pr.length) st.predNP = pr[0].np; pr.slice(1).forEach(p => st.obj.push(p.np));
      // «Ночь тёмная»: прилагательное после существительного — сказуемое
      rest.forEach(p => (p.c === 'g' && !V.length && !st.subj ? (st.subj = p.np) : p.c === 'a' ? st.obj.push(p.np) : st.obl.push({ np: p.np, suf: 'ya' })));
      const negp = R.find(p => p.neg), hasPred = st.predNP || st.pred.length;
      if (st.obj.length && !V.length && !st.subj) st.fragAcc = true;
      if (V.length) st.v = { w: this.L('быть'), t: fin.a.t, neg: fin.neg };
      else if ((st.subj && hasPred) || (st.subj && wh && st.q) || (negp && st.subj && (hasPred || true)) || (hasPred && st.pred.length && !st.subj && false)) st.v = { w: this.L('быть'), t: 'pres', neg: !!negp };
      if (st.predNP && st.dash === undefined && noms.length > 1 && noms[0].np.adjOnly && noms[1].np.a) { /* «Тёмная ночь» разобрана раньше */ }
    } else {
      R.forEach(p => { if (p.np.adjOnly && !p.np.a && p.np.num === 'p') p.np.plural = true; });
      const pure = R.filter(p => p.c === 'n' && !p.na), na = R.filter(p => p.na), acc = R.filter(p => p.c === 'a' && !p.na), gen = R.filter(p => p.c === 'g');
      const a = main.a, imper = a.t === 'imp' || (!fin && a.t === 'inf') || (a.p && a.p[0] !== '3');
      let objs = [...acc, ...gen];
      if (pure.length) { st.subj = pure[0].np; objs.push(...na); if (pure[1]) objs.push(pure[1]); }
      else if (na.length > 1) { const byNum = na.find(p => (fin?.a.num ? fin.a.num === p.np.a?.num && (fin.a.num === 'p' || !fin.a.g || fin.a.g === p.np.a?.g) : fin?.a.p ? (fin.a.p === '3p') === (p.np.a?.num === 'p') : true)) || na[0]; st.subj = byNum.np; objs.push(...na.filter(p => p !== byNum)); }
      else if (na.length) { const tr = V.some(v => v.a.tr); const agr = !fin || (fin.a.num ? fin.a.num === na[0].np.a?.num && (fin.a.num === 'p' || !na[0].np.a?.g || fin.a.g === na[0].np.a.g) : fin.a.p ? (fin.a.p === '3p') === (na[0].np.plural || !!na[0].many) : true); const after = na[0].at > main.i; if (objs.length && !imper) st.subj = na[0].np; else if (imper || !agr || (tr && after) || (tr && V.length > 1)) objs.push(na[0]); else st.subj = na[0].np; }
      for (const p of objs) if (time(p) && (!V.some(v => v.a.tr) || objs.length > 1)) st.obl.push({ np: p.np, suf: 'nagl' }); else st.obj.push(p.np);
      const infs = V.filter(v => v !== fin && v.a.t === 'inf');
      if (fin && fin.a.be && infs.length) { const m = infs.pop(); st.inf = infs.map(v => ({ w: v.a, neg: v.neg })); st.v = { a: m.a, t: fin.a.t === 'fut' ? 'fut' : fin.a.t, neg: fin.neg || m.neg }; }
      else if (fin) { const be = V.find(v => v.a.be && v !== fin); const f2 = fin.a.be ? V.find(v => v.a.modal) || fin : fin; const bt = V.find(v => v.a.be); st.inf = infs.map(v => ({ w: v.a, neg: v.neg })); st.v = { a: f2.a, t: bt && bt.a !== f2.a ? bt.a.t : f2.a.t, neg: f2.neg }; }
      else { const m = V.at(-1); st.inf = V.slice(0, -1).map(v => ({ w: v.a, neg: v.neg })); st.v = { a: V[0].a, t: st.subj || st.cl === 'чтобы' || st.q ? 'inf' : 'imp', neg: V[0].neg }; st.inf = V.slice(1).map(v => ({ w: v.a, neg: v.neg })); if (m === V[0]) st.inf = []; }
      const negp = R.find(p => p.neg); if (negp) st.v.neg = true;
    }
    return st;
  }
  npWords(np, suf = '') {
    const out = [];
    for (const p of np.poss) if (p.np) out.push(...(p.np.name && !p.np.mods.length && !p.np.poss.length ? this.npWords(p.np, '') : this.npWords(p.np, 'ya'))); else out.push(p);
    out.push(...np.mods.filter(Boolean)); const h = np.head; const s = (np.plural ? 'or' : '') + suf;
    if (h) out.push({ ...h, w: h.w + (s && h.e ? "'" + s : ''), suf: s }); if (np.app) out.push({ ...np.app, w: np.app.w + (suf ? "'" + suf : '') }); if (np.label) out.push({ w: np.label });
    if (np.coord) out.push(np.coord[0], ...this.npWords(np.coord[1], suf));
    return out;
  }
  emit(st) {
    const o = []; const vw = a => this.word(a);
    o.push(...st.lead); if (st.conj) o.push(st.conj); if (st.q) o.push({ w: 'eh', e: this.L('ли') });
    if (st.subj) o.push(...this.npWords(st.subj));
    const manner = st.v || (st.inf || []).length ? st.adv.filter(w => w.e?.pos === 'adj') : []; o.push(...st.adv.filter(w => !manner.includes(w)));
    for (const x of [...st.obl, ...st.dat]) { o.push(...this.npWords(x.np, x.suf || '')); if (x.post) o.push(x.post); }
    for (const n of st.obj) o.push(...this.npWords(n, 'og'));
    o.push(...manner, ...st.pred); if (st.predNP) o.push(...this.npWords(st.predNP)); o.push(...st.raw);
    for (const v of (st.inf || []).slice().reverse()) { const w = vw(v.w); if (v.neg) w.w = "ug'" + w.w; o.push(w); }
    if (st.v) {
      const w = st.v.a ? vw({ ...st.v.a, part: 0 }) : vw({ e: st.v.w }); let t = st.v.t;
      if (st.let) t = 'opt'; else if (st.would) t = 'cond'; else if (st.ever && t === 'pres') { t = 'ever'; st.everUsed = 1; }
      const pre = (TENSE[t] ? TENSE[t] + "'" : '') + (st.v.neg ? "ug'" : ''); w.w = pre + w.w; w.pre = pre; o.push(w);
    }
    if (st.ever && !st.everUsed) o.splice(st.subj ? this.npWords(st.subj).length + st.lead.length + (st.conj ? 1 : 0) + (st.q ? 1 : 0) : 0, 0, st.ever);
    return o.filter(x => x && x.w);
  }

  // ——— разбор английского ———
  parseEn(items, o) {
    const unary = (a, it, i) => (a.prior || 0) - 0.12 * (a.rank || 0) + (a.pos === 'noun' ? 0.1 : 0) + (a.e?.origin === 'core' ? 0.25 : 0) + (a.pos === 'verb' && a.t === 'pp' ? -0.2 : 0) + (a.pos === 'conj' && a.rel ? -0.6 : 0) + (i === 0 && a.pos === 'verb' && a.t === 'base' && !a.be ? (it.length === 1 ? 0.6 : 0.3) : 0);
    const trans = (a, b, path, i, it) => {
      let s = 0; const vb = b.pos === 'verb', fin = path.some(x => x.pos === 'verb' || x.pos === 'aux' && x.aux !== 'let');
      if (a.pos === 'det') s += { noun: 1.5, adj: 1.3, num: 1, adv: -1, verb: -3, prep: -2, conj: -2, pron: -2 }[b.pos] ?? -0.5;
      if (a.pos === 'adj') s += { noun: 1.2, adj: 0.4, verb: -1, conj: 0, det: -1 }[b.pos] ?? 0; if (a.pos === 'num') s += { noun: 1.2, adj: 0.5, verb: -1 }[b.pos] ?? 0;
      if (a.posses) s += { noun: 2, adj: 1.4, verb: -2 }[b.pos] ?? -0.5;
      if (a.pos === 'pron') s += vb ? (a.c === 'o' ? -1.5 : b.t === 'base' || b.t === 's' || b.t === 'past' || b.be ? 1.4 : 0) : b.pos === 'aux' ? 1 : b.pos === 'noun' ? -1.2 : 0;
      if (a.pos === 'noun') s += vb ? (fin && !b.be ? -0.8 : b.t === 'base' ? (a.num === 'p' ? 0.8 : -1) : b.t === 's' ? (a.num === 'p' ? -1 : 1.1) : b.t === 'past' || b.be || b.have ? 1 : -0.5) : b.pos === 'noun' ? (a.num === 'p' ? -0.8 : 0) : b.pos === 'aux' ? 0.8 : b.pos === 'prep' ? 0.4 : b.pos === 'adj' ? -0.8 : b.pos === 'det' ? -0.3 : 0;
      if (a.pos === 'aux') s += vb ? (b.t === 'base' ? 1.5 : -0.7) : b.pos === 'neg' ? 0.5 : b.pos === 'pron' || b.pos === 'det' ? 0.3 : b.pos === 'adv' ? 0.2 : -0.6;
      if (a.pos === 'neg') s += vb ? 1 : 0; if (a.pos === 'verb') { if (a.be) s += vb ? (b.t === 'ing' || b.t === 'pp' ? 1.2 : -1.5) : b.pos === 'adj' ? 0.8 : 0; else if (a.have) s += vb && b.t === 'pp' ? 1 : vb ? -1.5 : 0.3; else s += vb ? -1.5 : b.pos === 'det' || b.pos === 'noun' || b.pos === 'pron' ? 0.4 : b.pos === 'prep' ? 0.2 : 0; }
      if (a.pos === 'prep') s += { noun: 0.8, det: 0.9, adj: 0.6, pron: 0.7, num: 0.6, prep: -1.5, conj: -1 }[b.pos] ?? 0; if (a.pos === 'prep' && vb) s += a.lemma === 'to' && b.t === 'base' ? 1.9 : b.t === 'ing' ? 0.3 : -2;
      if (b.c === 'o' && b.pos === 'pron' && a.pos !== 'verb' && a.pos !== 'prep' && a.pos !== 'aux' && a.pos !== 'conj') s -= 1; if (b.c === 'n' && b.pos === 'pron' && a.pos === 'verb' && !a.be) s -= 1;
      if (a.pos === 'interj' && a.lemma === 'no' && ['noun', 'adj'].includes(b.pos)) s -= 2; if (b.pos === 'det' && b.lemma === 'no') s += 0.2;
      if (a.pos === 'conj' && a.rel) s += vb || b.pos === 'aux' ? 1 : 0; if (a.pos === 'deg') s += b.pos === 'adj' ? 1 : 0; return s;
    };
    items.forEach((x, k) => { if (/^(do|does|did)$/i.test(x.t)) { const later = items.slice(k + 1).some(y => y.an.some(a => a.pos === 'verb' && a.t === 'base')); const aux = later && (o.q || /^(not|do not)$/i.test(items[k + 1]?.t || '')); x.an = x.an.filter(a => (a.pos === 'aux') === aux); } });
    const A = this.viterbi(items, unary, trans), st = { lead: [], conj: null, q: o.q, adv: [], obl: [], dat: [], verbs: [], nps: [], pred: [], raw: [], obj: [], inf: [] };
    let i = 0, neg = false, deg = [], wh = false, aux = [];
    const parseNP = k => {
      const np = { mods: [], poss: [], head: null, plural: false }; let nouns = [], cnt = false, k0 = k, no = false, d = [];
      for (; k < A.length; k++) {
        const a = A[k];
        if (a.pos === 'det') { if (nouns.length || np.head) break; if (a.suf) np.poss.push({ w: a.e.word + a.suf, e: a.e, src: a.lemma }); else if (a.sp === 'no') no = true; else if (a.sp === 'more') np.mods.push(this.word({ e: this.L('более') })); else if (a.sp === 'most') np.mods.push(this.word({ e: this.L('весь') }), this.word({ e: this.L('более') })); else if (a.sp === 'less') np.mods.push(this.word({ e: this.L('менее') })); else if (a.e) { np.mods.push(this.word({ e: a.e, un: a.un })); if (/^(many|much|few|both|enough)$/.test(a.lemma)) cnt = true; } np.det = a.lemma; np.adjOnly = true; continue; }
        if (a.pos === 'deg') { if (nouns.length) break; d.push(this.word(a)); continue; }
        if (a.pos === 'adj') { if (nouns.length) break; if (a.sup) np.mods.push(this.word({ e: this.L('весь') })); if (a.sup || a.comp) np.mods.push(this.word({ e: this.L('более') })); np.mods.push(...d, this.word(a)); d = []; np.adjOnly = true; np.comp = a.comp; continue; }
        if (a.pos === 'verb' && (a.t === 'pp' || a.t === 'ing') && !nouns.length && k > k0 | (a.t === 'pp' && A[k + 1]?.pos === 'noun') && A[k + 1]?.pos === 'noun') { np.mods.push({ ...this.word({ e: a.e, part: 1, pos: 'adj' }) }); continue; }
        if (a.pos === 'num') { if (nouns.length) break; cnt = !(a.lemma === 'one' || a.one); np.mods.push(a.raw ? { w: a.raw } : this.word(a)); np.adjOnly = true; continue; }
        if (a.pos === 'raw') { if (nouns.length) break; np.mods.push({ w: a.raw }); continue; }
        if (a.pos === 'noun') { if (a.posses) { const own = { mods: np.mods, poss: np.poss, head: this.word(a), plural: a.num === 'p', name: a.name }; for (const n of nouns) own.poss.push({ np: { mods: [], poss: [], head: this.word(n), plural: false } }); np.mods = []; np.poss = [{ np: own }]; nouns = []; continue; } nouns.push(a); continue; }
        if (a.pos === 'pron') { if (nouns.length || np.mods.length || np.poss.length) break; np.head = this.word(a); np.plural = !!a.plural; np.pron = a; k++; break; }
        break;
      }
      if (nouns.length) { const h = nouns.pop(); for (const n of nouns) np.poss.push(n.name ? { np: { mods: [], poss: [], head: this.word(n), name: 1 } } : { np: { mods: [], poss: [], head: this.word(n), plural: false } }); np.head = this.word(h); np.a = h; np.name = h.name; np.plural = h.num === 'p' && !cnt; np.adjOnly = false; }
      if (!np.head) { if (!np.mods.length && !np.poss.length) return null; if (!np.mods.length && np.poss.at(-1).np) return { np: np.poss.at(-1).np, k, no }; np.head = np.mods.pop() || np.poss.pop(); }
      while (!np.adjOnly && A[k]?.pos === 'prep' && A[k].lemma === 'of') { const s = parseNP(k + 1); if (!s) break; np.poss.unshift({ np: s.np }); k = s.k; }
      const r = { np, k, no };
      if (A[k]?.pos === 'conj' && /^(and|or)$/.test(A[k].lemma) && A[k + 1] && ['noun', 'det', 'adj', 'num', 'pron'].includes(A[k + 1].pos)) { const s = parseNP(k + 1); if (s && (!s.np.adjOnly || np.adjOnly)) { np.coord = [this.word(A[k]), s.np]; r.k = s.k; } }
      return r;
    };
    while (i < A.length) {
      const a = A[i];
      if (a.pos === 'conj') { const w = this.word(a); if (!st.conj && !st.verbs.length && !st.nps.length) { st.conj = w; st.rel = a.rel; } else st.adv.push(w); i++; }
      else if (a.pos === 'interj') { st.lead.push(this.word(a)); i++; } else if (a.pos === 'neg') { neg = true; i++; } else if (a.pos === 'aux') { aux.push(a); i++; }
      else if (a.pos === 'dash') { st.dash = 1; i++; }
      else if (a.pos === 'verb') { st.verbs.push({ a, neg, at: st.nps.length, to: A[i - 1]?.pos === 'prep' && A[i - 1].lemma === 'to' }); neg = false; i++; }
      else if (a.pos === 'adv') { if (a.ever) st.ever = this.word(a); else if (a.there && (A[i + 1]?.be || A[i + 1]?.pos === 'aux')) st.exist = 1; else { if (a.wh) wh = true; st.adv.push(...deg, this.word(a)); deg = []; } i++; }
      else if (a.pos === 'prep') { if (a.lemma === 'to' && A[i + 1]?.pos === 'verb') { i++; continue; } if (A[i + 1]?.pos === 'verb' && A[i + 1].t === 'ing') { st.adv.push(this.word({ ...A[i + 1], part: 1, pos: 'adj' })); i += 2; continue; } const p = parseNP(i + 1); if (!p) { const e = this.en.byGloss.get(a.lemma + '|adv'); st.adv.push(e ? this.word({ e }) : a.gov[0] === "'" ? { w: a.gov } : this.word({ e: this.L(a.gov) })); i++; continue; } let g = a.lemma === 'of' ? "'ulh" : a.gov; const lv = st.verbs.at(-1)?.a.e?.en[0], pn = p.np.a?.e; if (lv && { wait: 'for', look: 'at', listen: 'to', search: 'for', laugh: 'at', knock: 'on', click: 'on', 'click repeatedly': 'on' }[lv] === a.lemma && !st.nps.some(q => q.at > 0)) { st.nps.push({ ...p, at: 9 }); i = p.k; continue; } if (a.lemma === 'for' && p.np.mods.some(m => /\d|\{/.test(m.w)) && /^(монета|деньги)$/.test(pn?.ru[0])) g = "'eth"; if (a.lemma === 'to' && pn && !p.np.a) g = "'ai"; st.obl.push({ np: p.np, ...(g[0] === "'" ? { suf: g.slice(1) } : { post: this.word({ e: this.L(g) }) }) }); i = p.k; }
      else if (a.pos === 'raw' && !['noun', 'adj'].includes(A[i + 1]?.pos)) { st.raw.push({ w: a.raw }); i++; }
      else { const p = parseNP(i); if (!p) { const w = this.word(a); if (w) st.adv.push(w); i++; continue; } if (p.no) neg = st.noNeg = true; if (neg && !st.noNeg) { p.neg = 1; neg = false; } st.nps.push({ ...p, at: st.verbs.length }); i = Math.max(p.k, i + 1); }
    }
    // время и наклонение
    const V = st.verbs, x = n => aux.find(a => a.aux === n), modal = x('modal'); let t = 'pres', isNeg = A.some(a => /^(never|nobody|nothing|no one)$/.test(a.lemma)) || !!st.noNeg || V.some(v => v.neg) || (neg && !st.noNeg);
    const real = V.filter(v => !(v.a.be && V.some(w => w !== v && !w.to && (w.a.t === 'ing' || w.a.t === 'pp'))) && !(v.a.have && V.some(w => w !== v && w.a.t === 'pp')));
    const first = V[0]; if (first && (first.a.t === 'past' || (first.a.have && real.length < V.length))) t = 'past'; if (x('do')?.t === 'past') t = 'past'; if (modal?.t === 'past') t = modal.lemma === 'could' ? 'past' : 'pres'; if (x('will')) t = 'fut'; if (x('would')) t = 'cond';
    // «every night», «all day»: время без предлога — это обстоятельство, а не подлежащее и не дополнение
    const TIME = /^(день|ночь|утро|вечер|год|неделя|месяц|час|минута|секунда|зима|лето|весна|осень|век)$/;
    const isTime = p => TIME.test(p.np.a?.e?.ru[0] || '') && (/^(every|each|all|this)$/.test(p.np.det || '') || p.np.mods.length > 0) && !p.np.coord;
    if (V.length && !st.rel) for (const p of st.nps.filter(isTime)) { const same = st.nps.filter(q => (q.at === 0) === (p.at === 0)); if (p.at === 0 ? same.length > 1 && same.at(-1) !== p : !this.ru.isTrans(real[0]?.a.e || { ru: [] }) && !real[0]?.a.be || same[0] !== p) { st.nps.splice(st.nps.indexOf(p), 1); st.obl.push({ np: p.np, suf: 'nagl' }); } }
    const before = st.nps.filter(p => p.at === 0), after = st.nps.filter(p => p.at > 0);
    if (x('let')) { t = 'opt'; const s = before.shift(); if (s && !(s.np.pron && s.np.pron.lemma === 'us')) st.subj = s.np; else if (s) st.subj = null; if (V[0]?.a.be && after.length) st.predNP = after.shift().np; before.forEach(p => st.obj.push(p.np)); after.forEach(p => st.obj.push(p.np)); if (!V.length) return st; }
    else if (!V.length && modal) { st.subj = st.nps[0]?.np || null; st.v = { a: { e: modal.e, pos: 'verb' }, t: 'inf', neg: isNeg }; return st; }
    else if (!V.length) { const [s, ...r] = st.nps; if (s) st.subj = s.np; if (r.length) { st.predNP = r[0].np; if (st.dash || wh) st.v = { w: this.L('быть'), t: 'pres', neg: isNeg }; } if (s && (s.no || s.neg)) st.v = { w: this.L('быть'), t: 'pres', neg: true }; return st; }
    else if (st.q && first.a.be && !before.length && after.length) { st.subj = after[0].np; if (after[1]) st.predNP = after[1].np; }
    else { if (before.length) st.subj = before.at(-1).np; if (before.length > 1 && st.q) { st.obj.push(before[0].np); } else if (before.length > 1 && st.conj && st.rel) st.obj.push(before[0].np); if (real.at(-1)?.a.be || (first.a.be && real[0] === first)) { if (st.exist && after[0]) { st.subj = after.shift().np; } if (after[0]) st.predNP = after[0].np; after.slice(1).forEach(p => st.obj.push(p.np)); } else { const ditr = after.length > 1 && !after[0].np.adjOnly && real[0] && /^(давать|дарить|показывать|посылать|приносить|говорить|обещать)$/.test(real[0].a.e?.ru[0] || '') && after[0].at === after[1].at; if (ditr) st.dat.push({ np: after.shift().np, suf: 'ai' }); after.forEach(p => st.obj.push(p.np)); } }
    const passive = V.length > 1 && V.some(v => v.a.be) && real.some(v => v.a.t === 'pp') && !V.some(v => v.a.have);
    if (passive) { const p = real.find(v => v.a.t === 'pp'); st.pred.push(this.word({ e: p.a.e, mk: p.a.mk, part: 1, pos: 'adj' })); st.v = { w: this.L('быть'), t, neg: isNeg }; return st; }
    const lastA = A.at(-1), _ = 0;
    if (real.length === 1 && V.length === 1 && !aux.length && !st.q && lastA === first.a && first.a.t === 'past' && st.subj && !st.subj.pron && !st.obj.length && !st.conj && first.a.e && this.ru.isTrans(first.a.e) && EN.vpp(first.a.e.en[0]) === EN.vpast(first.a.e.en[0]) && !/^(sleep|think|laugh|shout|hear)$/.test(first.a.e.en[0])) { st.pred.push(this.word({ e: first.a.e, part: 1, pos: 'adj' })); st.v = { w: this.L('быть'), t: 'pres', neg: isNeg }; return st; }
    const mainV = real[0] || first, infs = real.slice(1).filter(v => v.a.t === 'base' || v.to || v.a.t === 'ing');
    const imp = !st.subj && st.conj?.e !== this.L('чтобы') && !st.conj?.rel && !st.rel && mainV.a.t === 'base' && !x('let') && !modal && !['fut', 'cond'].includes(t) && !st.q;
    if (imp) t = 'imp'; st.inf = infs.map(v => ({ w: v.a }));
    if (modal) { st.inf = [{ w: mainV.a }, ...st.inf].reverse().reverse(); st.v = { a: { e: modal.e, pos: 'verb' }, t, neg: isNeg }; } else st.v = { a: { ...mainV.a }, t, neg: isNeg };
    if (st.rel && !st.subj) { /* союз «который» сам служит подлежащим */ }
    return st;
  }

  // ————————————————— с ктувийского —————————————————
  pieces(w) {
    const l = w.toLowerCase(); if (NAMES[l]) return { name: l, e: { word: l, name: 1, ru: [NAMES[l][0]], en: [NAMES[l][1]] }, pre: [], suf: '', der: [] };
    if (l === 'iä') return { e: { word: 'iä', pos: 'interj', ru: ['славься'], en: ['hail'] }, pre: [], suf: '', der: [] };
    const p = l.split("'"), res = [];
    for (const nm of Object.keys(NAMES)) if (l.startsWith(nm + "'")) { const s = l.slice(nm.length + 1); if (/^(or)?(og|ya|ai|nagl|ulh|eth|ugn)?$/.test(s)) return { name: nm, e: { word: nm, name: 1, ru: [NAMES[nm][0]], en: [NAMES[nm][1]] }, pre: [], suf: s, der: [] }; }
    const tense = Object.values(TENSE);
    for (let a = 0; a <= Math.min(2, p.length - 1); a++) {
      const pre = p.slice(0, a); if (a === 1 && !tense.includes(pre[0]) && pre[0] !== 'ug') break; if (a === 2 && !(tense.includes(pre[0]) && pre[1] === 'ug')) break;
      for (let b = 0; b <= 1; b++) {
        let suf = '', core = p.slice(a); if (b) { suf = core.at(-1); if (core.length < 2 || !/^(or)?(og|ya|ai|nagl|ulh|eth|ugn)?$/.test(suf) || !suf) continue; core = core.slice(0, -1); }
        for (let d = 0; d <= 2 && d < core.length; d++) {
          const der = d ? core.slice(-d) : []; if (der.some(x => !DER.includes(x))) break; const c = core.slice(0, core.length - d), k = c.join("'"), all = this.byWord.get(k), es0 = all && all.filter(e => !(e.pos === 'adv' && /:(nagl|ai|ulh)$/.test(e.der || '') && !/^(это|то|что):/.test(e.der))), es = es0 && es0.length ? es0 : null;
          if (es) res.push({ es, pre, suf, der, cost: a + b + d * 1.5 }); else if (c.length > 1 && c.every(x => this.byWord.has(x))) res.push({ parts: c.map(x => this.byWord.get(x)[0]), es: [this.byWord.get(c.at(-1))[0]], pre, suf, der, cost: a + b + d * 1.5 + 5 });
          else if (c.length === 2 && this.byWord.has(c[0]) && c[1].replace(/([aeiou])\1/, '$1') === c[0]) res.push({ es: this.byWord.get(c[0]), pre, suf, der, cost: a + b + 3, rep: 1 });
        }
      }
    }
    if (!res.length) return null; res.sort((x, y) => x.cost - y.cost); const r = res[0]; return { ...r, e: r.es[0], all: res.length };
  }
  /** Пословный разбор для показа. */
  explain(w) {
    const lat = toLat(w).toLowerCase(), r = this.pieces(lat); if (!r) return { word: lat, parts: [] };
    const parts = r.pre.map(x => ({ m: x + "'", ru: AFFIX[x + "'"][0], en: AFFIX[x + "'"][1] }));
    (r.parts || [r.e]).forEach(e => parts.push({ m: e.word, ru: e.ru[0], en: e.en[0], origin: e.origin }));
    r.der.forEach(x => parts.push({ m: "'" + x, ru: AFFIX["'" + x][0], en: AFFIX["'" + x][1] }));
    if (r.suf) { const pl = r.suf.startsWith('or'), c = pl ? r.suf.slice(2) : r.suf; if (pl) parts.push({ m: "'or", ru: AFFIX["'or"][0], en: AFFIX["'or"][1] }); if (c) parts.push({ m: "'" + c, ru: AFFIX["'" + c][0], en: AFFIX["'" + c][1] }); }
    return { word: lat, parts };
  }
  fromCth(text, lang = 'ru') {
    const src = toLat(text), tk = src.match(TOKEN) || [], out = []; let buf = [];
    const sents = []; let cur = []; tk.forEach((t, i) => { cur.push(t); if (/^[.!?…\n]$/.test(t) && !/^[.!?…]$/.test(tk[i + 1] || '')) { sents.push(cur); cur = []; } }); if (cur.length) sents.push(cur);
    // приставка с апострофом на конце слова вроде «ah'» остаётся отдельным знаком — игнорируем
    for (const s of sents) {
      let subjCarry = null, firstOut = true;
      const flush = () => { const lead = []; while (buf.length && /^\s+$/.test(buf[0])) lead.push(buf.shift()); const tail = []; while (buf.length && /^\s+$/.test(buf.at(-1))) tail.unshift(buf.pop()); out.push(...lead);
        if (buf.length) { const toks = buf.filter(t => !/^\s+$/.test(t)), c0 = /^[A-ZÄ]/.test(toks.find(isWord) || ''); const up = toks.every(t => t === t.toUpperCase()) && /[A-Z]{3}/.test(toks.join('')); const r = this.splitCth(toks).map(c => { const st = this.readCth(c, subjCarry); if (st.subj) subjCarry = st.subj; else if (st.verbs.length && !st.rel) st.carry = subjCarry; if (st.rel) st.carry = subjCarry; return lang === 'ru' ? this.sayRu(st).replace(/ §/g, ', ') : this.sayEn(st); }).filter(Boolean).join(' ').replace(/\s+/g, ' ').replace(/ ,/g, ',').trim(); out.push(up ? r.toUpperCase() : c0 ? cap(r) : r); firstOut = false; }
        out.push(...tail); buf = []; };
      for (const t of s) if (isWord(t) || isRaw(t) || (/^\s+$/.test(t) && !t.includes('\n'))) buf.push(t); else { flush(); out.push(t); }
      flush();
    }
    return { text: out.join(''), words: tk.filter(isWord).map(w => this.explain(w)) };
  }
  splitCth(toks) {
    const T = toks.map(t => (isRaw(t) ? { raw: t } : { t, ...(this.pieces(t) || { unk: 1, e: { word: t, ru: [t], en: [t], pos: 'noun', name: 1 }, pre: [], suf: '', der: [], name: t }) })); const parts = []; let cur = [];
    const isV = x => x.es && !x.suf && !x.der.length && x.es.some(e => e.pos === 'verb');
    for (const x of T) { if (cur.length && x.es && x.es[0].pos === 'conj' && !x.pre.length && cur.some(isV) && isV(cur.at(-1))) { parts.push(cur); cur = []; } cur.push(x); } if (cur.length) parts.push(cur); return parts;
  }
  readCth(T, carry) {
    const st = { lead: [], conj: null, q: false, subj: null, adv: [], obl: [], obj: [], pred: null, verbs: [], raw: [] }; let mods = [], poss = [], num = false, bare = [];
    const last = T.length - 1; const pickE = (x, i) => { if (!x.es || x.es.length < 2) return x.e; if (x.pre.length) return x.es.find(e => e.pos === 'verb') || x.e; if (x.suf) return x.es.find(e => e.pos === 'noun' || e.pos === 'pron') || x.e; const v = x.es.find(e => e.pos === 'verb'); return v && T.slice(i + 1).every(y => y.es && y.es.some(e => e.pos === 'verb')) && (T.length > 1 || x.es.every(e => e.pos !== 'noun')) ? v : x.es.find(e => e.pos !== 'verb') || x.e; };
    const mk = (x, e) => { const np = { x, e, mods, poss, num, plural: x.suf ? x.suf.startsWith('or') : false, der: x.der || [], parts: x.parts, neg: x.pre?.includes('ug') }; mods = []; poss = []; num = false; return np; };
    T.forEach((x, i) => {
      if (x.raw) { if (/^([+-]?\d|\$?\{)/.test(x.raw)) { const after = T.slice(i + 1), k = after.findIndex(y => y.e && !y.der?.length && (y.e.pos === 'verb' && !y.suf)), nn = (k < 0 ? after : after.slice(0, k)).some(y => y.e && (y.e.pos === 'noun' || y.parts || y.name)); if (st.lastNP && !nn) st.lastNP.label = x.raw; else { mods.push({ raw: x.raw }); num = x.raw.endsWith('%') ? false : x.raw; } } else st.raw.push(x.raw); return; }
      const e = pickE(x, i), pos = x.der.length ? { nafh: 'adj', nog: 'noun', lui: 'noun' }[x.der.at(-1)] : x.parts ? 'noun' : e.pos; const cs = x.suf ? x.suf.replace(/^or/, '') : '';
      if (e.pos === 'interj' && !x.suf && !(x.pre.length)) { st.lead.push(e); return; } if (e.word === 'hah' && x.pre[0] === 'y') { st.lead.push({ ru: ['да будет так'], en: ['so be it'] }); return; }
      if (e.word === 'eh') { st.q = true; return; }
      if (/^(очень|слишком|почти|совсем)$/.test(e.ru[0]) && T[i + 1]?.e?.pos === 'adj') { mods.push({ e }); return; }
      if (e.word === 'kha' && !x.pre.length) { st.rel = { cs }; return; }
      if (pos === 'conj' && !cs) { if (bare.length === 0 && !st.obj.length && !st.obl.length && !st.verbs.length && !st.conj) st.conj = e; else { const target = st.lastNP; if (target) target.andWith = { e }; } return; }
      if (pos === 'postposition') { const np = bare.pop() || (mods.length ? { e: mods.pop().e, mods: [], poss: [], der: [] } : null); if (np) st.obl.push({ np, post: e }); return; }
      if (e.pos === 'verb' && !x.der.length && !cs && !x.parts) { if (e.word === 'nglui' && x.pre[0] === 'ph' && i === 0 && last > 0) { st.frame = true; return; } st.verbs.push({ e, pre: x.pre }); return; }
      if (pos === 'adv' && e.ru.includes('достаточно') && T[i + 1]?.e?.pos === 'noun') { mods.push({ e, neg: x.pre.includes('ug') }); return; }
      if (pos === 'adv' && !cs && e.pos === 'adv') { if (x.pre.includes('ug')) { st.adv.push({ ...e, ru: ['не' + (e.ru.includes('достаточно') ? 'достаточно' : ' ' + e.ru[0])], en: ['not ' + (e.ru.includes('достаточно') ? 'enough' : e.en[0])] }); return; } st.adv.push(e); return; }
      if (pos === 'num' && !cs) { mods.push({ e }); num = e.ru[0]; return; }
      const nx = T[i + 1], nxBareVerb = !nx || (nx.es && !nx.suf && !nx.der.length && nx.es.some(q => q.pos === 'verb') && !nx.parts);
      if ((pos === 'adj') && !cs && !x.suf) { if (nxBareVerb) { const np = mk(x, e); np.adj = true; if (bare.length || carry || st.verbs) st.pred = np; if (!nx && !bare.length) st.pred = np; } else mods.push({ e, der: x.der, neg: x.pre.includes('ug'), parts: x.parts }); return; }
      if (pos === 'pron' && !cs && !x.suf && nx && !nxBareVerb && /^(hai|hau)$/.test(e.word) && (nx.e?.pos === 'noun' || nx.e?.pos === 'adj')) { mods.push({ e }); return; }
      if (pos === 'pron' && !cs && !x.suf && e.pos === 'pron' && !['gho', 'lha', 'rhe', 'zhai', 'zhau', 'hai', 'hau', 'kha'].includes(e.word) && nx && (nx.e?.pos === 'noun' || nx.e?.pos === 'adj')) { mods.push({ e }); return; }
      if (cs === 'ya') { const n = mk(x, e); n.isPron = e.pos === 'pron'; poss = [n]; return; }
      if (e.name && !x.suf && nx && !nx.raw && (nx.e?.pos === 'noun' || nx.name) && (bare.length && !(nx.e?.name && nx.suf) || !bare.length && !nx.suf && !nx.e?.name)) { const n = mk(x, e); poss = [n]; return; }
      const np = mk(x, e); np.isPron = e.pos === 'pron' && !x.der.length;
      if (st.lastNP && st.lastNP.andWith && !st.lastNP.andWith.np) { st.lastNP.andWith.np = np; np.joined = true; st.lastNP = np; return; }
      st.lastNP = np; if (!cs) bare.push(np); else if (cs === 'og') st.obj.push(np); else st.obl.push({ np, cs });
    });
    if (mods.length || poss.length) { const m = mods.pop(); if (m && m.e) { const np = { e: m.e, der: m.der || [], mods, poss, adj: m.e.pos === 'adj', isNum: m.e.pos === 'num', num: false }; if (!st.verbs.length && !bare.length) bare.push(np); else st.pred ||= np; } else if (m) st.raw.push(m.raw); else bare.push(poss.pop()); }
    const main = st.verbs.at(-1); if (bare.length > 1 && (main?.e.word === 'nglui' || !main || st.verbs.some(v => v.e.word === 'nglui'))) { st.pred ||= bare.pop(); } st.subj = bare.shift() || null; if (main && bare[0]?.e.name && !st.subj?.e.name && main.e.word !== 'nglui') st.subj.app = bare.shift(); bare.forEach(b => st.obj.push(b)); if (st.verbs.length === 0 && !st.subj && st.pred) { st.subj = st.pred; st.pred = null; }
    return st;
  }
  // ——— русский текст ———
  ruNoun(np, c, prep) {
    const R = this.ru, e = np.e, der = np.der.at(-1); let w, g = 'm', an = 0, pl = np.plural;
    if (np.isPron) { const mp = { gho: ['я', 'мы'], lha: ['ты', 'вы'], rhe: ['он', 'они'], zhai: ['кто', 'кто'], zhau: ['что', 'что'] }[e.word]; if (mp) { const l = np.fem && e.word === 'rhe' && !pl ? 'она' : mp[pl ? 1 : 0]; return R.pron(l, c, prep); } if (['себя', 'никто', 'ничто', 'кто-то', 'что-то'].includes(e.ru[0])) return R.pron(e.ru[0] === 'себя' && c === 'n' ? 'себя' : e.ru[0], c === 'n' && e.ru[0] === 'себя' ? 'g' : c, prep); if (e.word === 'hai' || e.word === 'hau') return R.det(e.word === 'hai' ? 'этот' : 'тот', c, pl ? 'p' : 's', 'n', 0); if (e.word === 'ogh') return R.det('весь', c, 'p', '', 1); return R.det(e.ru[0], c, pl ? 'p' : 's', 'm', 1); }
    if (e.name) { w = e.ru[0]; if (e.word === "r'lyeh") w += { g: 'а', d: 'у', i: 'ом', l: 'е' }[c] || ''; else if (/а$/.test(w) && c !== 'n') w = w.slice(0, -1) + { g: /[гкхжшчщ]а$/.test(w) ? 'и' : 'ы', d: 'е', a: 'у', i: 'ой', l: 'е' }[c]; g = /[ая]$/i.test(e.ru[0]) ? 'f' : 'm'; an = 1; np.gi = { g, an }; return this.ruWrap(np, w, c, g, an, 's'); }
    if (np.adj || (e.pos === 'adj' && !np.der.length)) { const ge = np.g || 'm'; w = this.ruAdjWord(np, c, pl ? 'p' : 's', ge, 0); return this.ruWrap(np, w, c, ge, 0, pl ? 'p' : 's'); }
    if (np.isNum) return e.ru[0];
    if (der === 'nog') { const v = R.verb(e, 'pres', { p: '3s' }); return R.det('тот', c, pl ? 'p' : 's', 'm', 1) + ', кто ' + (e.pos === 'verb' ? v : 'связан с «' + e.ru[0] + '»'); }
    if (der === 'lui') { w = '«' + e.ru[0] + '»'; return this.ruWrap(np, w, c, 'n', 0, 's'); }
    if (e.pos === 'verb') { const vf = R.verbForms(e.ru[0]); return e.ru[0]; }
    if (np.parts) { const [a, ...r] = np.parts, h = np.parts.at(-1); const hi = R.nounInfo(h); w = h.pos === 'noun' ? R.noun(h, c, pl ? 'p' : 's') : h.ru[0]; const m = np.parts.slice(0, -1).map(p => (p.pos === 'noun' ? R.noun(p, 'g', 's') : p.pos === 'adj' ? R.adj(p, c, pl ? 'p' : 's', hi.g, hi.an) : p.ru[0])); const adjs = np.parts.slice(0, -1).filter(p => p.pos === 'adj'), oth = np.parts.slice(0, -1).filter(p => p.pos !== 'adj'); w = [...adjs.map(p => R.adj(p, c, pl ? 'p' : 's', hi.g, hi.an)), w, ...oth.map(p => (p.pos === 'noun' ? R.noun(p, 'g', 's') : p.ru[0]))].join(' '); return this.ruWrap(np, w, c, hi.g, hi.an, pl ? 'p' : 's'); }
    const inf = e.pos === 'noun' ? R.nounInfo(e) : { g: 'n', an: 0 }; g = inf.g; an = inf.an; let number = pl || inf.pl ? 'p' : 's', cc = c; np.gi = { g, an, pl: inf.pl };
    if (np.num) { const n = String(np.num).replace(/[^\d]/g, ''), wd = np.num; const one = wd === 'один' || /(^|[^1])1$/.test(n), few = /^(два|три|четыре|оба)$/.test(wd) || /(^|[^1])[234]$/.test(n); if (!one) { if (c === 'n' || c === 'a') { cc = 'g'; number = few && !inf.pl ? 's' : 'p'; } else number = 'p'; } }
    if (np.mods.at(-1)?.e?.ru.includes('достаточно')) return (np.mods.at(-1).neg ? 'недостаточно ' : 'достаточно ') + R.noun(e, 'g', number);
    if (/^(thro|mau)$/.test(np.mods.at(-1)?.e?.word) && !np.num && 'na'.includes(c)) { cc = 'g'; w = R.noun(e, 'g', number); return [...np.mods.slice(0, -1).map(m => this.ruAdjWord(m, c, 'p', g, an)), np.mods.at(-1).e.word === 'thro' ? 'больше' : 'много', w].join(' '); }
    w = e.pos === 'noun' ? R.noun(e, cc, number) : e.ru[0]; return this.ruWrap(np, w, c, g, an, number, cc);
  }
  ruAdjWord(m, c, n, g, an) { const R = this.ru, e = m.e, neg = m.neg ? 'не' : ''; if (m.raw) return m.raw; if (m.der?.length) { if (e.pos === 'verb') return neg + R.participle(e, c, n, g, an); if (e.pos === 'noun') return neg + 'связанный с «' + e.ru[0] + '»'; }
    if (e.pos === 'pron') return R.det({ hai: 'этот', hau: 'тот' }[e.word] || e.ru[0], c, n, g, an); if (e.word === 'ogh') return R.det('весь', c, n, g, an); if (e.pos === 'num') { if (e.ru[0] === 'два' && g === 'f' && 'na'.includes(c)) return 'две'; if (e.ru[0] === 'один') return { m: { n: 'один', a: an ? 'одного' : 'один', g: 'одного', d: 'одному', i: 'одним', l: 'одном' }, f: { n: 'одна', a: 'одну', g: 'одной', d: 'одной', i: 'одной', l: 'одной' }, n: { n: 'одно', a: 'одно', g: 'одного', d: 'одному', i: 'одним', l: 'одном' } }[g || 'm'][c]; const f = [...R.index.entries()].find(([k, l]) => l.some(a => a.e === e && a.pos === 'num' && a.c === c)); return f && !'na'.includes(c) ? f[0] : e.ru[0]; }
    if (['много', 'более', 'менее', 'мало'].includes(e.ru[0]) || e.pos === 'adv') return e.ru[0]; return neg + R.adj(e, c, n, g, an); }
  ruMods(mods, c, n, g, an) { const out = []; for (let i = 0; i < mods.length; i++) { const m = mods[i]; if (m.e?.word === 'ogh' && mods[i + 1]?.e?.word === 'thro' && mods[i + 2]) { out.push(this.ru.det('самый', c, n, g, an)); i++; continue; } if (m.e?.word === 'thro') { out.push(mods[i + 1] ? 'более' : 'больше'); continue; } out.push(this.ruAdjWord(m, c, n, g, an)); } return out; }
  ruWrap(np, w, c, g, an, n, cc = c) {
    const pre = [], post = []; for (const p of np.poss) { if (p.isPron) { const l = { gho: p.plural ? 'наш' : 'мой', lha: p.plural ? 'ваш' : 'твой', rhe: p.plural ? 'их' : 'его', zhai: 'чей' }[p.e.word] || (p.e.ru[0] === 'себя' ? 'свой' : null); if (l === 'их' || l === 'его') pre.push(l); else if (l) pre.push(this.ru.det(l, cc, n, g, an)); else post.push(this.ruNoun(p, 'g')); } else post.push(this.ruNoun(p, 'g')); }
    const mods = this.ruMods(np.mods, np.num && cc === 'g' && 'na'.includes(c) ? 'g' : c, np.num && cc === 'g' ? 'p' : n, g, an).map((x, i) => (np.mods[i]?.e?.pos === 'num' && 'na'.includes(c) ? this.ruAdjWord(np.mods[i], c, n, g, an) : x));
    let r = [...pre, ...mods, w, ...post, ...(np.app ? [this.ruNoun(np.app, c)] : []), ...(np.label ? [np.label] : [])].join(' '); if (np.andWith?.np) r += ' ' + np.andWith.e.ru[0] + ' ' + this.ruNoun(np.andWith.np, c); return r;
  }
  ruObl(x) {
    const soft = (p, w) => ({ 'в': /^((в|ф)[бвгджзклмнпрстфхцчшщ]|мн|сне( |$)|рту|льд|тьм|двор)/i.test(w) ? 'во' : 'в', 'с': /^([сзшж][бвгджзклмнпрстфхцчшщ]|мн|вс|льд|дна|двор)/i.test(w) ? 'со' : 'с', 'о': /^[аиоуэ]/i.test(w) ? 'об' : /^мне/.test(w) ? 'обо' : 'о', 'к': /^(мн|вс)/i.test(w) ? 'ко' : 'к' })[p] || p;
    const np = x.np, e = np.e, person = np.isPron || e.name || e.topic === 'human' && this.ru.nounInfo(e).an || (e.pos === 'noun' && this.ru.nounInfo(e).an) || np.der.at(-1) === 'nog';
    if (x.post) { const m = { 'под': 'i', 'над': 'i', 'за': 'i', 'перед': 'i', 'между': 'i', 'около': 'g', 'через': 'a', 'после': 'g', 'до': 'g', 'о': 'l', 'против': 'g', 'среди': 'g', 'вокруг': 'g', 'вместо': 'g', 'кроме': 'g', 'ради': 'g', 'по': 'd', 'внутри': 'g', 'вне': 'g', 'во время': 'g', 'как': 'n', 'чем': 'n', 'согласно': 'd', 'благодаря': 'd', 'напротив': 'g' }, p = x.post.ru[0], w = this.ruNoun(np, m[p] || 'g', true); return (p === 'чем' ? '§' : '') + soft(p, w) + ' ' + w; }
    const adv = { "hai'nagl": 'здесь', "hau'nagl": 'там' }; const on = new Set(['дуб', 'куча', 'снег', 'лёд', 'песок', 'война', 'свадьба', 'праздник', 'море', 'небо', 'остров', 'земля', 'гора', 'луна', 'звезда', 'крыша', 'улица', 'площадь', 'рынок', 'кухня', 'стол', 'стена', 'метла', 'берег', 'поле', 'болото', 'кладбище', 'алтарь', 'солнце', 'рассвет', 'закат', 'восток', 'запад', 'север', 'юг', 'дерево', 'холм', 'мост', 'пол', 'трон', 'полка', 'уровень', 'ветка', 'остров', 'лошадь', 'фабрика', 'мельница']);
    const isOn = on.has(e.ru[0]);
    if (x.cs === 'nagl') { if (person) { const w = this.ruNoun(np, 'g', true); return 'у ' + w; } if (/^(день|утро|вечер|ночь|весна|лето|осень|зима)$/.test(e.ru[0]) && !np.mods.length && !np.poss.length) return this.ru.noun(e, 'i', 's'); if (this.isTime(e) && np.num) return this.ruNoun(np, 'a').replace(/годов$/, 'лет'); if (this.isTime(e) && np.mods.some(m => /^(ogh|dloth)$/.test(m.e?.word) || m.e?.ru[0] === 'каждый')) return this.ruNoun(np, 'a'); let w = this.ruNoun(np, this.isTime(e) && !/месяц|год/.test(e.ru[0]) ? 'a' : 'l', true); if (!np.plural) w = w.replace(/[а-яё]+/g, z => ({ 'лесе': 'лесу', 'саде': 'саду', 'аде': 'аду', 'снеге': 'снегу', 'крае': 'краю', 'бое': 'бою', 'береге': 'берегу', 'поле': np.e.ru[0] === 'пол' ? 'полу' : 'поле', 'мосте': 'мосту', 'шкафе': 'шкафу', 'глазе': 'глазу', 'угле': 'углу', 'носе': 'носу', 'рте': 'рту' })[z] || z); const p = isOn ? 'на' : 'в'; return soft(p, w) + ' ' + w; }
    if (x.cs === 'ai') { if (person || x.dat) return this.ruNoun(np, 'd'); const w = this.ruNoun(np, 'a', true); const p = isOn ? 'на' : 'в'; return soft(p, w) + ' ' + w; }
    if (x.cs === 'ulh') { const w = this.ruNoun(np, 'g', true); return (person ? 'от' : isOn ? soft('с', w) : 'из') + ' ' + w; }
    if (x.cs === 'eth' && np.num && /^(монета|деньги)$/.test(e.ru[0])) return 'за ' + this.ruNoun(np, 'a'); if (x.cs === 'eth' && x.pass) return this.ruNoun(np, 'i');
    if (x.cs === 'eth') { const w = this.ruNoun(np, 'i', person); return person ? soft('с', w) + ' ' + w : w; }
    if (x.cs === 'ugn') return 'без ' + this.ruNoun(np, 'g', true); return this.ruNoun(np, 'g');
  }
  sayRu(st) {
    const R = this.ru, o = [], main = st.verbs.at(-1), infs = st.verbs.slice(0, -1); const s = st.subj || (st.verbs.length ? st.carry : null);
    let num = 's', g = 'm', p = '3s'; if (s) { if (s.isPron) { const n = { gho: 1, lha: 2 }[s.e.word] || 3; p = n + (s.plural || s.e.word === 'ogh' ? 'p' : 's'); num = s.plural || s.e.word === 'ogh' ? 'p' : 's'; g = s.e.word === 'zhau' || ['hai', 'hau', "zhakh"].includes(s.e.word) || /то$|что/.test(s.e.ru[0]) && s.e.word !== 'zhai' && !/^кто/.test(s.e.ru[0]) ? 'n' : 'm'; } else { const gi = s.e.name ? { g: /[ая]$/i.test(s.e.ru[0]) ? 'f' : 'm' } : s.e.pos === 'noun' ? R.nounInfo(s.e) : { g: 'm' }; num = s.plural || gi.pl || s.andWith?.np ? 'p' : 's'; if (s.num && !/^(один|1)$/.test(s.num)) { num = 'p'; } g = gi.g || 'm'; if (s.der.at(-1) === 'lui') g = 'n'; p = num === 'p' ? '3p' : '3s'; } }
    st.lead.forEach(e => o.push(e.ru[0] + (st.verbs.length || st.subj ? ',' : ''))); if (st.conj) o.push(st.conj.ru[0] === 'который' ? 'что' : st.conj.ru[0]);
    if (st.rel && !st.rel.cs && (st.subj || st.carry?.isPron)) o.push('что'); else if (st.rel) { const cs = { '': 'n', og: 'a', ya: 'g', ai: 'd', nagl: 'l', ulh: 'g', eth: 'i', ugn: 'g' }[st.rel.cs]; const cr = st.carry && !st.carry.isPron && st.carry.e.pos === 'noun' ? R.nounInfo(st.carry.e) : { g: 'm', an: 1 }; const f = adj => R.det('который', cs, st.carry?.plural || cr.pl ? 'p' : 's', cr.g, cr.an); o.push(({ nagl: 'в ', ulh: 'из ', eth: 'с ', ugn: 'без ' }[st.rel.cs] || '') + f()); }
    const tn = main ? main.pre.find(x => x !== 'ug') : null, toInf = st.conj?.ru[0] === 'чтобы' && main && !tn && !st.subj, t = tn ? TNAME[tn] : 'pres', neg = main ? main.pre.includes('ug') : false; const isBe = main?.e.word === 'nglui', isHave = main?.e.ru[0] === 'иметь';
    const ADV = st.adv.map(e => (e.ru[0] === 'как именно' ? 'как' : e.ru[0])), whq = e => /^(где|куда|откуда|почему|сколько|как)$/.test(e); const pre = ADV.filter(whq), mid = ADV.filter(a => !whq(a)); o.push(...pre);
    if (st.frame) o.push('вечно пребывает:');
    if (isHave && s && st.obj.length && t !== 'imp') { const ob = st.obj[0], gi = R.nounInfo(ob.e); o.push('у ' + this.ruNoun(s, 'g', true), ...mid); const pn = ob.plural || gi.pl ? 'p' : 's'; const be = t === 'past' ? (neg ? 'не было' : pn === 'p' ? 'были' : { m: 'был', f: 'была', n: 'было' }[gi.g]) : t === 'fut' ? (neg ? 'не будет' : pn === 'p' ? 'будут' : 'будет') : t === 'cond' ? 'был бы' : neg ? 'нет' : 'есть'; o.push(be, this.ruNoun(ob, neg ? 'g' : 'n'), ...st.obl.map(x => this.ruObl(x))); return [...o, ...st.raw].join(' '); }
    if (toInf) { o.push(...mid, (neg ? 'не ' : '') + R.verb(main.e, 'inf', { want: neg ? 'im' : 'pf' }), ...st.obj.map(n => this.ruNoun(n, 'a')), ...st.obl.map(x => this.ruObl(x))); return [...o, ...st.raw].join(' '); }
    if (main?.e.ru[0] === 'нуждаться' && s && st.obj.length) { const n = st.obj[0], gi = n.e.pos === 'noun' ? R.nounInfo(n.e) : { g: 'n' }, q = n.mods.at(-1)?.e?.word === 'thro', pn = n.plural || gi.pl || n.num && !/^(один|1)$/.test(n.num) ? 'p' : 's', fm = q ? 'нужно' : pn === 'p' ? 'нужны' : { m: 'нужен', f: 'нужна', n: 'нужно' }[gi.g]; o.push(this.ruNoun(s, 'd'), ...mid, (neg ? 'не ' : '') + fm + (t === 'past' ? (q ? ' было' : pn === 'p' ? ' были' : { m: ' был', f: ' была', n: ' было' }[gi.g]) : t === 'fut' ? (pn === 'p' ? ' будут' : ' будет') : ''), this.ruNoun(n, 'n'), ...st.obl.map(x => this.ruObl(x))); return [...o, ...st.raw].join(' '); }
    if (!s && infs.length && /^(мочь|долженствовать)$/.test(main.e.ru[0])) { const w = main.e.ru[0] === 'мочь' ? (neg ? 'нельзя' : 'можно') : neg ? 'не нужно' : 'нужно'; o.push(...mid, w + (t === 'past' ? ' было' : t === 'fut' ? ' будет' : ''), ...infs.slice().reverse().map(i => R.verb(i.e, 'inf', { want: neg ? 'im' : 'pf' })), ...st.obj.map(n => this.ruNoun(n, 'a')), ...st.obl.map(x => this.ruObl(x))); return [...o, ...st.raw].join(' '); }
    if (st.q && !s && main && !isBe && t === 'pres' && !infs.length) { o.push(R.verb(main.e, 'inf', { want: 'pf' }), ...st.obj.map(n => this.ruNoun(n, 'a')), ...st.obl.map(x => this.ruObl(x))); return o.join(' '); }
    if (t === 'opt') o.push('пусть');
    const exNeg = isBe && neg && !st.pred && t === 'pres' && st.subj; if (exNeg && !st.subj.isPron) { o.push(...mid, ...st.obl.map(x => this.ruObl(x)), 'нет', this.ruNoun(st.subj, 'g')); return [...o, ...st.raw].join(' '); }
    if (st.subj) o.push(this.ruNoun(st.subj, 'n')); o.push(...mid);
    const whObj = st.q && st.obj.find(n => n.isPron && /^zha[iu]$/.test(n.e.word)); if (whObj) { st.obj = st.obj.filter(n => n !== whObj); const k = o.length - (st.subj ? 1 : 0) - mid.length; o.splice(Math.max(0, k), 0, this.ruNoun(whObj, 'a')); }
    const freq = st.adv.some(e => /^(всегда|часто|иногда|редко|обычно|никогда|давно)$/.test(e.ru[0])), hasObj = st.obj.length > 0;
    if (isBe) {
      const f = t === 'past' ? R.verb(main.e, 'past', { num, g }) : t === 'fut' ? R.verb(main.e, 'fut', { p }) : t === 'cond' ? R.verb(main.e, 'past', { num, g }) + ' бы' : t === 'opt' ? 'будет' : t === 'imp' ? 'будь' : t === 'ever' ? 'вечно' : ''; const sf = st.pred && st.pred.adj && !st.pred.der.length && /(нный|тый)$/.test(st.pred.e.ru[0]) && st.pred.e.der ? R.forms('a:' + st.pred.e.ru[0])?.f : null; const short = st.pred && (sf && sf[24] || st.pred.der.at(-1) === 'nafh' && st.pred.e.pos === 'verb');
      const ob = st.obl.map(x => this.ruObl({ ...x, pass: short })); const noun = st.pred && !st.pred.adj; if (st.pred) { st.pred.g = g; if (num === 'p' && st.pred.adj) st.pred.plural = true; }
      if (!f && st.subj && noun && !st.subj.isPron && !neg) o.push('—'); if (neg) o.push('не'); if (f) o.push(f);
      if (!st.pred && !f && !ob.length && !pre.length && !neg) o.push('есть'); const cmp = st.pred?.adj && st.pred.mods.at(-1)?.e?.word === 'thro' && st.pred.e.pos === 'adj', rdy = st.pred?.adj && !st.pred.mods.length && !st.pred.der.length && /^(готовый|уверенный|доступный|недоступный|закрытый|открытый|нужный|полный|пустой|свободный|занятый)$/.test(st.pred.e.ru[0]) && R.forms('a:' + st.pred.e.ru[0]).f; if (rdy) o.push(rdy[24 + (num === 'p' ? 3 : { m: 0, f: 1, n: 2 }[g] ?? 0)]); else if (cmp) o.push(...(st.pred.mods.some(m => m.e?.word === 'ogh') ? ['самый'] : []), R.adjComp(st.pred.e)); else if (st.pred) o.push(short ? (sf && sf[24] ? sf[24 + (num === 'p' ? 3 : { m: 0, f: 1, n: 2 }[g] ?? 0)] : this.ruShort(st.pred.e, num, g)) : this.ruNoun(st.pred, f && t !== 'ever' ? 'i' : 'n')); o.push(...ob); st.obj.forEach(n => o.push(this.ruNoun(n, 'a')));
    } else {
      if (main) {
        const want = /^(хотеть|мочь|бояться|любить|ненавидеть|ждать|искать|уважать|спать)$/.test(main.e.ru[0]) && t !== 'imp' ? 'im' : t === 'imp' && /^(спать|жить|ждать|идти|молчать|думать)$/.test(main.e.ru[0]) ? 'im' : t === 'past' && !freq && /^(находить|терять|приходить|уходить|возвращаться|появляться|исчезать|падать|умирать|рождаться|просыпаться|взрываться|входить|выходить|убегать|улетать|вставать|останавливать|начинать|заканчивать|побеждать|идти|открывать|закрывать|сдаваться|оживать|случаться|проигрывать|приносить|подниматься|спускаться|замечать|ошибаться)$/.test(main.e.ru[0]) ? 'pf' : t === 'imp' ? (neg ? 'im' : 'pf') : t === 'fut' ? (freq || neg && !hasObj ? 'im' : '') : freq || neg ? 'im' : hasObj ? 'pf' : 'im'; const v = t === 'cond' ? R.verb(main.e, 'past', { num, g, want }) + ' бы' : t === 'opt' ? R.verb(main.e, 'pres', { p }) : t === 'ever' ? 'вечно ' + R.verb(main.e, 'pres', { p }) : R.verb(main.e, t, { p, num, g, want });
        o.push((neg ? 'не ' : '') + v);
        const inW = infs.length ? (hasObj && !neg ? 'pf' : 'im') : ''; infs.slice().reverse().forEach(i => o.push((i.pre.includes('ug') ? 'не ' : '') + (i.e.word === 'nglui' ? 'быть' : R.verb(i.e, 'inf', { want: inW }))));
        const gov = { 'помогать': 'd', 'угрожать': 'd', 'верить': 'd', 'мстить': 'd', 'служить': 'd', 'завидовать': 'd', 'доверять': 'd', 'поклоняться': 'd', 'молиться': 'd', 'владеть': 'i', 'править': 'i', 'гордиться': 'i', 'бояться': 'g', 'касаться': 'g', 'торговать': 'i', 'восхищаться': 'i' }, on = { 'нажимать': 'на ', 'охотиться': 'на ', 'смотреть': 'на ', 'играть': 'в ', 'надеяться': 'на ', 'нападать': 'на ', 'стрелять': 'в ' }; const lv = (infs[0] || main).e.ru[0];
        st.obj.forEach(n => o.push((on[lv] || '') + this.ruNoun(n, gov[lv] || 'a'))); if (st.pred) { if (infs.some(i => i.e.word === 'nglui')) { const k = o.lastIndexOf('быть'); if (k >= 0) o[k] = 'стать'; } const adv = st.pred.adj && !infs.some(i => i.e.word === 'nglui'); if (adv) o.push([...st.pred.mods.map(m => (m.e?.word === 'thro' ? 'более' : m.e?.ru[0])), st.pred.der.length ? this.ru.participle(st.pred.e, 'n', num, g, 0) : R.adverb(st.pred.e)].join(' ')); else { if (st.pred.adj) st.pred.g = g; o.push(this.ruNoun(st.pred, 'i')); } }
      } else { st.obj.forEach(n => o.push(this.ruNoun(n, 'a'))); if (st.pred) o.push(this.ruNoun(st.pred, 'n')); }
      const dt = /^(давать|дарить|показывать|говорить|продавать|посылать|помогать|верить|обещать|отвечать|рассказывать)$/.test((infs[0] || main)?.e.ru[0] || ''); st.obl.forEach(x => o.push(this.ruObl({ ...x, dat: dt && x.cs === 'ai' })));
    }
    o.push(...st.raw); return o.join(' ');
  }
  ruShort(e, num, g) { let f = null; for (const r of e.ru) { const v = this.ru.verbForms(r); if (v && v.f[15]) f = v.f; } if (!f) return this.ru.participle(e, 'n', num, g, 0); return f[15 + (num === 'p' ? 3 : { m: 0, f: 1, n: 2 }[g] ?? 0)]; }
  // ——— английский текст ———
  enNoun(np, role, ind) {
    const e = np.e; if (np.isPron) { const m = { gho: ['I', 'me', 'we', 'us'], lha: ['you', 'you', 'you', 'you'], rhe: ['they', 'them', 'they', 'them'], zhai: ['who', 'whom', 'who', 'whom'], zhau: ['what', 'what', 'what', 'what'], hai: ['this', 'this', 'these', 'these'], hau: ['that', 'that', 'those', 'those'] }[e.word]; return m ? m[(np.plural ? 2 : 0) + (role === 'o' ? 1 : 0)] : e.word === 'ogh' ? 'everything' : e.en[0]; }
    let w; const der = np.der.at(-1); if (np.parts) w = np.parts.map(p => p.en[0]).join(' '); else if (der === 'nog') w = 'one who ' + (e.pos === 'verb' ? EN.v3(e.en[0]) : 'knows ' + e.en[0]); else if (der === 'lui') w = e.pos === 'verb' ? EN.ving(e.en[0]) : e.en[0] + 'ness'; else w = e.en[0]; if (np.adj) { w = this.enAdj(np); if (np.mods.at(-1)?.e?.word === 'thro') { np = { ...np, mods: np.mods.slice(0, -1) }; if (np.mods.at(-1)?.e?.word === 'ogh') { np.mods.pop(); w = 'the ' + EN.sup(w); } else w = EN.comp(w); } } if ((np.plural || (np.num && !/^(один|1)$/.test(np.num))) && !np.adj) w = EN.plural(w);
    const mods = [], ms = np.mods; for (let i = 0; i < ms.length; i++) { const m = ms[i]; if (m.e?.word === 'ogh' && ms[i + 1]?.e?.word === 'thro' && ms[i + 2]?.e) { mods.push(EN.sup(this.enAdj(ms[i + 2]))); i += 2; } else if (m.e?.word === 'thro' && ms[i + 1]?.e?.pos === 'adj') { mods.push(EN.comp(this.enAdj(ms[i + 1]))); i++; } else mods.push(this.enAdj(m, np)); }
    let det = ''; const ps = np.poss.map(p => { if (p.isPron) return { gho: p.plural ? 'our' : 'my', lha: 'your', rhe: 'their', zhai: 'whose' }[p.e.word] || 'its own'; const x = this.enNoun(p, 's'); return x + (/s$/.test(x) && p.plural ? "'" : "'s"); });
    const hasDet = ms.some(m => m.e && (['pron', 'num'].includes(m.e.pos) || ['mau', 'ogh'].includes(m.e.word)) && m.e.word !== 'ogh' || m.raw) || np.label || ms.some(m => m.e?.word === 'ogh'); if (ind !== 'none' && !ps.length && !e.name && !np.adj && !hasDet && !/^the |^one who/.test(w)) det = ind && !np.plural ? (/^[aeiou]/.test(mods[0] || w) ? 'an' : 'a') : ind || np.plural && !mods.length ? '' : 'the';
    if (ms.at(-1)?.e?.word === 'thro' || ms.at(-1)?.e?.ru.includes('достаточно')) det = ''; if (ms.length === 1 && ms[0].e?.word === 'ogh' && this.isTime(e)) det = ''; let r = [det, ...ps, ...mods, w, np.app ? this.enNoun(np.app, role) : '', np.label || ''].filter(Boolean).join(' '); if (np.andWith?.np) r += ' ' + np.andWith.e.en[0] + ' ' + this.enNoun(np.andWith.np, role, ind); return r;
  }
  enAdj(m, np) { if (m.raw) return m.raw; const e = m.e, neg = m.neg ? 'not ' : ''; if (m.der?.length && e.pos === 'verb') return neg + (this.ru.isTrans(e) ? EN.vpp(e.en[0]) : EN.ving(e.en[0])); if (m.der?.length) return neg + e.en[0] + '-like'; if (e.word === 'hai' && np?.plural) return 'these'; if (e.word === 'hau' && np?.plural) return 'those'; if (e.word === 'thro') return 'more'; if (e.word === 'mau' ) return 'many'; return neg + e.en[0]; }
  sayEn(st) {
    const o = [], main = st.verbs.at(-1), infs = st.verbs.slice(0, -1).reverse(), s = st.subj || st.carry; const third = !s || !(s.isPron && ['gho', 'lha', 'rhe'].includes(s.e.word)) && !s.plural && !s.andWith?.np && !(s.num && !/^(один|1)$/.test(s.num)); const I = s?.isPron && s.e.word === 'gho' && !s.plural;
    st.lead.forEach(e => o.push(e.en[0] + (st.verbs.length || st.subj ? ',' : ''))); if (st.conj) o.push(st.conj.en[0]); if (st.rel && !st.rel.cs && (st.subj || st.carry?.isPron)) o.push('that' + (st.subj ? '' : ' ' + this.enNoun(st.carry, 's'))); else if (st.rel) o.push(({ nagl: 'in ', ulh: 'from ', eth: 'with ', ugn: 'without ' }[st.rel.cs] || '') + (st.rel.cs === 'ya' ? 'whose' : st.carry && (st.carry.e.topic === 'human' || st.carry.e.topic === 'witch' || st.carry.isPron) && !st.rel.cs ? 'who' : 'which'));
    const tn = main?.pre.find(x => x !== 'ug'), t = tn && !(TNAME[tn] === 'fut' && /^(if|when|while)$/.test(st.conj?.en[0])) ? TNAME[tn] : 'pres', neg = main?.pre.includes('ug'), b = main?.e.en[0]; const wh = st.adv.filter(e => /^(how|how much|why|where|whither|whence)$/.test(e.en[0])).map(e => ({ whither: 'where', whence: 'from where' })[e.en[0]] || e.en[0]), adv = st.adv.filter(e => !/^(how|how much|why|where|whither|whence)$/.test(e.en[0])).map(e => e.en[0]);
    const S = st.subj ? this.enNoun(st.subj, 's', main ? undefined : 'none') : ''; const passv = st.pred && (st.pred.der.at(-1) === 'nafh' || /:nafh$|^[^+]+:nafh/.test(st.pred.e.der || '') && this.ru.byLemma.get((st.pred.e.der || '').split(':')[0])?.pos === 'verb'); const whO = st.q && st.obj.find(n => n.isPron && /^zha[iu]$/.test(n.e.word)); if (whO) { st.obj = st.obj.filter(n => n !== whO); wh.unshift(whO.e.word === 'zhai' ? 'whom' : 'what'); } const obl = st.obl.map(x => (x.cs === 'nagl' && this.isTime(x.np.e) && x.np.mods.some(m => m.e?.word === 'ogh' || m.e?.ru[0] === 'каждый') ? '' : x.cs === 'nagl' && !main && !x.np.mods.length && /^(second|minute|hour)$/.test(x.np.e.en[0]) ? '§per' : x.cs === 'nagl' && this.isTime(x.np.e) && x.np.num ? 'for' : x.post ? x.post.en[0] : { nagl: this.isTime(x.np.e) ? 'at' : 'in', ai: 'to', ulh: 'from', eth: x.np.num && x.np.e.en[0] === 'coin' ? 'for' : passv ? 'by' : 'with', ugn: 'without' }[x.cs]) + ' ' + this.enNoun(x.np, 'o')).map(s => (s.startsWith('§') ? s.slice(1).replace('per the ', 'per ') : s.trim())); const obj = st.obj.map(n => this.enNoun(n, 'o')); const advP = st.pred?.adj && main && !st.verbs.some(v => v.e.word === 'nglui') && !st.pred.der.length; const pred = advP ? EN.advb(st.pred.e.en[0]) : st.pred ? this.enNoun(st.pred, 's', true) : '';
    if (st.frame) o.push('eternally abides:'); o.push(...wh);
    if (!main) { o.push(S, ...adv, pred, ...obj, ...obl, ...st.raw); return o.filter(Boolean).join(' '); }
    const isBe = b === 'be' || /^be /.test(b), bRest = b.slice(3), toInf = st.conj?.en[0] === 'so that' && !tn && !st.subj; if (toInf) { o.pop(); o.push((neg ? 'not ' : '') + 'to ' + b, ...obj, ...obl, ...adv); return o.filter(Boolean).join(' '); } const bp = I ? 'am' : third ? 'is' : 'are', bpa = third || I ? 'was' : 'were'; const modal = { can: ['can', 'could'], must: ['must', 'had to'] }[b]; let v = [], ax = '';
    const nn = neg && (adv.includes('never') || s?.isPron && /^(nobody|nothing)$/.test(s.e.en[0])); const N = neg && !nn ? 'not' : ''; if (modal) { ax = t === 'past' ? modal[1] : t === 'fut' ? 'will' : t === 'cond' ? 'would' : modal[0]; v = [N, ...(t === 'fut' || t === 'cond' ? [b === 'can' ? 'be able to' : 'have to'] : [])]; }
    else if (isBe) { ax = t === 'past' ? bpa : t === 'fut' ? 'will' : t === 'cond' ? 'would' : t === 'imp' || t === 'opt' ? '' : t === 'ever' ? bp : bp; v = [N, t === 'fut' || t === 'cond' || t === 'imp' || t === 'opt' ? 'be' : '', t === 'ever' ? 'eternally' : '']; }
    else if (t === 'imp' || t === 'opt') { v = [neg ? 'do not' : '', b]; if (t === 'opt' && neg) v = ['not', b]; } else if (t === 'fut' || t === 'cond') { ax = t === 'fut' ? 'will' : 'would'; v = [N, b]; }
    else if (neg && !nn || (st.q && s && !(s?.isPron && ['zhai', 'zhau'].includes(s.e.word)))) { ax = t === 'past' ? 'did' : third ? 'does' : 'do'; v = [N, b]; } else v = [t === 'ever' ? 'eternally' : '', t === 'past' ? EN.vpast(b) : third && !(st.q && !s) ? EN.v3(b) : b];
    if (t === 'opt') { o.push('let', S || 'it'); } else if (st.q && ax) { o.push(ax, S); ax = ''; } else if (S) o.push(S);
    const freq = adv.filter(a => /^(always|never|often|sometimes|rarely|already|still|only|even|almost|usually)$/.test(a)), other = adv.filter(a => !freq.includes(a)); if (isBe) o.push(ax, ...v, ...freq, bRest); else o.push(ax, ...freq, ...v); infs.forEach((i, k) => o.push((i.pre.includes('ug') ? 'not ' : '') + (modal && k === 0 ? '' : 'to ') + i.e.en[0])); if (isBe && !bRest && t !== 'imp' && !st.subj && !st.pred && !st.carry) o.unshift('there');
    const pv = { wait: 'for', look: 'at', listen: 'to', search: 'for', wish: 'for', hunt: 'for', knock: 'on', laugh: 'at' }[(infs.at(-1)?.e || main.e).en[0]]; if (infs.some(i => i.e.word === 'nglui')) { const k = o.lastIndexOf('to be'); if (k >= 0) o[k] = 'to become'; } o.push(...obj.map((x, i) => (pv && !i ? pv + ' ' + x : x)), pred, ...obl, ...other, ...st.raw); return o.filter(Boolean).join(' ');
  }
}
