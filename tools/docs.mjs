// Обновляет docs/6-examples.md, docs/en/6-examples.md (переводы делает сам переводчик) и таблицу data/dictionary.csv.
import fs from 'node:fs'; import path from 'node:path'; import { make } from './try.mjs'; import { toCyr } from '../src/phono.mjs';
const root = path.join(import.meta.dirname, '..'), T = make(), src = fs.readFileSync(path.join(root, 'data/examples.txt'), 'utf8').split(/\r?\n/).filter(Boolean);
let md = '# Примеры\n\nПереводы сделаны программой без ручной правки. Обновить: `node tools/docs.mjs`.\n', open = false;
for (const l of src) { if (l[0] === '#') { md += `\n## ${l.slice(1)}\n\n| Русский | Латиница | Кириллица |\n|---|---|---|\n`; continue; } const r = T.toCth(l, 'ru'); md += `| ${l} | ${r.latin} | ${r.cyr} |\n`; }
fs.writeFileSync(path.join(root, 'docs/6-examples.md'), md);
md = '# Examples\n\nTranslated by the program with no manual edits. To refresh: `node tools/docs.mjs`.\n';
for (const l of fs.readFileSync(path.join(root, 'data/examples-en.txt'), 'utf8').split(/\r?\n/).filter(Boolean)) { if (l[0] === '#') { md += `\n## ${l.slice(1)}\n\n| English | Latin | Cyrillic |\n|---|---|---|\n`; continue; } const r = T.toCth(l, 'en'); md += `| ${l} | ${r.latin} | ${r.cyr} |\n`; }
fs.writeFileSync(path.join(root, 'docs/en/6-examples.md'), md);
const q = s => '"' + String(s).replace(/"/g, '""') + '"', P = { noun: 'noun', verb: 'verb', adj: 'adjective', adv: 'adverb', num: 'number', pron: 'pronoun', conj: 'conjunction', postposition: 'postposition', interj: 'interjection' }, O = { core: 'base', hint: 'hint', generated: 'generated', derived: 'derived' };
fs.writeFileSync(path.join(root, 'data/dictionary.csv'), '\ufeff' + ['Russian;English;Latin;Cyrillic;Part of speech;Origin', ...T.dict.map(e => [e.ru.join(', '), e.en.join(', '), e.word, toCyr(e.word), P[e.pos], O[e.origin]].map(q).join(';'))].join('\r\n') + '\r\n');
console.log('готово, статей', T.dict.length);
