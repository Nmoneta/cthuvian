// Автотесты: node tests/run.mjs
import fs from 'node:fs'; import path from 'node:path';
import { make } from '../tools/try.mjs';
import { toCyr, toLat, rootProblems, isBad, syllables, PREFIXES, SUFFIXES, distance } from '../src/phono.mjs';
const root = path.join(import.meta.dirname, '..'), T = make(), D = T.dict; let failed = 0;
const check = (name, bad, total) => { if (bad.length) failed++; console.log(`${bad.length ? 'ОШИБКА' : 'ок    '} ${name}: проверено ${total}${bad.length ? ', плохих ' + bad.length + '\n         ' + bad.slice(0, 12).join('\n         ') : ''}`); };
const roots = D.filter(e => !e.der && !e.word.includes("'"));
const forms = [];
const T3 = ['ah', 'oth', 'ph', 'n', 'y', 'sh'];
for (const e of D) {
  forms.push([e, e.word, [], '']);
  if (e.pos === 'verb') { for (const p of T3) forms.push([e, `${p}'${e.word}`, [p], ''], [e, `${p}'ug'${e.word}`, [p, 'ug'], '']); forms.push([e, `ug'${e.word}`, ['ug'], '']); }
  if (e.pos === 'noun' || e.pos === 'pron') for (const s of SUFFIXES.filter(s => !['nafh', 'nog', 'lui'].includes(s))) forms.push([e, `${e.word}'${s}`, [], s]);
}
check('латиница → кириллица → латиница', forms.filter(f => toLat(toCyr(f[1])) !== f[1]).map(f => f[1]), forms.length);
check('кириллица у разных форм не совпадает', (() => { const m = new Map(), b = []; for (const f of forms) { const c = toCyr(f[1]); if (m.has(c) && m.get(c) !== f[1]) b.push(c); m.set(c, f[1]); } return b; })(), forms.length);
const sameByDesign = new Set(D.filter(e => /:(nagl|ai|ulh)$/.test(e.der || '')).map(e => e.word));
check('форма разбирается обратно в то же слово', forms.filter(([e, w, p, s]) => { const r = T.pieces(w); if (!r) return true; if (sameByDesign.has(w)) return false; if (r.es.some(x => x.word === e.word) && r.pre.join() === p.join() && r.suf === s && !r.der.length) return false; return true; }).map(f => `${f[1]} (${f[0].ru[0]}) → ${JSON.stringify((r => r && [r.pre.join("'"), r.e.ru[0], r.der.join(), r.suf])(T.pieces(f[1])))}`), forms.length);
check('строение корней', roots.filter(e => rootProblems(e.word, e.pos).length).map(e => e.word + ' ' + rootProblems(e.word, e.pos)), roots.length);
check('чёрный список во всех формах', forms.filter(f => isBad(f[1])).map(f => `${f[1]} / ${toCyr(f[1])}`), forms.length);
const byW = {}; for (const e of D) (byW[e.word] ??= []).push(e);
check('нет случайных двойников', Object.values(byW).filter(l => l.length > 1 && !l.every(e => e.origin === 'core')).map(l => l.map(e => e.ru[0]).join('/') + ' ' + l[0].word), D.length);
check('корни не похожи на приставки и суффиксы', roots.filter(e => SUFFIXES.includes(e.word) || (PREFIXES.includes(e.word) && e.word !== 'ug')).map(e => e.word), roots.length);
const topics = {}; roots.filter(e => e.topic !== 'service').forEach(e => (topics[e.topic] ??= []).push(e)); const close = []; for (const l of Object.values(topics)) l.forEach((a, i) => l.slice(i + 1).forEach(b => { if (a.word !== b.word && distance(a.word, b.word) < 2 && a.origin !== 'core' && b.origin !== 'core') close.push(a.word + '/' + b.word); })); check('слова одной темы отличаются минимум двумя звуками', close, roots.length);
// документация
const md = d => fs.readdirSync(path.join(root, d)).filter(f => f.endsWith('.md')).map(f => d + '/' + f), docs = ['README.md', 'README.ru.md', ...md('docs'), ...md('docs/en')], pairs = []; for (const f of docs) for (const m of fs.readFileSync(path.join(root, f), 'utf8').matchAll(/\*\*([A-Za-zä' ,.!?-]+)\*\* \(([^)]+)\)/g)) pairs.push([f, m[1], m[2]]);
check('кириллица в документации', pairs.filter(p => toCyr(p[1]) !== p[2] && !p[1].startsWith("'") && !/[а-я]/i.test(p[1]) && /^[а-яё' ,.!?-]+$/i.test(p[2])).map(p => p.join(' | ')), pairs.length);
check('все слова документации известны', pairs.flatMap(p => (p[1].match(/[a-zä][a-zä'-]*/gi) || []).map(w => [p[0], w])).filter(([, w]) => !w.endsWith("'") && !T.pieces(w) && !SUFFIXES.includes(w)).map(x => x.join(' ')), pairs.length);
// В английской документации жирным выделены только ктувийские слова
const bold = md('docs/en').flatMap(f => [...fs.readFileSync(path.join(root, f), 'utf8').matchAll(/\*\*([^*]+)\*\*/g)].map(m => [f, m[1]])); check('слова английской документации известны', bold.flatMap(([f, t]) => (t.match(/[a-zä'][a-zä'-]*/gi) || []).map(w => [f, w])).filter(([, w]) => !/^'|'$/.test(w) && !T.pieces(w)).map(x => x.join(' ')), bold.length);
const core = [...fs.readFileSync(path.join(root, 'docs/4-lexicon.md'), 'utf8').matchAll(/^\| ([a-z]+) \| ([а-яё]+) \| ([^|]+) \|/gm)]; check('базовые слова документации = словарь', core.filter(m => !(byW[m[1]] || []).some(e => m[3].split(',').some(r => e.ru.includes(r.trim().replace('?', '')))) && !/вопросительное|должным/.test(m[3])).map(m => m[1] + ' ' + m[3]), core.length);
// предложения
const S = fs.readFileSync(path.join(import.meta.dirname, 'sentences.txt'), 'utf8').split(/\r?\n/).filter(l => l && l[0] !== '#').map(l => l.split('|')); check('предложения → ктувийский', S.map(([g, s, c]) => [s, c, T.toCth(s, g).latin]).filter(x => x[1] !== x[2]).map(x => `${x[0]}\n             ждали ${x[1]}\n             вышло ${x[2]}`), S.length);
const canon = T.fromCth("Ph'nglui mglw'nafh Cthulhu R'lyeh wgah'nagl fhtagn.", 'ru').text; check('канон читается', /Ктулху спит в доме Р'льеха/.test(canon) ? [] : [canon], 1);
// устойчивость
const junk = []; const glos = D.flatMap(e => [['ru', e.ru[0]], ['en', e.en[0]]]); for (const [g, s] of glos) { const r = T.toCth(s, g), b = T.fromCth(r.latin, g).text; if (/undefined|null|NaN|\[object/.test(r.latin + b) || !r.latin) junk.push(`${s} → ${r.latin} → ${b}`); } check('каждое слово словаря переводится без мусора', junk, glos.length);
const vars = ['Куплено {count} котлов за {price} монет', '<b>Новый</b> уровень: %d', '%s получает ${n} опыта', 'https://example.com', '+15% к урону']; check('подстановки и теги сохраняются', vars.filter(s => { const o = T.toCth(s, 'ru').latin; return !(s.match(/\{\w+\}|<[^>]+>|%[sd]|https?:\S+|\+?\d+%?/g) || []).every(x => o.includes(x)); }).map(s => s + ' → ' + T.toCth(s, 'ru').latin), vars.length);
const a = make(), b = make(); b.toCth('квантовый телепорт', 'ru'); const s = 'холодильник сломался'; check('незнакомое слово всегда даёт одно и то же', a.toCth(s, 'ru').latin === b.toCth(s, 'ru').latin ? [] : [s], 1);
const freq = roots.length; console.log(`\nСтатей ${D.length}, корней ${roots.length}, односложных ${(100 * roots.filter(e => syllables(e.word) <= 1).length / freq).toFixed(1)}%, слов-подсказок вручную ${D.filter(e => e.origin === 'hint').length} (плюс базовые)`);
console.log(failed ? `\nНе прошло проверок: ${failed}` : '\nВсе проверки пройдены'); process.exitCode = failed ? 1 : 0;
