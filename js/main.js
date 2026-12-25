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
    setTimeout(() => { root.classList.add('ready'); Crystal.place(0, .03, .8); }, Math.max(350, 750 - (performance.now() - t0)));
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
    st.hold = 0; st.tdim = 1; heroSpot(true); st.e = 1.1; st.ev = 0;
    line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' });
    const o = { duration: 900, delay: 90, easing: 'cubic-bezier(.7,0,.15,1)', fill: 'both' };
    a.animate([{ transform: 'none' }, { transform: 'translate(-9%,-85%) rotate(-5deg)' }], o);
    b.animate([{ transform: 'none' }, { transform: 'translate(9%,85%) rotate(-5deg)' }], o).onfinish = () => s.remove();
    setTimeout(() => slice($('h1')), 1050);
  };
}

/* Hold the crystal in the hero for the kaleidoscope again. */
let heroHold = false;
$('#crystal').addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && !e.button) heroHold = true; else if (e.pointerType !== 'mouse') Crystal.hit(5); });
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
      if (sp > 1500 && Math.hypot(ptr.x - cx, ptr.y - cy) < R && st.e < .12 && !opening) Crystal.hit(4.5);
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
let travel = 0, tucked = false; const mark = $('#mark'), placeMark = () => { const a = $('a.on', menu); mark.classList.toggle('show', !!a); if (a) { mark.style.setProperty('--x', a.offsetLeft + 'px'); mark.style.setProperty('--w', a.offsetWidth + 'px'); } };
document.fonts.ready.then(placeMark); addEventListener('resize', placeMark);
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
const citrus = $$('.citrus').map(el => ({ el, on: App.watch(el.parentNode), y: 0, k: el.matches('.two,.c-mango') ? -1 : 1 }));
// The text layer sits on top, so notice the blade crossing a slice from the section itself.
citrus.forEach(c => c.el.parentNode.addEventListener('pointermove', e => { const r = c.el.getBoundingClientRect(), inside = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) < r.width / 2; if (inside && !c.inside) { c.el.classList.add('cut'); setTimeout(() => c.el.classList.remove('cut'), 750); } c.inside = inside; }, { passive: true }));
const stackOn = App.watch($('.stack'));
tickers.add(dt => {
  const y = scrollY, dy = lastSY < 0 ? 0 : y - lastSY; vel += ((dt ? dy / dt : 0) - vel) * (1 - Math.exp(-8 * dt));
  if (stripOn()) { mx = (mx - (70 + Math.abs(vel) * .35) * dt) % unit; strip.style.transform = `translate3d(${mx}px,0,0) skewX(${clamp(-vel / 220, -14, 14)}deg)`; }
  if (y === lastSY) return; lastSY = y;
  $('#progress').style.transform = `scaleX(${clamp(y / max)})`;
  for (const c of citrus) if (c.on()) c.el.style.setProperty('--turn', (y * .045 * c.k).toFixed(1) + 'deg'); // roll with the page
  let on = -1; tops.forEach((t, i) => { if (y + H * .4 >= t) on = i; }); if (on !== prevOn) { prevOn = on; links.forEach((a, i) => a.classList.toggle('on', i === on)); placeMark(); }
  // Out of the way while reading down, back as soon as you scroll up. Always hidden over the game.
  if (Math.abs(dy) > 1) { travel = Math.sign(dy) === Math.sign(travel) ? travel + dy : dy; if (travel > 60) tucked = true; else if (travel < -12) tucked = false; } if (y < 120 || performance.now() < glideUntil) tucked = false;
  const away = y > tops[tops.length - 1] - H * .35 || (tucked && !menu.classList.contains('open')); if (away !== prevAway) { prevAway = away; nav.classList.toggle('away', away); if (away) closeMenu(); }
  if (stackOn()) {
    const r = cardY.map((c, i) => Math.max(c - y, cardTop[i])); // where sticky puts each card, worked out without touching layout
    inner.forEach((c, i) => { const k = i < inner.length - 1 ? clamp(1 - (r[i + 1] - r[i]) / cardH[i]) : 0; c.style.transform = k ? `scale(${1 - k * .07}) rotate(${(i % 2 ? 1 : -1) * k * 1.4}deg)` : ''; });
  }
});

