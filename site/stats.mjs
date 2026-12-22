// Счётчик посещений GoatCounter: без cookies. Введённый текст сюда не передаётся, только название действия.
// Работает лишь на основном адресе, чтобы локальные запуски и чужие копии не попадали в статистику.
const on = location.hostname === 'nmoneta.github.io', sent = new Set(), queue = [];
const send = name => window.goatcounter.count({ path: name, title: name, referrer: '', event: true });

if (on) {
  const s = document.createElement('script');
  s.async = true; s.crossOrigin = 'anonymous'; s.dataset.goatcounter = 'https://cthuvian123.goatcounter.com/count';
  s.src = 'https://gc.zgo.at/count.v5.js'; s.integrity = 'sha384-atnOLvQb9t+jTSipvd75X2yginT4PjVbqDdlJAmxMm+wYElFmeR6EmLP5bYeoRVQ';
  s.onload = () => queue.splice(0).forEach(send); document.head.append(s);
}
/** Каждое действие считается один раз за посещение. */
export function stat(name) { if (!on || sent.has(name)) return; sent.add(name); if (window.goatcounter?.count) send(name); else queue.push(name); }
