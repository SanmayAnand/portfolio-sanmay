// Player against model: slice fruit while a small model learns what gives you trouble and throws more of it.
// Canvas 2D with pre-rendered sprites.
(() => {
  const { $, $$, tickers, clamp, ribbon } = App, sec = $('#game'), cv = $('#gameCanvas'), g = cv.getContext('2d');
  const TAU = Math.PI * 2, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pickOne = a => a[Math.random() * a.length | 0];
  const SP = 256, C = SP / 2, R = 108; // sprite space
  const mk = f => { const c = document.createElement('canvas'); c.width = c.height = SP; const x = c.getContext('2d'); x.translate(C, C); f(x); return c; };
  const disc = (x, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill(); };
  const ball = (x, base, dark, light) => { // one light, upper left
    disc(x, R, dark); x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip(); x.fillStyle = base; x.beginPath(); x.arc(-16, -18, R, 0, TAU); x.fill();
    x.fillStyle = light; x.beginPath(); x.ellipse(-44, -52, 30, 17, -.75, 0, TAU); x.fill(); x.restore();
  };
  const ring = (x, n, r, f) => { for (let i = 0; i < n; i++) { x.save(); x.rotate(i / n * TAU); x.translate(0, -r); f(x, i); x.restore(); } };
  const drop = (x, w, h, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(0, 0, w, h, 0, 0, TAU); x.fill(); };
  const calyx = (x, c) => { x.fillStyle = c; ring(x, 4, 0, x => { x.beginPath(); x.moveTo(-15, 4); x.quadraticCurveTo(-26, -34, 0, -58); x.quadraticCurveTo(26, -34, 15, 4); x.fill(); }); disc(x, 9, '#5d6b22'); };
  const KINDS = [
    { n: 'persimmon', juice: '#ff7a2f', s: 1, out: x => { ball(x, '#ff6a26', '#cf3c0c', '#ffb27a'); x.save(); x.translate(6, -14); x.scale(1, .82); calyx(x, '#9cb63a'); x.restore(); }, in: x => { disc(x, R, '#d9450f'); disc(x, R - 9, '#ff9440'); ring(x, 8, 44, x => drop(x, 13, 32, '#ffb765')); ring(x, 4, 46, x => drop(x, 6, 17, '#6b2b12')); disc(x, 11, '#ffd9a0'); } },
    { n: 'melon', juice: '#ff4d5e', s: 1.3, out: x => { ball(x, '#3f8f43', '#256034', '#8fcf7a'); x.save(); x.beginPath(); x.arc(0, 0, R, 0, TAU); x.clip(); x.strokeStyle = '#1f5230'; x.lineWidth = 13; for (const k of [-78, -40, 0, 40, 78]) { x.beginPath(); x.moveTo(k * .3, -R); for (let y = -R; y <= R; y += 18) x.lineTo(k * Math.cos(y / R * 1.35) * 1.15 + (y / 18 & 1 ? 5 : -5), y); x.stroke(); } x.restore(); }, in: x => { disc(x, R, '#2f7a3b'); disc(x, R - 9, '#e9f3c4'); disc(x, R - 19, '#ff4d5e'); disc(x, 46, '#ff6b76'); ring(x, 11, 62, x => drop(x, 5, 9, '#2b0f16')); ring(x, 5, 30, x => drop(x, 4.5, 8, '#2b0f16')); } },
    { n: 'lime', juice: '#d3ea55', s: .82, out: x => ball(x, '#a5cc33', '#6f9a1e', '#e2f49a'), in: x => { disc(x, R, '#7fae23'); disc(x, R - 9, '#f1f8cf'); ring(x, 9, 0, x => { x.fillStyle = '#c6dd4b'; x.beginPath(); x.moveTo(0, -12); x.lineTo(-27, -78); x.quadraticCurveTo(0, -99, 27, -78); x.closePath(); x.fill(); }); } },
    { n: 'plum', juice: '#ff9fb0', s: .85, out: x => { ball(x, '#8a2f73', '#571647', '#d38bc2'); x.strokeStyle = '#571647'; x.lineWidth = 6; x.beginPath(); x.moveTo(8, -R); x.quadraticCurveTo(54, 0, 8, R); x.stroke(); }, in: x => { disc(x, R, '#6d1f5b'); disc(x, R - 8, '#ffb24d'); disc(x, R - 26, '#ffcb77'); drop(x, 25, 36, '#7a3b1c'); drop(x, 14, 26, '#96502a'); } },
    { n: 'dragon', juice: '#ffe9f2', s: 1.08, out: x => { ring(x, 9, R - 12, x => { x.fillStyle = '#9ccf4a'; x.beginPath(); x.moveTo(-17, 8); x.lineTo(5, -29); x.lineTo(17, 8); x.fill(); }); ball(x, '#f03a86', '#b81d62', '#ff9cc3'); ring(x, 6, 56, x => { x.fillStyle = '#ff7eb0'; x.beginPath(); x.moveTo(-15, 12); x.quadraticCurveTo(-4, -16, 9, -26); x.quadraticCurveTo(13, -4, 15, 12); x.fill(); }); }, in: x => { disc(x, R, '#e22c78'); disc(x, R - 13, '#fff3f6'); x.fillStyle = '#2b0f16'; for (let i = 0; i < 74; i++) { const r = Math.sqrt((i + .5) / 74) * 84, a = i * 2.399; x.beginPath(); x.arc(Math.cos(a) * r, Math.sin(a) * r, 3.6, 0, TAU); x.fill(); } } },
    { n: 'kiwi', juice: '#a9d84b', s: .85, out: x => ball(x, '#8d6536', '#5f4120', '#c69c66'), in: x => { disc(x, R, '#6d4a24'); disc(x, R - 8, '#8cc63c'); ring(x, 16, 58, x => drop(x, 5, 34, '#a9da5a')); disc(x, 26, '#f0f6c9'); ring(x, 16, 40, x => drop(x, 4, 8, '#26160c')); } }
  ];
  const crystalArt = (x, inside) => { const p = Array.from({ length: 10 }, (_, i) => [Math.cos(i / 10 * TAU) * R, Math.sin(i / 10 * TAU) * R]), q = Array.from({ length: 10 }, (_, i) => [Math.cos((i + .5) / 10 * TAU) * 56, Math.sin((i + .5) / 10 * TAU) * 56]), cols = ['#fff6e0', '#ffd98a', '#ffb81c', '#ff9a3d', '#ffe7b0', '#ffc14d']; const tri = (a, b, c, k) => { x.fillStyle = cols[k % 6]; x.beginPath(); x.moveTo(...a); x.lineTo(...b); x.lineTo(...c); x.closePath(); x.fill(); x.strokeStyle = '#fffaf0'; x.lineWidth = 2.5; x.stroke(); }; for (let i = 0; i < 10; i++) { const j = (i + 1) % 10; tri(p[i], p[j], q[i], i * 2 + (inside ? 1 : 0)); tri(q[i], q[j], p[j], i * 3 + 1); tri(q[i], q[j], [0, 0], i * 5 + (inside ? 2 : 0)); } };
  const CRYSTAL = { n: 'crystal', juice: '#ffe7b0', s: 1, out: x => { crystalArt(x); x.scale(.85, .7); calyx(x, '#c6dd4b'); }, in: x => crystalArt(x, 1) };
  for (const k of [...KINDS, CRYSTAL]) {
    k.img = mk(k.out); const inner = mk(k.in);
    k.halves = [0, 1].map(b => mk(x => { x.beginPath(); x.rect(-C, b ? 0 : -C, SP, C); x.clip(); x.drawImage(inner, -C, -C); }));
  }
  const bombImg = mk(x => { x.strokeStyle = '#c98f55'; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(34, -78); x.quadraticCurveTo(54, -112, 82, -104); x.stroke(); disc(x, 88, '#100409'); x.fillStyle = '#34202c'; x.beginPath(); x.arc(-10, -12, 74, 0, TAU); x.fill(); x.fillStyle = '#8b6f7e'; x.beginPath(); x.ellipse(-40, -44, 22, 12, -.75, 0, TAU); x.fill(); x.save(); x.rotate(.42); x.fillStyle = '#5a3f4d'; x.fillRect(-20, -99, 40, 22); x.restore(); x.strokeStyle = '#ff5b22'; x.lineWidth = 15; x.beginPath(); x.moveTo(-24, -20); x.lineTo(24, 28); x.moveTo(24, -20); x.lineTo(-24, 28); x.stroke(); });
  const SPLATS = {}; for (const k of [...KINDS, CRYSTAL]) SPLATS[k.n] = mk(x => { x.fillStyle = k.juice; disc(x, 50, k.juice); for (let i = 0; i < 15; i++) { const a = rnd(TAU), d = rnd(38, 104), r = rnd(5, 21) * (1.25 - d / 130); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, Math.max(3, r), 0, TAU); x.fill(); if (i < 8) { x.lineWidth = r; x.strokeStyle = k.juice; x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a) * d, Math.sin(a) * d); x.stroke(); } } });

  /* sound, synthesised on demand */
  let ac, muted = false, noise;
  const sound = () => { if (!ac) { try { ac = new AudioContext(); } catch { return; } noise = ac.createBuffer(1, ac.sampleRate * .6, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } if (ac.state === 'suspended') ac.resume(); };
  const hiss = (f0, f1, len, vol, q = 1) => { if (!ac || muted) return; const s = ac.createBufferSource(), f = ac.createBiquadFilter(), a = ac.createGain(), t = ac.currentTime; s.buffer = noise; f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(a).connect(ac.destination); s.start(t); s.stop(t + len); };
  const tone = (f0, f1, len, vol, type = 'sine', at = 0) => { if (!ac || muted) return; const o = ac.createOscillator(), a = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); a.gain.setValueAtTime(vol, t); a.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(a).connect(ac.destination); o.start(t); o.stop(t + len); };

  let W = 1, Hh = 1, U = 100, dpr = 1, state = 'menu', things = [], halves = [], drops = [], splats = [], pops = [], sparks = [];
  let score = 0, best = 0, lives = 3, next = 0, clock = 0, shake = 0, flash = 0, slowmo = 0, combo = 0, comboT = 0, comboX = 0, comboY = 0, pts = [], swishT = 0, menuT = 0, shown = false, lastSwipe = 0;
  try { best = +localStorage.getItem('slice-best') || 0; } catch {}
  $('#best').textContent = best;
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 1.75); W = sec.clientWidth; Hh = sec.clientHeight; cv.width = W * dpr; cv.height = Hh * dpr; U = clamp(Math.min(W, Hh) * .088, 40, 82); if (state !== 'play') menu(); };
  const pace = () => clamp(clock / 100);                       // 0 at the start, 1 after 100 seconds
  const grav = () => Hh * (.58 + pace() * .62);                // slow, floaty throws that speed up little by little

  /* ---- the model ----
     Online linear regression, updated after every fruit. It predicts how much trouble a throw will be
     (0 = sliced at once, 1 = missed) from which fruit it is, how far it is from the blade, how many others are
     in the air, how low it peaks, and whether the hand was already moving. Before each throw it scores a
     handful of possible throws and picks a hard one, so where the fruit goes keeps changing. */
  const NK = KINDS.length, NF = NK + 5, laneX = l => W * (.12 + l * .19);
  const newBrain = () => ({ w: new Float64Array(NF), bias: .4, log: [] });
  let brain = newBrain(), lastLane = -1, handV = 0, told = false;
  const feats = c => { const v = new Float64Array(NF), far = Math.abs(laneX(c.lane) - (lastBlade ?? W / 2)) / W; v[c.kind] = 1; v[NK] = far; v[NK + 1] = Math.min(c.crowd, 4) / 4; v[NK + 2] = c.low ? 1 : 0; v[NK + 3] = handV < .15 ? 1 : 0; v[NK + 4] = c.lane === 0 || c.lane === 4 ? 1 : 0; return v; };
  const predict = v => v.reduce((s, a, i) => s + a * brain.w[i], brain.bias);
  function learn(t, y) { if (!t.v) return; const e = y - predict(t.v); brain.bias += .06 * e; t.v.forEach((a, i) => brain.w[i] += .2 * e * a); brain.log.push({ v: t.v, y, secs: t.age }); }
  let lastBlade = null;
  function menu() { things = [{ k: KINDS[0], x: W / 2, y: Hh * .63, vx: 0, vy: 0, a: 0, va: .4, r: U * 1.75, menu: true }]; }
  new ResizeObserver(size).observe(sec);
  new IntersectionObserver(([e]) => { shown = e.intersectionRatio > .45; }, { threshold: [0, .45, .9] }).observe(sec);

  function toss(c, { bomb = false, gold = false } = {}) {
    const k = bomb ? null : gold ? CRYSTAL : KINDS[c.kind], g0 = grav(), h = Hh * (c.low ? rnd(.42, .52) : rnd(.6, .84)), vy = -Math.sqrt(2 * g0 * h), up = -vy / g0, apex = clamp(laneX(c.lane) + rnd(-.05, .05) * W, U, W - U), x = clamp(apex + rnd(-.16, .16) * W, U, W - U);
    const t = { k, bomb, x, y: Hh + U * 1.2, vx: (apex - x) / up, vy, a: rnd(TAU), va: rnd(-2, 2), r: U * (bomb ? 1.02 : k.s), span: up * 2, age: 0 }; if (!bomb && !gold) t.v = feats(c); things.push(t); if (!bomb) lastLane = c.lane;
  }
  const option = crowd => { let lane; do lane = Math.random() * 5 | 0; while (lane === lastLane); return { lane, kind: Math.random() * NK | 0, low: Math.random() < .12 + pace() * .3, crowd }; }; // never the same place twice running
  function choose() { // random for the first few so it has something to learn from, then the hardest of several
    const crowd = things.filter(t => !t.bomb).length, n = brain.log.length < 8 || Math.random() < .2 ? 1 : 5 + Math.round(pace() * 5); let best, bs = -9;
    for (let i = 0; i < n; i++) { const c = option(crowd), s = predict(feats(c)); if (s > bs) { bs = s; best = c; } } return best;
  }
  function wave() {
    if (!told && brain.log.length >= 8) { told = true; pops.push({ s: 'It is learning you now', x: W / 2, y: Hh * .2, t: -1.2, c: '#ffb81c', z: 34 }); } // said once, then it gets on with it
    const p = pace(), n = 1 + (Math.random() < .25 + p * .6) + (Math.random() < p * .7) + (p > .6 && Math.random() < .4); for (let i = 0; i < n; i++) toss(choose());
    if (clock > 9 && Math.random() < .16 + p * .3) { const near = clamp(Math.round(((lastBlade ?? W / 2) / W - .12) / .19), 0, 4); toss({ lane: near === lastLane ? (near + 2) % 5 : near }, { bomb: true }); } // bombs come up where the blade already is
    if (clock > 20 && Math.random() < .04) toss(option(0), { gold: true }); next = (1.5 - p * .7) * rnd(.85, 1.15);
  }
  // What cost the player most, from what actually happened: compare each kind of throw with all the rest.
  function weakness() {
    const L = brain.log; if (L.length < 6) return ['Too quick to read you', 'It needs a few more throws to find your weakness.']; const KN = { persimmon: 'oranges', melon: 'watermelons', lime: 'limes', plum: 'plums', dragon: 'dragon fruit', kiwi: 'kiwis' };
    const tests = KINDS.map((k, i) => [KN[k.n], v => v[i] === 1]).concat([['far-away fruit', v => v[NK] > .38], ['a crowded screen', v => v[NK + 1] >= .5], ['low, short throws', v => v[NK + 2] === 1], ['starting from a standstill', v => v[NK + 3] === 1], ['the edges of the screen', v => v[NK + 4] === 1]]);
    const avg = (a, k) => a.reduce((s, x) => s + x[k], 0) / a.length; let best = null;
    for (const [name, f] of tests) { const A = L.filter(x => f(x.v)), B = L.filter(x => !f(x.v)); if (A.length < 3 || B.length < 3) continue; const d = avg(A, 'y') - avg(B, 'y'), s = d * Math.sqrt(A.length * B.length / L.length); if (d > .03 && (!best || s > best.s)) best = { s, name, miss: A.filter(x => x.y === 1).length, n: A.length, a: avg(A, 'secs'), b: avg(B, 'secs') }; }
    if (!best) return ['No clear weakness', 'You were just as quick with everything it tried.'];
    return [`Your weakness: ${best.name}`, best.miss / best.n >= .25 ? `You missed ${best.miss} of ${best.n}.` : `${best.a.toFixed(1)} seconds on average, against ${best.b.toFixed(1)} for the rest.`];
  }
  function start() {
    sound(); state = 'play'; score = 0; lives = 3; clock = 0; next = .7; combo = 0; brain = newBrain(); lastLane = -1; lastBlade = null; handV = 0; told = false; things = things.filter(t => !t.menu); sec.classList.add('playing'); document.documentElement.classList.add('in-game');
    $('#score').textContent = 0; $$('#lives i').forEach(i => i.classList.remove('gone')); if (Math.abs(sec.getBoundingClientRect().top) > 4) App.glideTo(sec);
  }
  function end(quit) {
    state = 'over'; menuT = .9; sec.classList.remove('playing'); document.documentElement.classList.remove('in-game'); things = []; const rec = score > best;
    if (rec) { best = score; $('#best').textContent = best; try { localStorage.setItem('slice-best', best); } catch {} }
    const intro = 'A machine learning system is playing against you. It learns what you miss or reach late, then throws more of it. Lose all three lives and it tells you your weakness.', tell = quit ? null : weakness();
    $('#gWeak').hidden = !tell; $('#gWeak').textContent = tell ? tell[0] : '';
    $('#gTitle').textContent = quit && !score ? 'Can you beat the model?' : `${score} point${score === 1 ? '' : 's'}`;
    $('#gText').textContent = quit && !score ? intro : `${rec ? 'New best. ' : `Your best is ${best}. `}${tell ? tell[1] + ' ' : ''}Slice the fruit to go again.`;
    $('#play').textContent = quit && !score ? 'Play' : 'Play again'; $('#gMail').hidden = false;
    if (!quit) { tone(330, 160, .5, .16, 'triangle'); tone(220, 80, .8, .16, 'triangle', .16); }
  }
  function lose(x) { lives--; $$('#lives i')[2 - lives]?.classList.add('gone'); pops.push({ s: 'Missed', x: clamp(x, 60, W - 60), y: Hh - 60, t: 0, c: '#fff0df', z: 24 }); tone(190, 90, .25, .16, 'square'); if (lives <= 0) end(); }
  function cut(t, dx, dy) {
    const l = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx), nx = -dy / l, ny = dx / l;
    if (t.bomb) {
      flash = 1; shake = 1; hiss(900, 60, .6, .7, .6); tone(120, 30, .7, .5); for (let i = 0; i < 26; i++) drops.push({ x: t.x, y: t.y, vx: rnd(-1, 1) * Hh, vy: rnd(-1, 1) * Hh, r: rnd(4, 12), c: pickOne(['#ffb81c', '#ff5b22', '#fff0df']), t: 0 });
      pops.push({ s: 'Boom', x: t.x, y: t.y, t: 0, c: '#ffb81c', z: 54 }); things = things.filter(o => !o.bomb); lives--; $$('#lives i')[2 - lives]?.classList.add('gone'); if (lives <= 0) end(); return;
    }
    for (const s of [0, 1]) { const d = s ? 1 : -1; halves.push({ img: t.k.halves[s], x: t.x + nx * d * 4, y: t.y + ny * d * 4, vx: t.vx * .6 + nx * d * U * 3.4 + dx / l * U * 1.2, vy: t.vy * .5 + ny * d * U * 3.4 - U * 1.2, a, va: d * rnd(1.4, 3.6), r: t.r }); }
    for (let i = 0; i < 13; i++) { const sp = rnd(1, 7) * U, an = a + rnd(-.7, .7) + (i % 3 ? 0 : Math.PI); drops.push({ x: t.x, y: t.y, vx: Math.cos(an) * sp + t.vx * .3, vy: Math.sin(an) * sp - U * 2, r: rnd(.05, .17) * U, c: t.k.juice, t: 0 }); }
    splats.push({ img: SPLATS[t.k.n], x: t.x, y: t.y, a: rnd(TAU), r: t.r * rnd(1.1, 1.6), t: 0 }); if (splats.length > 14) splats.shift();
    sparks.push({ x: t.x, y: t.y, a, r: t.r * 2.5, t: 0 });
    hiss(2600, 500, .16, .4, .8); tone(170, 70, .13, .3);
    if (t.menu) { start(); return; }
    learn(t, clamp(t.age / t.span));
    if (t.k === CRYSTAL) { slowmo = 1.6; score += 5; pops.push({ s: 'Slow time +5', x: t.x, y: t.y, t: 0, c: '#ffe7b0', z: 50 }); [660, 880, 1320].forEach((f, i) => tone(f, f * 1.01, .4, .13, 'sine', i * .07)); }
    else score++;
    combo++; comboT = .24; comboX = t.x; comboY = t.y; $('#score').textContent = score;
    $('#score').animate([{ transform: 'scale(1.22)' }, { transform: 'none' }], { duration: 260, easing: 'ease-out' });
  }
  function closeCombo() { if (combo >= 3) { score += combo; $('#score').textContent = score; slowmo = Math.max(slowmo, .16); pops.push({ s: `${combo} fruit combo +${combo}`, x: clamp(comboX, Math.min(W / 2, 270), Math.max(W / 2, W - 270)), y: clamp(comboY, 90, Hh - 90), t: 0, c: '#ffb81c', z: 40 }); for (let i = 0; i < combo && i < 6; i++) tone(440 * Math.pow(1.26, i), 445 * Math.pow(1.26, i), .22, .13, 'triangle', i * .05); } combo = 0; }

  /* blade: test every coalesced segment, so quick flicks never pass through a fruit */
  let lastP = null;
  const move = e => {
    if (!shown || (e.pointerType !== 'mouse' && !lastP)) return;
    const b = cv.getBoundingClientRect(), list = e.getCoalescedEvents?.() || [], now = performance.now();
    for (const c of list.length ? list : [e]) {
      const p = [c.clientX - b.left, c.clientY - b.top, now]; pts.push(p);
      if (lastP && now - lastP[2] < 120) { const dx = p[0] - lastP[0], dy = p[1] - lastP[1], d = Math.hypot(dx, dy); lastSwipe += d; if (d > 1.5) hitTest(lastP, p, dx, dy, d); }
      lastP = p; lastBlade = p[0];
    }
  };
  let speed = 0, spT = 0, spD = 0;
  function hitTest(a, b, dx, dy, d) {
    spD += d; const now = performance.now(); if (now - spT > 30) { speed = spD / Math.max(8, Math.min(now - spT, 100)); spT = now; spD = 0; }
    if (speed < .32 && d < 14) return; if (menuT > 0) return;
    if (speed > 1.9 && now - swishT > 230) { swishT = now; hiss(700, 2400, .15, .13, 1.4); }
    for (const t of [...things]) { const k = clamp(((t.x - a[0]) * dx + (t.y - a[1]) * dy) / (d * d)), x = a[0] + dx * k - t.x, y = a[1] + dy * k - t.y; if (x * x + y * y < t.r * t.r * (t.bomb ? .6 : .92) && things.includes(t)) { things = things.filter(o => o !== t); cut(t, dx, dy); } }
  }
  sec.addEventListener('pointermove', move, { passive: true });
  sec.addEventListener('pointerdown', e => { if (e.target.closest('button,a')) return; const b = cv.getBoundingClientRect(); lastP = [e.clientX - b.left, e.clientY - b.top, performance.now()]; if (e.pointerType !== 'mouse') pts = []; if (state === 'play') sound(); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) sec.addEventListener(ev, e => { if (e.pointerType !== 'mouse' || ev === 'pointerleave') lastP = null; });
  $('#play').addEventListener('click', () => { things = []; start(); }); $('#quit').addEventListener('click', () => { end(true); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && state === 'play') end(true); });
  $('#sound').addEventListener('click', e => { muted = !muted; e.currentTarget.textContent = muted ? 'Sound off' : 'Sound on'; e.currentTarget.setAttribute('aria-pressed', !muted); });

  const sprite = (img, x, y, a, r) => { const s = r / R, c = Math.cos(a) * s * dpr, n = Math.sin(a) * s * dpr; g.setTransform(c, n, -n, c, x * dpr, y * dpr); g.drawImage(img, -C, -C); };
  function step(dt, real) {
    if (state === 'play') {
      clock += dt;
      if ((next -= dt) <= 0) wave();
      handV += ((performance.now() - (lastP ? lastP[2] : 0) < 90 ? speed : 0) - handV) * (1 - Math.exp(-6 * real)); // is the hand moving right now?
    } else if (menuT > 0 && (menuT -= real) <= 0) menu();
    const G = grav();
    for (const t of things) { if (t.y < Hh) t.age += dt; if (t.menu) { const s = performance.now() / 600; t.dy = Math.sin(s) * 9; t.a = Math.sin(s * .7) * .16; continue; } t.a += t.va * dt; t.vy += G * dt; t.x += t.vx * dt; t.y += t.vy * dt; }
    if (state === 'play') for (const t of things) if (t.vy > 0 && t.y > Hh + t.r * 1.3) { t.gone = true; if (!t.bomb && state === 'play' && t.k !== CRYSTAL) { learn(t, 1); lose(t.x); } }
    things = things.filter(t => !t.gone);
    for (const h of halves) { h.vy += G * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.a += h.va * dt; } halves = halves.filter(h => h.y < Hh + h.r * 2);
    for (const d of drops) { d.t += dt; d.vy += G * dt; d.x += d.vx * dt; d.y += d.vy * dt; } drops = drops.filter(d => d.t < 1 && d.y < Hh + 20); if (drops.length > 220) drops.splice(0, drops.length - 220);
    for (const s of splats) s.t += dt; splats = splats.filter(s => s.t < 2.6);
    for (const s of sparks) s.t += real; sparks = sparks.filter(s => s.t < .22); for (const p of pops) p.t += real; pops = pops.filter(p => p.t < 1.1);
    if (combo && (comboT -= real) <= 0) closeCombo(); shake = Math.max(0, shake - real * 2.2); flash = Math.max(0, flash - real * 2.6); slowmo -= real;
  }
  function draw(now) {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); const sx = shake ? rnd(-1, 1) * shake * 16 : 0, sy = shake ? rnd(-1, 1) * shake * 16 : 0;
    for (const s of splats) { g.globalAlpha = .5 * clamp((2.6 - s.t) / 1.6); sprite(s.img, s.x + sx, s.y + sy + s.t * 9, s.a, s.r * Math.min(1, .5 + s.t * 7)); } g.globalAlpha = 1;
    for (const h of halves) sprite(h.img, h.x + sx, h.y + sy, h.a, h.r);
    for (const t of things) {
      const y = t.y + (t.dy || 0) + sy; sprite(t.bomb ? bombImg : t.k.img, t.x + sx, y, t.a, t.r);
      if (t.bomb) { const s = t.r / R, a = t.a, fx = 84 * s, fy = -104 * s, x = t.x + sx + fx * Math.cos(a) - fy * Math.sin(a), Y = y + fx * Math.sin(a) + fy * Math.cos(a); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#ffb81c'; g.beginPath(); g.arc(x, Y, t.r * rnd(.12, .2), 0, TAU); g.fill(); g.fillStyle = '#fff0df'; g.beginPath(); g.arc(x, Y, t.r * .08, 0, TAU); g.fill(); }
    }
    g.setTransform(dpr, 0, 0, dpr, sx * dpr, sy * dpr);
    for (const d of drops) { g.globalAlpha = clamp((1 - d.t) * 2); g.fillStyle = d.c; g.beginPath(); g.arc(d.x, d.y, d.r, 0, TAU); g.fill(); } g.globalAlpha = 1;
    for (const s of sparks) { const p = s.t / .22, w = s.r * (.4 + p * .8), h = 5 * (1 - p); g.save(); g.translate(s.x, s.y); g.rotate(s.a); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-w, 0); g.lineTo(0, -h); g.lineTo(w, 0); g.lineTo(0, h); g.fill(); g.restore(); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    while (pts.length && now - pts[0][2] > 150) pts.shift(); if (pts.length > 80) pts.splice(0, pts.length - 80); if (pts.length > 2) ribbon(g, pts, now, 150, clamp(3 + speed * 3.5, 4, 13), '#fff0df', '#ffb81c');
    g.textAlign = 'center'; g.lineJoin = 'round'; for (const p of pops) { const e = p.t < 0 ? 1 : 1 - Math.pow(1 - clamp(p.t / .22), 3); g.globalAlpha = clamp((1.1 - p.t) * 3); g.font = `${p.z * (.5 + e * .5) * clamp(W / 700, .62, 1)}px Dela,"Arial Black",sans-serif`; g.strokeStyle = '#170a12'; g.lineWidth = 8; g.strokeText(p.s, p.x, p.y - Math.max(0, p.t) * 34); g.fillStyle = p.c; g.fillText(p.s, p.x, p.y - Math.max(0, p.t) * 34); } g.globalAlpha = 1;
    if (flash > 0) { g.globalAlpha = flash * .85; g.fillStyle = '#fff0df'; g.fillRect(0, 0, W, Hh); g.globalAlpha = 1; }
  }
  tickers.add((dt, now) => { if (!shown || document.hidden) return; const real = Math.min(dt, .04); step(real * (slowmo > 0 ? .45 : 1), real); draw(now); }); // off screen or in another tab means paused
  App.game = { get state() { return state; }, get score() { return score; }, get lives() { return lives; }, get things() { return things; }, get brain() { return brain; }, weakness, pace, choose, option, feats, get clock() { return clock; } };
})();
