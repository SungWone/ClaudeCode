/* 모래 엔진: 화면의 모든 점이 '모래 두께'(0=빛, 1=모래) 값을 가진다.
   장면은 획(op)의 목록이고, 각 획은 그려지는 순서를 색으로 담은 마스크 한 장이 된다. */
const Sand = (() => {
  let cv, ctx, W = 0, H = 0, U = 1, img, buf, D, T = null, touched = null, N, L, V;
  let scr, sx, lut, look = 'sand', scene = null, queue = [], cur = null, held = null;
  let p0 = null, dirty = false, running = false, last = 0, wipeCb = null, wipeCount = 0, onBusy = () => {};
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const LOOKS = {
    sand: [[0, 255, 241, 200], [.14, 252, 214, 140], [.36, 222, 154, 74], [.6, 140, 76, 30], [.84, 62, 29, 12], [1, 24, 11, 5]],
    star: [[0, 255, 255, 255], [.3, 190, 214, 255], [.6, 92, 122, 190], [.85, 26, 38, 78], [1, 9, 14, 36]],
    ink: [[0, 250, 248, 242], [.2, 226, 226, 222], [.45, 150, 156, 160], [.7, 74, 80, 88], [1, 18, 20, 26]]
  };
  function makeLut() {
    const s = LOOKS[look]; lut = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      const t = i / 255; let k = 0; while (k < s.length - 2 && t > s[k + 1][0]) k++;
      const a = s[k], b = s[k + 1], f = Math.min(1, (t - a[0]) / (b[0] - a[0]));
      const c = j => Math.round(a[j] + (b[j] - a[j]) * f);
      lut[i] = (255 << 24 | c(3) << 16 | c(2) << 8 | c(1)) >>> 0;
    }
  }

  function smooth(cell) { // 부드러운 얼룩
    const gw = Math.ceil(W / cell) + 2, gh = Math.ceil(H / cell) + 2, g = new Float32Array(gw * gh).map(Math.random);
    const o = new Float32Array(W * H);
    for (let y = 0, i = 0; y < H; y++) {
      const gy = y / cell | 0, fy = y / cell - gy, v = fy * fy * (3 - 2 * fy);
      for (let x = 0; x < W; x++, i++) {
        const gx = x / cell | 0, fx = x / cell - gx, u = fx * fx * (3 - 2 * fx), p = gy * gw + gx;
        o[i] = (g[p] * (1 - u) + g[p + 1] * u) * (1 - v) + (g[p + gw] * (1 - u) + g[p + gw + 1] * u) * v;
      }
    }
    return o;
  }

  function resize() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    const q = Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(430000 / (w * h)));
    const nw = Math.round(w * q), nh = Math.round(h * q); if (nw === W && nh === H) return;
    W = nw; H = nh; cv.width = W; cv.height = H; scr.width = W; scr.height = H;
    U = Math.min(W / 620, H / 540);
    img = ctx.createImageData(W, H); buf = new Uint32Array(img.data.buffer);
    D = new Float32Array(W * H).fill(.8); N = new Float32Array(W * H).map(Math.random);
    const a = smooth(46 * q), b = smooth(9 * q); L = a.map((v, i) => v * .65 + b[i] * .35);
    V = new Float32Array(W * H);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const dx = x / W * 2 - 1, dy = y / H * 2 - 1; V[i] = Math.min(.3, Math.pow(dx * dx * .55 + dy * dy * .5, 2) * .3);
    }
    if (scene) { const s = scene; show(s.ops, { hidden: s.hidden, instant: true, held: s.held, cb: s.cb }); }
    dirty = true; kick();
  }
  const extent = () => ({ X: W / 2 / U, Y: H / 2 / U });

  /* ---- 획을 마스크로 ---- */
  const g = v => { const c = Math.round(Math.max(0, Math.min(1, v)) * 255); return `rgb(${c},${c},${c})`; };
  function curve(p, n = 14) {
    if (p.length < 3) { const o = []; for (let j = 0; j <= 24; j++) o.push([p[0][0] + (p[1][0] - p[0][0]) * j / 24, p[0][1] + (p[1][1] - p[0][1]) * j / 24]); return o; }
    const o = [];
    for (let i = 0; i < p.length - 1; i++) {
      const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], d = p[i + 2] || c;
      for (let j = 0; j < n; j++) {
        const t = j / n, f = k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
        o.push([f(0), f(1)]);
      }
    }
    o.push(p[p.length - 1]); return o;
  }
  function bounds(op) { // 그림이 닿는 부분만 계산한다
    const { X, Y } = extent(); let b = [-X, -Y, X, Y], m = 4;
    if (op.type === 'fill') { b = op.box; m += op.rim || 0; }
    else if (op.type === 'glow') b = [op.at[0] - op.r, op.at[1] - op.r, op.at[0] + op.r, op.at[1] + op.r];
    else if (op.type === 'line') { const p = op.more ? op.pts.concat(op.more.pts) : op.pts, x = p.map(q => q[0]), y = p.map(q => q[1]); b = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]; m += op.w + (op.pts.length > 2 ? 30 : 0); }
    const x0 = Math.max(0, Math.floor((b[0] - m) * U + W / 2)), y0 = Math.max(0, Math.floor((b[1] - m) * U + H / 2));
    return [x0, y0, Math.min(W, Math.ceil((b[2] + m) * U + W / 2)) - x0, Math.min(H, Math.ceil((b[3] + m) * U + H / 2)) - y0];
  }
  function bake(op) {
    sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, W, H);
    sx.setTransform(U, 0, 0, U, W / 2, H / 2); sx.lineCap = sx.lineJoin = 'round';
    const { X, Y } = extent();
    if (op.type === 'sweep') {
      sx.fillStyle = g(1); sx.fillRect(-X, -Y, 2 * X, 2 * Y);
      const r = 5, h = 2 * Y / r, pts = [];
      for (let i = 0; i < r; i++) { const y = -Y + h * (i + .5); pts.push(i % 2 ? [X * 1.1, y] : [-X * 1.1, y], i % 2 ? [-X * 1.1, y + h * .3] : [X * 1.1, y + h * .3]); }
      strokes(curve(pts, 26), () => h * 1.7);
    } else if (op.type === 'line') {
      const c = curve(op.pts); if (op.more) strokes(curve(op.more.pts), () => op.w); strokes(c, t => op.w * (op.taper ? .35 + .65 * Math.sin(Math.PI * Math.min(1, t * .85 + .12)) : 1));
    } else if (op.type === 'glow') {
      const [x, y] = op.at, gr = sx.createRadialGradient(x, y, 0, x, y, op.r);
      for (let i = 0; i <= 10; i++) { const t = i / 10, c = Math.round(t * 255); gr.addColorStop(t, `rgba(${c},${c},${c},${(1 - t * t) * (1 - t * .5)})`); }
      sx.fillStyle = gr; sx.fillRect(x - op.r, y - op.r, op.r * 2, op.r * 2);
    } else {
      const [x0, y0, x1, y1] = op.box, m = { up: [x0, y1, x0, y0], down: [x0, y0, x0, y1], right: [x0, y0, x1, y0], left: [x1, y0, x0, y0] }[op.dir || 'up'];
      const gr = sx.createLinearGradient(...m); gr.addColorStop(0, g(0)); gr.addColorStop(1, g(1));
      sx.fillStyle = gr; sx.fill(new Path2D(op.d)); if (op.rim) { sx.strokeStyle = gr; sx.lineWidth = op.rim; sx.stroke(new Path2D(op.d)); }
    }
    op.b = bounds(op); op.px = op.b[2] > 0 && op.b[3] > 0 ? sx.getImageData(...op.b).data : null;
  }
  function strokes(c, w) {
    for (let i = 1; i < c.length; i++) {
      const t = i / (c.length - 1); sx.strokeStyle = g(t); sx.lineWidth = w(t);
      sx.beginPath(); sx.moveTo(...c[i - 1]); sx.lineTo(...c[i]); sx.stroke();
    }
  }
  function lay(op, t0, t1, F) {
    const px = op.px, d = op.v, tex = op.tex ?? .12; if (!px) return;
    const [bx, by, bw, bh] = op.b;
    for (let y = 0, j = 0; y < bh; y++) for (let x = 0, i = (by + y) * W + bx; x < bw; x++, i++, j += 4) {
      const a = px[j + 3]; if (!a) continue;
      const o = px[j] / 255 * .9 + N[i] * .1; if (o < t0 || o >= t1) continue;
      let k = a / 255; if (op.type !== 'glow') k = Math.min(1, Math.max(0, k * 1.5 - N[i] * .5));
      F[i] += (d + (L[i] - .5) * tex * 2 - F[i]) * k * (op.k ?? 1);
    }
  }
  const whole = (op, F) => { bake(op); lay(op, -1, 2, F); op.px = null; };

  /* ---- 화면 ---- */
  function paint() {
    const star = look === 'star', grain = look === 'ink' ? .05 : .13, blot = look === 'ink' ? .14 : 0;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const d = D[i]; let v;
      if (star) {
        const l = 1 - d - V[i] * .6;
        v = N[i] < l * l * .62 + .004 ? .9 - l * .9 + L[i] * .16 : 1 - l * .2;
      } else {
        const r = x && y ? (D[i - 1] - d + D[i - W] - d) : 0;
        v = d + V[i] * (1 - d * .6) + (N[i] - .5) * (grain + d * (1 - d) * grain * 3.4) + (L[i] - .5) * blot * d - r * .22;
        if (!blot && N[i] > .985) v += .16;
      }
      buf[i] = lut[v <= 0 ? 0 : v >= 1 ? 255 : v * 255 | 0];
    }
    ctx.putImageData(img, 0, 0);
  }
  function frame(now) {
    let dt = Math.min(.1, (now - last) / 1000) * 1.9; last = now;
    while (dt > 0 && (cur || queue.length)) { // 짧은 획은 한 프레임에 여러 개
      if (!cur) { cur = queue.shift(); cur.t = 0; bake(cur); lay(cur, -1, 0, D); }
      const t = cur.t + dt / cur.s; lay(cur, cur.t, t >= 1 ? 2 : t, D); dirty = true;
      if (t >= 1) { dt = (t - 1) * cur.s; cur.px = null; cur = null; } else { cur.t = t; dt = 0; }
    }
    if (dirty) { paint(); dirty = false; }
    const busy = !!(cur || queue.length); onBusy(busy);
    if (busy) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  /* ---- 바깥에서 쓰는 것 ---- */
  function show(ops, o = {}) {
    scene = { ops: ops.slice(), hidden: o.hidden || null, held: o.held || null, cb: o.cb || null };
    queue = []; cur = null; T = touched = null; wipeCb = null;
    held = o.held ? { ops: o.held(extent()), t: 0 } : null;
    const list = ops.flatMap(f => f(extent()));
    if (o.instant || still.matches) list.forEach(op => whole(op, D)); else queue = list;
    if (o.hidden) {
      T = new Float32Array(W * H); o.hidden(extent()).forEach(op => whole(op, T));
      touched = new Uint8Array(W * H); wipeCount = 0; wipeCb = o.cb;
    }
    dirty = true; kick();
  }
  function add(fn) { scene.ops.push(fn); const l = fn(extent()); if (still.matches) l.forEach(op => whole(op, D)); else queue.push(...l); dirty = true; kick(); }
  function finish() { if (cur) { lay(cur, cur.t, 2, D); cur.px = null; cur = null; } queue.forEach(op => whole(op, D)); queue = []; dirty = true; kick(); }
  function hold(t) { // 누르고 있는 만큼 그려진다
    if (!held) return; finish();
    const all = held.ops.reduce((a, op) => a + op.s, 0), now = t >= 1 ? all + 1 : t * all; let at = 0;
    for (const op of held.ops) {
      const a = (held.t - at) / op.s, b = (now - at) / op.s; at += op.s; if (a >= 1 || b <= 0) continue;
      if (!op.px) bake(op); lay(op, a <= 0 ? -1 : a, b >= 1 ? 2 : b, D); if (b >= 1) op.px = null;
    }
    held.t = now; if (t >= 1) held = null; dirty = true; kick();
  }
  function reveal() {
    if (!T) return; p0 = null; const cb = wipeCb, op = { type: 'sweep', s: 1.1, v: 0 }, t = T; T = touched = null; wipeCb = null;
    const h = scene.hidden; scene.ops = [h]; scene.hidden = scene.cb = null;
    // 남은 모래를 걷어낸다
    bake(op); let p = -1; const t0 = performance.now(), px = op.px;
    (function step(now) {
      const q = still.matches ? 2 : Math.min(2, (now - t0) / 900 * 1.02); if (px.length !== W * H * 4) return cb && cb();
      const e = q >= 1 ? 2 : q; for (let i = 0; i < W * H; i++) { const o = px[i * 4] / 255 * .9 + N[i] * .1; if (o >= p && o < e) D[i] = t[i]; }
      p = e; dirty = true; kick(); if (q >= 1) cb && cb(); else requestAnimationFrame(step);
    })(t0);
  }
  function brush(x0, y0, x1, y1) {
    const R = (T ? 46 : 17) * U * (W < 700 ? 1.15 : 1), n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (R * .35)) || 1;
    for (let s = 1; s <= n; s++) {
      const cx = x0 + (x1 - x0) * s / n, cy = y0 + (y1 - y0) * s / n, Q = R * 1.35;
      for (let y = Math.max(0, cy - Q | 0); y < Math.min(H, cy + Q); y++) for (let x = Math.max(0, cx - Q | 0); x < Math.min(W, cx + Q); x++) {
        const i = y * W + x, r = Math.hypot(x - cx, y - cy) / R + (N[i] - .5) * .18; if (r > 1.3) continue;
        if (T) { if (r < 1) { D[i] += (T[i] - D[i]) * (1 - r * r) * .6; if (!touched[i] && r < .8) { touched[i] = 1; wipeCount++; } } }
        else if (r < .85) D[i] += (.03 - D[i]) * (1 - r) * .7;
        else D[i] = Math.min(1, D[i] + .035);
      }
    }
    dirty = true; kick(); if (T && wipeCount > W * H * .3) reveal();
  }
  function init(canvas) {
    cv = canvas; ctx = cv.getContext('2d', { alpha: false }); scr = document.createElement('canvas');
    sx = scr.getContext('2d', { willReadFrequently: true }); makeLut(); resize();
    const ro = new ResizeObserver(resize); ro.observe(cv);
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    cv.addEventListener('pointerdown', e => { p0 = at(e); cv.setPointerCapture(e.pointerId); if (!T) finish(); brush(...p0, ...p0); api.onTouch(true); });
    cv.addEventListener('pointermove', e => { if (!p0) return; const q = at(e), a = p0; p0 = q; brush(...a, ...q); });
    for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { p0 = null; api.onTouch(false); });
  }
  const api = {
    init, show, add, hold, reveal, finish, onTouch() {},
    setLook(l) { look = LOOKS[l] ? l : 'sand'; makeLut(); dirty = true; if (W) kick(); },
    set onBusy(f) { onBusy = f; }
  };
  return api;
})();
