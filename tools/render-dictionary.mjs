// Страница словаря: частые фразы и все слова одним HTML-файлом. Собирается из данных, руками не правится.
import { make } from './try.mjs'; import { toCyr } from '../src/phono.mjs'; import { HOME } from './render-page.mjs';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const TEXT = {
  en: { path: 'dictionary/', up: '../', title: 'Cthuvian Dictionary: 3,300 words and phrases in the language of Cthulhu', desc: 'How to say hello, thank you or “I love you” in Cthuvian, the language of Cthulhu (R\'lyehian), plus a full English to Cthuvian dictionary.', h1: 'Cthuvian Dictionary', intro: n => `Common phrases and all ${n} words of Cthuvian, each in Latin and Cyrillic letters.`, back: 'Translator', phrases: 'Common phrases', words: 'All words', find: 'Find a word', none: 'Nothing found. The translator can coin a new word for it.', other: 'Русский', locale: 'en',
    list: ['Hello!', 'Thank you.', 'Yes.', 'No.', 'Good night.', 'I love you.', 'Who are you?', 'I do not know.', 'Help me!', 'Where is the cat?', 'Sleep well.', 'Happy birthday!', 'Glory to Cthulhu!', 'The stars are right.', 'Cthulhu sleeps.', 'Do not be afraid.', 'I see you.', 'Come here!', 'Open the gate!', 'The sea remembers.', 'I am a witch.', 'We are waiting.'] },
  ru: { path: 'ru/dictionary/', up: '../../', title: 'Ктувийский словарь: 3300 слов и фразы на языке Ктулху', desc: 'Как сказать «привет», «спасибо» или «я люблю тебя» на ктувийском, языке Ктулху, и полный русско-ктувийский словарь.', h1: 'Ктувийский словарь', intro: n => `Частые фразы и все слова ктувийского языка, латиницей и кириллицей. Всего слов: ${n}.`, back: 'Переводчик', phrases: 'Частые фразы', words: 'Все слова', find: 'Найти слово', none: 'Ничего не нашлось. Переводчик может придумать для этого новое слово.', other: 'English', locale: 'ru',
    list: ['Привет!', 'Спасибо.', 'Да.', 'Нет.', 'Спокойной ночи.', 'Я люблю тебя.', 'Кто ты?', 'Я не знаю.', 'Помоги мне!', 'Где кот?', 'Слава Ктулху!', 'Ктулху спит.', 'Не бойся.', 'Я вижу тебя.', 'Иди сюда!', 'Открой ворота!', 'Море помнит.', 'Я ведьма.', 'Мы ждём.'] },
};
let T;
export function renderDictionary(lang) {
  T ??= make(); const t = TEXT[lang], o = TEXT[lang === 'en' ? 'ru' : 'en'], url = HOME + t.path;
  const words = T.dict.map(e => ({ m: e[lang].join(', '), w: e.word, c: toCyr(e.word) })).sort((a, b) => a.m.localeCompare(b.m, t.locale));
  const groups = new Map(); for (const x of words) { const k = x.m[0].toUpperCase().replace('Ё', 'Е'); groups.set(k, [...(groups.get(k) || []), x]); }
  const row = x => `<li>${esc(x.m)} <b lang="und">${esc(x.w)}</b> <i lang="und">${esc(x.c)}</i></li>`;
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(t.title)}</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${HOME + TEXT.en.path}">
<link rel="alternate" hreflang="ru" href="${HOME + TEXT.ru.path}">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(t.title)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${HOME}preview.png">
<meta name="theme-color" content="#0b2730">
<link rel="icon" href="${t.up}icon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${t.up}style.css">
</head>
<body class="dict">
<header>
  <nav><a href="${lang === 'ru' ? t.up + 'ru/' : t.up}">${t.back}</a><a href="${t.up + o.path}" hreflang="${o.locale}" lang="${o.locale}">${t.other}</a></nav>
  <h1>${t.h1}</h1>
  <p>${esc(t.intro(words.length))}</p>
</header>
<main>
<section><h2>${t.phrases}</h2>
<ul class="phrases">
${t.list.map(s => { const r = T.toCth(s, lang); return row({ m: s, w: r.latin, c: r.cyr }); }).join('\n')}
</ul></section>
<section><h2>${t.words}</h2>
<input id="find" type="search" placeholder="${t.find}" aria-label="${t.find}" hidden>
<p id="none" role="status" hidden>${t.none}</p>
${[...groups].map(([k, l]) => `<div class="letter"><h3>${k}</h3>\n<ul>\n${l.map(row).join('\n')}\n</ul></div>`).join('\n')}
</section>
</main>
<script type="module" src="${t.up}dictionary.mjs"></script>
</body>
</html>
`;
}