/* ---- reveals and counters ---- */
const riseIO = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); riseIO.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
$$('.role,.exp .lead,.fig,.fields,.more article,.lab-text>*,.board,.oracle,.edu-grid>*,.wins li,.pills>div,.lead-row>div,.rows').forEach(el => {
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

/* ---- fields: which projects sit where, and what I did there. Tiles share each project card's colour. ---- */
{
  const P = { 'p-baid': ['BAiD', '#ff5b22'], 'p-avents': ['Avents', '#ff7480'], 'p-akte': ['AKTE', '#c6dd4b'], 'p-rag': ['RAG search engine', '#ffb81c'], experience: ['ML Intern, MoSPI', '#170a12', 1], 'p-rr9': ['RR-9 audit', '#4a1230', 1], 'p-vault': ['Vault', '#4a1230', 1], 'p-review': ['Code reviewer', '#4a1230', 1], 'p-fuse': ['FUSE filesystem', '#4a1230', 1] };
  const F = {
    infra: [['p-baid', 'Shared memory for AI agents: recall cache, write guard, MCP server'], ['p-rag', 'Retrieval built from scratch: BM25 and embeddings'], ['p-avents', 'GraphRAG root-cause analysis with a local Llama 3.2'], ['p-akte', '2-phase LLM pipeline on Amazon Bedrock']],
    ml: [['experience', 'XGBoost on national survey data, anomaly detection, clustering, SHAP'], ['p-avents', 'Temporal Fusion Transformer forecasting live metrics'], ['p-rag', 'Semantic search on MiniLM embeddings'], ['p-rr9', 'Found test data leaking into a published model'], ['p-vault', 'YOLOv8 card recognition and condition grading']],
    systems: [['p-baid', 'Rust and Tokio, 12 crates, guarding concurrent writes to one store'], ['p-fuse', 'Encrypted filesystem in C, 10 VFS operations, AES-256-GCM'], ['p-avents', 'Kafka event pipeline archiving to S3']],
    backend: [['p-avents', 'Spring Boot on EKS, shipped with Terraform and Jenkins'], ['p-baid', 'Axum HTTP API with auth, retries and a circuit breaker'], ['p-akte', 'Serverless on Lambda and DynamoDB'], ['p-vault', 'FastAPI with live pricing for 35,000+ cards'], ['p-review', 'FastAPI and SQLite behind a React app']]
  };
  const HUB = { infra: ['AI infra', 30, 30, 26, 27], ml: ['Machine learning', 69, 30, 69, 27], systems: ['Systems', 30, 71, 24, 73], backend: ['Backend', 69, 71, 73, 73] };
  const AT = { 'p-rag': [47, 9, 27, 7], experience: [82, 10, 73, 7], 'p-baid': [10, 50, 13, 50], 'p-avents': [50, 50, 48, 48], 'p-rr9': [91, 40, 86, 39], 'p-vault': [91, 60, 88, 60], 'p-fuse': [13, 90, 20, 93], 'p-akte': [49, 91, 53, 86], 'p-review': [84, 91, 80, 95] };
  const box = $('#graph'), cv = $('#edges'), g = cv.getContext('2d'), on = App.watch(box), nodes = {}, edges = []; let W = 1, Hh = 1, px = 1, cur = '', t = 0, drag = null;
  const add = (id, hub, name, pos, css) => { const el = document.createElement('button'); el.className = hub ? 'node hub' : 'node'; el.textContent = name; el.style.cssText = css; box.append(el); const n = nodes[id] = { id, hub, el, pos, x: 0, y: 0, vx: 0, vy: 0, w: 0, h: 0, ph: Object.keys(nodes).length * 1.7 }; let moved = 0, sx = 0, sy = 0;
    el.addEventListener('pointerdown', e => { if (e.button) return; el.setPointerCapture(e.pointerId); drag = n; moved = 0; sx = e.clientX - n.x; sy = e.clientY - n.y; });
    el.addEventListener('pointermove', e => { if (drag !== n) return; const x = e.clientX - sx, y = e.clientY - sy; moved += Math.abs(x - n.x) + Math.abs(y - n.y); n.x = clamp(x, n.w / 2, W - n.w / 2); n.y = clamp(y, n.h / 2, Hh - n.h / 2); n.vx = n.vy = 0; });
    for (const ev of ['pointerup', 'pointercancel']) el.addEventListener(ev, () => { if (drag === n) drag = null; });
    el.addEventListener('click', () => { if (moved < 8) set(id); moved = 0; }); };
  for (const id in HUB) add(id, true, HUB[id][0], HUB[id].slice(1), '');
  for (const id in P) add(id, false, P[id][0].replace(', MoSPI', ''), AT[id], `--b:${P[id][1]};--t:${P[id][2] ? '#fff0df' : '#170a12'}`);
  for (const f in F) for (const [id, note] of F[f]) edges.push({ a: nodes[f], b: nodes[id], note, c: P[id][1], k: 0 });
  // Pick a field to see its projects, or a project to see every field it touches.
  const set = id => {
    cur = id; const n = nodes[id], mine = edges.filter(e => e.a === n || e.b === n), near = new Set([n, ...mine.flatMap(e => [e.a, e.b])]); for (const k in nodes) { nodes[k].el.classList.toggle('faint', !near.has(nodes[k])); if (nodes[k].hub) { nodes[k].el.classList.toggle('on', nodes[k] === n || (!n.hub && near.has(nodes[k]))); nodes[k].el.setAttribute('aria-pressed', nodes[k] === n); } }
    $('#legendName').textContent = n.hub ? HUB[id][0] : P[id][0]; const go = $('#legendGo'); go.hidden = n.hub; go.textContent = id === 'experience' ? 'Go to internship' : 'Go to project'; go.onclick = () => App.show($('#' + id));
    $('#legendList').replaceChildren(...mine.map((e, i) => { const li = document.createElement('li'), bt = document.createElement('button'), b = document.createElement('b'), s = document.createElement('span'), target = e.b.id; li.style.setProperty('--i', i); li.style.setProperty('--b', n.hub ? e.c : '#170a12'); b.textContent = n.hub ? P[target][0] : HUB[e.a.id][0]; s.textContent = e.note; bt.append(b, s); bt.addEventListener('click', () => n.hub ? App.show($('#' + target)) : set(e.a.id)); li.append(bt); return li; }));
  };
  const home = n => { const o = innerWidth > 700 ? 0 : 2; return [clamp(n.pos[o] / 100 * W, n.w / 2 + 8, W - n.w / 2 - 8), clamp(n.pos[o + 1] / 100 * Hh, n.h / 2 + 8, Hh - n.h / 2 - 8)]; };
  const fit = () => { W = box.clientWidth; Hh = box.clientHeight; px = Math.min(devicePixelRatio || 1, 2); cv.width = W * px; cv.height = Hh * px; for (const k in nodes) { const n = nodes[k]; n.w = n.el.offsetWidth; n.h = n.el.offsetHeight; [n.x, n.y] = home(n); } frame(0); };
  function frame(dt) {
    t += dt; const h = Math.min(dt, .033);
    for (const k in nodes) { const n = nodes[k]; if (n !== drag) { const [hx, hy] = home(n), tx = hx + Math.sin(t * .7 + n.ph) * 5, ty = hy + Math.cos(t * .6 + n.ph * 1.3) * 5; let fx = (tx - n.x) * 60 - n.vx * 7, fy = (ty - n.y) * 60 - n.vy * 7; if (drag) for (const e of edges) { const o = e.a === n && e.b === drag ? drag : e.b === n && e.a === drag ? drag : null; if (o) { const [ox, oy] = home(o); fx += (o.x - ox) * 16; fy += (o.y - oy) * 16; } } n.vx += fx * h; n.vy += fy * h; n.x += n.vx * h; n.y += n.vy * h; } n.el.style.transform = `translate(${(n.x - n.w / 2).toFixed(1)}px,${(n.y - n.h / 2).toFixed(1)}px)`; }
    g.setTransform(px, 0, 0, px, 0, 0); g.clearRect(0, 0, W, Hh); g.lineCap = 'round'; const n = nodes[cur];
    for (const pass of [0, 1]) for (const e of edges) { const hot = e.a === n || e.b === n; if (hot != pass) continue; e.k += ((hot ? 1 : 0) - e.k) * (1 - Math.exp(-7 * dt)); const s = hot && e.b === n ? [e.b, e.a] : [e.a, e.b], [a, b] = s, mx = (a.x + b.x) / 2 + (b.y - a.y) * .13, my = (a.y + b.y) / 2 - (b.x - a.x) * .13; g.beginPath(); g.moveTo(a.x, a.y); g.quadraticCurveTo(mx, my, b.x, b.y); g.strokeStyle = '#170a1226'; g.lineWidth = 2; g.stroke(); if (e.k > .01) { g.beginPath(); g.moveTo(a.x, a.y); const m = Math.max(2, Math.ceil(24 * e.k)); for (let i = 1; i <= m; i++) { const u = i / m * e.k, v = 1 - u; g.lineTo(v * v * a.x + 2 * v * u * mx + u * u * b.x, v * v * a.y + 2 * v * u * my + u * u * b.y); } g.strokeStyle = e.c; g.lineWidth = 5; g.stroke(); if (hot) { const u = (t * .35 + e.b.ph) % 1, v = 1 - u; g.beginPath(); g.arc(v * v * a.x + 2 * v * u * mx + u * u * b.x, v * v * a.y + 2 * v * u * my + u * u * b.y, 7, 0, TAU); g.fillStyle = e.c; g.fill(); } } }
  }
  set('infra'); new ResizeObserver(fit).observe(box); document.fonts.ready.then(fit); tickers.add(dt => { if (on()) frame(dt); });
}

/* ---- BAiD: 500 updates from 50 agents, as measured in the repo's Neo4j demo ---- */
{
  const box = $('#toyBaid'), cv = $('#cells'), g = cv.getContext('2d'), n = $('#baidN'), btn = $('#baidBtn'), cap = $('#baidCap'), N = 500, LOST = 488;
  const order = Array.from({ length: N }, (_, i) => i).sort((a, b) => (a * 7919 % 503) - (b * 7919 % 503)); let on = false, saved = N - LOST, id = 0;
  const draw = () => { const W = cv.width, p = W / 50, r = p * .46; g.clearRect(0, 0, W, cv.height); g.lineWidth = p * .1; g.strokeStyle = g.fillStyle = '#170a12'; for (const full of [1, 0]) { g.beginPath(); order.forEach((k, i) => { if ((i < saved) != full) return; const x = (k % 50 + .5) * p, y = ((k / 50 | 0) + .5) * p, R = r * (full ? .8 : .62); g.moveTo(x + R, y); g.arc(x, y, R, 0, TAU); }); full ? g.fill() : g.stroke(); } };
  new ResizeObserver(() => { const w = Math.round(cv.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (w && w !== cv.width) { cv.width = w; cv.height = w / 5; draw(); } }).observe(cv);
  const set = v => {
    on = v; btn.setAttribute('aria-pressed', on); btn.textContent = on ? 'Turn BAiD off' : 'Turn BAiD on';
    cap.textContent = on ? 'Outdated writes are refused, so the agent reads again and retries. Under this much contention a few give up, but nothing is overwritten.' : '50 agents, 5 shared tasks. Each hollow dot is an update another agent overwrote.';
    const from = saved, to = on ? N : N - LOST, t0 = performance.now(), me = ++id, f = (dt, now) => { if (me !== id) return tickers.delete(f); const p = clamp((now - t0) / 900); saved = Math.round(from + (to - from) * p); n.textContent = N - saved; draw(); if (p >= 1) tickers.delete(f); }; tickers.add(f);
  };
  btn.addEventListener('click', () => set(!on));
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

/* ---- RAG: BM25, semantic and hybrid search over the projects on this page ---- */
{
  const STOP = new Set('a an and are as at be been before both by can each for from has have how i in into is it its me my no not of off on one or our out over own so some something that the them then there these they this to up was we were what when where which while who with within without you your'.split(' '));
  // Light suffix stripping stands in for the repo's Porter stemmer.
  const stem = w => { for (const [s, r] of [['ations', 'at'], ['ation', 'at'], ['ions', ''], ['ion', ''], ['ings', ''], ['ing', ''], ['ies', 'i'], ['ers', ''], ['er', ''], ['ed', ''], ['es', ''], ['s', ''], ['y', 'i'], ['e', '']]) if (w.endsWith(s) && w.length - s.length > 2) return w.slice(0, -s.length) + r; return w; };
  const tok = s => s.toLowerCase().replace(/-/g, ' ').replace(/[^\p{L}\p{N}\s]/gu, '').split(/\s+/).filter(w => w && !STOP.has(w)).map(stem);
  const docs = $$('[data-doc]').map(el => { const title = $('h3', el).textContent, t = tok([title, $('.desc', el).textContent, ...$$('.tags li', el).map(x => x.textContent)].join(' ')), tf = new Map(); t.forEach(w => tf.set(w, (tf.get(w) || 0) + 1)); return { el, title, tf, len: t.length }; });
  const k1 = 1.5, b = .75, N = docs.length, avg = docs.reduce((s, d) => s + d.len, 0) / N;
  const rank = l => l.filter(x => x.s > 0).sort((x, y) => y.s - x.s);
  const keyword = q => { const Q = tok(q).map(w => { const df = docs.filter(d => d.tf.has(w)).length; return [w, Math.log((N - df + .5) / (df + .5) + 1)]; }); return rank(docs.map(d => ({ d, s: Q.reduce((s, [w, idf]) => { const tf = d.tf.get(w) || 0; return s + idf * tf * (k1 + 1) / (tf + k1 * (1 - b + b * d.len / avg)); }, 0) }))); };

  // Word vectors distilled from all-MiniLM-L6-v2, fetched only when the card is near.
  let V = null, asked = false;
  const fetchVectors = async () => {
    if (asked) return; asked = true;
    try {
      const [meta, bin] = await Promise.all([fetch('data/vectors.json').then(r => { if (!r.ok) throw 0; return r.json(); }), fetch('data/vectors.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); })]);
      const words = meta.words.split(' '), D = meta.dim, a = new Int8Array(bin); V = { D, ix: new Map(words.map((w, i) => [w, i])), W: a.subarray(0, words.length * D), E: a.subarray(words.length * D), own: meta.chunks.map(id => docs.findIndex(d => d.el.id === id)) };
    } catch { V = false; } run();
  };
  const semantic = q => {
    const { D, ix, W, E, own } = V, v = new Float32Array(D); let any = false;
    for (const t of q.toLowerCase().match(/[a-z0-9]+/g) || []) { if (STOP.has(t)) continue; const i = [t, t.replace(/s+$/, ''), t.replace(/ing$/, '')].map(x => ix.get(x)).find(x => x !== undefined); if (i === undefined) continue; any = true; const w = Math.min(1, .25 + i / 900); for (let k = 0; k < D; k++) v[k] += W[i * D + k] * w; }
    if (!any) return []; const n = Math.hypot(...v), best = docs.map(() => 0); own.forEach((o, c) => { let s = 0; for (let k = 0; k < D; k++) s += E[c * D + k] * v[k]; best[o] = Math.max(best[o], s / (127 * n)); });
    const top = Math.max(...best); return top < .15 ? [] : rank(docs.map((d, i) => ({ d, s: best[i] }))).filter(x => x.s > top * .55); // drop matches that are only noise
  };
  const hybrid = q => { const m = new Map(); for (const l of [keyword(q), semantic(q)]) l.forEach((x, i) => m.set(x.d, (m.get(x.d) || 0) + 1 / (60 + i + 1))); return rank([...m].map(([d, s]) => ({ d, s }))); };

  const q = $('#q'), hits = $('#hits'), cap = $('#ragCap'), btns = $$('.modes button'); let mode = 'hybrid';
  const NOTE = { keyword: 'BM25 with k1 = 1.5, b = 0.75. It only finds words that literally appear.', semantic: 'Cosine similarity on small word vectors distilled from MiniLM. It matches meaning, not spelling.', hybrid: 'Both rankings merged with reciprocal rank fusion (k = 60).' };
  function run() {
    const wait = mode !== 'keyword' && !V, res = (wait ? keyword(q.value) : { keyword, semantic, hybrid }[mode](q.value)).slice(0, 4); hits.textContent = '';
    if (!res.length) { const li = document.createElement('li'); li.textContent = q.value.trim() ? (mode === 'keyword' ? 'No project uses those words. Try Semantic.' : 'Nothing close. Try other words.') : 'Results show up here as you type, or pick a suggestion above.'; hits.append(li); }
    res.forEach(({ d, s }) => { const li = document.createElement('li'), bt = document.createElement('button'), n = document.createElement('span'), v = document.createElement('span'), i = document.createElement('i'); n.textContent = d.title; v.textContent = s.toFixed(mode === 'hybrid' && !wait ? 4 : 2); i.style.width = s / res[0].s * 100 + '%'; bt.append(n, v, i); bt.addEventListener('click', () => App.show(d.el)); li.append(bt); hits.append(li); });
    cap.textContent = V === false && mode !== 'keyword' ? 'The word vectors did not load, so this is BM25 only.' : wait ? 'Loading the word vectors, showing BM25 for now.' : NOTE[mode];
  }
  btns.forEach(bt => bt.addEventListener('click', () => { mode = bt.dataset.m; btns.forEach(o => o.setAttribute('aria-pressed', o === bt)); fetchVectors(); run(); }));
  App.show = el => { // sticky cards report their stuck position, so use the measured natural one
    const i = cards.indexOf(el); glide(i >= 0 ? cardY[i] - 90 : el.getBoundingClientRect().top + scrollY - (el.matches('section') ? 0 : 110)); if (!el.matches('section')) { el.classList.remove('hit'); el.offsetWidth; el.classList.add('hit'); }
  };
  App.search = (m, t) => ({ keyword, semantic, hybrid })[m](t).map(x => [x.d.el.id, x.s]);
  const tries = $$('#tries button'), mark = () => tries.forEach(o => o.classList.toggle('on', o.textContent === q.value)); tries.forEach(o => o.addEventListener('click', () => { q.value = o.textContent; fetchVectors(); mark(); run(); })); q.value = tries[0].textContent; mark();
  q.addEventListener('input', () => { mark(); run(); }); q.addEventListener('focus', fetchVectors); run();

  // Keep the status current without touching this site: read the latest commit from GitHub.
  const latest = async () => { try { const r = await fetch('https://api.github.com/repos/SanmayAnand/RAG-Search-Engine/commits?per_page=1'); if (!r.ok) return; const [c] = await r.json(), msg = c.commit.message.split('\n')[0].slice(0, 60), day = new Date(c.commit.author.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); $('#ragLive').textContent = `Work in progress. Latest commit, ${day}: ${msg}`; } catch {} };
  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); fetchVectors(); latest(); } }, { rootMargin: '600px' }).observe($('.stack'));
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
