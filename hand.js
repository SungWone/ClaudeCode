/* 그리는 손: 뼈마디로 자세를 만들고, 픽셀마다 살의 높이를 계산해 입체로 그린다.
   Sand가 지금 그리는 곳을 goal()로 알려 주면 손이 따라가고, 알림이 끊기면 스스로 물러난다. */
const Hand = (() => {
  const RAD = Math.PI / 180, N = 26, FRAG = `precision highp float;
uniform vec4 A[${N}], B[${N}]; uniform vec2 org; uniform float px, fade, lift, brush, man; uniform vec3 skin, under, cloth; uniform vec4 arm;
float edge, win, second, along, side, mat, sil;
float smax(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25; }
float smin(float a, float b, float k){ return -smax(-a, -b, k); }
float soft(float x){ return x > 1. ? 1. + .3 * (1. - exp((1. - x) / .3)) : x < 0. ? .3 * (exp(x / .3) - 1.) : x; } // 마디 끝에서 기울기가 꺾이지 않게
vec4 cap(vec2 p, vec4 a, vec4 b, float flatK){ // 높이, 거리, 길이 방향, 옆 방향
  vec2 v = b.xy - a.xy; float l = max(length(v), .01), t = clamp(dot(p - a.xy, v) / (l * l), 0., 1.), r = mix(a.w, b.w, t), z = mix(a.z, b.z, soft(dot(p - a.xy, v) / (l * l + r * r * .8)));
  float d = length(p - a.xy - v * t), u = d / r, h = z + flatK * r * (u < 1.1 ? 1. - u * u : -.21 - 2.2 * (u - 1.1));
  return vec4(h, d - r, dot(p - a.xy, v) / l, dot(p - a.xy, vec2(-v.y, v.x)) / l / r);
}
float wrinkle(float x, float w){ return exp(-x * x / (w * w)) * (.55 + .45 * sin(x * 2.3 + .6)); }
float finger(vec2 p, int i, out vec3 info){
  vec4 a, b, c, d; vec4 A0, B0, A1, B1, A2, B2;
  for (int k = 0; k < 15; k++) { if (k == i) { A0 = A[k]; B0 = B[k]; } if (k == i + 1) { A1 = A[k]; B1 = B[k]; } if (k == i + 2) { A2 = A[k]; B2 = B[k]; } }
  a = cap(p, A0, B0, .95); b = cap(p, A1, B1, .95); c = cap(p, A2, B2, .9);
  float s1 = A1.w * .5, s2 = A2.w * .42, l0 = length(B0.xy - A0.xy), l1 = length(B1.xy - A1.xy), w1 = smoothstep(.45, .8, l1 / length(B1.xyz - A1.xyz)) * mix(.03, .15, man), w2 = smoothstep(.45, .8, length(B2.xy - A2.xy) / length(B2.xyz - A2.xyz)) * mix(.02, .11, man);
  a.x -= wrinkle(a.z - l0, s1) * w1; b.x -= wrinkle(b.z, s1) * w1 + wrinkle(b.z - l1, s2) * w2; c.x -= wrinkle(c.z, s2) * w2;
  float h = smax(smax(a.x, b.x, 7.), c.x, 6.); sil = smin(sil, min(a.y, min(b.y, c.y)), 5.);
  // 손톱: 끝마디 등 쪽
  float L = length(B2.xy - A2.xy), up = smoothstep(.55, .85, L / max(length(B2.xyz - A2.xyz), .1)); vec2 n = vec2((c.z - L * .9) / (B2.w * mix(1.5, 1.05, man)), c.w / (.7 - .12 * (1. - man) * smoothstep(L * .8, L * 1.2, c.z))); float e = pow(abs(n.x), 2.6) + pow(abs(n.y), 2.6);
  float nail = c.x > h - 2.2 ? (1. - smoothstep(.82, 1., e)) * up : 0.; h -= up * mix(.25, .4, man) * (smoothstep(.8, 1., e) - smoothstep(1., 1.45, e)) * step(h - 2.2, c.x);
  info = vec3(nail, c.z / max(L, .1), step(h - 2., c.x)); return h;
}
float body(vec2 p, out vec3 info){
  sil = 1e3; float h = -1e3, m = -1e3; vec3 q; info = vec3(0.); second = -1e3; mat = 0.;
  for (int k = 15; k < 22; k++) { vec4 c = cap(p, A[k], B[k], k > 19 ? .72 : .8); float w = k > 19 ? 1. : 0.; m = smax(m, c.x, 26. - 4. * w); sil = smin(sil, c.y, 12.); }
  for (int f = 0; f < 5; f++) { float e = finger(p, f * 3, q); second = max(second, min(h, e)); if (e > h) info = q; h = smax(h, e, 1.5); }
  if (m > h + 3.) info = vec3(0.); if (m > h) second = -1e3; h = smax(h, m, 20.);
  // 소매: 아래팔(22)과 위팔(25)이 팔꿈치에서 이어진다
  vec4 s = cap(p, A[22], B[22], .75), u = cap(p, A[25], B[25], .75); vec2 d1 = normalize(B[22].xy - A[22].xy), d2 = normalize(B[25].xy - A[25].xy); float el = length(B[22].xy - A[22].xy), bend = clamp(d1.x * d2.y - d1.y * d2.x, -1., 1.);
  float cuff = s.z + 8. * s.w * s.w, up = smoothstep(-60., 60., dot(p - B[22].xy, normalize(d1 + d2))); s.x = smax(s.x, u.x, 24.); s.y = smin(s.y, u.y, 34.); s.z = mix(s.z, el + u.z, up); s.w = mix(s.w, u.w, up);
  s.y += (2.6 * sin(s.z * .055 + sign(s.w) * 1.3) + 1.6 * sin(s.z * .13 + s.w)) * smoothstep(4., 40., s.z); // 옷자락이 물결친다
  edge = s.y < 0. ? cuff : -99.;
  if (cuff > 0. && s.y < 0.) { float fold = sin(s.z * .06 + s.w * 1.9) * sin(s.z * .027 - s.w * 2.6 + 1.); fold += (1.5 * sin(s.w * 5.5 + s.z * .03 + 1.3 * sin(s.z * .042)) + 1.1 * sin(s.z * .1 + s.w * 3. + sin(s.w * 4.)) * smoothstep(8., 50., s.z)); float cr = s.z - el; fold += abs(bend) * exp(-cr * cr / 1500.) * smoothstep(-.9, .9, s.w * sign(bend)) * 3. * sin(cr * .2 + s.w * 1.4); s.x += 5. + fold * 2.6 + 2. * (1. - smoothstep(0., 7., abs(cuff - 6.))); h = s.x; mat = 1.; info = vec3(0.); second = -1e3; }
  if (cuff > 0.) sil = min(sil, s.y);
  if (brush > .01) { float bare = sil; vec4 b = cap(p, A[23], B[23], 1.), t = cap(p, A[24], B[24], 1.); if (t.y < 0. && (t.x > h || bare > 0.)) { h = t.x; mat = 3.; second = -1e3; info = vec3(0.); } if (b.y < 0. && (b.x > h || bare > 0.) && !(mat > 2.5 && t.x > b.x)) { h = b.x; mat = 2.; second = -1e3; info = vec3(0.); } sil = min(sil, min(b.y, t.y)); }
  return h;
}
float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, -gl_FragCoord.y) * px + org; vec3 info, j;
  float h = body(p, info), S = sil, M = mat, gap = h - second, E = edge;
  float a = 1. - smoothstep(-.6 * px, .6 * px, S);
  vec4 o = vec4(0.);
  if (a < 1.) { body(p - vec2(5., 8.) * (.5 + lift), j); o.a = (1. - smoothstep(-9. - 14. * lift, 5. + 12. * lift, sil)) * .42; } // 모래 위의 그림자
  if (a > 0.) {
    float e = .7, hx = body(p + vec2(e, 0.), j), hy = body(p + vec2(0., e), j);
    vec2 sl = vec2(h - hx, h - hy) / e; float wall = smoothstep(1.75, 2.15, length(sl)); sl = clamp(sl, -2., 2.); vec3 n = normalize(vec3(sl, 1.));
    float key = max(dot(n, normalize(vec3(-.55, -.62, .6))), 0.), wrap = .5 + .5 * dot(n, normalize(vec3(-.4, -.7, .5))), rim = exp(min(S, 0.) / 2.4);
    float mott = noise(p * .16) * .6 + noise(p * .5) * .4, crease = 1. - mix(.24, .34, man) * exp(-max(gap - 1.2, 0.) * .5) * step(second, h);
    vec3 c = skin * mix(.985 + .03 * mott, .97 + .06 * mott, man);
    c = mix(c, c * vec3(1.06, .91, .9), smoothstep(.0, 1., info.y) * info.z * .55);
    c = mix(c, skin * mix(vec3(1.1, .84, .88), vec3(1.12, 1.06, 1.06), man), info.x * .85);
    float spec = (1. - smoothstep(1.6, 2.4, length(sl))) * pow(max(dot(n, normalize(vec3(-.35, -.45, .82))), 0.), info.x > .3 ? 60. : 16.) * (info.x > .3 ? .32 : .07);
    if (M > .5) { c = cloth * (.96 + .08 * noise(p * 1.4)); spec *= .2; rim *= .5; crease = 1.; }
    if (M > 1.5) { c = M > 2.5 ? vec3(.1, .09, .09) : vec3(.56, .38, .19); spec = pow(max(dot(n, normalize(vec3(-.35, -.45, .82))), 0.), 22.) * .3; }
    if (M < .5) crease *= (1. - .3 * wall * exp(min(S, 0.) / 1.2)) * (1. - .38 * exp(min(E, 0.) / 6.)); // 소매가 손등에 드리운 그늘
    vec3 lit = c * mix(mix(vec3(.7, .55, .51), vec3(.56, .41, .36), man), vec3(1.01), .14 + .5 * wrap + .42 * key) * crease + spec + under * rim * (M > .5 ? .08 : .04);
    o = mix(vec4(0., 0., 0., o.a), vec4(lit, 1.), a);
  }
  gl_FragColor = vec4(o.rgb, o.a) * fade;
}`;

  /* 자세: p 손목 숙임, r 손목 돌림, f 손가락 네 개 [벌림, 마디1, 마디2, 마디3], t 엄지 [뿌리, 가운데, 끝마디, 끝] */
  const KIND = {
    f: { // 여자 손: 가늘고 길고 매끈하다
      pose: {
        draw: { p: 24, r: -12, f: [[-3, 12, 17, 9], [1, 38, 43, 14], [4, 41, 45, 16], [8, 37, 41, 14]], t: [[-14, -22, -17], [-33, -55, -13], [-36, -86, -25], [-28, -113, -33]] },
        pour: { p: 27, r: -10, f: [[-7, 30, 36, 14], [-2, 34, 40, 15], [2, 37, 42, 16], [6, 36, 39, 15]], t: [[-14, -22, -17], [-37, -54, -14], [-49, -84, -28], [-45, -113, -42]] },
        flat: { p: 9, r: 3, f: [[-5, 9, 11, 6], [-1, 8, 11, 6], [3, 9, 12, 7], [9, 8, 11, 6]], t: [[-14, -22, -17], [-38, -55, -9], [-50, -84, -13], [-55, -112, -16]] },
        rest: { p: 15, r: -6, f: [[-4, 17, 22, 11], [-1, 23, 28, 14], [3, 27, 31, 15], [8, 25, 28, 14]], t: [[-14, -22, -17], [-37, -55, -12], [-45, -86, -21], [-44, -113, -28]] },
        pen: { p: 25, r: -14, f: [[-6, 26, 36, 12], [-5, 34, 42, 16], [1, 39, 45, 17], [6, 38, 42, 16]], t: [[-14, -22, -17], [-37, -54, -14], [-50, -84, -27], [-43, -113, -40]] }
      },
      base: [[-22, -92], [-6, -97], [10, -93], [24, -83]], len: [[40, 25, 20], [44, 28, 21], [41, 26, 21], [31, 20, 18]], rr: [[9, 7.7, 6.8, 5], [9.2, 7.9, 6.9, 5.1], [8.8, 7.5, 6.6, 4.9], [7.8, 6.5, 5.8, 4.3]],
      thumb: [10.5, 9.8, 8.4, 5.8], palm: [[-6, 12], [-2, 14], [3, 14], [7, 12]], palmR: 11, palmZ: -20, knuckle: [10.2, 10.6, 10.3, 9.2], web: [[-26, -44, -10, 10], [-23, -74, -8, 7.5]], arm: [14.5, 23, 14, 18.5, 40, 92], cuff: -34, man: 0, size: 1.17,
      lit: { sand: [[.98, .76, .64], [1, .78, .5], [.93, .87, .78]], star: [[.6, .64, .86], [.62, .74, 1], [.3, .36, .6]], ink: [[.96, .78, .69], [.5, .45, .42], [.52, .56, .62]], snow: [[.98, .8, .73], [.7, .8, .95], [.62, .74, .9]], water: [[.96, .78, .7], [.5, .9, .9], [.72, .9, .9]] }
    },
    m: { // 남자 손: 굵고 마디와 주름이 또렷하다
      pose: {
        draw: { p: 27, r: -14, f: [[-3, 14, 20, 11], [2, 43, 50, 18], [6, 46, 53, 20], [10, 43, 49, 18]], t: [[-20, -24, -12], [-43, -54, -16], [-43, -84, -29], [-33, -108, -37]] },
        pour: { p: 28, r: -11, f: [[-6, 34, 42, 17], [-1, 40, 47, 19], [3, 44, 50, 21], [8, 44, 48, 20]], t: [[-20, -24, -12], [-47, -53, -17], [-59, -80, -32], [-54, -106, -47]] },
        flat: { p: 9, r: 3, f: [[-6, 9, 12, 8], [-1, 7, 12, 8], [4, 9, 13, 9], [11, 12, 16, 11]], t: [[-20, -22, -10], [-49, -52, -9], [-64, -79, -12], [-73, -104, -15]] },
        rest: { p: 17, r: -7, f: [[-5, 22, 28, 15], [0, 29, 36, 17], [4, 33, 39, 18], [9, 32, 36, 17]], t: [[-20, -23, -11], [-48, -53, -14], [-57, -81, -24], [-56, -106, -33]] },
        pen: { p: 27, r: -15, f: [[-6, 29, 40, 14], [0, 40, 50, 19], [4, 45, 54, 21], [9, 44, 50, 20]], t: [[-20, -24, -12], [-47, -53, -17], [-60, -82, -30], [-52, -109, -43]] }
      },
      base: [[-27, -97], [-7, -102], [13, -97], [31, -86]], len: [[45, 27, 20], [50, 31, 21], [46, 29, 21], [34, 21, 18]], rr: [[11.6, 9.8, 8.6, 7.3], [11.9, 10.1, 8.8, 7.5], [11.4, 9.6, 8.4, 7.2], [10.2, 8.4, 7.3, 6.3]],
      thumb: [13.5, 12.4, 10.6, 8.2], palm: [[-9, 10], [-3, 12], [4, 12], [10, 10]], palmR: 14, palmZ: -20, knuckle: [12.6, 13.2, 12.8, 11.4], web: [[-33, -42, -14, 12], [-28, -76, -9, 9]], arm: [19.5, 29, 18, 24, 48, 104], cuff: -34, man: 1, size: 1,
      lit: { sand: [[.92, .66, .52], [1, .7, .34], [.3, .25, .23]], star: [[.46, .5, .72], [.55, .68, 1], [.12, .14, .28]], ink: [[.92, .7, .59], [.5, .45, .4], [.32, .35, .41]], snow: [[.94, .73, .64], [.8, .9, 1], [.24, .34, .52]], water: [[.9, .69, .58], [.5, .95, .95], [.12, .3, .38]] }
    }
  };
  /* 실사 손: 네 자세(집기·가리키기·손바닥·주먹)를 담은 그림 hands/{m,f}.webp 을 손끝에 맞춰 돌리고 옮긴다. 빨리 움직이면 번진다 */
  const PHOTO = `precision highp float;
uniform sampler2D tex; uniform vec2 tip, rot, spot, blur; uniform float k, q, high, cell, mir, fade, shade, brush; uniform vec3 tint, rim;
vec4 at(vec2 s){ if (s.x < 1. || s.x > 559. || s.y < 0.) return vec4(0.); return texture2D(tex, vec2((cell * 560. + s.x) / 2240., min(s.y, 1392.) / 1400.)); }
float rod(vec2 p, vec2 a, vec2 b, float r0, float r1){ vec2 v = b - a; float t = clamp(dot(p - a, v) / dot(v, v), 0., 1.); return 1. - smoothstep(-1., 1., length(p - a - v * t) - mix(r0, r1, t)); }
void main(){
  vec2 c = vec2(gl_FragCoord.x, high - gl_FragCoord.y) / q - tip, d = vec2(c.x * rot.x + c.y * rot.y, c.y * rot.x - c.x * rot.y), e = vec2(blur.x * rot.x + blur.y * rot.y, blur.y * rot.x - blur.x * rot.y) / k; d.x *= mir; e.x *= mir;
  vec2 s = d / k + spot; vec4 o = vec4(0.); float n = dot(e, e) > 4. ? 9. : 1.;
  for (int i = 0; i < 9; i++) { if (float(i) >= n) break; o += at(s + e * (n > 1. ? float(i) / 8. - .5 : 0.)); } o /= n;
  if (o.a > .01) { // 아래에서 비치는 빛: 위는 어둡고 테두리만 밝다
    float g = 0.; for (int i = 0; i < 8; i++) { float a = float(i) * .7854; g += at(s + vec2(cos(a), sin(a)) * 9.).a; } vec3 z = o.rgb / o.a; float skin = clamp((dot(z, vec3(.333)) - .13) / .16, 0., 1.), w = clamp((1. - g / 8.) * 1.7, 0., 1.) * skin * .45;
    o.rgb = (z * mix(vec3(.75), tint, skin) * (1. - w) + rim * w) * o.a; }
  if (brush > .5) { vec2 t = spot, p = t + vec2(26., 92.), f = t + vec2(105., 372.); float hid = 1. - smoothstep(4., 14., abs(s.y - p.y - 24.) - 26.) * 1.; // 붓: 엄지가 덮은 곳은 가려진다
    float a = rod(s, t + vec2(15., 53.), f, 6., 8.) * (1. - hid * step(.5, o.a)), b = rod(s, t, t + vec2(15., 53.), .8, 9.); vec3 w = vec3(.56, .38, .19) * (.8 + .4 * smoothstep(-8., 8., f.x - s.x - (f.y - s.y) * .285)); o = mix(o, vec4(w, 1.), a); o = mix(o, vec4(.09, .08, .08, 1.), b); }
  if (shade > 0. && o.a < 1.) { float g = 0.; for (int i = 0; i < 6; i++) { float a = float(i) * 1.047; g += at(s + vec2(cos(a), sin(a)) * 13. - vec2(14. * mir, 20.)).a; } o.a += (1. - o.a) * g / 6. * shade; }
  gl_FragColor = o * fade;
}`;
  const SPOT = { pinch: [0, 306, 80], point: [1, 230, 60], palm: [2, 254, 230], fist: [3, 260, 76] }, NAT = { pinch: -1, point: 1, palm: -1, fist: 1 }, POSE = { flat: 'palm', fist: 'fist', pour: 'pinch', draw: 'point', pen: 'pinch' }; // NAT: 그림 속 손이 왼손(-1)인지 오른손(1)인지
  const GRADE = { sand: [[.74, .63, .54], [.92, .47, .15], 0], star: [[.44, .49, .78], [.5, .64, 1], 0], ink: [[.95, .9, .88], [.8, .6, .5], .22], snow: [[.92, .94, 1], [.8, .85, .95], .24], water: [[.8, .84, .82], [.5, .92, .92], 0] };
  let photo = '', pun = null; const art = {}; // art[손]: { img, tex, bad }
  function fetchArt(k) { if (art[k]) return; const a = art[k] = { img: new Image() }; a.img.onload = () => { a.ok = true; if (!raf && gl) { last = performance.now(); raf = requestAnimationFrame(loop); } }; a.img.onerror = () => { a.bad = true; }; a.img.src = `hands/${k}.webp`; }
  const real = () => photo && pun && !art[photo]?.bad;
  function drawPhoto(H) {
    const a = art[photo], { P, vis, side } = H, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || !a.ok || vis <= .01) return;
    const q = Math.min(devicePixelRatio || 1, 2), nw = Math.round(w * q), nh = Math.round(h * q); if (cv.width !== nw || cv.height !== nh) { cv.width = nw; cv.height = nh; }
    gl.useProgram(pun.pr); gl.bindTexture(gl.TEXTURE_2D, a.tex || null);
    if (!a.tex) { a.tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, a.tex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (const [p, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, p, v);
      try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a.img); } catch { a.bad = true; return; } }
    const k = K * .44, bx = w * (.5 + .21 * side), jig = H.po === 'pinch' && H.pouring ? [Math.sin(H.clock * 57) * 1.6 * k, Math.cos(H.clock * 69) * 1.2 * k] : [0, 0], X = P.x + jig[0], Y = P.y + jig[1];
    const sp = Math.hypot(P.vx, P.vy), len = Math.min(56 * k, Math.max(0, sp - 420 * k) * .02), blur = sp ? [P.vx / sp * len, P.vy / sp * len] : [0, 0], l = GRADE[look] || GRADE.sand;
    gl.viewport(0, 0, nw, nh); gl.enable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const show = (name, f) => {
      const [cell, sx, sy] = SPOT[name], pen = look === 'ink' && side > 0 && name === 'pinch', a = Math.atan2(-(bx - X) * .58, h + 720 * k - Y) * .9 + (name === 'point' ? -.16 * side : 0), c = Math.cos(a), s = Math.sin(a), spot = pen ? [sx - 26, sy - 92] : [sx, sy], m = NAT[name] * side;
      const cor = [[0, 0], [560, 0], [560, 2600], [0, 2600]].map(([x, y]) => { const u = (x - spot[0]) * k * m, v = (y - spot[1]) * k; return [X + u * c - v * s, Y + u * s + v * c]; }), xs = cor.map(p => p[0]), ys = cor.map(p => p[1]), g = 40 * k;
      const x0 = Math.max(0, Math.floor((Math.min(...xs) - g) * q)), x1 = Math.min(nw, Math.ceil((Math.max(...xs) + g) * q)), y0 = Math.max(0, Math.floor((Math.min(...ys) - g) * q)), y1 = Math.min(nh, Math.ceil((Math.max(...ys) + g) * q)); if (x1 <= x0 || y1 <= y0) return;
      gl.scissor(x0, nh - y1, x1 - x0, y1 - y0); const { u } = pun; gl.uniform2f(u.tip, X, Y); gl.uniform2f(u.rot, c, s); gl.uniform2f(u.spot, ...spot); gl.uniform2f(u.blur, ...blur);
      for (const [n, v] of [['k', k], ['q', q], ['high', nh], ['cell', cell], ['mir', m], ['fade', f], ['shade', l[2]], ['brush', pen ? 1 : 0]]) gl.uniform1f(u[n], v);
      gl.uniform3fv(u.tint, l[0]); gl.uniform3fv(u.rim, l[1]); gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    if (H.turn < 1) show(H.was, 1 - H.turn * H.turn); show(H.po, H.turn < 1 ? Math.sqrt(H.turn) : 1);
  }

  const flat = p => [p.p, p.r, ...p.f.flat(), ...p.t.flat()]; for (const k in KIND) KIND[k].vec = Object.fromEntries(Object.entries(KIND[k].pose).map(([n, p]) => [n, flat(p)]));
  let S = KIND.m; // 지금 그리는 손

  let bone, cv, gl, un, on = true, look = 'sand', raf = 0, last = 0, K = 1;
  // 두 손: side 1은 오른손, -1은 오른손을 거울에 비춘 왼손. 저마다 따로 움직인다
  const one = side => ({ side, goalAt: -1e9, goal: null, gv: [0, 0], gp: null, vis: 0, clock: side < 0 ? 7 : 0, P: { x: 0, y: 0, vx: 0, vy: 0, z: 1, a: 0, av: 0, e: 0, ev: 0, b: 0, bv: 0 }, pose: S.vec.rest.slice(), vel: S.vec.rest.map(() => 0), mix: { draw: 0, pour: 0, flat: 0, rest: 1, pen: 0 }, po: 'pinch', was: 'pinch', turn: 1, pouring: false });
  const R = one(1), L = one(-1), pair = [L, R], of = side => side < 0 ? L : R;
  const buf = new Float32Array(N * 4), buf2 = new Float32Array(N * 4);

  function init(canvas) {
    cv = canvas; gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' }); if (!gl) return;
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const build = () => {
      for (const k in art) art[k].tex = null; try { const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, PHOTO)); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link');
        pun = { pr, u: Object.fromEntries(['tip', 'rot', 'spot', 'blur', 'k', 'q', 'high', 'cell', 'mir', 'fade', 'shade', 'brush', 'tint', 'rim'].map(n => [n, gl.getUniformLocation(pr, n)])) }; } catch (e) { console.warn('실사 손을 그릴 수 없습니다', e.message); pun = null; }
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(pr); bone = pr;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
      un = Object.fromEntries(['A', 'B', 'org', 'px', 'fade', 'lift', 'brush', 'man', 'skin', 'under', 'cloth'].map(n => [n, gl.getUniformLocation(pr, n)]));
    };
    try { build(); } catch (e) { console.warn('손을 그릴 수 없습니다', e.message); gl = null; return; }
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); un = null; }); cv.addEventListener('webglcontextrestored', () => { try { build(); } catch { gl = null; } });
  }

  /* 자세 값 → 뼈마디. 손목이 원점, 손끝이 위(-y), 엄지가 왼쪽인 오른손 등 */
  function bones(v) {
    const cp = Math.cos(v[0] * RAD), sp = Math.sin(v[0] * RAD), cr = Math.cos(v[1] * RAD), sr = Math.sin(v[1] * RAD);
    const turn = ([x, y, z], r) => { const x1 = x * cr + z * sr, z1 = z * cr - x * sr; return [x1, y * cp + z1 * sp, y * sp + z1 * cp, r]; };
    const seg = [], tips = [];
    for (let i = 0; i < 4; i++) {
      const o = 2 + i * 4, s = v[o] * RAD; let q = [...S.base[i], i === 0 || i === 3 ? -7 : -5], pitch = 0, a = turn(q, S.rr[i][0]);
      for (let j = 0; j < 3; j++) { pitch += v[o + 1 + j] * RAD; const l = S.len[i][j], c = Math.cos(pitch) * l; q = [q[0] + Math.sin(s) * c, q[1] - Math.cos(s) * c, q[2] - Math.sin(pitch) * l]; const b = turn(q, S.rr[i][j + 1]); seg.push([a, b]); a = b; if (j) tips.push(b); }
    }
    const t = [0, 1, 2, 3].map(i => turn(v.slice(18 + i * 3, 21 + i * 3), S.thumb[i])); seg.push([t[0], t[1]], [t[1], t[2]], [t[2], t[3]]);
    S.base.forEach((b, i) => seg.push([turn([...S.palm[i], S.palmZ], S.palmR), turn([b[0], b[1] - 3, .4], S.knuckle[i])]));
    seg.push(S.web.map(([x, y, z, q]) => turn([x, y, z], q))); // 엄지와 검지 사이의 살
    return { seg, tips, thumb: t[3] };
  }

  function wipe() { if (un) { gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } }
  function draw(H) {
    const { P, pose, mix, vis, side } = H, lift = P.z, w = cv.clientWidth, h = cv.clientHeight; if (!w || !h || !un) return;
    const q = Math.min(devicePixelRatio || 1, 2), nw = Math.round(w * q), nh = Math.round(h * q); if (cv.width !== nw || cv.height !== nh) { cv.width = nw; cv.height = nh; }
    if (vis <= .01) return;
    gl.useProgram(bone); const b = bones(pose), pen = look === 'ink' && side > 0;
    // 모래에 닿는 점: 자세마다 손끝이 다르다
    const I = b.tips[1], av = (...p) => [0, 1, 2].map(i => p.reduce((s, c) => s + c[i], 0) / p.length); // 검지 끝
    const spots = { draw: I, pour: av(I, b.thumb), flat: av(b.tips[0], b.tips[2], b.tips[4]), rest: I, pen: [I[0] - 4, I[1] + 9, I[2] - 5] };
    let ax = 0, ay = 0; for (const n in spots) { ax += spots[n][0] * mix[n]; ay += spots[n][1] * mix[n]; }
    const g = spots.pen, web = b.seg[19][0], dir = [web[0] - 15 - g[0], web[1] - g[1]], penTip = [g[0] - dir[0] * .72, g[1] - dir[1] * .72]; if (pen) { ax = penTip[0]; ay = penTip[1]; }
    const c = Math.cos(P.a), s = Math.sin(P.a), sc = K * S.size * (1 + lift * .07), low = Math.min(...b.seg.map(e => e[1][2]));
    const X = P.x, Y = P.y - lift * 10 * K, put = (i, [f, t]) => { for (const [arr, p] of [[buf, f], [buf2, t]]) { const x = p[0] - ax, y = p[1] - ay; arr.set([side * (x * c - y * s), x * s + y * c, p[2] - low, p[3]], i * 4); } };
    b.seg.forEach((e, i) => put(i, e));
    // 팔: 손목(원점)을 축으로 아래팔이 돌고, 팔꿈치에서 위팔이 꺾인다
    const R4 = S.arm, sl = Math.sin(pose[0] * RAD), tw = Math.max(-.42, Math.min(.42, P.e - P.a)), tc = Math.cos(tw), ts = Math.sin(tw), arm = ([x, y, z, q]) => [x * tc - y * ts, x * ts + y * tc, z, q];
    put(20, [[0, 4, -1 + 4 * sl, R4[0]], arm([2, 150, -1 + 62 * sl, R4[1]])]); put(21, [[1, -40, -9 - 40 * sl, R4[2]], arm([1, 84, -1 + 36 * sl, R4[3]])]);
    const len = 186, er = R4[4] * 1.3, el = [4, len, 14 + 26 * sl], up = [el[0] - Math.sin(P.b) * 520, el[1] + Math.cos(P.b) * 520, el[2] + 30, R4[5] * .84], cy = S.cuff;
    put(22, [[-4 - cy * ts * .4, cy, 4 + (cy / 92) * (2 + 42 * sl), R4[4]], arm([...el, er])]); put(25, [arm([...el, er]), arm(up)]);
    const on = k => [g[0] + dir[0] * k, g[1] + dir[1] * k]; put(23, [[...on(-.4), g[2] - 4 - (web[2] + 34 - g[2]) * .4, 3], [...on(2.1), g[2] - 4 + (web[2] + 34 - g[2]) * 2.1, 3.7]]); put(24, [[...penTip, low, .7], [...on(-.37), g[2] - 4 - (web[2] + 34 - g[2]) * .37, 3.7]]);
    // 손이 있는 네모만 칠한다
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < 26; i++) { if (!pen && (i === 23 || i === 24)) continue; for (const a of [buf, buf2]) { const r = a[i * 4 + 3] + 26; x0 = Math.min(x0, a[i * 4] - r); x1 = Math.max(x1, a[i * 4] + r); y0 = Math.min(y0, a[i * 4 + 1] - r); y1 = Math.max(y1, a[i * 4 + 1] + r); } }
    const l0 = Math.max(0, Math.floor((X + x0 * sc) * q)), r0 = Math.min(nw, Math.ceil((X + x1 * sc) * q)), T = Math.max(0, Math.floor((Y + y0 * sc) * q)), E = Math.min(nh, Math.ceil((Y + y1 * sc) * q)); if (r0 <= l0 || E <= T) return;
    gl.viewport(0, 0, nw, nh); gl.enable(gl.SCISSOR_TEST); gl.scissor(l0, nh - E, r0 - l0, E - T); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const px = 1 / (q * sc), l = S.lit[look] || S.lit.sand;
    gl.uniform4fv(un.A, buf); gl.uniform4fv(un.B, buf2); gl.uniform2f(un.org, -X / sc, nh * px - Y / sc); gl.uniform1f(un.px, px); gl.uniform1f(un.fade, Math.min(1, vis)); gl.uniform1f(un.lift, lift); gl.uniform1f(un.brush, pen ? 1 : 0); gl.uniform1f(un.man, S.man);
    gl.uniform3fv(un.skin, l[0]); gl.uniform3fv(un.under, l[1]); gl.uniform3fv(un.cloth, l[2]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function step(H, dt) {
    H.clock += dt; const { P, pose, vel, mix, gv, side, goal, clock } = H, w = cv.clientWidth, h = cv.clientHeight; K = Math.max(.6, Math.min(1.5, Math.min(w / 620, h / 540) * 1.2));
    const active = goal && performance.now() - H.goalAt < 160, home = { x: w * (.5 + .36 * side), y: h + 190 * K };
    const G = active ? goal : home, far = Math.hypot(G.x - P.x, G.y - P.y);
    // 팔이 따라가는 속도: 멀면 크게 휘두르고, 가까우면 천천히 멈춘다
    const W = active ? 14 : 5.5, D = active ? .95 : 1, lim = 1300 * K; [['x', 'vx'], ['y', 'vy']].forEach(([p, v], i) => {
      const s = active && far < 150 * K ? gv[i] : 0; P[v] += ((G[p] - P[p]) * W * W + (s - P[v]) * 2 * D * W) * dt; P[v] = Math.max(-2.4 * lim, Math.min(2.4 * lim, P[v])); P[p] += P[v] * dt; });
    const sp = Math.hypot(P.vx, P.vy) / K, travel = active ? Math.min(1, Math.max(0, far / K - 34) / 90) : 1, hover = active && goal.mode === 'rest' ? .55 : 0; P.z += (Math.max(travel, hover) - P.z) * (1 - Math.exp(-dt * 10));
    // 팔꿈치는 화면 오른쪽 아래에 있고, 손을 따라 조금만 움직인다
    const mx = side > 0 ? P.x : w - P.x, vx = P.vx * side, ex = w * .78 + (mx - w * .5) * .42, ey = h + 250 * K, far1 = Math.max(0, Math.min(1, ((h - P.y) / K - 110) / 330)), high = far1 * far1 * (3 - 2 * far1);
    const lean = Math.max(-.8, Math.min(.6, Math.atan2(mx - ex, ey - P.y) * .8 - .1)), sway = Math.max(-.16, Math.min(.16, -vx / K * .00022)), want = lean - .1 * high + sway;
    P.av += ((want - P.a) * 90 - P.av * 17) * dt; P.a += P.av * dt;
    // 손이 올라가면 아래팔이 바깥으로 더 눕고, 손목이 그만큼 세워진다. 팔꿈치는 조금 늦게 따라온다
    const fore = lean - .36 * high + sway * 1.6; P.ev += ((fore - P.e) * 52 - P.ev * 13) * dt; P.e += P.ev * dt;
    const el = (.1 + .72 * high) * (1 + .25 * lean) + Math.max(0, -lean) * .35 * high - vx / K * .00012; P.bv += ((el - P.b) * 34 - P.bv * 10.5) * dt; P.b += P.bv * dt;
    const m = !active ? 'rest' : look === 'ink' && side > 0 ? 'pen' : travel > .8 ? 'rest' : goal.mode === 'fist' ? 'flat' : goal.mode;
    // 실사 손의 자세: 옮겨 가는 길의 중간쯤에서 바꾸고, 쉴 때는 하던 자세 그대로 있는다
    const po = active && (look === 'ink' && side > 0 ? 'pinch' : POSE[goal.mode]); H.pouring = active && goal.mode === 'pour' && travel < .3; H.turn = Math.min(1, H.turn + dt * 11);
    if (po && po !== H.po && H.turn >= 1 && (travel < .75 || !H.vis)) { H.was = H.po; H.po = po; H.turn = H.vis > .1 ? 0 : 1; }
    for (const n in mix) mix[n] += ((n === m ? 1 : 0) - mix[n]) * (1 - Math.exp(-dt * 11));
    // 마디마다 조금씩 다른 때에 움직여야 손처럼 보인다
    const t = S.vec[m], drag = Math.max(-1, Math.min(1, P.vy / K / 900)), tug = Math.max(-1, Math.min(1, vx / K / 900));
    for (let i = 0; i < t.length; i++) {
      let g = t[i]; if (i >= 2 && i < 18) { const f = (i - 2) / 4 | 0, j = (i - 2) % 4; g += Math.sin(clock * (1.9 + f * .37) + f * 1.3 + j * .8) * (j ? 2.2 : .8) + (j ? -drag * (3.5 + j) : -tug * 4); if (m === 'pour' && j === 2) g += Math.sin(clock * 9 + f * 1.1) * 2.4; }
      else if (i < 2) g += Math.sin(clock * 1.3 + i * 2) * 1.6 + (i ? tug * 7 : -drag * 5); else if (i > 23) g += Math.sin(clock * (m === 'pour' ? 9 : 1.7) + i) * 1.1;
      const q = i < 2 ? 12 : i < 18 ? 17 - ((i - 2) / 4 | 0) * 1.5 - (i - 2) % 4 : 14; vel[i] += ((g - pose[i]) * q * q - vel[i] * 1.8 * q) * dt; pose[i] += vel[i] * dt;
    }
    H.vis = active ? Math.min(1, H.vis + dt * 6) : P.y > h + 150 * K ? 0 : H.vis;
    if (!H.vis && !active) H.goal = null; return H.vis > 0 || active;
  }
  function loop(now) {
    raf = 0; const dt = Math.min(.05, (now - last) / 1000), n = Math.max(1, Math.ceil(dt / .009)); last = now; let live = false;
    for (const H of pair) if (H.goal || H.vis) { let v; for (let i = 0; i < n; i++) v = step(H, dt / n); live = live || v; }
    wipe(); pair.forEach(real() ? drawPhoto : draw); if (live) raf = requestAnimationFrame(loop);
  }
  return {
    init,
    get ok() { return !!gl && on; },
    goal(x, y, mode, side = 1) { // x, y는 그림판의 CSS 픽셀
      if (!gl || !on) return; const H = of(side), now = performance.now(), { gv, gp } = H;
      if (!H.vis && now - H.goalAt > 160) { const w = cv.clientWidth, h = cv.clientHeight; Object.assign(H.P, { x: w * (.5 + .3 * side), y: h + (real() ? 120 * K : 90), vx: 0, vy: -200, z: 1, a: -.2, av: 0 }); H.pose = S.vec.rest.slice(); H.vel.fill(0); }
      H.goalAt = now; const e = gp ? (now - gp[2]) / 1000 : 0; // 이어지는 획이면 속도를 재고, 자리를 옮기면 새로 잰다
      if (e > 0) { const l = 1300 * K, f = Math.min(1, e * 14), jump = e > .1 || Math.hypot(x - gp[0], y - gp[1]) > 70 * K; [x - gp[0], y - gp[1]].forEach((d, i) => { gv[i] += ((jump ? 0 : Math.max(-l, Math.min(l, d / e))) - gv[i]) * f; }); }
      if (!gp || e > 0) H.gp = [x, y, now]; H.goal = { x, y, mode }; if (!raf) { last = now; raf = requestAnimationFrame(loop); }
    },
    away: (x, y, side = 1) => { const { P } = of(side); return gl && on ? Math.hypot(P.x - x, P.y - y) / K : 0; },
    leave() { L.goalAt = R.goalAt = -1e9; },
    setOn(v) { on = v; if (!v) { for (const H of pair) Object.assign(H, { vis: 0, goalAt: -1e9, goal: null }); cancelAnimationFrame(raf); raf = 0; if (gl) wipe(); } },
    setLook(l) { look = l; },
    setKind(k, style) { S = KIND[k] || KIND.m; photo = style === 'photo' ? (k === 'f' ? 'f' : 'm') : ''; if (photo) fetchArt(photo); if (gl && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } } // 'f' 여자 손, 'm' 남자 손. style 'photo'는 실사 손. 그리는 중이면 이어지며 바뀐다
  };
})();
