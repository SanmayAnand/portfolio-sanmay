// Shared by every page: ticker, gliding anchors, slicing headings, blade cursor, top bar, résumé popup.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
const OUT = 'cubic-bezier(.16,1,.3,1)';

/* One rAF loop for the whole site. */
const tickers = new Set(); let lastT = performance.now();
(function loop(now) { const dt = Math.min((now - lastT) / 1000, .1); lastT = now; for (const f of tickers) f(Math.max(dt, 0), now); requestAnimationFrame(loop); })(lastT);
window.App = { tickers, clamp, $, $$ }; const page = $('#page');
const visible = new WeakMap(), visIO = new IntersectionObserver(es => es.forEach(e => visible.set(e.target, e.isIntersecting)));
App.watch = el => (visIO.observe(el), () => visible.get(el) === true && !document.hidden);

/* ---- anchors: scripted, so they glide the same with system animations off ---- */
let gliding = 0, glideUntil = 0;
function glide(y) {
  const from = scrollY, dist = y - from, t0 = performance.now(), dur = clamp(Math.abs(dist) / 4, 450, 1100), id = ++gliding; glideUntil = performance.now() + dur + 250;
  (function step(t) { if (id !== gliding) return; const p = clamp((t - t0) / dur), e = 1 - Math.pow(1 - p, 4); scrollTo(0, from + dist * e); if (p < 1) requestAnimationFrame(step); })(t0);
}
App.glideTo = el => glide(el.id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY - (el.matches('.game,.card') ? 0 : el.matches('section') ? 0 : 90));
for (const ev of ['wheel', 'touchstart']) addEventListener(ev, () => { gliding++; glideUntil = 0; }, { passive: true });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const el = $(a.getAttribute('href')); if (!el) return;
  e.preventDefault(); closeMenu(); history.replaceState(null, '', a.hash); App.glideTo(el);
  el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); el.style.outline = 'none';
});

/* ---- slicing headings along the real path of the pointer ---- */
function slice(el, ax, ay, bx, by) {
  if (el.classList.contains('cutting')) return;
  const w = el.offsetWidth, h = el.offsetHeight;
  if (ax === undefined) { ax = 0; ay = h * .74; bx = w; by = h * .3; }
  const text = el.textContent, c = getComputedStyle(el).color, L = 4000, d = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / d, uy = (by - ay) / d, nx = -uy, ny = ux, P = (x, y) => `${x.toFixed(1)}px ${y.toFixed(1)}px`;
  el.style.setProperty('--c', c); el.classList.add('cutting');
  const parts = [1, -1].map(s => {
    const half = document.createElement('span'); half.className = 'half'; half.setAttribute('aria-hidden', 'true'); half.textContent = text;
    half.style.clipPath = `polygon(${P(ax - ux * L, ay - uy * L)},${P(ax + ux * L, ay + uy * L)},${P(ax + ux * L + nx * L * s, ay + uy * L + ny * L * s)},${P(ax - ux * L + nx * L * s, ay - uy * L + ny * L * s)})`;
    el.append(half);
    const g = Math.min(h * .16, 26), t = `translate(${(nx * g * s + ux * g * 1.1 * s).toFixed(1)}px,${(ny * g * s + uy * g * 1.1 * s).toFixed(1)}px) rotate(${s * .8}deg)`;
    return [half, half.animate([{ transform: 'none' }, { transform: t, offset: .22, easing: 'cubic-bezier(.3,0,.2,1)' }, { transform: t, offset: .5, easing: 'cubic-bezier(.5,0,.1,1.25)' }, { transform: 'none' }], { duration: 820, easing: OUT })];
  });
  const line = document.createElement('span'); line.className = 'cutline'; line.setAttribute('aria-hidden', 'true');
  const ext = 70; line.style.cssText = `left:${ax - ux * ext}px;top:${ay - uy * ext - 2}px;width:${d + ext * 2}px`;
  el.append(line);
  const rot = `rotate(${Math.atan2(uy, ux)}rad)`;
  line.animate([{ transform: rot + ' scale(0,1)' }, { transform: rot + ' scale(1,1)', offset: .4 }, { transform: rot + ' scale(1,0)' }], { duration: 340, easing: 'ease-out', fill: 'forwards' });
  parts[0][1].finished.catch(() => {}).then(() => { parts.forEach(p => p[0].remove()); line.remove(); el.classList.remove('cutting'); });
}
for (const el of $$('[data-slice]')) {
  let inn = null;
  const loc = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, performance.now(), r]; };
  el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') inn = loc(e); });
  el.addEventListener('pointerleave', e => {
    if (!inn || e.pointerType !== 'mouse') return; const o = loc(e), d = Math.hypot(o[0] - inn[0], o[1] - inn[1]), ms = o[2] - inn[2];
    if (ms < 420 && d > o[3].height * .5 && d / ms > .5) slice(el, inn[0], inn[1], o[0], o[1]); inn = null;
  });
  el.addEventListener('click', e => { const [x, y] = loc(e), a = Math.random() * 1.2 - .6; slice(el, x - Math.cos(a) * 160, y - Math.sin(a) * 160, x + Math.cos(a) * 160, y + Math.sin(a) * 160); });
}

