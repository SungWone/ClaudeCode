/* 내레이션: 문단마다 미리 녹음한 voice/<열쇠>.mp3 (남성), voice/f/<열쇠>.mp3 (여성), 다른 언어는 voice/<언어>/<열쇠>.m4a 와 voice/<언어>/f/ 를 차례로 들려주고, 읽는 문단을 밝힌다.
   열쇠는 글에서 계산하므로 story.js 의 글을 고치면 그 문단은 녹음을 새로 만들 때까지 조용히 넘어간다. */
const voiceKey = t => { let h = 5381; for (const c of t) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const Narrator = (() => {
  const au = new Audio(), heard = new Set(); let queue = [], now = null, on = true, last = [], have = new Set(), dir = 'voice/', ext = '.mp3', done = () => {}, seen = 0, still = 0;
  au.preload = 'auto'; au.preservesPitch = au.webkitPreservesPitch = true; // 빨라져도 목소리 높이는 그대로
  const mark = v => now?.el?.classList.toggle('reading', v);
  function step() {
    mark(false); now = queue.shift() || null;
    if (!now) { Sound.duck(false); return done(); }
    mark(true); now.el?.scrollIntoView?.({ block: 'nearest' }); Sound.duck(true);
    const me = now; still = 0; au.src = `${dir}${now.key}${ext}`;
    au.play().then(() => heard.add(me.key)).catch(e => { if (now === me && e.name !== 'AbortError') e.name === 'NotAllowedError' ? quit() : step(); });
    if (queue[0]) { const p = new Audio(); p.preload = 'auto'; p.src = `${dir}${queue[0].key}${ext}`; }
  }
  au.onended = step;
  // 통신이나 기기 사정으로 소리가 8초 넘게 멈춰 있으면 낭독을 접는다. 선택 버튼이 잠긴 채 남지 않게 한다.
  setInterval(() => { if (!now || document.hidden) return void (still = 0); still = au.currentTime === seen ? still + 1 : 0; seen = au.currentTime; if (still >= 8) quit(); }, 1000);
  const quit = () => { stop(); done(); };
  function stop() { queue = []; mark(false); now = null; au.pause(); Sound.duck(false); }
  function read(items, o = {}) { // items: [{ t: 읽을 글, el: 화면의 문단 }]
    stop(); last = items.map(i => ({ key: voiceKey(i.t), el: i.el })).filter(i => have.has(i.key));
    if (!on) return false; queue = last.filter(i => !o.once || !heard.has(i.key)); if (!queue.length) return false;
    step(); return true; // 읽기 시작했는지 알려 준다
  }
  return {
    read, stop, again() { if (!last.length) return; stop(); queue = last.slice(); step(); },
    who(w) { stop(); const ko = Lang.now === 'ko'; have = new Set(Lang.voices()); dir = (ko ? 'voice/' : (window.SandNative ? 'https://sayeongri.vercel.app/' : '') + `voice/${Lang.now}/`) + (w === 'f' ? 'f/' : ''); ext = ko ? '.mp3' : '.m4a'; }, // 목소리나 언어가 바뀌면 부른다. 휴대폰 앱에는 한국어 녹음만 들어 있어 다른 언어는 인터넷에서 듣는다
    speed(r) { au.defaultPlaybackRate = au.playbackRate = r; }, // 새 문단을 불러와도 빠르기가 이어진다. 읽는 중이면 바로 바뀐다
    set(v) { on = v; if (!v) quit(); },
    onDone(f) { done = f; }, // 끝까지 읽었거나, 끄거나, 읽을 수 없게 되었을 때
    pause(p) { if (now) p ? au.pause() : au.play().catch(() => {}); }
  };
})();
