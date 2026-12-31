// 불꽃놀이와 흩날리는 은혜·평강 조각. sky.play(초)로 켜고 다 떨어지면 스스로 멈춥니다.
const sky = (() => {
  const cv = document.getElementById('sky'), x = cv.getContext('2d'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const words = ['은혜', '평강', '소망', '사랑', '기쁨', '감사'], hue = ['#ffe081', '#ffffff', '#ff9a76', '#a8e6d2'];
  let W, H, bits = [], sparks = [], until = 0, on = false, last = 0, boom = 0;
  const size = () => { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); };
  addEventListener('resize', size); size();
  const R = (a, b) => a + Math.random() * (b - a);
  const bit = y => bits.push({ x: R(0, W), y, s: R(15, 27), v: R(55, 120), a: R(0, 6), w: R(-1.6, 1.6), f: R(0, 6), k: Math.random() < .55 ? 0 : Math.random() < .6 ? 1 : 2, t: words[Math.floor(R(0, words.length))] });
  const burst = () => { const cx = R(W * .12, W * .88), cy = R(H * .1, H * .55), c = hue[Math.floor(R(0, 4))], n = 46, v = R(110, 220); for (let i = 0; i < n; i++) { const a = i / n * 6.283, q = v * R(.55, 1); sparks.push({ x: cx, y: cy, u: Math.cos(a) * q, v: Math.sin(a) * q, l: 1, c }); } };
  const piece = b => {
    x.save(); x.translate(b.x, b.y);
    if (b.k == 0) { x.scale(Math.max(.18, Math.abs(Math.cos(b.f))), 1); x.fillStyle = '#c48a24'; x.beginPath(); x.arc(0, 2, b.s, 0, 7); x.fill(); x.fillStyle = '#ffd966'; x.beginPath(); x.arc(0, 0, b.s, 0, 7); x.fill(); x.fillStyle = '#7a5210'; x.font = `${b.s * .78}px Jua,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b.t, 0, 1); }
    else if (b.k == 1) { x.rotate(b.a); x.fillStyle = '#8cc98a'; x.beginPath(); x.ellipse(0, 0, b.s, b.s * .38, 0, 0, 7); x.fill(); x.strokeStyle = '#4a8f5a'; x.lineWidth = 2; x.beginPath(); x.moveTo(-b.s * 1.3, 0); x.lineTo(b.s * .8, 0); x.stroke(); }
    else { x.rotate(b.a); x.fillStyle = '#e8563f'; const s = b.s * .8; x.beginPath(); x.moveTo(0, s); x.bezierCurveTo(-s * 1.9, -s * .2, -s * .8, -s * 1.3, 0, -s * .4); x.bezierCurveTo(s * .8, -s * 1.3, s * 1.9, -s * .2, 0, s); x.fill(); }
    x.restore();
  };
  const tick = now => {
    const d = Math.min(.05, (now - last) / 1000); last = now; x.clearRect(0, 0, W, H);
    const live = now < until;
    if (live && now > boom) { burst(); boom = now + R(260, 620); }
    if (live && bits.length < Math.min(26, W / 22) && Math.random() < .3) bit(-30);
    x.lineWidth = 2; x.lineCap = 'round';
    for (const s of sparks) { s.v += 70 * d; s.u *= 1 - .9 * d; s.v *= 1 - .9 * d; s.x += s.u * d; s.y += s.v * d; s.l -= d * .62; if (s.l > 0) { x.globalAlpha = s.l; x.strokeStyle = s.c; x.beginPath(); x.moveTo(s.x, s.y); x.lineTo(s.x - s.u * .1, s.y - s.v * .1); x.stroke(); } }
    x.globalAlpha = 1; sparks = sparks.filter(s => s.l > 0);
    for (const b of bits) { b.y += b.v * d * (live ? 1 : 2.4); b.a += b.w * d; b.f += d * 2; b.x += Math.sin(b.f) * 14 * d; piece(b); }
    bits = bits.filter(b => b.y < H + 40);
    if (live || bits.length || sparks.length) requestAnimationFrame(tick); else { on = false; x.clearRect(0, 0, W, H); }
  };
  return { play(sec) { if (calm) return; until = performance.now() + sec * 1000; if (!on) { on = true; last = performance.now(); requestAnimationFrame(tick); } }, stop() { until = 0; } };
})();
