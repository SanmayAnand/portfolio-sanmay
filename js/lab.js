// A small neural network (2-16-16-1, tanh, Adam) trained live on painted points. No libraries.
(() => {
  const { $, $$, tickers, watch } = App, cv = $('#labCanvas'), g = cv.getContext('2d'), on = watch(cv);
  const S = [2, 16, 16, 1], RES = 48, MAX = 420; let W, M, V, step, epoch, pts = [], cls = 1, loss = 0, acc = 0, rest = 0, px = 1;
  const sizes = [], off = []; let total = 0; for (let l = 0; l < 3; l++) { off.push(total); const n = (S[l] + 1) * S[l + 1]; sizes.push(n); total += n; }
  const act = S.map(n => new Float64Array(n)), del = S.map(n => new Float64Array(n)), G = new Float64Array(total);
  function reset() { W = new Float64Array(total); M = new Float64Array(total); V = new Float64Array(total); step = epoch = 0; rest = 0; for (let l = 0; l < 3; l++) { const s = Math.sqrt(2 / (S[l] + S[l + 1])) * 1.6; for (let i = 0; i < sizes[l]; i++) W[off[l] + i] = (Math.random() + Math.random() + Math.random() - 1.5) * 1.4 * s; } }
  function fwd(x, y) {
    act[0][0] = x * 2.4; act[0][1] = y * 2.4;
    for (let l = 0; l < 3; l++) { const a = act[l], b = act[l + 1], n = S[l]; let w = off[l]; for (let j = 0; j < S[l + 1]; j++) { let s = W[w + n]; for (let i = 0; i < n; i++) s += W[w + i] * a[i]; w += n + 1; b[j] = l < 2 ? Math.tanh(s) : 1 / (1 + Math.exp(-s)); } }
    return act[3][0];
  }
  function train() { // one full-batch epoch
    G.fill(0); let L = 0, ok = 0;
    for (const p of pts) {
      const o = fwd(p[0], p[1]), t = p[2]; L -= Math.log(Math.max(1e-7, t ? o : 1 - o)); ok += (o > .5) === !!t; del[3][0] = o - t;
      for (let l = 2; l >= 0; l--) { const a = act[l], d = del[l + 1], n = S[l], e = del[l]; e.fill(0); let w = off[l]; for (let j = 0; j < S[l + 1]; j++) { const dj = d[j]; for (let i = 0; i < n; i++) { G[w + i] += dj * a[i]; e[i] += dj * W[w + i]; } G[w + n] += dj; w += n + 1; } if (l) for (let i = 0; i < n; i++) e[i] *= 1 - a[i] * a[i]; }
    }
    step++; epoch++; const n = pts.length, c1 = 1 - Math.pow(.9, step), c2 = 1 - Math.pow(.999, step);
    for (let i = 0; i < total; i++) { const gr = G[i] / n + W[i] * 1e-4; M[i] = .9 * M[i] + .1 * gr; V[i] = .999 * V[i] + .001 * gr * gr; W[i] -= .018 * (M[i] / c1) / (Math.sqrt(V[i] / c2) + 1e-8); }
    loss = L / n; acc = ok / n;
  }
  const small = document.createElement('canvas'); small.width = small.height = RES; const sg = small.getContext('2d'), img = sg.createImageData(RES, RES);
  function draw() {
    const d = img.data; let k = 0;
    for (let y = 0; y < RES; y++) for (let x = 0; x < RES; x++) {
      const o = fwd((x + .5) / RES * 2 - 1, (y + .5) / RES * 2 - 1), c = Math.min(1, Math.abs(o - .5) * 2.4), A = o > .5 ? [176, 52, 22] : [104, 128, 22]; // each side in its fruit's colour, darker where unsure
      d[k++] = 34 + (A[0] - 34) * c; d[k++] = 14 + (A[1] - 14) * c; d[k++] = 28 + (A[2] - 28) * c; d[k++] = 255;
    }
    sg.putImageData(img, 0, 0); const w = cv.width; g.imageSmoothingQuality = 'high'; g.drawImage(small, 0, 0, w, w);
    const r = w * .0145;
    for (const t of [0, 1]) { g.beginPath(); for (const p of pts) if (p[2] === t) { const x = (p[0] + 1) / 2 * w, y = (p[1] + 1) / 2 * w; g.moveTo(x + r, y); g.arc(x, y, r, 0, 7); } g.fillStyle = t ? '#ff6a2e' : '#d3ea55'; g.fill(); g.lineWidth = r * .32; g.strokeStyle = '#170a12'; g.stroke(); }
    if (!pts.length) { g.fillStyle = '#fff0df'; g.font = `700 ${w * .036}px Zen,sans-serif`; g.textAlign = 'center'; g.fillText('Paint here, then switch fruit', w / 2, w / 2); }
  }
  const J = () => (Math.random() - .5) * .07;
  const SETS = {
    spiral() { for (let c = 0; c < 2; c++) for (let i = 0; i < 75; i++) { const r = .08 + i / 75 * .82, a = i / 75 * 7.4 + c * Math.PI; pts.push([Math.cos(a) * r + J() * .6, Math.sin(a) * r + J() * .6, c]); } },
    ring() { for (let i = 0; i < 70; i++) { let a = Math.random() * 7, r = Math.sqrt(Math.random()) * .36; pts.push([Math.cos(a) * r, Math.sin(a) * r, 1]); a = Math.random() * 7; r = .62 + Math.random() * .26; pts.push([Math.cos(a) * r, Math.sin(a) * r, 0]); } },
    xor() { for (let i = 0; i < 170; i++) { const x = Math.random() * 1.8 - .9, y = Math.random() * 1.8 - .9; if (Math.abs(x) > .07 && Math.abs(y) > .07) pts.push([x, y, +(x * y < 0)]); } },
    clear() {}
  };
  const load = n => { pts = []; SETS[n](); reset(); show(); draw(); };
  const show = () => { $('#mlAcc').textContent = pts.length ? Math.round(acc * 100) + '%' : '–'; $('#mlLoss').textContent = pts.length ? loss.toFixed(2) : '–'; $('#mlEpoch').textContent = epoch; };
  $$('[data-set]').forEach(b => b.addEventListener('click', () => { load(b.dataset.set); $$('[data-set]').forEach(o => o.dataset.set === 'clear' || o.setAttribute('aria-pressed', o === b)); }));
  const pick = c => { cls = c; $('#cls1').setAttribute('aria-pressed', c === 1); $('#cls0').setAttribute('aria-pressed', c === 0); };
  $('#cls1').addEventListener('click', () => pick(1)); $('#cls0').addEventListener('click', () => pick(0));
  let down = false, lx = 9, ly = 9;
  const add = e => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; if (Math.abs(x) > 1 || Math.abs(y) > 1 || Math.hypot(x - lx, y - ly) < .055) return; lx = x; ly = y; pts.push([x, y, cls]); if (pts.length > MAX) pts.shift(); rest = 0; };
  cv.addEventListener('pointerdown', e => { down = true; cv.setPointerCapture(e.pointerId); lx = 9; add(e); }); cv.addEventListener('pointermove', e => down && add(e)); for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => down = false);
  const fit = () => { px = Math.min(devicePixelRatio || 1, 2); const w = Math.round(cv.clientWidth * px); if (w && w !== cv.width) { cv.width = cv.height = w; draw(); } };
  new ResizeObserver(fit).observe(cv);
  let n = 0, sy = 0, slow = 0;
  tickers.add(dt => {
    const moving = scrollY !== sy; sy = scrollY; slow += ((dt > .02) - slow) * .1; // scrolling comes first; slower machines get a smaller slice
    if (moving || !on() || !pts.length || rest > 240) return;           // stop working once it has clearly converged
    const t0 = performance.now(); do train(); while (performance.now() - t0 < (slow > .3 ? 1.5 : 3.5));  // fixed slice of each frame
    rest = acc === 1 && loss < .01 ? rest + 1 : 0;
    if (++n % (slow > .3 ? 5 : 3) === 0) draw(); if (n % 8 === 0) show();
  });
  load('spiral'); fit();
  App.lab = { get acc() { return acc; }, get epoch() { return epoch; } };
})();
