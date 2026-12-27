/* 내레이션: 문단마다 미리 녹음한 voice/<열쇠>.mp3 (남성), voice/f/<열쇠>.mp3 (여성) 를 차례로 들려주고, 읽는 문단을 밝힌다.
   열쇠는 글에서 계산하므로 story.js 의 글을 고치면 그 문단은 녹음을 새로 만들 때까지 조용히 넘어간다. */
const voiceKey = t => { let h = 5381; for (const c of t) h = (h * 33 ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
const Narrator = (() => {
  const au = new Audio(), have = new Set(VOICE_KEYS), heard = new Set(); let queue = [], now = null, on = true, last = [], dir = 'voice/';
  au.preload = 'auto';
  const mark = v => now?.el?.classList.toggle('reading', v);
  function step() {
    mark(false); now = queue.shift() || null;
    if (!now) return Sound.duck(false);
    mark(true); now.el?.scrollIntoView?.({ block: 'nearest' }); Sound.duck(true);
    const me = now; au.src = `${dir}${now.key}.mp3`;
    au.play().then(() => heard.add(me.key)).catch(e => { if (now === me && e.name !== 'AbortError') e.name === 'NotAllowedError' ? stop() : step(); });
    if (queue[0]) { const p = new Audio(); p.preload = 'auto'; p.src = `${dir}${queue[0].key}.mp3`; }
  }
  au.onended = step;
  function stop() { queue = []; mark(false); now = null; au.pause(); Sound.duck(false); }
  function read(items, o = {}) { // items: [{ t: 읽을 글, el: 화면의 문단 }]
    stop(); last = items.map(i => ({ key: voiceKey(i.t), el: i.el })).filter(i => have.has(i.key));
    if (!on) return; queue = last.filter(i => !o.once || !heard.has(i.key)); if (queue.length) step();
  }
  return {
    read, stop, again() { if (!last.length) return; stop(); queue = last.slice(); step(); },
    who(w) { stop(); dir = w === 'f' ? 'voice/f/' : 'voice/'; },
    set(v) { on = v; if (!v) stop(); },
    pause(p) { if (now) p ? au.pause() : au.play().catch(() => {}); }
  };
})();
