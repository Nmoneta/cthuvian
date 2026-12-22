// Печатает все допустимые односложные корни (латиница, кириллица), чтобы заранее отсеять обычные слова.
import { ON_SIMPLE, ON_COMPLEX, CODA_SIMPLE, CODA_COMPLEX, VOWELS, toCyr } from '../src/phono.mjs';
for (const o of ['', ...ON_SIMPLE, ...ON_COMPLEX]) for (const v of VOWELS) for (const c of ['', ...CODA_SIMPLE, ...CODA_COMPLEX]) { const w = o + v + c; if (w.length > 2) console.log(w + ' ' + toCyr(w)); }