/* ---- blade cursor: tip on the pointer, body swinging round to follow the heading ---- */
const TONES = { dark: ['#ff5b22', '#ffb81c'], pale: ['#ff5b22', '#170a12'], hot: ['#170a12', '#fff0df'], game: ['#fff0df', '#ffb81c'] };
const ptr = App.ptr = { x: innerWidth / 2, y: innerHeight / 2, vx: 0, vy: 0, seen: false };
if (matchMedia('(any-hover:hover) and (any-pointer:fine)').matches) {
  const cur = $('#cursor'), label = $('#cursorLabel'), tc = $('#trail'), g = tc.getContext('2d');
  let ang = -.6, angV = 0, stretch = 0, px = ptr.x, py = ptr.y, pts = [], dirty = null, dpr = 1, tone = '#ff5b22', edge = '#fff0df', inGame = false, labelOn = false, lx = 0, ly = 0;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 1.5); tc.width = innerWidth * dpr; tc.height = innerHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);
  const under = el => {
    if (!el || !el.closest) return;
    [tone, edge] = TONES[el.closest('[data-tone]')?.dataset.tone] || TONES.dark;
    inGame = !!el.closest('#game');
    const go = el.closest('a,button,input,label'); cur.classList.toggle('hot', !!go);
    let txt = ''; if (el.id === 'hold' || el.id === 'crystal') txt = el.id === 'crystal' && ptr.x < innerWidth * .5 ? '' : 'Hold'; else if (el.closest('[data-slice]')) txt = 'Slice'; else if (go?.target === '_blank') txt = 'Open'; else if (el.id === 'labCanvas') txt = 'Paint';
    labelOn = !!txt; if (txt) label.textContent = txt; label.classList.toggle('show', labelOn);
  };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') { root.classList.remove('blade'); ptr.seen = false; return; }
    if (!ptr.seen) { ptr.seen = true; root.classList.add('blade'); px = e.clientX; py = e.clientY; under(e.target); }
    cur.classList.remove('gone'); label.classList.remove('gone');
    const list = e.getCoalescedEvents?.() || []; const now = performance.now();
    for (const c of list.length ? list : [e]) pts.push([c.clientX, c.clientY, now]);
    ptr.x = e.clientX; ptr.y = e.clientY;
  }, { passive: true });
  document.addEventListener('pointerover', e => under(e.target));
  document.addEventListener('mouseleave', () => { cur.classList.add('gone'); label.classList.add('gone'); pts = []; });
  $('#resumeFrame').addEventListener('mouseenter', () => cur.classList.add('gone'));

  tickers.add((dt, now) => {
    if (!ptr.seen || !dt) return;
    const vx = (ptr.x - px) / dt, vy = (ptr.y - py) / dt; px = ptr.x; py = ptr.y;
    ptr.vx += (vx - ptr.vx) * (1 - Math.exp(-26 * dt)); ptr.vy += (vy - ptr.vy) * (1 - Math.exp(-26 * dt));
    const sp = Math.hypot(ptr.vx, ptr.vy), go = clamp(sp / 500);
    const want = sp > 60 ? Math.atan2(ptr.vy, ptr.vx) + Math.PI / 2 : -.6;        // rest like an ordinary arrow
    let diff = ((want - ang) % TAU + TAU * 1.5) % TAU - Math.PI;
    const K = sp > 60 ? 260 + go * 700 : 90; const sub = Math.ceil(dt * 240);
    for (let i = 0; i < sub; i++) { const h = dt / sub; angV += (diff * K - angV * 2 * Math.sqrt(K) * .72) * h; ang += angV * h; diff -= angV * h; }
    stretch += (clamp(sp / 3200) - stretch) * (1 - Math.exp(-18 * dt));
    cur.style.transform = `translate3d(${ptr.x}px,${ptr.y}px,0) rotate(${ang}rad) scale(${1 - stretch * .3},${1 + stretch * .75})`;
    if (labelOn) { lx = ptr.x + 26; ly = ptr.y + 26; if (lx > innerWidth - 90) lx = ptr.x - 90; if (ly > innerHeight - 40) ly = ptr.y - 50; label.style.transform = `translate3d(${lx}px,${ly}px,0)`; }

    // ribbon
    if (dirty) { g.clearRect(...dirty); dirty = null; }
    const life = 190; while (pts.length && now - pts[0][2] > life) pts.shift(); if (pts.length > 90) pts.splice(0, pts.length - 90);
    if (pts.length > 2 && !inGame) dirty = ribbon(g, pts, now, life, 3 + go * 7, tone, edge);

    App.onBlade?.(sp);
  });
}
/* Tapered ribbon through timed points. Returns the rectangle it touched so only that is cleared. */
function ribbon(g, pts, now, life, width, fill, core) {
  const n = pts.length, A = [], B = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < n; i++) {
    const [x, y, t] = pts[i], a = pts[Math.max(0, i - 2)], b = pts[Math.min(n - 1, i + 2)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    const w = width * Math.min(i / n, clamp(1 - (now - t) / life)) * (i > n - 4 ? (n - i) / 4 : 1);
    A.push([x - dy * w, y + dx * w]); B.push([x + dy * w, y - dx * w]);
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  g.beginPath(); A.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); for (let i = n - 1; i >= 0; i--) g.lineTo(...B[i]); g.closePath(); g.fillStyle = fill; g.fill();
  g.beginPath(); for (let i = n >> 1; i < n; i++) i === n >> 1 ? g.moveTo(pts[i][0], pts[i][1]) : g.lineTo(pts[i][0], pts[i][1]); g.strokeStyle = core; g.lineWidth = Math.max(1, width * .22); g.lineJoin = g.lineCap = 'round'; g.stroke();
  const m = width + 6; return [x0 - m, y0 - m, x1 - x0 + m * 2, y1 - y0 + m * 2];
}
App.ribbon = ribbon;

