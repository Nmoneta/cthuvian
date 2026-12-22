// Вписывает надписи в site/index.html, чтобы страницу могли прочитать поисковики и люди без скриптов.
import { S } from '../site/text.mjs';
export const HOME = 'https://nmoneta.github.io/cthuvian/';
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
export function renderPage(html, lang) {
  const t = S[lang], url = HOME + (lang === 'ru' ? 'ru/' : ''), swap = (re, to) => { if (!re.test(html)) throw Error('не найдено: ' + re); html = html.replace(re, to); };
  html = html.replace(/(<(\w+)[^>]*\sdata-t="(\w+)"[^>]*>)[^<]*(<\/\2>)/g, (m, open, tag, key, close) => { if (!t[key]) throw Error('нет надписи ' + key); return open + esc(t[key]) + close; });
  swap(/<title><\/title>/, () => `<title>${esc(t.page)}</title>`); swap(/(name="description" content=")/, (m, a) => a + esc(t.desc)); swap(/(og:title" content=")/, (m, a) => a + esc(t.page)); swap(/(og:description" content=")/, (m, a) => a + esc(t.desc));
  swap(/(rel="canonical" href=")[^"]*/, (m, a) => a + url); swap(/(og:url" content=")[^"]*/, (m, a) => a + url);
  swap(/data-href="grammar"/, `data-href="grammar" href="https://github.com/Nmoneta/cthuvian/blob/main/docs/${lang === 'ru' ? '' : 'en/'}2-grammar.md"`); swap(/data-href="dictionary"/, `data-href="dictionary" href="${lang === 'ru' ? 'ru/' : ''}dictionary/"`);
  if (lang === 'ru') { swap(/<html lang="en">/, '<html lang="ru" data-ui="ru">'); swap(/<meta charset="utf-8">/, '<meta charset="utf-8">\n<base href="../">'); swap(/Lhun ph'fhtagn\./, "Лхун пх'фхтагн."); }
  return html;
}
