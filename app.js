(async () => {
  const $ = id => document.getElementById(id), KEY = 'sayeongri-1', CH = ['시작', '하나님의 사랑', '멀어진 우리', '놓인 다리', '여는 문', '기도'];
  const JUMP = [['l1', '첫 번째 빛'], ['l2', '두 번째 빛'], ['l3w', '세 번째 빛'], ['l4', '네 번째 빛'], ['pray0', '영접 기도'], ['title', '처음 화면']];
  const WEB = !window.SandNative && !window.claude; // 앱 내려받기는 웹에서만 보인다. 첫 화면의 APK 링크는 아이폰·아이패드에서 숨긴다
  const main = document.querySelector('main'), panel = $('panel'), hint = $('hint');
  const fresh = () => ({ name: '', heart: '', tried: [], line: 0 });
  const TUNES = ['bell', 'piano', 'strings', 'guitar', 'gayageum', 'harp', 'off'];
  let saved = {}; try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* 저장 없이도 동작 */ }
  let S = fresh(), at = '', trail = [], shown = '', added = '', raf = 0;
  const pref = { look: saved.look || 'sand', sound: saved.sound ?? true, music: TUNES.includes(saved.music) ? saved.music : saved.sound === false ? 'off' : 'bell', voice: saved.v ? saved.voice ?? true : true, v: 1, /* v: 예전에 꺼 둔 낭독도 한 번은 다시 켠다 */ who: (saved.kind || saved.who) === 'f' ? 'f' : 'm', style: saved.style === 'classic' ? 'classic' : 'photo', told: !!saved.told, lang: LANGS[saved.lang] ? saved.lang : '', fonts: Object.assign(Lang.own, saved.fonts), hand: saved.hand ?? true, rate: [1, 1.2, 1.5, 2].includes(saved.rate) ? saved.rate : 1 };
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify({ ...pref, at: at === 'title' ? saved.at : at, S: at === 'title' ? saved.S : S })); } catch { /* 무시 */ } };
  const val = (v, ...a) => typeof v === 'function' ? v(...a) : v;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt) e.textContent = txt; return e; };
  const state = () => ({ ...S, me: '{me}' }), mine = t => T(t, { name: S.name }); // 이름은 번역한 뒤에 넣는다

  /* ---- 이동 ---- */
  function go(id, o = {}) {
    if (!STORY[id]) id = 'title';
    if (at && !o.back) trail.push([at, JSON.stringify(S)]);
    if (o.set) S = { ...S, ...o.set };
    if (o.reset) { S = { ...fresh(), name: S.name }; trail = []; }
    if (id === 'title') { trail = []; if (at) { saved.at = null; saved.S = null; } }
    if (id === 'pray0') S.line = 0;
    const n = STORY[id]; if (n.tried && !S.tried.includes(n.tried)) S.tried = [...S.tried, n.tried];
    at = id; draw(n, o.back); render(n); keep();
  }
  function draw(n, instant) {
    cancelAnimationFrame(raf);
    const s = state(), name = val(n.scene, s) || 'curious', extra = n.kind === 'pray' ? prayOps(S.line) : n.add ? [Scenes[n.add]] : [];
    const same = shown === name && !n.wipe && !n.hold;
    if (same && !extra.length && !added) return;
    if (same && !added && n.add && !instant) Sand.add(Scenes[n.add]);
    else if (n.add === 'door_open' && added === 'door_open') return;
    else Sand.show([Scenes[name], ...extra], { instant: instant || (same && added), hidden: n.wipe && Scenes[n.wipe], cb: () => { shown = n.wipe; added = ''; go(n.wipeGo); }, held: n.hold && Scenes[n.hold] });
    shown = n.wipe ? '' : name; added = n.add || (n.kind === 'pray' ? 'pray' : '');
  }
  const prayOps = k => Array.from({ length: k }, (_, i) => Scenes['pray' + (i + 1)]);

  /* ---- 글과 선택 ---- */
  function render(n) {
    const s = state(), read = [], tell = (t, e) => { read.push({ t, el: e }); return e; }, box = el('div', 'in'), say = el('div', 'say'), pick = el('div', 'pick');
    main.className = n.kind === 'title' ? 'title' : ''; menu(false);
    $('sand').setAttribute('aria-label', T('모래 그림: {what}', { what: T(val(n.alt, s) || '빛을 향한 길 앞에 선 나그네') }));
    $('back').disabled = !trail.length; hint.hidden = !n.wipe; hint.textContent = n.wipe ? T('여기를 문질러 보세요') : '';
    $('lights').replaceChildren(...[1, 2, 3, 4].map(i => { const li = el('li', (n.ch >= i ? 'on' : '') + (n.ch === i ? ' now' : '')); li.append(el('span', '', `${i}. ${T(CH[i])}${n.ch === i ? ` (${T('지금')})` : n.ch > i ? ` (${T('지나옴')})` : ''}`)); return li; }));

    if (n.kind === 'title') title(say, pick);
    else if (n.kind === 'pray') prayer(say, pick, tell);
    else if (n.kind === 'card') card(say, pick, tell);
    else {
      if (n.law) say.append(tell(T(n.law), el('h2', '', T(n.law))));
      val(n.text, s).forEach(t => say.append(tell(T(t), el('p', '', mine(t))))); // 낭독은 이름 대신 ‘당신’으로 읽는다
      if (n.list) { const u = el('ul'); n.list.forEach(t => u.append(tell(T(t), el('li', '', T(t))))); say.append(u); }
      const v = n.verse && Lang.verse(val(n.verse, s)); if (v) { const q = el('blockquote', '', v[0]); q.append(el('cite', '', v[1])); say.append(tell(v[0], q)); }
      const note = val(n.note, s); if (note) say.append(help(T(note)));
      if (n.ask) pick.append(tell(T(n.ask), el('p', 'ask', T(n.ask))));
      const cs = val(n.choices, s) || [];
      cs.forEach(c => button(pick, T(c.t), c.main || cs.length === 1 ? 'main' : '', () => go(c.go, c)));
      if (n.wipe) button(pick, T('한 번에 걷어내기'), '', () => Sand.reveal());
      if (n.hold) holder(pick, n);
    }
    box.append(say, pick); panel.replaceChildren(box); panel.scrollTop = 0; lock(Narrator.read(read, { once: n.hub })); more();
  }
  /* 외국어판의 상담 안내에는 나라별 상담전화를 찾아 주는 주소가 들어 있다 */
  function help(t) { const p = el('p', 'note'), [a, b] = t.split('findahelpline.com'); p.append(a); if (b != null) { const l = el('a', '', 'findahelpline.com'); l.href = 'https://findahelpline.com'; l.target = '_blank'; l.rel = 'noopener'; p.append(l, b); } return p; }
  /* 낭독하는 동안에는 선택 버튼과 모래 걷기를 잠그고, 다 읽으면 연다 */
  function lock(v) {
    document.body.classList.toggle('telling', v); panel.querySelectorAll('.pick button').forEach(b => { b.disabled = v; });
    if (v && !pref.told) { pref.told = true; panel.querySelector('.pick').append(el('p', 'note waiting', T('낭독이 끝나면 고를 수 있습니다. 바로 고르려면 위의 ‘낭독 켬’을 눌러 꺼 주세요.'))); } // 안내는 이 기기에서 맨 처음 한 번만
  }
  function more() { panel.classList.toggle('more', panel.scrollHeight - panel.clientHeight - panel.scrollTop > 6); }
  panel.onscroll = more; addEventListener('resize', more);
  function button(to, t, cls, fn) { const b = el('button', cls, t); b.type = 'button'; b.onclick = fn; to.append(b); return b; }

  function title(say, pick) {
    say.append(el('h1', '', T('4영리에 대해서 들어보셨습니까?')), el('p', '', T('당신의 선택을 따라 모래 그림이 그려지는 네 가지 이야기입니다. 정답은 없습니다. 지금 마음 그대로 고르면 됩니다.')));
    const tongue = el('label', 'tongue'); tongue.append(el('span', '', '🌐'), tongues()); const row = el('div', 'tongues'); row.append(tongue);
    if (Lang.iban) { const to = Lang.now === 'iba' ? 'ms' : 'iba', b = el('button', '', LANGS[to]); b.type = 'button'; b.lang = to; b.onclick = () => speak(to, true); row.append(b); } // 말레이시아와 브루나이에서는 이반어를 목록을 열지 않고도 고른다
    say.prepend(row);
    const f = el('label', 'field', T('부를 이름 (안 적어도 됩니다)')), i = el('input'); i.id = 'name'; i.maxLength = 20; i.autocomplete = 'off'; i.value = S.name || saved.S?.name || ''; f.append(i); pick.append(f);
    const start = () => { S = { ...fresh(), name: i.value.trim().replace(/님$/, '') }; Sound.start(); go('cover'); };
    i.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) start(); };
    button(pick, T('이야기 시작하기'), 'main', start);
    if (saved.at && saved.S && STORY[saved.at]) { const a = saved.at, b = saved.S; button(pick, T('지난번에 이어서 하기'), '', () => { S = { ...fresh(), ...b }; Sound.start(); go(a); }); }
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
    if (WEB && !apple) { const d = el('a', 'get', T('안드로이드 앱 내려받기 (24MB)')); d.href = 'download/sayeongri.apk'; d.setAttribute('download', 'sayeongri.apk'); pick.append(d); }
  }
  function prayer(say, pick, tell) {
    const k = S.line, amen = k >= PRAYER.length, line = T(amen ? '예수님의 이름으로 기도합니다. 아멘.' : PRAYER[k]);
    say.append(tell(line, el('p', 'prayer', line)));
    say.append(el('p', 'note', amen ? T('잠시 조용히 머물러도 좋습니다.') : T('소리 내어 따라 해 보세요. {n}줄 중 {k}번째 줄', { n: PRAYER.length + 1, k: k + 1 })));
    button(pick, T(amen ? '아멘' : '따라 기도했어요'), 'main', () => {
      if (amen) return go('after', { set: { how: 'pray' } });
      trail.push(['pray', JSON.stringify(S)]); S = { ...S, line: k + 1 }; Sand.add(Scenes['pray' + (k + 1)]); render(STORY.pray); keep();
    });
  }
  function holder(pick, n) {
    const b = button(pick, T(n.holdText), 'main', null), bar = el('i'); b.id = 'holdBtn'; b.prepend(bar);
    let t = 0, down = false, last = 0;
    const tick = now => {
      if (!down) return; t = Math.min(1, t + Math.min(.05, (now - last) / 1000) / 2.4); last = now; bar.style.transform = `scaleX(${t})`; Sand.hold(t); Sound.sand(true);
      if (t >= 1) { down = false; Sound.sand(false); added = 'door_open'; go(n.holdGo); } else raf = requestAnimationFrame(tick);
    };
    const press = () => { if (!down) { down = true; last = performance.now(); raf = requestAnimationFrame(tick); } }, lift = () => { down = false; Sound.sand(false); };
    b.onpointerdown = e => { b.setPointerCapture(e.pointerId); press(); }; b.onpointerup = b.onpointercancel = b.onblur = lift; b.oncontextmenu = e => e.preventDefault();
    b.onkeydown = e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(); } }; b.onkeyup = lift;
    button(pick, T('누르기 어렵다면 바로 열기'), 'quiet', () => { Sand.hold(1); added = 'door_open'; go(n.holdGo); });
    button(pick, T('아직 망설여져요'), 'quiet', () => go('wait'));
  }

  /* ---- 기념 카드 ---- */
  function card(say, pick, tell) {
    const keepsake = T('이 날짜를 성경책 앞장이나 일기에 적어 두세요. 흔들리는 날에 돌아볼 표시가 됩니다.');
    const d = !S.day && S.date || Lang.date(S.day ||= Date.now()); // S.date: 예전에 저장한 날짜 글
    const head = mine(!S.how ? '{me}과 함께 걸은 날' : S.renew ? '{me}이 삶의 중심을 다시 내어 드린 날' : '{me}이 예수님을 맞아들인 날');
    say.append(el('h2', '', head), el('p', '', d), tell(keepsake, el('p', '', keepsake)));
    const msg = el('p', 'note'); msg.setAttribute('role', 'status');
    button(pick, T('기념 카드 저장하기'), 'main', async () => {
      Sand.finish(); await new Promise(r => setTimeout(r, 80)); const blob = await makeCard(head, d);
      if (!blob) return void (msg.textContent = T('카드를 만들지 못했습니다. 화면을 캡처해 주세요.'));
      const name = 'sayeongri-card.png';
      try {
        if (window.SandNative) await new Promise((ok, no) => { // 휴대폰 앱: 사진첩에 저장
          window.sandSaved = v => v ? ok() : no(); const r = new FileReader(); r.onload = () => SandNative.save(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(blob);
        });
        else if (window.claude?.use) { const dl = await claude.use('downloads'); if (!dl) throw 0; await dl.save({ filename: name, data: blob }); }
        else { const a = el('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
        msg.textContent = T('카드를 저장했습니다.');
      } catch { msg.textContent = T('저장되지 않았습니다. 화면을 캡처해 간직해 주세요.'); }
    });
    button(pick, T('다른 사람과 처음부터 다시 하기'), '', () => { S = fresh(); saved = {}; go('title', { reset: 1 }); }); pick.append(msg);
  }
  async function makeCard(head, date) {
    const font = getComputedStyle(document.body).fontFamily, q = Lang.verse('co5_17'); await Promise.all([document.fonts.load('700 50px ' + font, head), document.fonts.load('400 50px ' + font, q[0] + q[1] + date)]).catch(() => {}); await document.fonts.ready;
    const c = document.createElement('canvas'), x = c.getContext('2d'), src = $('sand'), w = 1080, h = 1350, ph = 780; c.width = w; c.height = h;
    const css = getComputedStyle(document.body), v = n => css.getPropertyValue(n).trim(), k = Math.max(w / src.width, ph / src.height);
    x.fillStyle = v('--bg'); x.fillRect(0, 0, w, h); x.save(); x.beginPath(); x.rect(0, 0, w, ph); x.clip(); x.drawImage(src, (w - src.width * k) / 2, (ph - src.height * k) / 2, src.width * k, src.height * k); x.restore();
    x.textAlign = 'center'; const put = (t, y, size, color, bold) => {
      x.font = `${bold ? 700 : 400} ${size}px ${font}`; x.fillStyle = color; let l = '';
      for (const p of Lang.split(t)) { if (l && !/^[、。，．！？；：」』）”’,.!?;:)]/.test(p) && x.measureText((l + p).trim()).width > w - 160) { x.fillText(l.trim(), w / 2, y); y += size * 1.5; l = p; } else l += p; }
      x.fillText(l.trim(), w / 2, y); return y + size * 1.5; };
    let y = put(head, 890, 52, v('--ink'), 1); y = put(date, y, 34, v('--soft')); y = put(q[0], y + 36, 36, v('--ink')); put(q[1], y + 6, 30, v('--soft'));
    return new Promise(r => c.toBlob(r, 'image/png'));
  }

  /* ---- 메뉴 ---- */
  $('apps').hidden = !WEB;
  function menu(open) { $('menu').hidden = !open; $('menuBtn').setAttribute('aria-expanded', open); }
  $('menuBtn').onclick = () => menu($('menu').hidden);
  document.addEventListener('pointerdown', e => { if (!$('menu').hidden && !e.target.closest('#menu,#menuBtn')) menu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') menu(false); });
  $('back').onclick = () => { const p = trail.pop(); if (!p) return; S = JSON.parse(p[1]); go(p[0], { back: 1 }); };
  JUMP.forEach(([id, t]) => { button($('jump'), t, '', () => go(id)); });
  const setLook = l => { pref.look = l; document.body.dataset.look = l; Sand.setLook(l); Hand.setLook(l); window.SandNative?.tint(getComputedStyle(document.body).getPropertyValue('--bg').trim()); };
  document.getElementsByName('look').forEach(r => { r.checked = r.value === pref.look; r.onchange = () => { setLook(r.value); keep(); }; });
  $('sound').checked = pref.sound; $('sound').onchange = e => { pref.sound = e.target.checked; Sound.grains(pref.sound); keep(); }; Sound.grains(pref.sound);
  Sound.tune(pref.music); document.getElementsByName('music').forEach(r => { r.checked = r.value === pref.music; r.onchange = () => { pref.music = r.value; Sound.tune(pref.music); Sound.start(); keep(); }; }); // 고르면 바로 들려준다
  const setVoice = v => { pref.voice = v; Narrator.set(v); $('voice').checked = v; $('voiceBtn').textContent = T(v ? '낭독 켬' : '낭독 끔'); $('voiceBtn').setAttribute('aria-pressed', v); };
  const flip = v => { setVoice(v); if (v) Narrator.again(); keep(); };
  $('voiceBtn').onclick = () => flip(!pref.voice); $('voice').onchange = e => flip(e.target.checked);
  Narrator.who(pref.who); Narrator.onDone(() => lock(false));
  // 손과 목소리는 늘 짝이다. 손 모양(실사·기존)은 따로 고르고, 다른 쪽 손을 고르면 목소리도 따라 바뀐다
  function person(w, style) {
    const same = w === pref.who; pref.who = w; pref.style = style; document.getElementsByName('who').forEach(r => { r.checked = r.value === w; }); document.getElementsByName('hands').forEach(r => { r.checked = r.value === w + ' ' + style; });
    Hand.setKind(w, style); Narrator.who(w); return same;
  }
  document.getElementsByName('who').forEach(r => { r.onchange = () => { person(r.value, pref.style); flip(pref.voice); }; });
  document.getElementsByName('hands').forEach(r => { r.onchange = () => { if (person(...r.value.split(' '))) keep(); else flip(pref.voice); }; }); person(pref.who, pref.style);
  Narrator.speed(pref.rate); document.getElementsByName('rate').forEach(r => { r.checked = +r.value === pref.rate; r.onchange = () => { pref.rate = +r.value; Narrator.speed(pref.rate); keep(); }; });
  $('again').onclick = () => { menu(false); Narrator.again(); }; setVoice(pref.voice);
  /* ---- 언어 ---- */
  function tongues() { const s = el('select'); s.setAttribute('aria-label', 'Language'); for (const [k, t] of Object.entries(LANGS)) { const o = el('option', '', t); o.value = k; o.lang = k; s.append(o); } s.value = Lang.now; s.onchange = () => speak(s.value, true); return s; }
  const still = []; { // 화면에 박힌 글(위 단추와 메뉴)의 한국어 원문을 기억해 두고 언어가 바뀔 때마다 다시 적는다
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); while (w.nextNode()) { const n = w.currentNode; if (/[가-힣]/.test(n.data) && !n.parentElement.closest('script,#voiceBtn')) still.push([n, n.data]); } }
  $('tongue').replaceChildren(tongues()); $('font').onchange = e => { Lang.wear(e.target.value); keep(); };
  function paint() {
    still.forEach(([n, t]) => { n.data = T(t); }); $('lights').setAttribute('aria-label', T('진행')); document.title = T('4영리에 대해서 들어보셨습니까?');
    $('tongue').firstChild.value = Lang.now; $('font').replaceChildren(...Lang.fonts().map(f => { const o = el('option', '', Lang.fontName(f)); o.value = f; return o; })); $('font').value = Lang.font; $('voiceBtn').textContent = T(pref.voice ? '낭독 켬' : '낭독 끔');
  }
  async function speak(l, chosen) {
    const i = $('name'); if (i) S.name = i.value.trim(); Narrator.stop();
    try { await Lang.use(l); } catch { return paint(); } // 번역을 받지 못하면 쓰던 언어로 남는다
    if (chosen) { pref.lang = l; setVoice(true); keep(); } // 언어를 고르면 그 언어로 읽어 준다
    Narrator.who(pref.who); paint(); if (at) render(STORY[at]);
  }
  document.addEventListener('visibilitychange', () => { Sound.pause(document.hidden); Narrator.pause(document.hidden); });

  Hand.init($('hand')); $('handOn').checked = pref.hand; Hand.setOn(pref.hand); const setHand = v => { pref.hand = v; $('handOn').checked = v; Hand.setOn(v); keep(); }; $('handOn').onchange = e => setHand(e.target.checked);
  Sand.init($('sand')); setLook(pref.look); Sand.onBusy = b => Sound.sand(b); Sand.onTouch = b => Sound.sand(b);
  speak(pref.lang || await Lang.guess()).finally(() => { document.body.classList.remove('wait'); go('title'); }); // 고른 언어가 없으면 접속한 나라의 언어로 연다
})();
