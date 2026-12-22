// Страница-переводчик. Перевод идёт целиком в браузере, текст никуда не отправляется.
import { Translator } from './src/engine.mjs';
import { toCyr } from './src/phono.mjs';
import { startScene } from './scene.mjs';
import { stat } from './stats.mjs';

const $ = s => document.querySelector(s), REPO = 'https://github.com/Nmoneta/cthuvian/blob/main/';
const S = {
  en: { title: 'Cthuvian', page: 'Cthuvian Translator', motto: 'The moon sleeps eternally.', translator: 'Translator', lang: 'Language', abc: 'Alphabet', cth: 'Cthuvian', latin: 'Latin', cyr: 'Cyrillic', swap: 'Swap languages', src: 'Text to translate', ph: 'Type something. It is listening.', phCth: 'Type or paste Cthuvian', copy: 'Copy translation', link: 'Copy link', copied: 'Copied', nocopy: 'Could not copy', try: 'Try a phrase', gloss: 'How the words are built', glossHint: 'Apostrophes mark the seams. The root carries the meaning, the pieces around it do the grammar.', fresh: 'new word', none: 'not in the dictionary', loading: 'Waking up…', fail: 'The dictionary did not load. Check your connection and reload the page.', bad: 'Could not translate this text.', grammar: 'Grammar', dictionary: 'Dictionary', privacy: 'Everything is translated in your browser. Your text is not sent anywhere. Visits and button presses are counted by GoatCounter, without cookies.', forms: 'Russian word forms:', other: 'Русский',
    samples: ['The witch brewed a black potion in the cauldron.', 'Do not wake the ancient god!', 'The moon sleeps forever.', 'If you open the book, you will die.', 'Who stole my broom?'] },
  ru: { title: 'Ктувийский', page: 'Ктувийский переводчик', motto: 'Луна спит вечно.', translator: 'Переводчик', lang: 'Язык', abc: 'Алфавит', cth: 'Ктувийский', latin: 'Латиница', cyr: 'Кириллица', swap: 'Поменять языки местами', src: 'Текст для перевода', ph: 'Напиши что-нибудь. Оно слушает.', phCth: 'Напиши или вставь текст на ктувийском', copy: 'Скопировать перевод', link: 'Скопировать ссылку', copied: 'Скопировано', nocopy: 'Не удалось скопировать', try: 'Попробуй фразу', gloss: 'Как устроены слова', glossHint: 'Апостроф отмечает швы. Корень несёт смысл, а части вокруг него отвечают за грамматику.', fresh: 'новое слово', none: 'нет в словаре', loading: 'Просыпается…', fail: 'Словарь не загрузился. Проверь интернет и обнови страницу.', bad: 'Не получилось перевести этот текст.', grammar: 'Грамматика', dictionary: 'Словарь', privacy: 'Перевод идёт прямо в браузере. Твой текст никуда не отправляется. Посещения и нажатия кнопок считает GoatCounter, без cookies.', forms: 'Формы русских слов:', other: 'English',
    samples: ['Ведьма варила в котле чёрное зелье.', 'Не буди древнего бога!', 'Луна спит вечно.', 'Если ты откроешь книгу, ты умрёшь.', 'Кто украл мою метлу?'] },
};
const CANON = "Ph'nglui mglw'nafh Cthulhu R'lyeh wgah'nagl fhtagn.";
const store = { get(k) { try { return localStorage.getItem('cthuvian-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('cthuvian-' + k, v); } catch { /* хранилище закрыто: работаем без него */ } } };

let ui = store.get('ui') || (navigator.language.startsWith('ru') ? 'ru' : 'en');
const st = { lang: ui, back: false, abc: 'latin' }; // back: с ктувийского
let T = null, saved = 0, last = null, failed = '', timer;
const t = k => S[ui][k];

function labels() {
  document.documentElement.lang = ui; document.title = t('page');
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  $('#panel').setAttribute('aria-label', t('translator')); $('#in').setAttribute('aria-label', t('src')); $('#in').placeholder = t(st.back ? 'phCth' : 'ph');
  for (const a of ['aria-label', 'title']) $('#swap').setAttribute(a, t('swap'));
  $('#ui').textContent = t('other'); $('#ui').lang = ui === 'ru' ? 'en' : 'ru'; $('#motto').textContent = ui === 'ru' ? "Лхун пх'фхтагн." : "Lhun ph'fhtagn.";
  $('[data-href=grammar]').href = REPO + (ui === 'ru' ? 'docs/2-grammar.md' : 'docs/en/2-grammar.md'); $('[data-href=dictionary]').href = REPO + 'data/dictionary.csv';
  $('#samples').replaceChildren(...[...t('samples'), CANON].map(s => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s; b.onclick = () => { st.back = s === CANON; if (!st.back) st.lang = ui; heads(); $('#in').value = s; scene.wake(); go(false); stat('sample-phrase'); $('#panel').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }; return b; }));
}
function heads() {
  const [a, b] = [$('#from'), $('#to')], put = (side, id) => side.querySelector('.slot').replaceChildren($(id).content.cloneNode(true));
  put(a, st.back ? '#scripts' : '#langs'); put(b, st.back ? '#langs' : '#scripts');
  a.classList.toggle('cth', st.back); b.classList.toggle('cth', !st.back);
  document.querySelectorAll('.slot [data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  document.querySelector(`input[name=lang][value=${st.lang}]`).checked = true; document.querySelector(`input[name=abc][value=${st.abc}]`).checked = true;
  document.querySelectorAll('input[name=lang]').forEach(e => { e.onchange = () => { st.lang = e.value; go(false); }; });
  document.querySelectorAll('input[name=abc]').forEach(e => { e.onchange = () => { st.abc = e.value; draw(); }; });
  $('#in').placeholder = t(st.back ? 'phCth' : 'ph');
}
/** save: запомнить придуманные слова, чтобы их можно было перевести обратно. */
function go(save) {
  if (!T) return draw(); const text = $('#in').value; failed = '';
  try {
    if (st.back) { const r = T.fromCth(text, st.lang); last = { text: r.text, words: r.words }; }
    else {
      const r = T.toCth(text, st.lang), seen = new Set();
      last = { latin: r.latin, cyr: r.cyr, words: r.words.filter(w => w.e).map(w => T.explain(w.w)).filter(w => w.parts.length && !seen.has(w.word) && seen.add(w.word)) };
      if (!save) T.forget(r.fresh); else if (T.auto.length > saved) { store.set('words', JSON.stringify(T.auto)); saved = T.auto.length; }
    }
  } catch (e) { console.error(e); failed = 'bad'; last = null; }
  draw();
}
const result = () => (!last ? '' : st.back ? last.text : st.abc === 'cyr' ? last.cyr : last.latin);
function draw() {
  $('#out').textContent = failed ? t(failed) : T ? result() : t('loading');
  const cyr = st.abc === 'cyr', el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  $('#gloss').replaceChildren(...(last?.words || []).map(w => {
    const box = el('div', '', 'word'), parts = w.parts.length ? w.parts : [{ m: w.word, none: 1 }];
    for (const p of parts) { const fix = /^'|'$/.test(p.m), d = el('div', '', 'part' + (fix ? ' fix' : '') + (p.origin === 'auto' ? ' new' : '')); d.append(el('i', cyr ? toCyr(p.m) : p.m), el('small', p.none ? t('none') : p[ui])); if (p.origin === 'auto') d.append(el('em', t('fresh'))); box.append(d); }
    return box;
  }));
}
const flash = (b, key, ok) => { b.textContent = t(ok ? 'copied' : 'nocopy'); setTimeout(() => { b.textContent = t(key); }, 1500); };
const clip = async (b, key, text) => { try { await navigator.clipboard.writeText(text); flash(b, key, true); } catch { flash(b, key, false); } };

const scene = startScene($('#scene'), $('#panel'), document.querySelector('header'));
const way = () => 'translate-' + (st.back ? 'cthuvian-' : '') + st.lang;
$('#in').oninput = () => { stat(way()); scene.wake(); clearTimeout(timer); timer = setTimeout(() => go(false), 120); };
$('#in').onchange = () => { clearTimeout(timer); go(true); };
$('#swap').onclick = () => { go(true); const next = failed ? '' : result(); st.back = !st.back; heads(); if (next) $('#in').value = next; scene.wake(); go(false); };
$('#copy').onclick = () => { stat('copy-translation'); go(true); clip($('#copy'), 'copy', $('#out').textContent); };
$('#link').onclick = () => { stat('copy-link'); const h = new URLSearchParams({ [st.back ? 'cth-' + st.lang : st.lang]: $('#in').value }); clip($('#link'), 'link', location.href.split('#')[0] + '#' + h); };
$('#ui').onclick = () => { const untouched = !st.back && S[ui].samples.includes($('#in').value); ui = ui === 'ru' ? 'en' : 'ru'; store.set('ui', ui); if (untouched) { st.lang = ui; $('#in').value = t('samples')[0]; } labels(); heads(); go(false); };

function fromHash() { for (const [k, v] of new URLSearchParams(location.hash.slice(1))) { const m = /^(cth-)?(en|ru)$/.exec(k); if (m && v) { st.back = !!m[1]; st.lang = m[2]; $('#in').value = v.slice(0, 5000); return true; } } return false; }
if (fromHash()) stat('opened-shared-link'); else $('#in').value = t('samples')[0];
window.onhashchange = () => { if (fromHash()) { heads(); go(false); } };
labels(); heads(); draw();

const load = async f => { const r = await fetch(f); if (!r.ok) throw Error(f + ' ' + r.status); return r.json(); };
try {
  const local = ['localhost', '127.0.0.1'].includes(location.hostname);
  const [dict, morph, guess, old] = await Promise.all([load('data/dictionary.json'), load('data/ru-morph.json'), load('data/ru-guess.json'), local ? load('data/auto.json').catch(() => []) : []]);
  let mine = []; try { mine = JSON.parse(store.get('words') || '[]'); } catch { /* испорченная запись: начинаем заново */ }
  const known = new Set(dict.map(e => e.word)); // слово могло войти в словарь позже
  T = new Translator({ dict, morph, guess, auto: [...old, ...mine].filter(a => a && a.word && a.key && !known.has(a.word)) }); saved = T.auto.length; go(false);
} catch (e) { console.error(e); failed = 'fail'; draw(); }
