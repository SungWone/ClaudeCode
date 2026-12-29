/* 배경음악과 모래 스치는 소리. 'bell'은 파일 없이 만드는 느린 화음과 종소리, 나머지는 music/<이름>.mp3 를 되풀이한다 */
const Sound = (() => {
  let ac, out, music, hiss, bell, tune = 'off', want = 'off', sandOn = true, timer, step = 0, live = false; const tracks = {}; // tune: 지금 들리는 곡, want: 고른 곡
  const f = n => 220 * 2 ** (n / 12), CH = [[3, 10, 15, 19], [-2, 10, 14, 17], [0, 7, 12, 15], [-4, 8, 12, 15]], BELL = [15, 17, 19, 22, 24, 27];
  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = .8; out.connect(ac.destination); music = ac.createGain(); music.connect(out); bell = ac.createGain(); bell.gain.value = 0; bell.connect(music);
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(); s.buffer = b; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = 4200; bp.Q.value = .6;
    hiss = ac.createGain(); hiss.gain.value = 0; s.connect(bp).connect(hiss).connect(out); s.start();
  }
  function tone(freq, at, len, vol, type = 'sine', att = 2) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + att);
    g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g).connect(bell); o.start(at); o.stop(at + len + .1);
  }
  function bar() {
    const t = ac.currentTime + .05; CH[step++ % 4].forEach((n, i) => { tone(f(n - 12), t, 9, .05 - i * .007, 'sine', 2.4); tone(f(n - 12) * 1.003, t, 9, .018, 'triangle', 3); });
    for (let i = 0; i < 2; i++) tone(f(BELL[Math.random() * BELL.length | 0]), t + 1 + Math.random() * 5, 3.5, .028, 'sine', .02);
  }
  function track(n) { // 아이폰은 음악 크기를 소리 회로에서만 바꿀 수 있다
    if (tracks[n]) return tracks[n]; const au = new Audio(`music/${n}.mp3`), g = ac.createGain(); au.loop = true; au.preload = 'auto'; g.gain.value = 0; ac.createMediaElementSource(au).connect(g).connect(music); return tracks[n] = { au, g };
  }
  const fade = (g, v, s) => g.gain.setTargetAtTime(v, ac.currentTime, s);
  function swap() { // 듣던 곡은 잦아들고 새 곡이 스며든다
    if (want === tune) return; const old = tune; tune = want; clearInterval(timer); fade(bell, tune === 'bell' ? 1 : 0, .5);
    if (tracks[old]) { const t = tracks[old]; fade(t.g, 0, .4); setTimeout(() => { if (tune !== old) t.au.pause(); }, 1800); }
    if (tune === 'bell') { bar(); timer = setInterval(bar, 7000); }
    else if (tune !== 'off') { const n = tune, t = track(n); if (t.au.paused) t.au.currentTime = 0; fade(t.g, .5, .9); t.au.play().catch(e => { if (e.name !== 'AbortError' && tune === n) tune = 'off'; }); }
  }
  return {
    start() { live = true; if (!ac) { try { build(); } catch { ac = null; return; } } ac.resume(); swap(); }, // 화면을 눌렀을 때 불러야 소리가 난다
    tune(n) { want = n; if (live) swap(); },
    grains(v) { sandOn = v; if (!v && ac) fade(hiss, 0, .1); },
    sand(b) { if (ac) hiss.gain.setTargetAtTime(b && sandOn ? .045 : 0, ac.currentTime, b ? .08 : .25); },
    duck(v) { if (ac) fade(music, v ? .28 : 1, v ? .3 : 1.2); }, // 낭독하는 동안은 작게
    pause(p) { if (!ac) return; const t = tracks[tune]; if (p) { t?.au.pause(); ac.suspend(); } else { ac.resume(); t?.au.play().catch(() => {}); } }
  };
})();
