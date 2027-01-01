// 불꽃놀이(#fire)와 흩날리는 조각(#sky). sky.play(초, 세기)로 켜고, 다 사라지면 스스로 멈춥니다.
const sky = (() => {
  const cv = document.getElementById('sky'), x = cv.getContext('2d'), fv = document.getElementById('fire'), y = fv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let words = ['은혜', '평강', '소망', '사랑', '기쁨', '감사'];
  const hues = [[46, 100, 66], [12, 100, 62], [340, 95, 68], [165, 80, 62], [200, 95, 68], [280, 85, 74], [52, 100, 88]];
  let W, H, bits = [], sparks = [], rockets = [], until = 0, on = false, last = 0, next = 0, power = 1, flash = 0, jolt = () => { }, look = { bits: ['leaf', 'heart'] };
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2), q = Math.min(d, 1.5); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); fv.width = W * q; fv.height = H * q; y.setTransform(q, 0, 0, q, 0, 0); y.lineCap = 'round'; };
  addEventListener('resize', size); size();
  const R = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];
  const pan = q => q / W * 2 - 1;
  const spark = (px, py, a, v, c, o = {}) => { if (sparks.length < 1500) sparks.push({ x: px, y: py, u: Math.cos(a) * v, v: Math.sin(a) * v, l: 1, d: R(.55, .8), g: 80, r: 1.35, w: 2.2, c, ...o }); };
  const shapes = {
    peony(px, py, c, s) { for (let i = 0; i < 90; i++) spark(px, py, R(0, 6.283), 330 * s * Math.sqrt(Math.random()), c); const e = any(hues); for (let i = 0; i < 34; i++) spark(px, py, i / 34 * 6.283, 130 * s, e); },
    ring(px, py, c, s) { const k = R(.35, 1), t = R(0, 3); for (let i = 0; i < 60; i++) { const a = i / 60 * 6.283, u = Math.cos(a) * 300 * s, v = Math.sin(a) * 300 * s * k; spark(px, py, Math.atan2(u * Math.sin(t) + v * Math.cos(t), u * Math.cos(t) - v * Math.sin(t)), Math.hypot(u, v), c, { w: 2.8 }); } for (let i = 0; i < 40; i++) spark(px, py, R(0, 6.283), R(20, 150) * s, hues[6]); },
    willow(px, py, c, s) { for (let i = 0; i < 80; i++) spark(px, py, R(0, 6.283), R(120, 300) * s, hues[0], { d: R(.32, .42), g: 130, r: 1.5, w: 1.8, tw: 1 }); },
    heart(px, py, c, s) { for (let i = 0; i < 70; i++) { const t = i / 70 * 6.283, u = 16 * Math.sin(t) ** 3, v = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); spark(px, py, Math.atan2(v, u), Math.hypot(u, v) * 17 * s, hues[2], { g: 36, w: 3, d: .5 }); } },
    star(px, py, c, s) { for (let i = 0; i < 80; i++) { const a = i / 80 * 6.283 - 1.57, q = Math.abs(((i / 80 * 5) % 1) - .5) * 2; spark(px, py, a, (130 + 210 * q ** 1.6) * s, c, { g: 40, w: 2.6 }); } },
    glitter(px, py, c, s) { for (let i = 0; i < 120; i++) spark(px, py, R(0, 6.283), R(60, 310) * s, any([c, hues[6]]), { tw: 1, d: R(.4, .7) }); },
  };
  const blast = (px, py, kind, s = 1) => { const k = kind || any(['peony', 'peony', 'ring', 'willow', 'heart', 'star', 'glitter']), z = s * Math.min(1.15, .55 + W / 1300) * R(.85, 1.15); shapes[k](px, py, any(hues), z); flash = Math.min(.15, flash + .07 * s); snd.play('boom', pan(px), Math.min(1, .55 + .4 * s * Math.random()), k == 'glitter' || k == 'willow'); if (s > .9) jolt(); };
  const rocket = (tx = R(W * .1, W * .9), ty = R(H * .1, H * .48), kind, s = 1) => { const T = R(.6, .95), px = tx + R(-50, 50); rockets.push({ x: px, y: H + 10, u: (tx - px) / T, v: (ty - H - 10) / T, t: T, T, tx, ty, kind, s }); if (Math.random() < .6) snd.play('rise', pan(tx), T); };
  const paint = {
    coin(b) { x.scale(Math.max(.18, Math.abs(Math.cos(b.f))), 1); x.fillStyle = '#c48a24'; x.beginPath(); x.arc(0, 2, b.s, 0, 7); x.fill(); x.fillStyle = '#ffd966'; x.beginPath(); x.arc(0, 0, b.s, 0, 7); x.fill(); x.fillStyle = '#7a5210'; x.font = `${b.s * (b.t.length > 2 ? 2.2 / b.t.length + .08 : .78)}px "Gothic A1","Hanken Grotesk",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b.t, 0, 1); },
    leaf(b, c = '#8cc98a', d = '#4a8f5a') { x.rotate(b.a); x.fillStyle = c; x.beginPath(); x.ellipse(0, 0, b.s, b.s * .38, 0, 0, 7); x.fill(); x.strokeStyle = d; x.lineWidth = 2; x.beginPath(); x.moveTo(-b.s * 1.3, 0); x.lineTo(b.s * .8, 0); x.stroke(); },
    fall(b) { paint.leaf(b, ['#e8803a', '#d9502f', '#f0b13e'][b.n], '#8a3a1c'); },
    heart(b) { x.rotate(b.a); x.fillStyle = '#e8563f'; const s = b.s * .8; x.beginPath(); x.moveTo(0, s); x.bezierCurveTo(-s * 1.9, -s * .2, -s * .8, -s * 1.3, 0, -s * .4); x.bezierCurveTo(s * .8, -s * 1.3, s * 1.9, -s * .2, 0, s); x.fill(); },
    snow(b) { x.rotate(b.a); x.strokeStyle = '#fff'; x.shadowColor = '#4a86b8'; x.shadowBlur = 4; x.lineWidth = 2; x.beginPath(); for (let i = 0; i < 6; i++) { x.rotate(1.0472); x.moveTo(0, 0); x.lineTo(0, -b.s * .7); x.moveTo(-b.s * .2, -b.s * .6); x.lineTo(0, -b.s * .4); x.lineTo(b.s * .2, -b.s * .6); } x.stroke(); },
    petal(b) { x.rotate(b.a); x.scale(1, .6 + .4 * Math.cos(b.f)); x.fillStyle = ['#ffc2d1', '#ff9db5', '#ffe0e8'][b.n]; const s = b.s * .8; x.beginPath(); x.moveTo(0, s); x.bezierCurveTo(-s, s * .2, -s * .7, -s, -s * .15, -s * .8); x.lineTo(0, -s * .55); x.lineTo(s * .15, -s * .8); x.bezierCurveTo(s * .7, -s, s, s * .2, 0, s); x.fill(); },
    violet(b) { x.rotate(b.a); x.fillStyle = ['#b79be0', '#d6c2f2', '#9a7ad0'][b.n]; x.beginPath(); x.ellipse(0, 0, b.s * .6, b.s * .34, 0, 0, 7); x.fill(); },
    star(b) { x.rotate(b.a); x.fillStyle = ['#ffe9a0', '#fff', '#ffd05a'][b.n]; const s = b.s * .85; x.beginPath(); for (let i = 0; i < 10; i++) { const q = i % 2 ? s * .45 : s, t = i * .6283; x.lineTo(Math.sin(t) * q, -Math.cos(t) * q); } x.fill(); },
    bubble(b) { x.strokeStyle = '#d5f3ff'; x.fillStyle = '#ffffff33'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, b.s * .75, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(-b.s * .28, -b.s * .28, b.s * .14, 0, 7); x.fill(); },
    ink(b) { x.rotate(b.a); x.fillStyle = b.n ? '#3a3f46' : '#b8402f'; x.beginPath(); x.ellipse(0, 0, b.s * .6, b.s * .3, 0, 0, 7); x.fill(); },
  };
  const tick = now => {
    const d = Math.min(.04, (now - last) / 1000), live = now < until; last = now; x.clearRect(0, 0, W, H);
    y.globalCompositeOperation = 'destination-out'; y.fillStyle = `rgba(0,0,0,${1 - Math.exp(-d * 9)})`; y.fillRect(0, 0, W, H); y.globalCompositeOperation = 'lighter';
    if (live && now > next) { const n = power > 1 && Math.random() < .45 ? 3 : 1; for (let i = 0; i < n; i++) rocket(); next = now + R(330, 780) / power; }
    if (live && bits.length < Math.min(30, W / 18) && Math.random() < .3) bits.push({ x: R(0, W), y: -30, s: R(14, 26), v: R(60, 135), a: R(0, 6), w: R(-1.8, 1.8), f: R(0, 6), n: Math.floor(R(0, 3)), k: Math.random() < .42 ? 'coin' : any(look.bits), t: any(words) });
    if (flash > .01) { x.fillStyle = `rgba(255,236,190,${flash})`; x.fillRect(0, 0, W, H); flash *= Math.exp(-d * 9); }
    for (const r of rockets) { const ox = r.x, oy = r.y; r.t -= d; const p = 1 - Math.max(0, r.t) / r.T, q = 1 - (1 - p) ** 1.7; r.x = r.tx - r.u * r.T * (1 - q); r.y = r.ty - r.v * r.T * (1 - q); y.strokeStyle = 'rgba(255,220,150,.95)'; y.lineWidth = 3; y.beginPath(); y.moveTo(ox, oy); y.lineTo(r.x, r.y); y.stroke(); if (Math.random() < .7) spark(r.x, r.y, R(1, 2.2), R(20, 70), hues[0], { d: 2.2, w: 1.4 }); if (r.t <= 0) blast(r.x, r.y, r.kind, r.s); }
    rockets = rockets.filter(r => r.t > 0);
    for (const s of sparks) {
      const ox = s.x, oy = s.y, k = Math.exp(-s.r * d); s.u *= k; s.v = s.v * k + s.g * d; s.x += s.u * d; s.y += s.v * d; s.l -= d * s.d; if (s.l <= 0) continue;
      const a = Math.min(1, s.l * 1.5) * (s.tw ? .35 + Math.random() * .65 : 1), [h, q, l] = s.c; y.strokeStyle = `hsla(${h},${q}%,${l + (s.l > .8 ? 18 : 0)}%,${a})`; y.lineWidth = s.w * (.5 + s.l * .6); y.beginPath(); y.moveTo(ox, oy); y.lineTo(s.x, s.y + .1); y.stroke();
    }
    sparks = sparks.filter(s => s.l > 0);
    for (const b of bits) { b.y += b.v * d * (live ? 1 : 2.6); b.a += b.w * d; b.f += d * 2; b.x += Math.sin(b.f) * 22 * d; x.save(); x.translate(b.x, b.y); paint[b.k](b); x.restore(); }
    bits = bits.filter(b => b.y < H + 40);
    if (live || bits.length || sparks.length || rockets.length) requestAnimationFrame(tick); else { on = false; x.clearRect(0, 0, W, H); y.globalCompositeOperation = 'source-over'; y.clearRect(0, 0, W, H); }
  };
  const go = () => { if (!on) { on = true; last = performance.now(); requestAnimationFrame(tick); } };
  return {
    play(sec, p = 1) { if (calm) return; power = p; until = performance.now() + sec * 1000; go(); },
    burst(px, py, kind, s) { if (calm) return; blast(px, py, kind, s); go(); },
    // 큰 피날레: 하트와 별을 섞어 연달아 터뜨린다
    finale() { if (calm) return; [['heart', .5, .3, 0], ['peony', .2, .22, 120], ['peony', .8, .22, 240], ['willow', .5, .16, 620], ['ring', .25, .4, 900], ['ring', .75, .4, 1020], ['glitter', .5, .3, 1400], ['star', .22, .2, 1750], ['star', .78, .2, 1850], ['willow', .5, .24, 2300], ['peony', .3, .34, 2380], ['peony', .7, .34, 2460]].forEach(([k, a, b, t]) => setTimeout(() => rocket(W * a, H * b, k, 1.25), t)); go(); },
    stop() { until = 0; }, look(o) { look = o; }, words(a) { words = a; bits.forEach(b => b.t = any(a)); }, onjolt(f) { jolt = f; },
  };
})();