/* ---- click: a small cut, a few drops of juice, and the blade jabs ---- */
{
  const jab = $('#cursor svg'); let flip = 1, live = 0;
  const splash = (x, y, target) => {
    if (live > 5 || !target.closest || target.closest('#game,#hold,#labCanvas,input')) return; // those have their own feedback
    const [tone, edge] = TONES[target.closest('[data-tone]')?.dataset.tone] || TONES.dark, box = document.createElement('div'), a = -.5 * flip + (Math.random() - .5) * .5; flip = -flip; live++;
    box.className = 'splash'; box.setAttribute('aria-hidden', 'true'); box.style.cssText = `left:${x}px;top:${y}px`; document.body.append(box);
    const bit = (cls, color, frames, ms, easing) => { const i = document.createElement('i'); i.className = cls; i.style.background = color; box.append(i); return i.animate(frames, { duration: ms, easing, fill: 'both' }); };
    const r = `rotate(${a}rad)`;
    bit('cut', edge, [{ transform: r + ' scale(0,1)' }, { transform: r + ' scale(1,1)', offset: .35 }, { transform: r + ' scale(1.1,0)' }], 300, 'ease-out');
    const drops = Array.from({ length: 8 }, (_, i) => {
      const side = i % 2 ? 1 : -1, d = a + side * (Math.PI / 2 + (Math.random() - .5) * 1.7), far = 24 + Math.random() * 34, s = .5 + Math.random() * .8, dx = Math.cos(d) * far, dy = Math.sin(d) * far, spin = `rotate(${d}rad)`;
      return bit('drop', i % 4 === 3 ? edge : tone, [{ transform: `translate(0,0) ${spin} scale(${s * 1.7},${s * .7})`, easing: OUT }, { transform: `translate(${dx}px,${dy}px) ${spin} scale(${s})`, offset: .55, easing: 'ease-in' }, { transform: `translate(${dx * 1.15}px,${dy + 26}px) scale(0)` }], 460 + Math.random() * 160, 'linear');
    });
    Promise.allSettled(drops.map(d => d.finished)).then(() => { box.remove(); live--; });
  };
  addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' || e.button) return; splash(e.clientX, e.clientY, e.target); jab?.animate([{ transform: 'none' }, { transform: 'translateY(-5px) scale(.8,1.12)', offset: .3 }, { transform: 'none' }], { duration: 240, easing: OUT }); }, { capture: true, passive: true });
  // On touch, wait for a real tap so scrolling never sets it off.
  addEventListener('click', e => { if (e.pointerType && e.pointerType !== 'mouse' && e.detail) splash(e.clientX, e.clientY, e.target); }, { capture: true });
}

