// Shared ticker, opening, blade cursor, slicing headings, and the small toys on each project.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), TAU = Math.PI * 2;
const OUT = 'cubic-bezier(.16,1,.3,1)';

/* One rAF loop for the whole site. */
const tickers = new Set(); let lastT = performance.now();
(function loop(now) { const dt = Math.min((now - lastT) / 1000, .1); lastT = now; for (const f of tickers) f(Math.max(dt, 0), now); requestAnimationFrame(loop); })(lastT);
window.App = { tickers, clamp, $, $$ };
const visible = new WeakMap(), visIO = new IntersectionObserver(es => es.forEach(e => visible.set(e.target, e.isIntersecting)));
App.watch = el => (visIO.observe(el), () => visible.get(el) === true && !document.hidden);

/* ---- anchors: scripted, so they glide the same with system animations off ---- */
let gliding = 0;
function glide(y) {
  const from = scrollY, dist = y - from, t0 = performance.now(), dur = clamp(Math.abs(dist) / 4, 450, 1100), id = ++gliding;
  (function step(t) { if (id !== gliding) return; const p = clamp((t - t0) / dur), e = 1 - Math.pow(1 - p, 4); scrollTo(0, from + dist * e); if (p < 1) requestAnimationFrame(step); })(t0);
}
App.glideTo = el => glide(el.id === 'top' ? 0 : el.getBoundingClientRect().top + scrollY - (el.matches('.game,.card') ? 0 : el.matches('section') ? 0 : 90));
for (const ev of ['wheel', 'touchstart']) addEventListener(ev, () => gliding++, { passive: true });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const el = $(a.getAttribute('href')); if (!el) return;
  e.preventDefault(); closeMenu(); history.replaceState(null, '', a.hash); App.glideTo(el);
  el.setAttribute('tabindex', '-1'); el.focus({ preventScroll: true }); el.style.outline = 'none';
});

/* ---- crystal and opening ---- */
const page = $('#page'), hero = $('#top'), st = Crystal.st;
const glOK = Crystal.init($('#crystal'));
const heroSpot = now => innerWidth > 960 ? Crystal.place(.53, .0, .7, now) : innerWidth > 700 ? Crystal.place(.45, .3, .5, now) : Crystal.place(.0, .47, .5, now);
let opening = root.classList.contains('intro') && glOK, holding = false, charge = 0, done = false;
if (!opening) { root.classList.remove('intro'); heroSpot(true); }
else {
  page.inert = true; if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; scrollTo(0, 0);
  Crystal.place(0, .03, .2, true); st.dim = st.tdim = .34; // dimmed so the name stays readable on top
  const bar = $('#loadBar'); bar.style.transform = 'scaleX(.35)';
  const t0 = performance.now();
  Promise.race([document.fonts.load('40px Dela').then(() => { bar.style.transform = 'scaleX(.75)'; return document.fonts.load('17px Zen'); }), new Promise(r => setTimeout(r, 2500))]).catch(() => {}).then(() => {
    bar.style.transform = 'scaleX(1)';
    setTimeout(() => { root.classList.add('ready'); Crystal.place(0, .03, .8); Crystal.hit(3); }, Math.max(350, 750 - (performance.now() - t0)));
  });
}
addEventListener('resize', () => { if (opening) Crystal.place(0, .03, .8); else heroSpot(); });

const holdBtn = $('#hold');
const press = on => { if (done) return; holding = on; root.classList.toggle('holding', on); };
holdBtn.addEventListener('pointerdown', e => { if (e.button) return; holdBtn.setPointerCapture(e.pointerId); press(true); });
for (const ev of ['pointerup', 'pointercancel', 'blur']) holdBtn.addEventListener(ev, () => press(false));
holdBtn.addEventListener('contextmenu', e => e.preventDefault());
holdBtn.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(true); } });
holdBtn.addEventListener('keyup', () => press(false));
$('#skip').addEventListener('click', enter);
addEventListener('keydown', e => { if (e.key === 'Escape' && opening) enter(); });
addEventListener('wheel', e => { if (opening && root.classList.contains('ready')) { charge += Math.abs(e.deltaY) / 900; } }, { passive: true });

