// Быстрая проба: node tools/try.mjs "текст" [ru|en|cth]
import fs from 'node:fs'; import path from 'node:path'; import { Translator } from '../src/engine.mjs';
const d = f => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, '../data', f), 'utf8'));
export const make = () => new Translator({ dict: d('dictionary.json'), morph: d('ru-morph.json'), guess: d('ru-guess.json') });
if (process.argv[2]) { const T = make(), l = process.argv[3] || 'ru'; for (const s of process.argv[2].split('|')) { if (l === 'cth') { console.log(s, '\n  RU', T.fromCth(s, 'ru').text, '\n  EN', T.fromCth(s, 'en').text); continue; } const r = T.toCth(s, l); console.log(s, '\n ', r.latin, '\n ', r.cyr, '\n  RU', T.fromCth(r.latin, 'ru').text, '\n  EN', T.fromCth(r.latin, 'en').text); } }
