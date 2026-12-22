// Ночное море в манере гравюры: всё нарисовано линиями разной толщины.
// «Lhun ph'fhtagn» — луна спит. Пока человек печатает, она открывает глаз.
const C = { skyTop: '#0b2730', sky: '#164650', sea: '#0c2d36', deep: '#0a222a', line: '134,181,170', moon: '#eadf9f', moonRGB: '234,223,159', ink: '#13272c', blood: '#ef8562', flesh: '#0d323b' };
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), s = v => v * v * (3 - 2 * v), u = s(x - i), v = s(y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
const cloud = (x, y) => noise(x, y) * 0.6 + noise(x * 2.1, y * 2.3) * 0.3 + noise(x * 4.3, y * 4.1) * 0.1;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

export function startScene(canvas, panel, header) {
  const ctx = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)');
  let calm = 0, W = 0, H = 0, dpr = 1, back = null, face = null, moon = { x: 0, y: 0, r: 0 }, horizon = 0, arms = [];
  let open = 0, target = 0, awakeUntil = 0, blink = 0, look = { x: 0, y: 0 }, aim = { x: -0.5, y: 0.5 }, frame = 0, lastT = 0;

  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w * dpr); c.height = Math.ceil(h * dpr); const g = c.getContext('2d'); g.scale(dpr, dpr); return [c, g]; };
  /** Горизонтальная линия, толщину которой задаёт th(x). */
  const stripe = (g, x0, x1, step, yAt, th) => { const top = [], low = []; for (let x = x0; x <= x1; x += step) { const y = yAt(x), t = th(x) / 2; top.push([x, y - t]); low.push([x, y + t]); } g.beginPath(); top.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); low.reverse().forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fill(); };

  function paintBack() {
    let g; [back, g] = layer(W, H);
    const sky = g.createLinearGradient(0, 0, 0, horizon); sky.addColorStop(0, C.skyTop); sky.addColorStop(1, C.sky); g.fillStyle = sky; g.fillRect(0, 0, W, horizon);
    const sea = g.createLinearGradient(0, horizon, 0, H); sea.addColorStop(0, C.sea); sea.addColorStop(1, C.deep); g.fillStyle = sea; g.fillRect(0, horizon, W, H - horizon);
    const glow = g.createRadialGradient(moon.x, moon.y, moon.r * 0.9, moon.x, moon.y, moon.r * 3.4); glow.addColorStop(0, `rgba(${C.moonRGB},.26)`); glow.addColorStop(1, `rgba(${C.moonRGB},0)`); g.fillStyle = glow; g.fillRect(0, 0, W, horizon);
    const sp = 5; g.fillStyle = `rgba(${C.line},.5)`;
    for (let y = 2; y < horizon; y += sp) stripe(g, 0, W + 6, 6, x => y + Math.sin(x * 0.006 + y * 0.02) * 1.4, x => {
      const d = Math.hypot(x - moon.x, y - moon.y) / moon.r, c = cloud(x * 0.0042, y * 0.02 + 7), quiet = mix(0.45, 1, smooth(W * 0.3, W * 0.62, x));
      return sp * clamp(0.03 + 0.5 * Math.exp(-(d - 1) * 0.9) + 0.55 * smooth(0.45, 0.8, c), 0, 0.72) * quiet;
    });
    for (let y = horizon + 2, k = 0; y < H; k++) {
      const gap = 4 + k * 0.32, amp = 0.6 + k * 0.2, fade = (1 - 0.8 * smooth(calm - 60, calm + 80, y)) * (1 - smooth(calm + 40, H - 12, y)); g.fillStyle = `rgba(${C.line},${0.5 * fade})`;
      stripe(g, 0, W + 6, 6, x => y + Math.sin(x * (0.03 - Math.min(k, 40) * 0.0004) + k * 1.9) * amp, x => gap * clamp(0.05 + 0.5 * smooth(0.42, 0.8, cloud(x * 0.011, k * 0.8))));
      g.fillStyle = `rgba(${C.moonRGB},${0.75 * fade})`; const reach = moon.r * (0.55 + k * 0.05);
      stripe(g, Math.max(0, moon.x - reach * 1.6), Math.min(W, moon.x + reach * 1.6), 5, x => y + Math.sin(x * 0.05 + k * 1.9) * amp, x => gap * 0.75 * Math.exp(-(((x - moon.x) / reach) ** 2) * 2.2) * smooth(0.3, 0.62, cloud(x * 0.03, k * 1.3)));
      y += gap;
    }
  }
  function paintFace() {
    const r = moon.r, s = r * 2 + 8; let g; [face, g] = layer(s, s); g.translate(s / 2, s / 2);
    g.fillStyle = C.moon; g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill(); g.clip(); g.fillStyle = C.ink;
    const pits = [[-0.5, -0.52, 0.17], [0.34, -0.66, 0.12], [0.66, -0.3, 0.1], [-0.72, 0.02, 0.1], [0.5, 0.62, 0.15], [-0.28, 0.72, 0.13], [0.02, -0.82, 0.07]], sp = Math.max(3, r / 30);
    for (let y = -r; y < r; y += sp) stripe(g, -r, r, 3, () => y, x => {
      const u = x / r, v = y / r, shade = smooth(0.35, 1.25, Math.hypot(u - 0.32, v + 0.34)) * 0.8; let pit = 0;
      for (const [a, b, q] of pits) { const d = Math.hypot(u - a, v - b) / q; if (d < 1.15) pit = Math.max(pit, d < 1 ? 0.2 + 0.4 * smooth(-0.6, 0.8, (u - a + v - b) / q) : 0); }
      return sp * clamp(shade + pit + (cloud(u * 4 + 9, v * 4 + 3) - 0.5) * 0.35, 0, 0.8);
    });
  }
  function paintMoon() {
    const { x, y, r } = moon, w = r * 0.68, low = r * 0.44, up = mix(low, -r * 0.74, open), lid = (g, c) => { g.moveTo(-w, 0); g.quadraticCurveTo(0, c, w, 0); };
    ctx.drawImage(face, x - face.width / dpr / 2, y - face.height / dpr / 2, face.width / dpr, face.height / dpr);
    ctx.save(); ctx.translate(x, y + r * 0.04); ctx.lineCap = 'round';
    // веко: гладкая светлая складка вокруг глаза
    ctx.save(); ctx.scale(1, 0.62); const soft = ctx.createRadialGradient(0, 0, w * 0.55, 0, 0, w * 1.25); soft.addColorStop(0, C.moon); soft.addColorStop(1, `rgba(${C.moonRGB},0)`); ctx.fillStyle = soft; ctx.beginPath(); ctx.arc(0, 0, w * 1.25, 0, 7); ctx.fill(); ctx.restore();
    ctx.strokeStyle = C.ink; ctx.lineWidth = r * 0.012;
    for (let i = 1; i < 6; i++) { const e = w * (1.04 - i * 0.03), ey = -r * 0.05 * i; ctx.globalAlpha = 0.8 - i * 0.11; ctx.beginPath(); ctx.moveTo(-e, ey); ctx.quadraticCurveTo(0, mix(-r * 0.62 - i * r * 0.1, -r * 0.84 - i * r * 0.05, open), e, ey); ctx.stroke(); }
    ctx.globalAlpha = 1;
    if (open > 0.02) {
      ctx.save(); ctx.beginPath(); lid(ctx, low); ctx.quadraticCurveTo(0, up, -w, 0); ctx.clip();
      ctx.fillStyle = C.ink; ctx.fillRect(-r, -r, 2 * r, 2 * r);
      const ir = r * 0.31, ix = look.x * r * 0.24, iy = look.y * r * 0.09 - r * 0.05; ctx.translate(ix, iy);
      ctx.fillStyle = C.blood; ctx.beginPath(); ctx.arc(0, 0, ir, 0, 7); ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = r * 0.011;
      for (let i = 0; i < 64; i++) { const a = i / 64 * Math.PI * 2, q = 0.62 + hash(i, 3) * 0.24; ctx.beginPath(); ctx.moveTo(Math.cos(a) * ir, Math.sin(a) * ir); ctx.lineTo(Math.cos(a) * ir * q, Math.sin(a) * ir * q); ctx.stroke(); }
      ctx.fillStyle = C.ink; const pw = ir * 0.78, ph = ir * 0.24; ctx.beginPath(); ctx.roundRect(-pw, -ph, pw * 2, ph * 2, ph); ctx.fill(); // зрачок осьминога
      ctx.fillStyle = C.moon; ctx.beginPath(); ctx.arc(ir * 0.36, -ir * 0.42, ir * 0.13, 0, 7); ctx.fill(); ctx.restore();
    }
    ctx.strokeStyle = C.ink; ctx.lineWidth = r * 0.036; ctx.beginPath(); lid(ctx, up); ctx.stroke(); ctx.lineWidth = r * 0.022; ctx.beginPath(); lid(ctx, low); ctx.stroke();
    for (let i = -4; i <= 4; i++) { const k = (i / 4.7 + 1) / 2, bx = mix(-w, w, k), by = 2 * k * (1 - k) * low, n = r * (0.27 - Math.abs(i) * 0.012) * (1 - open * 0.45); ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(bx - r * 0.022, by); ctx.quadraticCurveTo(bx + i * r * 0.004, by + n * 0.7, bx + i * r * 0.05, by + n); ctx.quadraticCurveTo(bx + i * r * 0.012 + r * 0.03, by + n * 0.5, bx + r * 0.022, by); ctx.fill(); }
    ctx.restore();
  }
  function paintArm(a, t) {
    const n = 84, step = a.len / n, pts = []; let x = a.x, y = a.y, ang = -Math.PI / 2 + a.lean;
    for (let i = 0; i <= n; i++) { const s = i / n; pts.push({ x, y, ang, w: a.w * (0.06 + 0.94 * (1 - s) ** 0.85) }); ang = -Math.PI / 2 + a.lean + a.bend * Math.sin(s * 2.6) + a.curl * s ** 3.2 + Math.sin(t * 0.00055 + a.x * 0.01 + s * 3.4) * 0.17 * s; x += Math.cos(ang) * step; y += Math.sin(ang) * step; }
    const at = (p, k) => [p.x + Math.cos(p.ang + Math.PI / 2) * p.w * k, p.y + Math.sin(p.ang + Math.PI / 2) * p.w * k], inner = Math.sign(a.curl), lit = Math.sign(moon.x - a.x) || 1;
    ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...at(p, -1)) : ctx.moveTo(...at(p, -1)))); [...pts].reverse().forEach(p => ctx.lineTo(...at(p, 1))); ctx.closePath(); ctx.fillStyle = C.flesh; ctx.fill(); ctx.strokeStyle = C.skyTop; ctx.lineWidth = 3; ctx.stroke();
    ctx.lineCap = 'round';
    // штрихи поперёк щупальца, длиннее со стороны луны
    for (let i = 1; i < n; i++) { const p = pts[i], b = p.w * 0.35, side = Math.cos(p.ang + Math.PI / 2) * lit > 0 ? 1 : -1, reach = 0.75 + hash(i, a.x) * 0.55; ctx.beginPath(); for (let j = 0; j <= 6; j++) { const k = side * (1 - reach * j / 6), [px, py] = at(p, k), bow = b * (1 - k * k); ctx[j ? 'lineTo' : 'moveTo'](px + Math.cos(p.ang) * bow, py + Math.sin(p.ang) * bow); } ctx.strokeStyle = `rgba(${C.line},.9)`; ctx.lineWidth = Math.max(0.6, Math.min(1.7, step * 0.34)); ctx.stroke(); }
    for (const k of [-1, 1]) { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(...at(p, k)) : ctx.moveTo(...at(p, k)))); ctx.strokeStyle = `rgba(${C.line},1)`; ctx.lineWidth = 1.3; ctx.stroke(); }
    for (let i = 4, q; i < n - 3; i += Math.max(2, Math.round(q * 2.1 / step))) { const p = pts[i]; q = p.w * 0.36; const [sx, sy] = at(p, inner * 0.72); ctx.save(); ctx.translate(sx, sy); ctx.rotate(p.ang); ctx.beginPath(); ctx.ellipse(0, 0, q, q * 0.74, 0, 0, 7); ctx.fillStyle = C.moon; ctx.fill(); ctx.beginPath(); ctx.ellipse(0, 0, q * 0.48, q * 0.34, 0, 0, 7); ctx.fillStyle = C.ink; ctx.fill(); ctx.restore(); }
    // круги на воде у основания
    for (let i = 0; i < 4; i++) { const w = a.w * (1.35 + i * 0.6) + Math.sin(t * 0.001 + i) * 2; ctx.beginPath(); ctx.ellipse(a.x, a.y - 3 + i * 3, w, w * 0.17, 0, 0.05 + i * 0.12, Math.PI - 0.05 - i * 0.2); ctx.strokeStyle = `rgba(${C.line},${0.95 - i * 0.2})`; ctx.lineWidth = 1.8 - i * 0.3; ctx.stroke(); }
  }
  function layout() {
    const p = panel.getBoundingClientRect(), h = header.getBoundingClientRect(), top = p.top + scrollY, wide = innerWidth > 760, w = document.documentElement.clientWidth;
    const nh = Math.round(Math.max(innerHeight, top + (wide ? p.height + 200 : 420))), nd = Math.min(2, devicePixelRatio || 1);
    if (w === W && nh === H && nd === dpr && Math.abs(horizon - (top - (wide ? 52 : 40))) < 1) return;
    W = w; H = nh; dpr = nd; canvas.width = W * dpr; canvas.height = H * dpr; canvas.style.height = H + 'px'; horizon = top - (wide ? 52 : 40); calm = top + p.height;
    const r = wide ? clamp((top - 60) * 0.36, 84, 150) : 70; moon = wide ? { r, x: Math.min(p.right - r * 1.75, W * 0.74), y: top * 0.46 } : { r, x: W - r - 14, y: 150 };
    const L = p.left, R = p.right, base = top + 4;
    arms = wide ? [
      { x: L + p.width * 0.52, y: base - 14, len: r * 1.75, w: r * 0.1, lean: 0.1, bend: -0.5, curl: -5.2 },
      { x: L + p.width * 0.585, y: base, len: r * 2.7, w: r * 0.17, lean: -0.25, bend: 0.55, curl: -6 },
      { x: R - p.width * 0.075, y: base - 12, len: r * 2.5, w: r * 0.15, lean: 0.24, bend: -0.55, curl: 5.6 },
      { x: R - p.width * 0.012, y: base + 4, len: r * 1.6, w: r * 0.11, lean: 0.3, bend: 0.1, curl: 5 },
      ...(L > 90 ? [{ x: L * 0.52, y: top + p.height * 0.8, len: r * 2.7, w: Math.min(r * 0.17, L * 0.14), lean: 0.12, bend: -0.35, curl: 4.6 }, { x: R + (W - R) * 0.52, y: top + p.height * 0.92, len: r * 2.3, w: Math.min(r * 0.16, L * 0.13), lean: -0.1, bend: 0.3, curl: -4.8 }] : []),
    ] : [{ x: W * 0.5, y: base, len: 120, w: 9, lean: -0.1, bend: 0.35, curl: -5.4 }, { x: W * 0.64, y: base, len: 92, w: 7, lean: 0.1, bend: -0.3, curl: -5 }, { x: W - 30, y: base, len: 118, w: 9, lean: 0.1, bend: -0.5, curl: 5.2 }];
    paintBack(); paintFace(); paint(performance.now());
  }
  function paint(t) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.drawImage(back, 0, 0, W, H); paintMoon(); for (const a of arms) paintArm(a, t); }
  function tick(t) {
    frame = requestAnimationFrame(tick); if (t - lastT < 32 || scrollY > H) return; const dt = Math.min(80, t - lastT); lastT = t;
    if (t > awakeUntil) target = 0; else { target = t < blink ? 0 : 1; if (t > blink + 2600 + hash(Math.floor(t / 900), 1) * 3000) blink = t + 130; }
    open += (target - open) * (1 - Math.exp(-dt / (target ? 170 : t < awakeUntil ? 45 : 650))); if (open < 0.004) open = 0;
    look.x += (aim.x - look.x) * 0.12; look.y += (aim.y - look.y) * 0.12; paint(t);
  }
  const run = () => { cancelAnimationFrame(frame); if (!still.matches && !document.hidden) { lastT = performance.now(); frame = requestAnimationFrame(tick); } };
  addEventListener('pointermove', e => { const dx = e.clientX - moon.x, dy = e.clientY + scrollY - moon.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / 260); aim = { x: dx / d * k, y: dy / d * k }; }, { passive: true });
  new ResizeObserver(layout).observe(document.body); addEventListener('resize', layout); document.addEventListener('visibilitychange', run); still.addEventListener('change', () => { run(); paint(0); });
  layout(); run();
  return { wake() { const t = performance.now(); if (t > awakeUntil) blink = t; awakeUntil = t + 5000; if (still.matches) { open = 1; paint(0); clearTimeout(frame); frame = setTimeout(() => { open = 0; paint(0); }, 5000); } } };
}