function enter() {
  if (!opening || done) return; done = true; holding = false; st.hold = 1;
  const s = $('#slash'), [a, b, line] = s.children; s.classList.add('on');
  a.style.visibility = b.style.visibility = 'hidden';
  line.style.rotate = `${-Math.atan2(innerHeight * .32, innerWidth) * 180 / Math.PI}deg`;
  line.animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 170, easing: 'ease-in', fill: 'forwards' }).onfinish = () => {
    a.style.visibility = b.style.visibility = ''; opening = false;
    root.classList.remove('intro', 'holding', 'ready'); page.inert = false; $('#opening').remove();
    st.hold = 0; st.tdim = 1; heroSpot(true); st.e = 1.5; st.ev = 0; st.spin = 5;
    line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
    const o = { duration: 900, delay: 90, easing: 'cubic-bezier(.7,0,.15,1)', fill: 'both' };
    a.animate([{ transform: 'none' }, { transform: 'translate(-9%,-85%) rotate(-5deg)' }], o);
    b.animate([{ transform: 'none' }, { transform: 'translate(9%,85%) rotate(-5deg)' }], o).onfinish = () => s.remove();
    setTimeout(() => slice($('h1')), 1050);
  };
}

/* Hold the crystal in the hero for the kaleidoscope again. */
let heroHold = false;
$('#crystal').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.button) heroHold = true; else if (e.pointerType !== 'mouse') Crystal.hit(9); });
for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, () => heroHold = false);
tickers.add(dt => {
  if (opening && !done) {
    charge = clamp(charge + (holding ? dt / 1.5 : -dt / 1.1)); st.hold = charge; $('#holdBar').style.transform = `scaleX(${charge})`;
    if (charge >= 1) enter();
  } else if (!opening) st.hold = clamp(st.hold + (heroHold ? dt / 1.3 : -dt * 1.5));
  if (glOK) Crystal.tick(dt);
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
const ptr = App.ptr = { x: innerWidth / 2, y: innerHeight / 2, vx: 0, vy: 0, seen: false };
if (matchMedia('(any-hover:hover) and (any-pointer:fine)').matches) {
  const cur = $('#cursor'), label = $('#cursorLabel'), tc = $('#trail'), g = tc.getContext('2d');
  let ang = -.6, angV = 0, stretch = 0, px = ptr.x, py = ptr.y, pts = [], dirty = null, dpr = 1, tone = '#ff5b22', edge = '#fff0df', inGame = false, labelOn = false, lx = 0, ly = 0;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 1.5); tc.width = innerWidth * dpr; tc.height = innerHeight * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
  size(); addEventListener('resize', size);
  const TONES = { dark: ['#ff5b22', '#ffb81c'], pale: ['#ff5b22', '#170a12'], hot: ['#170a12', '#fff0df'], game: ['#fff0df', '#ffb81c'] };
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

    // tilt the crystal, and crack it when the blade crosses fast
    if (scrollY < innerHeight) {
      const cx = (st.x + 1) / 2 * innerWidth, cy = (1 - st.y) / 2 * innerHeight - scrollY, R = st.s * Math.min(innerWidth, innerHeight) * .5;
      st.mx = clamp((ptr.x - cx) / innerWidth, -1, 1); st.my = clamp((cy - ptr.y) / innerHeight, -1, 1);
      if (sp > 1500 && Math.hypot(ptr.x - cx, ptr.y - cy) < R && st.e < .25 && !opening) Crystal.hit(8);
    }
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

/* ---- nav, scroll-linked bits ---- */
const nav = $('#nav'), menu = $('#menu'), burger = $('#burger');
function closeMenu() { menu.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }
burger.addEventListener('click', () => { const o = menu.classList.toggle('open'); burger.setAttribute('aria-expanded', o); });
document.addEventListener('pointerdown', e => { if (!e.target.closest('.nav')) closeMenu(); });
const links = $$('a', menu), spots = links.map(a => $(a.hash));
const cards = $$('.card'), inner = cards.map(c => $('.card-in', c));
let H = innerHeight, max = 1, tops = [], cardH = [], cardY = [], cardTop = [], prevOn = -2, prevAway = false, lastSY = -1, vel = 0;
function measure() {
  H = innerHeight; max = Math.max(1, root.scrollHeight - H); tops = spots.map(s => s.getBoundingClientRect().top + scrollY); cardH = inner.map(c => c.offsetHeight);
  // A card taller than the window sticks by its bottom edge, so none of it is ever hidden.
  let cy = $('.stack').getBoundingClientRect().top + scrollY; cardY = cardH.map(h => { const y = cy; cy += h + 26; return y; });
  cardTop = cardH.map((h, i) => Math.min(90 + i * 8, H - h - 24)); cards.forEach((c, i) => c.style.setProperty('--top', cardTop[i] + 'px')); lastSY = -1;
}
new ResizeObserver(measure).observe($('main')); addEventListener('resize', measure); measure();
const strip = $('#marquee'), one = strip.innerHTML; strip.innerHTML = one + one + one; const stripOn = App.watch(strip.parentNode); let mx = 0, unit = 1;
const unitSize = () => unit = strip.scrollWidth / 3; document.fonts.ready.then(unitSize); addEventListener('resize', unitSize); unitSize();
const stackOn = App.watch($('.stack'));
tickers.add(dt => {
  const y = scrollY, dy = lastSY < 0 ? 0 : y - lastSY; vel += ((dt ? dy / dt : 0) - vel) * (1 - Math.exp(-8 * dt));
  if (stripOn()) { mx = (mx - (70 + Math.abs(vel) * .35) * dt) % unit; strip.style.transform = `translate3d(${mx}px,0,0) skewX(${clamp(-vel / 220, -14, 14)}deg)`; }
  if (y === lastSY) return; lastSY = y;
  $('#progress').style.transform = `scaleX(${clamp(y / max)})`;
  let on = -1; tops.forEach((t, i) => { if (y + H * .4 >= t) on = i; }); if (on !== prevOn) { prevOn = on; links.forEach((a, i) => a.classList.toggle('on', i === on)); }
  const away = y > tops[tops.length - 1] - H * .35; if (away !== prevAway) { prevAway = away; nav.classList.toggle('away', away); if (away) closeMenu(); }
  if (stackOn()) {
    const r = cardY.map((c, i) => Math.max(c - y, cardTop[i])); // where sticky puts each card, worked out without touching layout
    inner.forEach((c, i) => { const k = i < inner.length - 1 ? clamp(1 - (r[i + 1] - r[i]) / cardH[i]) : 0; c.style.transform = k ? `scale(${1 - k * .07}) rotate(${(i % 2 ? 1 : -1) * k * 1.4}deg)` : ''; });
  }
});

/* ---- reveals and counters ---- */
const riseIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); riseIO.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('.fig,.exp-head,.more article,.lab-text>*:not(h2),.board,.edu-grid>*,.wins li,.pills>div,.lead-row>div,.rows').forEach(el => {
  if (el.getBoundingClientRect().top < innerHeight) return; const i = [...el.parentNode.children].indexOf(el); el.style.setProperty('--d', Math.min(i, 4) * .06 + 's'); el.classList.add('rise'); riseIO.observe(el);
});
const cntIO = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; cntIO.unobserve(e.target); const el = e.target, to = +el.dataset.count, dp = +el.dataset.dp || 0, suf = el.dataset.suf || '', t0 = performance.now();
  const f = (dt, now) => { const p = clamp((now - t0) / 1300); el.textContent = (to * (1 - Math.pow(1 - p, 4))).toFixed(dp) + suf; if (p >= 1) tickers.delete(f); }; tickers.add(f);
}), { threshold: .6 });
$$('[data-count]').forEach(el => cntIO.observe(el));
const h2IO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { h2IO.unobserve(e.target); setTimeout(() => slice(e.target), 120); } }), { rootMargin: '0px 0px -28% 0px' });
$$('h2[data-slice]').forEach(el => h2IO.observe(el));