/* ---- nav, scroll-linked bits ---- */
const nav = $('#nav'), menu = $('#menu'), burger = $('#burger');
function closeMenu() { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.nav')) closeMenu(); });
let travel = 0, tucked = false; const mark = $('#mark'), placeMark = () => { const a = $('a.on', menu); mark.classList.toggle('show', !!a); if (a) { mark.style.setProperty('--x', a.offsetLeft + 'px'); mark.style.setProperty('--w', a.offsetWidth + 'px'); } };
document.fonts.ready.then(placeMark); addEventListener('resize', placeMark);
const links = $$('a[href^="#"]', menu), spots = links.map(a => $(a.hash));
let H = innerHeight, max = 1, tops = [], prevOn = links.length ? -2 : -1, prevAway = false, lastSY = -1, vel = 0;
function measure() {
  H = innerHeight; max = Math.max(1, root.scrollHeight - H); tops = spots.map(s => s.getBoundingClientRect().top + scrollY); lastSY = -1;
}
new ResizeObserver(measure).observe($('main')); addEventListener('resize', measure); measure();
const citrus = $$('.citrus').map(el => ({ el, on: App.watch(el.parentNode), y: 0, k: el.matches('.two,.c-mango') ? -1 : 1 }));
// The text layer sits on top, so notice the blade crossing a slice from the section itself.
citrus.forEach(c => c.el.parentNode.addEventListener('pointermove', e => { const r = c.el.getBoundingClientRect(), inside = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width / 2; if (inside && !c.inside) { c.el.classList.add('cut'); setTimeout(() => c.el.classList.remove('cut'), 750); } c.inside = inside; }, { passive: true }));
tickers.add(dt => {
  const y = scrollY, dy = lastSY < 0 ? 0 : y - lastSY; vel += ((dt ? dy / dt : 0) - vel) * (1 - Math.exp(-8 * dt));
  if (y === lastSY) return; lastSY = y;
  $('#progress').style.transform = `scaleX(${clamp(y / max)})`;
  for (const c of citrus) if (c.on()) c.el.style.setProperty('--turn', (y * .045 * c.k).toFixed(1) + 'deg'); // roll with the page
  let on = -1; tops.forEach((t, i) => { if (y + H * .4 >= t) on = i; }); if (on !== prevOn) { prevOn = on; links.forEach((a, i) => a.classList.toggle('on', i === on)); placeMark(); }
  // Out of the way while reading down, back as soon as you scroll up. Always hidden over the game.
  if (Math.abs(dy) > 1) { travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy; if (travel > 60) tucked = true; else if (travel < -12) tucked = false; } if (y < 120 || performance.now() < glideUntil) tucked = false;
  const away = (tops.length && y > tops[tops.length - 1] - H * .35) || (tucked && !menu.classList.contains('open')); if (away !== prevAway) { prevAway = away; nav.classList.toggle('away', away); if (away) closeMenu(); }
});

/* ---- headings cut themselves once as they arrive ---- */
const h2IO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { h2IO.unobserve(e.target); setTimeout(() => slice(e.target), 120); } }), { rootMargin: '0px 0px -28% 0px' });
$$('h2[data-slice]').forEach(el => h2IO.observe(el));

/* ---- magnetic buttons ---- */
$$('[data-magnet]').forEach(b => {
  b.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = b.getBoundingClientRect(); b.style.transition = 'background .2s,color .2s'; b.style.translate = `${(e.clientX - r.left - r.width / 2) * .22}px ${(e.clientY - r.top - r.height / 2) * .35}px`; });
  b.addEventListener('pointerleave', () => { b.style.transition = 'translate .6s ' + OUT + ',background .2s,color .2s'; b.style.translate = '0 0'; });
});

/* ---- copy a citation ---- */
$$('[data-copy]').forEach(b => { const was = b.textContent; b.addEventListener('click', async () => { try { await navigator.clipboard.writeText(b.dataset.text); b.textContent = b.dataset.copy; } catch { b.textContent = 'Copy failed'; } setTimeout(() => b.textContent = was, 1600); }); });

/* ---- résumé popup ---- */
{
  const o = $('#resumeOverlay'), f = $('#resumeFrame'); let back;
  const open = e => { back = e.currentTarget; if (!f.src) f.src = 'Sanmay_Anand_Resume.pdf#view=FitH'; o.classList.add('open'); document.body.style.overflow = 'hidden'; page.inert = true; $('#resumeClose').focus(); };
  const close = () => { if (!o.classList.contains('open')) return; o.classList.remove('open'); document.body.style.overflow = ''; page.inert = false; back?.focus({ preventScroll: true }); };
  $$('[data-open-resume]').forEach(b => b.addEventListener('click', open));
  $('#resumeClose').addEventListener('click', close); o.addEventListener('click', e => { if (e.target === o) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { close(); closeMenu(); } });
}
