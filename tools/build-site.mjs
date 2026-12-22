// Собирает папку dist/ для GitHub Pages: npm run build
import fs from 'node:fs'; import path from 'node:path'; import { renderPage, HOME } from './render-page.mjs'; import { renderDictionary } from './render-dictionary.mjs';
const root = path.join(import.meta.dirname, '..'), out = path.join(root, 'dist'), cp = (a, b) => fs.cpSync(path.join(root, a), path.join(out, b), { recursive: true });
fs.rmSync(out, { recursive: true, force: true });
for (const f of fs.readdirSync(path.join(root, 'site'))) if (f !== 'server.mjs') cp('site/' + f, f);
cp('src', 'src'); for (const f of ['dictionary.json', 'ru-morph.json', 'ru-guess.json', 'NOTICE.md']) cp('data/' + f, 'data/' + f); cp('LICENSE', 'LICENSE');
const html = fs.readFileSync(path.join(root, 'site/index.html'), 'utf8'); fs.mkdirSync(path.join(out, 'ru'));
fs.writeFileSync(path.join(out, 'index.html'), renderPage(html, 'en')); fs.writeFileSync(path.join(out, 'ru/index.html'), renderPage(html, 'ru'));
for (const [dir, lang] of [['dictionary', 'en'], ['ru/dictionary', 'ru']]) { fs.mkdirSync(path.join(out, dir)); fs.writeFileSync(path.join(out, dir, 'index.html'), renderDictionary(lang)); }
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', 'ru/', 'dictionary/', 'ru/dictionary/'].map(p => `  <url><loc>${HOME}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log('dist/ готова');
