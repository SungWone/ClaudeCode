/* 파일 없이 만드는 소리: 느린 화음, 드문 종소리, 모래 스치는 소리 */
const Sound = (() => {
  let ac, out, music, hiss, on = false, timer, step = 0;
  const f = n => 220 * 2 ** (n / 12), CH = [[3, 10, 15, 19], [-2, 10, 14, 17], [0, 7, 12, 15], [-4, 8, 12, 15]], BELL = [15, 17, 19, 22, 24, 27];
  function build() {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination); music = ac.createGain(); music.connect(out);
    const b = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(); s.buffer = b; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = 4200; bp.Q.value = .6;
    hiss = ac.createGain(); hiss.gain.value = 0; s.connect(bp).connect(hiss).connect(out); s.start();
  }
  function tone(freq, at, len, vol, type = 'sine', att = 2) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = freq; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + att);
    g.gain.exponentialRampToValueAtTime(.0001, at + len); o.connect(g).connect(music); o.start(at); o.stop(at + len + .1);
  }
  function bar() {
    const t = ac.currentTime + .05; CH[step++ % 4].forEach((n, i) => { tone(f(n - 12), t, 9, .05 - i * .007, 'sine', 2.4); tone(f(n - 12) * 1.003, t, 9, .018, 'triangle', 3); });
    for (let i = 0; i < 2; i++) tone(f(BELL[Math.random() * BELL.length | 0]), t + 1 + Math.random() * 5, 3.5, .028, 'sine', .02);
  }
  return {
    set(v) {
      if (v && !ac) { try { build(); } catch { return; } } if (!ac || v === on) return; on = v; clearInterval(timer);
      out.gain.setTargetAtTime(v ? .8 : 0, ac.currentTime, .4); if (v) { ac.resume(); bar(); timer = setInterval(bar, 7000); }
    },
    sand(b) { if (ac) hiss.gain.setTargetAtTime(b ? .045 : 0, ac.currentTime, b ? .08 : .25); },
    duck(v) { if (ac) { music.gain.setTargetAtTime(v ? .45 : 1, ac.currentTime, v ? .3 : 1.2); } },
    pause(p) { if (!ac || !on) return; p ? ac.suspend() : ac.resume(); }
  };
})();
