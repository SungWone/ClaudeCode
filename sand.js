/* 모래 엔진: 화면의 모든 점이 '모래 두께'(0=빛, 1=모래) 값을 가진다.
   장면은 획(op)의 목록이고, 각 획은 그려지는 순서를 색으로 담은 마스크 한 장이 된다. */
const Sand = (() => {
  let cv, ctx, W = 0, H = 0, U = 1, img, buf, D, T = null, touched = null, N, L, V;
  let scr, sx, lut, look = 'sand', scene = null, queue = [], cur = null, held = null;
  let clock = 0, xa, xb, flakes = [], tips = [], pace = 1, wait = 0;
  let p0 = null, C, dirty = false, running = false, last = 0, wipeCb = null, wipeCount = 0, onBusy = () => {};
  const still = matchMedia('(prefers-reduced-motion: reduce)');

  const LOOKS = {
    sand: [[0, 255, 241, 200], [.14, 252, 214, 140], [.36, 222, 154, 74], [.6, 140, 76, 30], [.84, 62, 29, 12], [1, 24, 11, 5]],
    star: [[0, 255, 255, 255], [.3, 190, 214, 255], [.6, 92, 122, 190], [.85, 26, 38, 78], [1, 9, 14, 36]],
    ink: [[0, 250, 248, 242], [.2, 226, 226, 222], [.45, 150, 156, 160], [.7, 74, 80, 88], [1, 18, 20, 26]],
    snow: [[0, 255, 255, 255], [.22, 232, 242, 251], [.46, 172, 201, 229], [.74, 84, 124, 174], [1, 30, 56, 100]],
    water: [[0, 242, 254, 250], [.18, 178, 236, 230], [.42, 78, 186, 196], [.68, 22, 108, 142], [1, 5, 36, 64]]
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

  function smooth(cell) { // 부드러운 얼룩. 격자를 크기마다 다르게 기울여 가로세로 띠가 보이지 않게 한다
    const th = .35 + cell * 1.7 % .8, c = Math.cos(th) / cell, s = Math.sin(th) / cell, gw = Math.ceil(W * c + H * s) + 2, gh = Math.ceil(H * c + W * s) + 2;
    const g = new Float32Array(gw * gh).map(Math.random), o = new Float32Array(W * H);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const X = x * c + y * s, Y = (W - x) * s + y * c, gx = X | 0, gy = Y | 0, fx = X - gx, fy = Y - gy, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), p = gy * gw + gx;
      o[i] = (g[p] * (1 - u) + g[p + 1] * u) * (1 - v) + (g[p + gw] * (1 - u) + g[p + gw + 1] * u) * v;
    }
    return o;
  }

  function resize() {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    const q = Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(430000 / (w * h)));
    const nw = Math.round(w * q), nh = Math.round(h * q); if (nw === W && nh === H) return;
    const old = D, ow = W, oh = H, midway = !!(cur || queue.length); W = nw; H = nh; cv.width = W; cv.height = H; scr.width = W; scr.height = H;
    U = Math.min(W / 620, H / 540);
    img = ctx.createImageData(W, H); buf = new Uint32Array(img.data.buffer);
    D = new Float32Array(W * H).fill(.8); N = new Float32Array(W * H).map(Math.random);
    const a = smooth(46 * q), b = smooth(9.5 * q), b2 = smooth(14.3 * q), m = smooth(27 * q); L = a.map((v, i) => .5 + (v - .5) * .7 + (m[i] - .5) * .35 + (b[i] + b2[i] - 1) * .17); // 크기가 다른 얼룩을 겹쳐 격자가 보이지 않게
    const c1 = smooth(37 * q), c2 = smooth(23 * q); C = c1.map((v, i) => v * .6 + c2[i] * .4);
    V = new Float32Array(W * H);
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const dx = x / W * 2 - 1, dy = y / H * 2 - 1; V[i] = Math.min(.3, Math.pow(dx * dx * .55 + dy * dy * .5, 2) * .3);
    }
    xa = new Int32Array(W); xb = new Int32Array(W); flakes = Array.from({ length: 90 }, () => [Math.random(), Math.random(), .35 + Math.random() * .65, Math.random() * 6.3]);
    if (midway && old) for (let y = 0, i = 0; y < H; y++) { const r = Math.min(oh - 1, y * oh / H | 0) * ow; for (let x = 0; x < W; x++, i++) D[i] = old[r + Math.min(ow - 1, x * ow / W | 0)]; } // 그리던 중에 칸 크기가 바뀌면(휴대폰에서 첫 화면을 드나들 때) 앞 그림을 옮겨 놓고 처음부터 손으로 그린다
    if (scene) { const s = scene; show(s.ops, { hidden: s.hidden, instant: !midway, held: s.held, cb: s.cb }); }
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
      if (duo()) { // 두 손이 가운데에서 양옆으로 쓸어 나간다
        const half = (f, a) => curve(pts.map((p, i) => [f * (i % 2 ? X * 1.05 : X * a), p[1]]).concat([[f * X * a, Y]]), 26); op.way = half(1, .1); op.way2 = half(-1, .1);
        for (const [f, x] of [[1, 0], [-1, -X]]) { sx.save(); sx.beginPath(); sx.rect(x, -Y, X, 2 * Y); sx.clip(); strokes(half(f, -.6), () => h * 1.7); sx.restore(); } // 꺾이는 곳은 가운데 선 너머에 숨긴다
      } else { op.way = curve(pts, 26); strokes(op.way, () => h * 1.7); }
    } else if (op.type === 'line') {
      const c = op.way = curve(op.pts); if (op.more) strokes(curve(op.more.pts), () => op.w); strokes(c, t => op.w * (op.taper ? .35 + .65 * Math.sin(Math.PI * Math.min(1, t * .85 + .12)) : 1));
    } else if (op.type === 'glow') {
      const [x, y] = op.at, gr = sx.createRadialGradient(x, y, 0, x, y, op.r);
      for (let i = 0; i <= 10; i++) { const t = i / 10, c = Math.round(t * 255); gr.addColorStop(t, `rgba(${c},${c},${c},${(1 - t * t) * (1 - t * .5)})`); }
      sx.fillStyle = gr; sx.fillRect(x - op.r, y - op.r, op.r * 2, op.r * 2);
    } else {
      const [x0, y0, x1, y1] = op.box, m = { up: [x0, y1, x0, y0], down: [x0, y0, x0, y1], right: [x0, y0, x1, y0], left: [x1, y0, x0, y0] }[op.dir || 'up'];
      const gr = sx.createLinearGradient(...m); if (op.out = wide(op) && m[1] === m[3]) { gr.addColorStop(0, g(1)); gr.addColorStop(.5, g(0)); } else gr.addColorStop(0, g(0)); gr.addColorStop(1, g(1));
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
    if (look === 'water') return paintWater(); if (look === 'snow') return paintSnow();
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
  const mirror = (v, n) => { v = Math.abs(Math.round(v)) % (2 * n - 2); return v < n ? v : 2 * n - 2 - v; };
  function paintWater() { // 물결에 그림이 일렁이고, 빛 그물이 지나간다
    const t = clock, k = Math.max(1, W / 420), A = 2.1 * k;
    for (let x = 0; x < W; x++) { xa[x] = mirror(x + t * 9 * k, W); xb[x] = mirror(x - t * 7 * k + 40, W); }
    for (let y = 0, i = 0; y < H; y++) {
      const r1 = mirror(y + t * 5 * k, H) * W, r2 = mirror(y - t * 6 * k + 25, H) * W, sx = Math.sin(y * .05 / k + t * 1.2) * A;
      for (let x = 0; x < W; x++, i++) {
        const l1 = C[r1 + xa[x]], l2 = C[r2 + xb[x]];
        let X = x + sx + (l1 - .5) * 6 * k | 0, Y = y + (l2 - .5) * 6 * k | 0; X = X < 0 ? 0 : X >= W ? W - 1 : X; Y = Y < 0 ? 0 : Y >= H ? H - 1 : Y;
        const j = Y * W + X, d = D[j], net = 1 - Math.abs(l1 - l2) * 13, ring = Math.sin(C[j] * 58 + d * 9);
        const v = d * .97 + V[i] * .8 * (1 - d * .5) + ring * .045 * (.35 + d) - (net > 0 ? net * net * (.05 + d * .17) : 0) + (N[i] - .5) * .018;
        buf[i] = lut[v <= 0 ? 0 : v >= 1 ? 255 : v * 255 | 0];
      }
    }
    ctx.putImageData(img, 0, 0);
  }
  function paintSnow() { // 두껍게 쌓인 눈: 가장자리에 푸른 그늘과 볕이 든다
    const e = Math.max(2, Math.round(W / 230)), f = e * W;
    for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) {
      const d = D[i], a = x >= e && y >= e ? D[i - e - f] : d, b = x < W - e && y < H - e ? D[i + e + f] : d;
      let v = d * .9 + V[i] * .7 + (a - b) * .3 + (L[i] - .5) * .065 + (N[i] - .5) * (.035 + d * .05); if (N[i] > .994) v -= .3;
      buf[i] = lut[v <= 0 ? 0 : v >= 1 ? 255 : v * 255 | 0];
    }
    ctx.putImageData(img, 0, 0); ctx.fillStyle = '#fff';
    for (const [x, y, s, p] of flakes) { const r = s * 2.4 * Math.max(1, W / 480); ctx.globalAlpha = .35 + s * .55; ctx.beginPath(); ctx.arc((x * W + Math.sin(clock * .7 + p) * 14 * s + clock * 5 * s) % W, (y * H + clock * 26 * s) % H, r, 0, 7); ctx.fill(); }
    ctx.globalAlpha = 1;
  }
  /* 두 손 나누기: 넓은 것은 함께, 작은 것은 가까운 손이 그린다. 수묵은 오른손이 붓을 들고 왼손은 종이를 누른다 */
  const duo = () => Hand.ok && look !== 'ink';
  const wide = op => duo() && (op.type === 'fill' ? op.box[0] < -110 && op.box[2] > 110 : op.type === 'glow' && op.r >= 150);
  const GAP = 150; // 두 손 사이에 두는 거리
  let lastSide = 1, lead = 1;
  function sideOf(op) { // 가운데 것은 방금 그리던 손이 이어서
    if (op.side) return op.side; const p = op.pts || [[op.at ? op.at[0] : (op.box[0] + op.box[2]) / 2, 0]], x = p.reduce((a, q) => a + q[0], 0) / p.length;
    return op.side = lastSide = x < -30 ? -1 : x > 30 ? 1 : lastSide;
  }
  /* 지금 그려지는 자리를 손에게 알려 준다: [손, x, y] 하나 또는 둘 */
  function spots(op, t) {
    const { X, Y } = extent(), q = Math.max(0, Math.min(1, t)), fit = (s, [x, y]) => [s, Math.max(-X * .94, Math.min(X * .94, x)), Math.max(-Y * .92, Math.min(Y * .9, y))];
    const on = (w, u0 = q) => { const f = u0 * (w.length - 1), i = Math.min(w.length - 2, f | 0), u = f - i; return [w[i][0] + (w[i + 1][0] - w[i][0]) * u, w[i][1] + (w[i + 1][1] - w[i][1]) * u]; };
    // 함께 그릴 때: 한 손이 조금 앞서고, 두 손은 가운데서 부딪히지 않는다
    if (!op.lead) op.lead = lead = -lead;
    const both = (f, c = 0) => [1, -1].map(s => {
      const late = s === op.lead ? 0 : .07 / op.s, [x, y] = f(s, Math.max(0, q - late)), ph = s * 1.9;
      return fit(s, [c + s * Math.max(GAP / 2, s * (x - c)) + Math.sin(clock * 1.5 + ph) * 4, y + (s === op.lead ? -5 : 7) + Math.sin(clock * 1.9 + ph) * 6]);
    });
    if (op.type === 'sweep' && duo()) return both((s, q) => op.way2 ? on(s > 0 ? op.way : op.way2, q) : [s * X * .1, -Y * .8]);
    if (wide(op)) {
      if (op.type === 'glow') return both((s, q) => { const a = Math.sin(q * 8 - 1.2) * 1.25, l = op.r * (.16 + q * .38); return [op.at[0] + s * Math.cos(a) * l, op.at[1] + Math.sin(a) * l * .9]; }, op.at[0]);
      const [x0, y0, x1, y1] = op.box, c = (x0 + x1) / 2, h = (x1 - x0) / 2, dir = op.dir || 'up', n = Math.max(1, Math.round(op.s * 3));
      if (dir === 'up' || dir === 'down') return both((s, q) => [c + s * h * (.5 - Math.cos(q * n * 2 * Math.PI) * .36), dir === 'up' ? y1 + (y0 - y1) * q : y0 + (y1 - y0) * q], c);
      return both((s, q) => { const x = c + s * h * q, w = op.guide; if (!w) return [x, (y0 + y1) / 2]; let i = 0; while (i < w.length - 2 && w[i + 1][0] < x) i++; const u = Math.max(0, Math.min(1, (x - w[i][0]) / (w[i + 1][0] - w[i][0]))); return [x, w[i][1] + (w[i + 1][1] - w[i][1]) * u * u * (3 - 2 * u)]; }, c);
    }
    const side = duo() ? sideOf(op) : 1; let p;
    if (op.way || op.type === 'line') p = on(op.way || op.pts); else if (op.guide) p = on(op.guide);
    else if (op.type === 'glow') { const a = q * 9 + 3.6, r = op.r * (.12 + q * .4); p = [op.at[0] + Math.cos(a) * r, op.at[1] + Math.sin(a) * r * .8]; }
    else if (op.type === 'fill') {
      const [x0, y0, x1, y1] = op.box, dir = op.dir || 'up', n = Math.max(.5, Math.round(op.s * 4) / 2), z = .5 - Math.cos(q * n * 2 * Math.PI) * .34;
      p = dir === 'up' ? [x0 + (x1 - x0) * z, y1 + (y0 - y1) * q] : dir === 'down' ? [x0 + (x1 - x0) * z, y0 + (y1 - y0) * q] : dir === 'right' ? [x0 + (x1 - x0) * q, y0 + (y1 - y0) * z] : [x1 + (x0 - x1) * q, y0 + (y1 - y0) * z];
    } else p = [-X * Math.cos(q * 5 * Math.PI), -Y + 2 * Y * q];
    return [fit(side, p)];
  }
  const grip = op => op.type === 'sweep' && op.v > .6 ? 'fist' : op.type === 'sweep' || op.type === 'glow' || (op.type === 'fill' && op.v < .5 && op.box[2] - op.box[0] > 90) ? 'flat' : op.v > .5 ? 'pour' : 'draw';
  function guideHand(op, t) { // 그리는 손을 이끌고, 가장 멀리 있는 손의 거리를 돌려준다
    tips = []; if (!Hand.ok) return 0;
    const { X, Y } = extent(), c = cv.clientWidth / W, at = (x, y) => [(x * U + W / 2) * c, (y * U + H / 2) * c], m = grip(op), now = spots(op, t); let far = 0;
    for (const [s, x, y] of now) { const p = at(x, y); Hand.goal(...p, m, s); const d = Hand.away(...p, s); far = Math.max(far, d); if (m === 'pour' && d < 45) tips.push([x * U + W / 2, y * U + H / 2, op.v]); }
    if (now.length < 2) { // 쉬는 손은 다음에 그릴 자리 옆에서 기다리고, 할 일이 없으면 아래쪽에 머문다
      const s = -now[0][0]; let to = [s * X * .74, Y * .66];
      if (duo()) for (const n of queue.slice(0, 12)) { const e = n === op ? null : spots(n, 0).find(e => e[0] === s); if (e) { to = [Math.max(-X * .9, Math.min(X * .9, e[1] + s * 46)), Math.min(Y * .8, e[2] + 44)]; break; } }
      if (duo()) { // 그리는 손을 가리거나 엇갈리지 않게 비켜 있는다. 옆에 자리가 없으면 아래로 물러난다
        const [, ax, ay] = now[0], lane = ax + s * GAP; if (s * (to[0] - lane) < 0) to[0] = lane;
        const over = Math.abs(to[0]) - X * .9; if (over > 0) { to[0] = s * X * .9; if (Math.abs(to[0] - ax) < GAP) to[1] = Math.max(to[1], Math.min(Y * 1.25, ay + 150)); }
        to[0] += Math.sin(clock * .9 + s) * 5; to[1] += Math.sin(clock * 1.2 + s * 2) * 6;
      }
      else { const near = Math.max(0, Math.min(1, (to[0] + GAP * 1.5 - now[0][1]) / (GAP * .5))); to[1] += near * Y * .75; } // 붓이 다가오면 종이를 누르던 손이 아래로 비켜 준다
      Hand.goal(...at(...to), duo() ? 'rest' : 'flat', s);
    }
    return far;
  }
  function trickle() { // 손끝에서 흘러내리는 알갱이
    if (look === 'ink') return;
    for (const [x, y, v] of tips) {
      const n = lut[Math.round(Math.max(0, Math.min(1, v)) * 235)], s = Math.max(1, U * 1.5); ctx.fillStyle = `rgb(${n & 255},${n >> 8 & 255},${n >> 16 & 255})`;
      for (let i = 0; i < 46; i++) { const a = Math.random() * 6.3, r = Math.pow(Math.random(), 1.7) * 30 * U; ctx.fillRect(x + Math.cos(a) * r, y + Math.sin(a) * r, s, s); }
    }
  }
  function frame(now) {
    const real = Math.min(.1, (now - last) / 1000); let dt = real * (Hand.ok ? 1.75 * pace : 1.9); last = now; clock += real;
    while (dt > 0 && (cur || queue.length)) { // 짧은 획은 한 프레임에 여러 개
      if (!cur) {
        if (queue[0].s >= .15 && wait < .3 && guideHand(queue[0], 0) > 62) { wait += real; break; } // 손이 그 자리에 닿을 때까지 잠깐 기다린다
        wait = 0; cur = queue.shift(); cur.t = 0; bake(cur); lay(cur, -1, 0, D);
      }
      const t = cur.t + dt / cur.s; lay(cur, cur.t, t >= 1 ? 2 : t, D); dirty = true;
      if (t >= 1) { dt = (t - 1) * cur.s; cur.px = null; cur = null; } else { cur.t = t; dt = 0; }
    }
    const busy = !!(cur || queue.length), live = (look === 'water' || look === 'snow') && !still.matches && !document.hidden;
    if (cur) { const far = guideHand(cur, cur.t + .03 * 1.75 / cur.s); pace = cur.s < .15 ? 1 : Math.max(.45, Math.min(1.1, 1.35 - far / 110)); } // 손이 뒤처지면 그림도 천천히 나온다
    else if (!busy) tips = [];
    if (dirty || live) { paint(); if (busy) trickle(); dirty = false; }
    onBusy(busy); if (busy) requestAnimationFrame(frame); else if (live) setTimeout(() => requestAnimationFrame(frame), look === 'water' ? 65 : 45); else running = false;
  }
  function kick() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  /* ---- 바깥에서 쓰는 것 ---- */
  function show(ops, o = {}) {
    scene = { ops: ops.slice(), hidden: o.hidden || null, held: o.held || null, cb: o.cb || null };
    queue = []; cur = null; T = touched = null; wipeCb = null; wait = 0;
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
    const ro = new ResizeObserver(resize); ro.observe(cv); document.addEventListener('visibilitychange', () => { if (!document.hidden && W) kick(); });
    const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
    cv.addEventListener('pointerdown', e => { p0 = at(e); cv.setPointerCapture(e.pointerId); if (!T) finish(); Hand.leave(); brush(...p0, ...p0); api.onTouch(true); });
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
