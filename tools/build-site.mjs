// Собирает папку dist/ для GitHub Pages: npm run build
import fs from 'node:fs'; import path from 'node:path';
const root = path.join(import.meta.dirname, '..'), out = path.join(root, 'dist'), cp = (a, b) => fs.cpSync(path.join(root, a), path.join(out, b), { recursive: true });
fs.rmSync(out, { recursive: true, force: true });
for (const f of fs.readdirSync(path.join(root, 'site'))) if (f !== 'server.mjs') cp('site/' + f, f);
cp('src', 'src'); for (const f of ['dictionary.json', 'ru-morph.json', 'ru-guess.json', 'NOTICE.md']) cp('data/' + f, 'data/' + f); cp('LICENSE', 'LICENSE');
console.log('dist/ готова');
