// Собирает data/dictionary.json из data/meanings/*.txt. Уже созданные слова не меняются.
import fs from 'node:fs';
import path from 'node:path';
import { coin } from '../src/coin.mjs';
import { rootProblems, distance, syllables, PREFIXES, SUFFIXES } from '../src/phono.mjs';

const root = path.join(import.meta.dirname, '..');
const dir = path.join(root, 'data/meanings'), out = path.join(root, 'data/dictionary.json');
const read = (f, d) => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : d);
const blocked = new Set(read(path.join(root, 'data/blocked.txt'), '').split(/\s+/).filter(Boolean));
const old = process.argv.includes('--fresh') ? [] : JSON.parse(read(out, '[]'));
const POS = { n: 'noun', v: 'verb', a: 'adj', o: 'postposition', c: 'conj', d: 'adv', r: 'pron', i: 'interj', m: 'num' };
// Уточнения после дефиса нужны только авторам списка: seal-animal → seal
const TAGS = /-(animal|weapon|bird|mite|flower|herb|hole|group|chest|fastener|cloth|paste|fruit|character|score|release|request|enemy|turn|glitch|button|event|mark|fungus|entry|illness|injury|coil|string|seat|toy|land|plant|eye|like|time|line|law|nail)$/;
const cleanEn = e => (/^(grey-|smooth-|faint-)/.test(e) ? e : e.replace(TAGS, ''));

const items = [];
let sec = null; const errors = [];
for (const f of fs.readdirSync(dir).sort()) {
  for (const raw of fs.readFileSync(path.join(dir, f), 'utf8').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('//')) continue;
    if (line.startsWith('##')) { const [, pos, topic, sound, suf] = line.split(/\s+/); sec = { pos: POS[pos], topic, sound, suf }; if (!sec.pos) errors.push('раздел ' + line); continue; }
    for (const it of line.split(/\s;\s/)) {
      const [left, der] = it.split('~');
      const [ru, en, word] = left.split('=').map(x => x.trim());
      if (!ru || !en) { errors.push(`${f}: ${it}`); continue; }
      const e = { ru: [...new Set(ru.split(',').map(x => x.trim()))], en: [...new Set(en.split(',').map(x => cleanEn(x.trim())))], pos: sec.pos, topic: sec.topic, sound: sec.sound, core: f.startsWith('01'), key: `${POS[sec.pos] || sec.pos}|${ru.split(',')[0].trim()}|${en.split(',')[0].trim()}` };
      if (word) e.word = word;
      if (der) e.der = der.trim() + (sec.suf && !der.includes(':') ? ':' + sec.suf : '');
      items.push(e);
    }
  }
}
const byKey = new Map(), dedup = [];
for (const e of items) { if (byKey.has(e.key)) { errors.push('повтор ' + e.key); continue; } byKey.set(e.key, e); dedup.push(e); }
const byRu = new Map();
for (const e of dedup) for (const r of e.ru) if (!byRu.has(r)) byRu.set(r, e);

const oldBy = new Map(old.map(o => [o.key, o]));
let next = Math.max(0, ...old.map(o => o.id)) + 1;
const taken = new Set(), near = {};
const use = (w, topic) => { taken.add(w); (near[topic] ??= []).push(w); };
const roots = dedup.filter(e => !e.der);
for (const e of roots) { const o = oldBy.get(e.key); if (e.word) { e.origin = e.core || e.word === "y'hah" ? 'core' : 'hint'; } else if (o && !blocked.has(o.word) && !taken.has(o.word) && !o.der) { e.word = o.word; e.origin = 'generated'; } if (e.word && !e.word.includes("'")) use(e.word, e.topic); }
// Частые короткие части речи получают слова первыми.
const rank = { postposition: 0, conj: 0, pron: 0, adv: 1, interj: 1, verb: 2, adj: 2, noun: 3 };
for (const e of [...roots].sort((a, b) => (rank[a.pos] ?? 3) - (rank[b.pos] ?? 3))) {
  if (e.word) continue;
  e.word = coin(e.key, { topic: e.sound, taken, near: near[e.topic] ?? [], blocked }); e.origin = 'generated'; use(e.word, e.topic);
}
const build = (e, stack = []) => {
  if (e.word) return e.word;
  if (stack.includes(e)) throw Error('цикл ' + e.key);
  e.parts = []; const pieces = [];
  const neg = e.der.startsWith('без+'); // без+видеть → ug'ilth'nafh
  for (const p of e.der.replace(/^без\+/, '').split('+')) {
    const [ref, suf] = p.split(':').map(x => x.trim());
    const alias = { самый: 'весь' }[ref] || ref;
    let t = byRu.get(alias);
    if (ref === 'мир') t = byRu.get('мир');
    if (!t) { errors.push(`нет основы «${ref}» для ${e.key}`); return (e.word = 'xxx'); }
    pieces.push(build(t, [...stack, e]) + (suf ? "'" + suf : '')); e.parts.push(t.key);
  }
  if (neg) { pieces.unshift('ug'); if (byKey.get(e.parts.at(-1)).pos !== 'adjective' && byKey.get(e.parts.at(-1)).pos !== 'adj') pieces.push('nafh'); }
  return (e.word = pieces.join("'"));
};
for (const e of dedup) if (e.der) { build(e); e.origin = 'derived'; }

const seen = new Map();
for (const e of dedup) {
  if (seen.has(e.word)) { const s = seen.get(e.word); if (!(e.core && s.core)) errors.push(`одно слово ${e.word}: ${s.key} / ${e.key}`); } else seen.set(e.word, e);
  if (!e.der && e.word !== "y'hah") { const p = rootProblems(e.word, e.pos); if (p.length) errors.push(`${e.word} (${e.key}): ${p}`); if (blocked.has(e.word) && !e.core) errors.push('обычное слово ' + e.word + ' ' + e.key); }
  if (e.word.split("'").length > 4) errors.push('длинно ' + e.word + ' ' + e.key);
}
for (const e of roots.filter(x => x.origin === 'hint' && !x.word.includes("'"))) for (const o of roots) if (o !== e && o.topic === e.topic && distance(o.word, e.word) < 2 && o.origin !== 'generated' && e.key > o.key) errors.push(`близко ${e.word}/${o.word}: ${e.key} / ${o.key}`);

const res = dedup.map(e => { const o = oldBy.get(e.key); return { id: o ? o.id : next++, word: e.word, pos: e.pos, ru: e.ru, en: e.en, topic: e.topic, origin: e.origin, ...(e.der ? { der: e.der, parts: e.parts } : {}), key: e.key }; });
fs.writeFileSync(out, '[\n' + res.map(x => JSON.stringify(x)).join(',\n') + '\n]\n');
const R = roots.filter(e => !e.word.includes("'")), one = R.filter(e => syllables(e.word) <= 1).length;
const cnt = k => res.reduce((a, e) => ((a[e[k]] = (a[e[k]] || 0) + 1), a), {});
console.log({ entries: res.length, roots: R.length, oneSyllable: (100 * one / R.length).toFixed(1) + '%', origin: cnt('origin'), topic: cnt('topic'), errors: errors.length });
if (errors.length) { console.log(errors.slice(0, +(process.env.N || 80)).join('\n')); process.exitCode = 1; }
