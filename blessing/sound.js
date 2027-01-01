// 효과음(코드로 합성), 더빙(voice/*.mp3), 배경음악(voice/music.mp3). 브라우저 규칙 때문에 화면을 한 번 누른 뒤부터 소리가 납니다.
const snd = (() => {
  let ac, out, fx, verb, noise, crack, meter, now = null, fxOn = true, voOn = true, muOn = true, tune, tuneOn, last = 0, seq = 0;
  const clips = {};
  // 메신저 안 브라우저 대비. ① 아이폰은 무음 모드에서 Web Audio를 막으므로 '재생' 소리로 알리고, 조용한 <audio>를 함께 튼다.
  // ② 그래도 Web Audio가 깨어나지 않으면(plain) 더빙과 음악을 <audio>로 튼다. 두 <audio>는 첫 터치 때 미리 풀어 둔다.
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  const quiet = (() => { const n = 4000, s = new Uint8Array(44 + n).fill(128), d = new DataView(s.buffer), w = (at, t) => [...t].forEach((c, i) => s[at + i] = c.charCodeAt(0)); w(0, 'RIFF'); d.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); w(36, 'data'); d.setUint32(40, n, true); return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...s)); })();
  let plain = false, away = false, vox, band, sure = Promise.resolve();
  const url = n => `voice/${n}.mp3`, go = q => { const p = q.play(); p?.catch(() => { }); return p || Promise.resolve(); };
  const unlock = () => {
    try { if (navigator.audioSession) navigator.audioSession.type = voOn || muOn ? 'playback' : 'auto'; } catch { }
    if (!vox) { vox = new Audio(quiet); band = new Audio(quiet); for (const q of [vox, band]) { q.setAttribute('playsinline', ''); q.preload = 'auto'; go(q); } band.loop = ios; }
    else if (band.paused && (ios || plain)) keepBand();
  };
  const keepBand = () => { if (!band) return; if (plain) { band.volume = now ? LOW : LOUD; if (!muOn || (ios && now)) band.pause(); else if (band.paused) go(band); } else if (ios) { if (voOn || muOn) { if (band.paused) go(band); } else band.pause(); } };
  // Web Audio의 시계가 정말 가는지 본다. 멈춰 있으면 <audio>로 바꾼다
  const check = async () => { const nap = ms => new Promise(r => setTimeout(r, ms)); await Promise.race([Promise.resolve(ac?.state == 'running' || ac?.resume()).catch(() => { }), nap(700)]); const t = ac?.currentTime; await nap(250); if (away || (ac && ac.state == 'running' && ac.currentTime > t) || plain) return; plain = true; if (ac) tune.gain.value = 0; band.src = url('music'); band.loop = true; keepBand(); };
  const buf = (sec, f) => { const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = f(i / ac.sampleRate, i, d); return b; };
  const build = () => {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 6; comp.connect(ac.destination);
    out = ac.createGain(); out.connect(comp); fx = ac.createGain(); fx.connect(out); tune = ac.createGain(); tune.gain.value = 0; tune.connect(ac.destination);
    noise = buf(2, () => Math.random() * 2 - 1);
    let k = 0; crack = buf(1.6, t => { if (Math.random() < .0011 * (1 - t / 1.6)) k = Math.random() * .9 + .1; k *= .985; return (Math.random() * 2 - 1) * k; });
    verb = ac.createConvolver(); verb.buffer = buf(1.8, t => (Math.random() * 2 - 1) * Math.exp(-t * 3.4)); const wet = ac.createGain(); wet.gain.value = .22; verb.connect(wet).connect(fx);
    meter = ac.createAnalyser(); meter.fftSize = 512; meter.connect(out);
  };
  const ready = () => ac && ac.state == 'running' && !away;
  const env = (v, at, dur, a = .005) => { const g = ac.createGain(); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + dur); return g; };
  const tone = (f0, f1, at, dur, v, type = 'sine', to = fx, a) => { const o = ac.createOscillator(), g = env(v, at, dur, a); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur * .8); o.connect(g).connect(to); o.start(at); o.stop(at + dur + .05); return g; };
  const hiss = (type, f0, f1, q, at, dur, v, to = fx, a) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = env(v, at, dur, a); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f0, at); b.frequency.exponentialRampToValueAtTime(f1, at + dur); s.connect(b).connect(g).connect(to); s.start(at, Math.random()); s.stop(at + dur + .05); return g; };
  const side = pan => { const p = ac.createStereoPanner ? ac.createStereoPanner() : ac.createGain(); if (p.pan) p.pan.value = Math.max(-.8, Math.min(.8, pan)); p.connect(fx); p.connect(verb); return p; };
  const S = {
    rise(pan = 0, dur = .8) { const t = ac.currentTime, p = side(pan); tone(420, 1500, t, dur, .035, 'sine', p, dur * .5); hiss('bandpass', 700, 2600, 3, t, dur, .05, p, dur * .5); },
    boom(pan = 0, size = 1, crackle) {
      const t = ac.currentTime; if (t - last < .07) return; last = t; const p = side(pan);
      tone(130 - 30 * size, 30, t, .7 + size * .5, .75 * size, 'sine', p); hiss('lowpass', 2600, 140, .7, t, .8 + size * .5, .65 * size, p); hiss('highpass', 2200, 1800, .5, t, .07, .4 * size, p);
      if (crackle) { const s = ac.createBufferSource(), h = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = crack; h.type = 'highpass'; h.frequency.value = 2400; g.gain.value = .5; s.connect(h).connect(g).connect(p); s.start(t + .22); }
    },
    tap() { const t = ac.currentTime; tone(620, 1040, t, .12, .22, 'triangle'); tone(1240, 2080, t + .03, .1, .07); },
    soft() { const t = ac.currentTime; tone(880, 660, t, .09, .14, 'triangle'); },
    page() { const t = ac.currentTime; hiss('bandpass', 1600, 4200, 1.2, t, .2, .24, fx, .06); },
    shuffle() { const t = ac.currentTime; for (let i = 0; i < 7; i++) hiss('bandpass', 2400 + i * 200, 3600, 2, t + i * .06, .08, .28); },
    whoosh() { const t = ac.currentTime; hiss('bandpass', 300, 3200, 1.4, t, .55, .4, fx, .25); tone(220, 880, t, .5, .09, 'sine', fx, .2); },
    chime() { const t = ac.currentTime; [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { tone(f, f, t + i * .075, 1.5, .13, 'sine', verb); tone(f, f, t + i * .075, 1.2, .11, 'triangle'); }); hiss('highpass', 6000, 9000, .7, t + .3, 1.2, .035, fx, .4); },
    baa() { const t = ac.currentTime; tone(520, 780, t, .16, .15, 'triangle'); tone(780, 1040, t + .1, .18, .12, 'triangle'); },
  };
  const get = n => clips[n] ??= fetch(`voice/${n}.mp3`).then(r => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ac.decodeAudioData(b, ok, no))).catch(() => { delete clips[n]; return null; });
  // 배경음악: 반복 재생하고, 더빙이 나오는 동안에는 작아진다
  const LOUD = .3, LOW = .09; // music.mp3는 84초마다 이어지도록 끝과 처음을 겹쳐 두었다
  const level = (sec = .8) => { keepBand(); if (ac && !plain) tune.gain.setTargetAtTime(!muOn ? 0 : now ? LOW : LOUD, ac.currentTime, sec); };
  const music = async () => {
    if (!muOn || !ac || tuneOn || plain) return level();
    tuneOn = true; const b = await get('music'); if (!b) { tuneOn = false; return; }
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .2; s.loopEnd = 84.2; s.connect(tune); s.start(); level(1.5);
  };
  const hush = () => { seq++; if (now) { const n = now; now = null; try { n.src.stop(); } catch { } n.done(false); } if (ac) { fx.gain.setTargetAtTime(1, ac.currentTime, .2); level(); } };
  addEventListener('pagehide', hush);
  document.addEventListener('visibilitychange', () => { away = document.hidden; if (!ac) return; if (away) { hush(); band?.pause(); ac.suspend(); } else { ac.resume()?.catch?.(() => { }); keepBand(); } });
  return {
    // 반드시 누른 순간에 부른다. 누를 수 있으면 화면이 보이는 것이므로 away를 푼다(숨김으로 잘못 알리는 메신저가 있다)
    wake() { away = false; unlock(); try { if (!ac) build(); if (ac.state != 'running' && !plain) { const p = ac.resume(); sure = check(); return Promise.race([Promise.resolve(p).catch(() => { }), new Promise(r => setTimeout(r, 700))]); } } catch { if (!plain) sure = check(); } return Promise.resolve(); },
    play(n, ...a) { if (fxOn && ready()) S[n](...a); },
    load(...n) { if (ac && voOn) n.forEach(get); },
    // 더빙 한 개를 끝까지 들려주고 true, 끊기거나 소리가 꺼져 있으면 false
    async say(n, tick) {
      hush(); if (!vox || !voOn) return false; const id = seq; await sure; if (id != seq) return false;
      if (plain) return new Promise(ok => {
        const me = { src: { stop: () => vox.pause() }, done(v) { me.done = () => { }; vox.onended = vox.onerror = null; if (now == me) { now = null; level(); } ok(v); } }; now = me; level();
        vox.onended = () => me.done(true); vox.onerror = () => me.done(false); vox.src = url(n); vox.play().catch(() => { if (now == me) me.done(false); });
        const loop = () => { if (now != me) return; tick?.(vox.currentTime); requestAnimationFrame(loop); }; loop();
      });
      const b = await get(n);
      if (!b || id != seq || !voOn || away) return false;
      return new Promise(ok => {
        const src = ac.createBufferSource(), me = { src, done(v) { me.done = () => { }; if (now == me) { now = null; level(1.2); } ok(v); } }; now = me; src.buffer = b; src.connect(meter); fx.gain.setTargetAtTime(.3, ac.currentTime, .08); level(.25);
        const t0 = ac.currentTime; src.onended = () => { fx.gain.setTargetAtTime(1, ac.currentTime, .3); me.done(true); }; src.start();
        const loop = () => { if (now != me) return; tick?.(ac.currentTime - t0); requestAnimationFrame(loop); }; loop();
      });
    },
    hush,
    level() { if (!now) return 0; if (plain) return .1 + .12 * Math.sin(vox.currentTime * 17); const d = new Uint8Array(meter.fftSize); meter.getByteTimeDomainData(d); let s = 0; for (const v of d) s += (v - 128) ** 2; return Math.sqrt(s / d.length) / 128; },
    music,
    set(f, v, m) { fxOn = f; voOn = v; muOn = m; if (!v) hush(); if (vox) unlock(); music(); },
    get talking() { return !!now; },
  };
})();
