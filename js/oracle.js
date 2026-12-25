// "Can you be random?" An online logistic regression that guesses the next press from the last few.
(() => {
  const { $, $$ } = App;
  class Oracle {
    constructor() { this.h = []; this.w = new Float64Array(24); this.counts = new Map(); this.hits = []; }
    // Inputs: the last six presses, whether neighbours matched, and what usually followed the last 1-5 presses.
    features() {
      const h = this.h, n = h.length, at = i => h[n - i] ?? 0, x = [1]; for (let i = 1; i <= 6; i++) x.push(at(i)); for (let i = 1; i <= 5; i++) x.push(at(i) * at(i + 1)); x.push(at(1) * at(2) * at(3));
      for (let k = 1; k <= 5; k++) { const c = n >= k ? this.counts.get(h.slice(-k).join()) : null, t = c ? c[0] + c[1] : 0; x.push(c ? 1.8 * (c[1] - c[0]) / (t + 1) * Math.min(1, t / 3) : 0); } return x;
    }
    prob() { this.x = this.features(); let s = 0; this.x.forEach((v, i) => s += v * (this.w[i] + (i > 12 ? .7 : 0))); return 1 / (1 + Math.exp(-s)); }
    guess() { return this.p = this.prob(), this.g = this.p >= .5 ? 1 : -1; }
    learn(y) {
      const t = y > 0 ? 1 : 0, e = t - this.p; this.x.forEach((v, i) => { this.w[i] += .16 * e * v - .002 * this.w[i]; });
      for (let k = 1; k <= 5 && k <= this.h.length; k++) { const key = this.h.slice(-k).join(), c = this.counts.get(key) || [0, 0]; c[0] *= .96; c[1] *= .96; c[t]++; this.counts.set(key, c); }
      this.hits.push(this.g === y); this.h.push(y); return this.g === y;
    }
    // The strongest habit, counted plainly so the sentence shown is literally true.
    habit() {
      const h = this.h; let best = null; for (const k of [2, 3, 1]) { const m = new Map(); for (let i = k; i < h.length; i++) { const key = h.slice(i - k, i).join(), c = m.get(key) || [0, 0]; c[h[i] > 0 ? 1 : 0]++; m.set(key, c); } for (const [key, c] of m) { const t = c[0] + c[1], hi = Math.max(...c); if (t < 4) continue; const s = (hi / t - .5) * Math.sqrt(t); if (hi / t >= .66 && (!best || s > best.s)) best = { s, key: key.split(',').map(Number), to: c[1] > c[0] ? 1 : -1, hi, t }; } } return best;
    }
  }
  App.Oracle = Oracle;
  let o = new Oracle(), timer = 0; const nm = v => v > 0 ? 'right' : 'left', sealed = $('#sealed'), top = $('#sealedTop'), big = $('#sealedBig'), btn = { '-1': $('#pickL'), 1: $('#pickR') };
  const seal = () => { o.guess(); sealed.className = 'sealed'; top.textContent = 'Guess locked in'; big.textContent = '?'; };
  function draw() {
    const n = o.h.length, from = Math.max(0, n - 24); $('#strip').innerHTML = Array.from({ length: 24 }, (_, i) => { const k = from + i; return k < n ? `<i class="${o.h[k] > 0 ? 'r' : 'l'} ${o.hits[k] ? 'y' : 'n'}"></i>` : '<i></i>'; }).join('');
    const recent = o.hits.slice(-40), r = recent.length ? recent.filter(Boolean).length / recent.length : 0; $('#meterFill').style.clipPath = `inset(0 ${100 - r * 100}% 0 0 round 9px)`;
    $('#oracleScore').textContent = n ? `It called ${o.hits.filter(Boolean).length} of your ${n} press${n > 1 ? 'es' : ''}` : 'No presses yet';
    // Same recent window as the meter. Guessing a coin flip lands near 50%.
    const V = $('#verdict'), [cls, name] = n < 10 ? ['', 'Reading you'] : r < .58 ? ['un', 'Unpredictable'] : r < .75 ? ['pre', 'Predictable'] : ['sup', 'Super predictable'];
    V.className = 'verdict ' + cls; V.firstElementChild.textContent = name; V.lastElementChild.textContent = n < 10 ? `Verdict after ${10 - n} more press${n === 9 ? '' : 'es'}` : `Right on ${Math.round(r * 100)}% of your last ${recent.length}`;
    const b = o.habit(), T = $('#noticed'); if (n < 8) T.textContent = n ? 'Too early to tell. Keep going.' : 'Most people drop into a pattern within about 20 presses.'; else T.textContent = b ? `It noticed: after ${b.key.map(nm).join(', ')} you usually go ${nm(b.to)} (${b.hi} of ${b.t} times).` : 'No single habit stands out yet.';
  }
  function press(v) { if (timer) { clearTimeout(timer); timer = 0; seal(); } const g = o.g, hit = o.learn(v); sealed.className = 'sealed ' + (hit ? 'hit-it' : 'fooled'); top.textContent = hit ? 'It knew you would go' : 'You fooled it. It guessed'; big.textContent = nm(g)[0].toUpperCase() + nm(g).slice(1); const b = btn[v]; b.classList.add('tap'); setTimeout(() => b.classList.remove('tap'), 110); draw(); timer = setTimeout(() => { timer = 0; seal(); }, 700); }
  btn[-1].addEventListener('click', () => press(-1)); btn[1].addEventListener('click', () => press(1));
  const on = App.watch($('#oracle')); addEventListener('keydown', e => { if (e.repeat || !on() || e.target.closest('input') || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return; e.preventDefault(); press(e.key === 'ArrowRight' ? 1 : -1); });
  $('#oracleReset').addEventListener('click', () => { clearTimeout(timer); timer = 0; o = new Oracle(); seal(); draw(); });
  App.oracleRate = () => o.h.length >= 15 ? [o.hits.filter(Boolean).length, o.h.length] : null; seal(); draw();
})();
