// QR 코드: 글을 네모 칸(0·1) 표로 바꾼다. 바이트 방식, 오류 복원 M, 버전 1~10, 마스크 0
const qr = (() => {
  const EC = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26], BL = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5], ALL = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346], AL = [[], [18], [22], [26], [30], [34], [22, 38], [24, 42], [26, 46], [28, 50]];
  const X = [], LG = []; for (let i = 0, v = 1; i < 255; i++) { X[i] = v; LG[v] = i; v <<= 1; if (v > 255) v ^= 285; }
  const mul = (a, b) => a && b ? X[(LG[a] + LG[b]) % 255] : 0;
  const rest = (data, n) => { // 리드 솔로몬 나머지
    let gen = [1]; for (let i = 0; i < n; i++) gen = [...gen, 0].map((q, j) => q ^ mul(gen[j - 1] || 0, X[i]));
    const m = [...data, ...Array(n).fill(0)]; for (let i = 0; i < data.length; i++) { const f = m[i]; if (f) gen.forEach((q, j) => m[i + j] ^= mul(q, f)); } return m.slice(-n);
  };
  const make = text => {
    const d = [...new TextEncoder().encode(text)], v = ALL.findIndex((a, i) => d.length + (i > 8 ? 3 : 2) <= a - EC[i] * BL[i]); if (v < 0) throw new Error('qr: 글이 너무 길어요');
    const cap = ALL[v] - EC[v] * BL[v], bits = []; const put = (x, n) => { while (n--) bits.push(x >> n & 1); };
    put(4, 4); put(d.length, v > 8 ? 16 : 8); d.forEach(b => put(b, 8)); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    const w = []; for (let i = 0; i < bits.length; i += 8) w.push(parseInt(bits.slice(i, i + 8).join(''), 2)); for (let i = 0; w.length < cap; i++) w.push(i % 2 ? 17 : 236);
    const short = Math.floor(cap / BL[v]), extra = cap % BL[v], blocks = []; for (let i = 0, at = 0; i < BL[v]; i++) { const n = short + (i >= BL[v] - extra ? 1 : 0); blocks.push(w.slice(at, at + n)); at += n; }
    const ec = blocks.map(b => rest(b, EC[v])), out = []; for (let i = 0; i <= short; i++) blocks.forEach(b => i < b.length && out.push(b[i])); for (let i = 0; i < EC[v]; i++) ec.forEach(b => out.push(b[i]));
    const N = v * 4 + 21, m = Array.from({ length: N }, () => Array(N).fill(null)), set = (y, x, q) => { if (y >= 0 && x >= 0 && y < N && x < N) m[y][x] = q ? 1 : 0; };
    for (const [a, b] of [[3, 3], [3, N - 4], [N - 4, 3]]) for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const q = Math.max(Math.abs(x), Math.abs(y)); set(a + y, b + x, q != 2 && q != 4); }
    const al = v ? [6, ...AL[v]] : []; for (const a of al) for (const b of al) if (m[a][b] === null) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) set(a + y, b + x, Math.max(Math.abs(x), Math.abs(y)) != 1);
    for (let i = 8; i < N - 8; i++) { m[6][i] ??= 1 - i % 2; m[i][6] ??= 1 - i % 2; }
    const f = i => 0x5412 >> i & 1; // M, 마스크 0의 형식 정보
    for (let i = 0; i < 6; i++) set(i, 8, f(i)); set(7, 8, f(6)); set(8, 8, f(7)); set(8, 7, f(8)); for (let i = 9; i < 15; i++) set(8, 14 - i, f(i));
    for (let i = 0; i < 8; i++) set(8, N - 1 - i, f(i)); for (let i = 8; i < 15; i++) set(N - 15 + i, 8, f(i)); set(N - 8, 8, 1);
    if (v > 5) { let q = v + 1; for (let i = 0; i < 12; i++) q = q << 1 ^ (q >> 11) * 0x1f25; const all = (v + 1) << 12 | q; for (let i = 0; i < 18; i++) { const a = N - 11 + i % 3, b = Math.floor(i / 3); set(a, b, all >> i & 1); set(b, a, all >> i & 1); } }
    let i = 0; for (let x = N - 1; x > 0; x -= 2) { if (x == 6) x = 5; for (let k = 0; k < N; k++) for (let j = 0; j < 2; j++) { const c = x - j, up = ((x < 6 ? x + 1 : x) - N + 1) / -2 % 2 == 0, r = up ? N - 1 - k : k; if (m[r][c] === null) { const q = i < out.length * 8 ? out[i >> 3] >> 7 - (i & 7) & 1 : 0; i++; m[r][c] = q ^ (r + c) % 2 ^ 1; } } }
    return m;
  };
  const svg = text => { const m = make(text), n = m.length + 8; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" aria-hidden="true"><path fill="#fff" d="M0 0h${n}v${n}H0z"/><path fill="#111" d="${m.map((r, y) => r.map((q, x) => q ? `M${x + 4} ${y + 4}h1v1h-1z` : '').join('')).join('')}"/></svg>`; };
  return { make, svg };
})();