/* ---- magnetic buttons ---- */
$$('[data-magnet]').forEach(b => {
  b.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; const r = b.getBoundingClientRect(); b.style.transition = 'background .2s,color .2s'; b.style.translate = `${(e.clientX - r.left - r.width / 2) * .22}px ${(e.clientY - r.top - r.height / 2) * .35}px`; });
  b.addEventListener('pointerleave', () => { b.style.transition = 'translate .6s ' + OUT + ',background .2s,color .2s'; b.style.translate = '0 0'; });
});

/* ---- skill pills dodge the blade ---- */
{
  const box = $('#pills'), on = App.watch(box), P = $$('li', box).map(el => ({ el, x: 0, y: 0, vx: 0, vy: 0, cx: 0, cy: 0, r: 0 }));
  const map = () => { const b = box.getBoundingClientRect(); P.forEach(p => { p.el.style.transform = ''; }); P.forEach(p => { const r = p.el.getBoundingClientRect(); p.cx = r.left - b.left + r.width / 2; p.cy = r.top - b.top + r.height / 2; p.r = r.width / 2; }); };
  new ResizeObserver(map).observe(box); document.fonts.ready.then(map);
  $$('.pills>div').forEach(d => d.addEventListener('transitionend', e => { if (e.target === d) map(); }));
  let live = false;
  box.addEventListener('pointerdown', e => { const b = box.getBoundingClientRect(); P.forEach(p => { const dx = p.cx - e.clientX + b.left, dy = p.cy - e.clientY + b.top, d = Math.hypot(dx, dy) || 1, f = 1500 * Math.exp(-d / 170); p.vx += dx / d * f; p.vy += dy / d * f; }); live = true; });
  tickers.add(dt => {
    if (!on() || (!ptr.seen && !live)) return; const b = box.getBoundingClientRect(), x = ptr.x - b.left, y = ptr.y - b.top, h = Math.min(dt, .033); live = false;
    for (const p of P) {
      const dx = p.cx + p.x - x, dy = (p.cy + p.y - y) * 1.5, d = Math.hypot(dx, dy) || 1, R = 60 + p.r;
      if (ptr.seen && d < R) { const f = (1 - d / R) * 5200; p.vx += dx / d * f * h; p.vy += dy / d * f * h; }
      p.vx += (-p.x * 130 - p.vx * 11) * h; p.vy += (-p.y * 130 - p.vy * 11) * h; p.x += p.vx * h; p.y += p.vy * h;
      if (Math.abs(p.x) + Math.abs(p.y) + Math.abs(p.vx) + Math.abs(p.vy) > .2) { live = true; p.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) rotate(${(p.x * .12).toFixed(1)}deg)`; p.moved = true; }
      else if (p.moved) { p.el.style.transform = ''; p.moved = false; p.x = p.y = p.vx = p.vy = 0; }
    }
  });
}

/* ---- BAiD: 64 lost updates, or 2 ---- */
{
  const box = $('#toyBaid'), cells = $('#cells'), n = $('#baidN'), btn = $('#baidBtn'); let on = false, cur = 64, id = 0;
  cells.innerHTML = Array.from({ length: 64 }, (_, i) => `<i style="--i:${(i * 37) % 64}"${i === 21 || i === 44 ? ' class="stay"' : ''}></i>`).join('');
  const set = v => { on = v; box.classList.toggle('fixed', on); btn.setAttribute('aria-pressed', on); btn.textContent = on ? 'Turn BAiD off' : 'Turn BAiD on'; const from = cur, to = on ? 2 : 64, t0 = performance.now(), me = ++id; const f = (dt, now) => { if (me !== id) return tickers.delete(f); const p = clamp((now - t0) / 700); n.textContent = cur = Math.round(from + (to - from) * p); if (p >= 1) tickers.delete(f); }; tickers.add(f); };
  btn.addEventListener('click', () => set(!on));
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); setTimeout(() => { if (!on) set(true); }, 900); } }, { threshold: .7 }).observe(box);
}

/* ---- Avents: scrub time, watch the forecast cross the limit first ---- */
{
  const r = $('#avRange'), f = v => 172 - 9 * Math.sin(v * .31) - 5 * Math.sin(v * .83) - (v > 34 ? Math.pow((v - 34) / 38, 2.1) * 78 : 0), X = v => v / 125 * 400;
  let breach = 0; while (f(breach) > 62) breach += .25; const lead = 24, min = .5; // each step of the slider is half a minute
  const path = (a, b) => { let d = ''; for (let v = a; v <= b; v += 1) d += (d ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Math.max(8, f(v)).toFixed(1); return d; };
  const draw = () => {
    const t = +r.value; $('#avReal').setAttribute('d', path(0, t || 1)); $('#avFore').setAttribute('d', path(t, t + lead));
    $('#avDot').setAttribute('cx', X(t)); $('#avDot').setAttribute('cy', Math.max(8, f(t)));
    const left = (breach - t) * min; $('#avMsg').textContent = t >= breach ? 'Limit breached' : t + lead >= breach ? `Alert: breach in ${Math.max(1, Math.round(left))} min` : 'All quiet';
  };
  r.addEventListener('input', draw); draw();
  new IntersectionObserver(([e], io) => { if (!e.isIntersecting) return; io.disconnect(); let v = 38, stop = false; r.addEventListener('pointerdown', () => stop = true); r.addEventListener('keydown', () => stop = true); const g = dt => { if (stop || v >= breach - 22) return tickers.delete(g); v += dt * 11; r.value = v; draw(); }; setTimeout(() => tickers.add(g), 700); }, { threshold: .7 }).observe(r);
}

/* ---- AKTE: flashcards about AKTE ---- */
{
  const deck = [['What does a student upload?', 'Any PDF they need to learn.'], ['What turns it into lessons?', 'A 2-phase LLM pipeline on Amazon Bedrock.'], ['How did it place?', 'Top 4 of ~500 teams at AI for Bharat.']];
  const c = $('#flash'), q = $('#flashQ'), a = $('#flashA'); let i = 0, busy = false; a.setAttribute('aria-hidden', 'true');
  const face = b => { c.classList.toggle('flip', b); q.setAttribute('aria-hidden', b); a.setAttribute('aria-hidden', !b); };
  c.addEventListener('click', async () => {
    if (busy) return; if (!c.classList.contains('flip')) return face(true);
    busy = true; await c.animate([{ transform: 'none' }, { transform: 'translate(120%,-20%) rotate(24deg)', opacity: 0 }], { duration: 260, easing: 'ease-in' }).finished;
    i = (i + 1) % deck.length; const fi = $('#flashIn'); fi.style.transition = 'none'; [q.textContent, a.textContent] = deck[i]; face(false); fi.offsetWidth; fi.style.transition = ''; $('#flashN').textContent = i + 1;
    c.animate([{ transform: 'translate(-30%,14%) rotate(-10deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: OUT }); busy = false;
  });
}

/* ---- RAG: the repo's BM25, over the project descriptions on this page ---- */
{
  const STOP = new Set('a an and are as at be been before both by can each for from has have in into is it its no not of off on one or out over own so that the them then there these they this to up was were when where which while with within without'.split(' '));
  // Light suffix stripping stands in for the repo's Porter stemmer.
  const stem = w => { for (const [s, r] of [['ations', 'at'], ['ation', 'at'], ['ions', ''], ['ion', ''], ['ings', ''], ['ing', ''], ['ies', 'i'], ['ers', ''], ['er', ''], ['ed', ''], ['es', ''], ['s', ''], ['y', 'i'], ['e', '']]) if (w.endsWith(s) && w.length - s.length > 2) return w.slice(0, -s.length) + r; return w; };
  const tok = s => s.toLowerCase().replace(/-/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(w => w && !STOP.has(w)).map(stem);
  const docs = $$('[data-doc]').map(el => { const title = $('h3', el).textContent, t = tok([title, $('.desc', el).textContent, ...$$('.tags li', el).map(x => x.textContent)].join(' ')), tf = new Map(); t.forEach(w => tf.set(w, (tf.get(w) || 0) + 1)); return { el, title, tf, len: t.length }; });
  const k1 = 1.5, b = .75, N = docs.length, avg = docs.reduce((s, d) => s + d.len, 0) / N;
  const search = App.search = q => { const Q = tok(q).map(w => { const df = docs.filter(d => d.tf.has(w)).length; return [w, Math.log((N - df + .5) / (df + .5) + 1)]; }); return docs.map(d => ({ d, s: Q.reduce((s, [w, idf]) => { const tf = d.tf.get(w) || 0; return s + idf * tf * (k1 + 1) / (tf + k1 * (1 - b + b * d.len / avg)); }, 0) })).filter(x => x.s > 0).sort((x, y) => y.s - x.s).slice(0, 4); };
  const q = $('#q'), hits = $('#hits');
  const run = () => {
    const t0 = performance.now(), res = search(q.value), ms = performance.now() - t0; hits.textContent = '';
    if (!res.length) { const li = document.createElement('li'); li.textContent = q.value.trim() ? 'No matches. Try rust, llm or encryption.' : 'Type something: rust, llm, encryption.'; hits.append(li); }
    res.forEach(({ d, s }) => { const li = document.createElement('li'), bt = document.createElement('button'), n = document.createElement('span'), v = document.createElement('span'), i = document.createElement('i'); n.textContent = d.title; v.textContent = s.toFixed(2); i.style.width = s / res[0].s * 100 + '%'; bt.append(n, v, i); bt.addEventListener('click', () => show(d.el)); li.append(bt); hits.append(li); });
    $('#ragCap').textContent = `k1 = 1.5, b = 0.75. Ranked ${N} projects in ${ms < .1 ? 'under 0.1' : ms.toFixed(1)} ms, in your browser.`;
  };
  const show = el => { // sticky cards report their stuck position, so add up the natural heights instead
    let y; if (el.matches('.card')) { const s = $('.stack'), i = cards.indexOf(el); y = s.getBoundingClientRect().top + scrollY + cards.slice(0, i).reduce((h, c) => h + c.offsetHeight + 26, 0) - 90; } else y = el.getBoundingClientRect().top + scrollY - 110;
    glide(y); el.classList.remove('hit'); el.offsetWidth; el.classList.add('hit');
  };
  q.addEventListener('input', run); run();
}

/* ---- contact, résumé ---- */
$('#copy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText('sanmay1506@gmail.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; } setTimeout(() => b.textContent = 'Copy', 1600); });
{
  const o = $('#resumeOverlay'), f = $('#resumeFrame'); let back;
  const open = e => { back = e.currentTarget; if (!f.src) f.src = 'Sanmay_Anand_Resume.pdf#view=FitH'; o.classList.add('open'); document.body.style.overflow = 'hidden'; page.inert = true; $('#resumeClose').focus(); };
  const close = () => { if (!o.classList.contains('open')) return; o.classList.remove('open'); document.body.style.overflow = ''; page.inert = false; back?.focus({ preventScroll: true }); };
  $$('[data-open-resume]').forEach(b => b.addEventListener('click', open));
  $('#resumeClose').addEventListener('click', close); o.addEventListener('click', e => { if (e.target === o) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape') { close(); closeMenu(); } });
}
