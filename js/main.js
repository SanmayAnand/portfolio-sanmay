// Home page: opening, project cards, counters, and the small toys on each project. Needs site.js.
/* ---- crystal and opening ---- */
const hero = $('#top'), st = Crystal.st;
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

/* ---- blade against crystal ---- */
App.onBlade = sp => {
  // tilt the crystal, and crack it when the blade crosses fast
  if (scrollY < innerHeight) {
    const cx = (st.x + 1) / 2 * innerWidth, cy = (1 - st.y) / 2 * innerHeight - scrollY, R = st.s * Math.min(innerWidth, innerHeight) * .5;
    st.mx = clamp((ptr.x - cx) / innerWidth, -1, 1); st.my = clamp((cy - ptr.y) / innerHeight, -1, 1);
    if (sp > 1500 && Math.hypot(ptr.x - cx, ptr.y - cy) < R && st.e < .12 && !opening) Crystal.hit(4.5);
  }
};

/* ---- skills strip and stacked cards ---- */
const strip = $('#marquee'), one = strip.innerHTML; strip.innerHTML = one + one + one; const stripOn = App.watch(strip.parentNode); let mx = 0, unit = 1;
const unitSize = () => unit = strip.scrollWidth / 3; document.fonts.ready.then(unitSize); addEventListener('resize', unitSize); unitSize();
const cards = $$('.card'), inner = cards.map(c => $('.card-in', c)), stackOn = App.watch($('.stack')); let cardH = [], cardY = [], cardTop = [], stackY = -1;
function measureCards() {
  cardH = inner.map(c => c.offsetHeight);
  // A card taller than the window sticks by its bottom edge, so none of it is ever hidden.
  let cy = $('.stack').getBoundingClientRect().top + scrollY; cardY = cardH.map(h => { const y = cy; cy += h + 26; return y; });
  cardTop = cardH.map((h, i) => Math.min(90 + i * 8, innerHeight - h - 24)); cards.forEach((c, i) => c.style.setProperty('--top', cardTop[i] + 'px')); stackY = -1;
}
new ResizeObserver(measureCards).observe($('main')); addEventListener('resize', measureCards); measureCards();
tickers.add(dt => {
  if (stripOn()) { mx = (mx - (70 + Math.abs(vel) * .35) * dt) % unit; strip.style.transform = `translate3d(${mx}px,0,0) skewX(${clamp(-vel / 220, -14, 14)}deg)`; }
  const y = scrollY; if (y === stackY) return; stackY = y;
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

  new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); fetchVectors(); } }, { rootMargin: '600px' }).observe($('.stack'));
}

/* ---- contact ---- */
$('#copy').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText('sanmay1506@gmail.com'); b.textContent = 'Copied'; } catch { b.textContent = 'Copy failed'; } setTimeout(() => b.textContent = 'Copy', 1600); });
