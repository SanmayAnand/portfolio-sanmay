// The crystal persimmon: a faceted, see-through fruit in raw WebGL2.
// One mesh, drawn once at rest and as mirrored instances while held (the kaleidoscope).
window.Crystal = (() => {
  const VS = `#version 300 es
  in vec3 aPos,aNor,aCen,aBary;in vec2 aRnd;in float aLeaf;
  uniform mat3 uRot;uniform float uE,uK,uT,uScale;uniform vec2 uRes,uOff;
  out vec3 vN,vP,vB;out float vLeaf,vFade,vR;
  mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
  vec3 spin(vec3 p,vec3 k,float a){float c=cos(a);return p*c+cross(k,p)*sin(a)+k*dot(k,p)*(1.-c);}
  void main(){
    vec3 ax=normalize(vec3(aRnd-.5,aRnd.x-aRnd.y+.13));
    float a=uE*(aRnd.x*5.-2.5);
    vec3 dir=normalize(aCen);
    vec3 c=aCen+dir*uE*(.12+aRnd.y*1.15)+dir*.012*sin(uT*1.3+aRnd.x*40.);
    vec3 p=uRot*(c+spin(aPos-aCen,ax,a)*(1.-.25*min(uE,1.)));
    vN=uRot*spin(aNor,ax,a);vP=p;vB=aBary;vLeaf=aLeaf;vR=aRnd.x;vFade=1.;
    vec2 q=p.xy/(1.-p.z*.2);
    if(gl_InstanceID>0){
      float i=float(gl_InstanceID-1);
      float ring=i<8.?0.:1.;
      float k=smoothstep(ring*.3,.55+ring*.45,uK);
      if(mod(i,2.)>.5)q.x=-q.x;
      q=r2(uT*.7*(1.-2.*ring))*q;
      q*=(.34+ring*.3)*k;
      q.y+=(1.2+ring*1.25)*k;
      q=r2(i*.7853982+ring*.3927+uK*(.5-ring))*q;
      vFade=k;
    }
    vec2 s=(q*uScale*min(uRes.x,uRes.y)*.5)/(uRes*.5)+uOff;
    gl_Position=vec4(s,0.,1.);
  }`;
  const FS = `#version 300 es
  precision highp float;
  in vec3 vN,vP,vB;in float vLeaf,vFade,vR;uniform float uT,uK,uDim;out vec4 o;
  // Studio softboxes: a few bright strips in an otherwise dark room.
  float room(vec3 d){
    float s=smoothstep(.80,.96,sin(d.x*3.1+d.y*2.2+.6));
    s+=.85*smoothstep(.88,.98,sin(d.y*4.6-d.x*1.7+2.1));
    s+=2.2*pow(max(dot(d,normalize(vec3(-.55,.75,.45))),0.),22.);
    s+=.9*pow(max(dot(d,normalize(vec3(.8,-.45,.35))),0.),12.);
    return s+.05;
  }
  void main(){
    vec3 n=normalize(vN);float back=step(n.z,0.);
    vec3 d=reflect(vec3(0,0,-1),n+vP*.16);
    if(back>.5)d=refract(vec3(0,0,-1),-n,.66)+vP*.35;
    vec3 ca=vec3(.035,-.022,.02)*(1.+uK*2.);
    vec3 l=vec3(room(normalize(d+ca)),room(normalize(d)),room(normalize(d-ca)));
    float rim=pow(1.-abs(n.z),2.5);
    vec3 tint=mix(vec3(1.,.27,.05),vec3(1.,.55,.16),vR);
    tint=mix(tint,vec3(.62,.86,.22),vLeaf);
    vec3 col=l*mix(vec3(1.),tint,.8)*(back>.5?.13:.72);
    col+=tint*(.17+.5*rim)*(back>.5?.35:1.);
    float e=min(vB.x,min(vB.y,vB.z));float w=fwidth(e);
    col+=mix(tint,vec3(1.),.5)*(1.-smoothstep(0.,w*1.3,e))*(back>.5?.05:.26);
    o=vec4(col*vFade*uDim,1.);
  }`;

  function mesh() {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const S = 9, R = 5, rows = [];
    const at = (v, u) => {
      const y = Math.cos(v), r = Math.sin(v), lobe = 1 + .07 * Math.cos(4 * u) * r;
      let Y = y * .78; if (y > 0) Y -= .24 * Math.exp(-r * r / .16);
      return [Math.cos(u) * r * lobe * 1.02, Y, Math.sin(u) * r * lobe * 1.02];
    };
    for (let i = 1; i < R; i++) {
      const row = [];
      for (let j = 0; j < S; j++) row.push(at(Math.PI * i / R + (rnd() - .5) * .07, (j + (i % 2) * .5 + (rnd() - .5) * .12) / S * 6.28318));
      rows.push(row);
    }
    const top = at(0.0001, 0), bot = at(3.1415, 0), T = [];
    for (let j = 0; j < S; j++) {
      const k = (j + 1) % S;
      T.push([top, rows[0][k], rows[0][j], 0]);
      T.push([bot, rows[R - 2][j], rows[R - 2][k], 0]);
      for (let i = 0; i < R - 2; i++) {
        const A = rows[i], B = rows[i + 1];
        if (i % 2 === 0) { T.push([A[j], A[k], B[j], 0], [A[k], B[k], B[j], 0]); }
        else { T.push([A[j], A[k], B[k], 0], [A[j], B[k], B[j], 0]); }
      }
    }
    for (let j = 0; j < 4; j++) { // calyx
      const u = j * Math.PI / 2 + .4, P = (r, a, y) => [Math.cos(u + a) * r, y, Math.sin(u + a) * r];
      const c = [0, .66, 0], a = P(.42, -.62, .74), b = P(.42, .62, .74), m = P(.5, 0, .84), t = P(.86, 0, .70);
      T.push([c, m, a, 1], [c, b, m, 1], [a, m, t, 1], [m, b, t, 1]);
    }
    const out = [];
    for (const [a, b, c, leaf] of T) {
      const cen = [0, 1, 2].map(i => (a[i] + b[i] + c[i]) / 3);
      const e = [0, 1, 2].map(i => b[i] - a[i]), f = [0, 1, 2].map(i => c[i] - a[i]);
      let n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
      const L = Math.hypot(...n) || 1, side = n[0] * cen[0] + n[1] * cen[1] + n[2] * cen[2] < 0 ? -1 : 1;
      n = n.map(x => x / L * side);
      const r = [rnd(), rnd()];
      [a, b, c].forEach((p, i) => out.push(...p, ...n, ...cen, +(i === 0), +(i === 1), +(i === 2), ...r, leaf));
    }
    return new Float32Array(out);
  }

  const st = { hold: 0, e: 0, ev: 0, k: 0, x: 0, y: 0, tx: 0, ty: 0, mx: 0, my: 0, rx: .28, ry: 0, s: .6, ts: .6, yaw: 0, spin: 0, dim: 1, tdim: 1 };
  let gl, cv, prog, count, U = {}, dpr = 1, ok = false, seen = true, slow = 0, t = 0;

  function init(canvas) {
    cv = canvas;
    gl = cv.getContext('webgl2', { alpha: false, antialias: true, depth: false, powerPreference: 'high-performance' });
    if (!gl) return false;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); return s; };
    const build = () => {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      const data = mesh(), stride = 15; count = data.length / stride;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      let off = 0;
      for (const [n, size] of [['aPos', 3], ['aNor', 3], ['aCen', 3], ['aBary', 3], ['aRnd', 2], ['aLeaf', 1]]) {
        const l = gl.getAttribLocation(prog, n);
        if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, size, gl.FLOAT, false, stride * 4, off * 4); }
        off += size;
      }
      for (const n of ['uRot', 'uE', 'uK', 'uT', 'uScale', 'uRes', 'uOff', 'uDim']) U[n] = gl.getUniformLocation(prog, n);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      return true;
    };
    ok = build();
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); ok = false; });
    cv.addEventListener('webglcontextrestored', () => { ok = build(); size(); });
    dpr = Math.min(devicePixelRatio || 1, 1.75);
    new ResizeObserver(size).observe(cv); size();
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(cv);
    return ok;
  }
  function size() {
    const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
    if (w && h && (cv.width !== w || cv.height !== h)) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); if (ok && seen) draw(); }
  }
  function place(x, y, s, now) { st.tx = x; st.ty = y; st.ts = s; if (now) { st.x = x; st.y = y; st.s = s; } }

  function draw() {
    const cx = Math.cos(st.rx), sx = Math.sin(st.rx), a = st.yaw + st.ry, cy = Math.cos(a), sy = Math.sin(a);
    gl.uniformMatrix3fv(U.uRot, false, [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
    gl.uniform1f(U.uE, Math.max(st.e, 0)); gl.uniform1f(U.uK, st.k); gl.uniform1f(U.uT, t);
    gl.uniform1f(U.uDim, st.dim); gl.uniform1f(U.uScale, st.s); gl.uniform2f(U.uRes, cv.width, cv.height); gl.uniform2f(U.uOff, st.x, st.y);
    const g = st.k; gl.clearColor(.09 + g * .16, .039 + g * .012, .071 + g * .07, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, count, st.k > .002 ? 17 : 1);
  }
  function tick(dt) {
    if (!ok || !seen || document.hidden) return;
    t += dt;
    const f = (r) => 1 - Math.exp(-r * dt);
    st.x += (st.tx - st.x) * f(4); st.y += (st.ty - st.y) * f(4); st.s += (st.ts - st.s) * f(4);
    st.k += (st.hold - st.k) * f(st.hold > st.k ? 9 : 5);
    st.dim += (Math.max(st.tdim, st.k) - st.dim) * f(6);
    const goal = st.hold * .95;                       // spring towards the held-open amount
    for (let left = Math.min(dt, .05); left > 0; left -= 1 / 120) {
      const h = Math.min(left, 1 / 120); st.ev += ((goal - st.e) * 70 - st.ev * 9) * h; st.e += st.ev * h;
    }
    st.spin += (0 - st.spin) * f(1.6);
    st.yaw += dt * (.17 + st.spin + st.k * .7); // one turn every 37 seconds
    st.rx += (.28 - st.my * .3 - st.rx) * f(2.5); st.ry += (st.mx * .45 - st.ry) * f(2.5);
    draw();
    if (dt > .024) { if (++slow > 40 && dpr > .8) { dpr = Math.max(.75, dpr * .8); slow = 0; size(); } } // step resolution down on weak GPUs
    else if (slow > 0) slow -= .5;
  }
  return { init, tick, place, st, hit(p) { st.ev += p; st.spin += p * .05; } };
})();
