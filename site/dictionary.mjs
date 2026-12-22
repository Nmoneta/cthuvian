// Поиск на странице словаря: по переводу и по ктувийскому слову, без учёта регистра и «ё».
import './stats.mjs';
const find = document.querySelector('#find'), none = document.querySelector('#none'), norm = s => s.toLowerCase().replace(/ё/g, 'е').replace(/’/g, "'").trim();
const letters = [...document.querySelectorAll('.letter')].map(box => ({ box, rows: [...box.querySelectorAll('li')].map(li => ({ li, text: norm(li.textContent) })) }));
find.hidden = false;
find.oninput = () => { const q = norm(find.value); let total = 0; for (const { box, rows } of letters) { let n = 0; for (const r of rows) { const hit = r.text.includes(q); r.li.hidden = !hit; n += hit; } box.hidden = !n; total += n; } none.hidden = total > 0; };
