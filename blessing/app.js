{
  const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  // 서명 속 4laws.life는 누르면 열리는 링크로 보여 준다
  const link = s => esc(s).replace('4laws.life', '<a class="home" href="https://4laws.life" target="_blank" rel="noopener">4laws.life</a>');
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  const rand = n => { const b = new Uint32Array(1), top = 4294967296 - 4294967296 % n; do crypto.getRandomValues(b); while (b[0] >= top); return b[0] % n; };
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const rels = Object.keys(LETTERS), wishes = Object.keys(WISHES);
  const ids = new Set(CARDS.map(c => c.id));
  let got = load('word-got', []).filter(i => ids.has(i)), round = load('word-round', []).filter(i => ids.has(i)), now = null, hand = [], busy = false, read = 0;

  // 링크: #m-(16진수). 이름과 편지 번호만 담고 서버에는 보내지 않습니다.
  const pack = o => '#m-' + [...new TextEncoder().encode(JSON.stringify([o.from, o.to, o.rel, o.n, o.wish, look]))].map(b => b.toString(16).padStart(2, '0')).join('');
  const unpack = h => {
    const m = /^#m-((?:[0-9a-f]{2})+)$/.exec(h); if (!m) return null;
    try {
      const [from, to, rel, n, wish, mood] = JSON.parse(new TextDecoder().decode(Uint8Array.from(m[1].match(/../g), q => parseInt(q, 16))));
      if (!LETTERS[rels[rel]]?.[n] || !WISHES[wishes[wish]]) return null;
      return { from: String(from).slice(0, 20), to: String(to).slice(0, 20), rel, n, wish, mood };
    } catch { return null; }
  };
  const lines = o => [...LETTERS[rels[o.rel]][o.n], WISHES[wishes[o.wish]]];
  const sheet = (to, body, sign) => `<p>${esc(to)}</p>` + body.map(t => `<p>${esc(t)}</p>`).join('') + `<div class="gap"></div><p>${link(sign)}</p>`;
  // 분위기 12가지 (looks.js)
  let look = load('word-look', 0); if (!LOOKS[look]) look = 0;
  const dress = i => {
    look = i; const o = LOOKS[i], s = document.body.style;
    Object.entries({ deep: o.deep, awn: o.awn, awn2: o.mid, cream: o.bg, gold: o.gold, s0: o.sky[0], s1: o.sky[1] }).forEach(([k, v]) => s.setProperty('--' + k, v));
    sky.look(o); const r = $('look-' + i); if (r) r.checked = true;
  };
  let mail, sign;
  const open = () => {
    mail = unpack(location.hash); sign = mail?.from ? mail.from + ' 드림' : FROM;
    document.querySelector('.sign').innerHTML = esc(mail?.to ? mail.to + '께, ' : '') + link(sign);
    if (LOOKS[mail?.mood]) dress(mail.mood);
    $('mail').innerHTML = mail ? sheet((mail.to || '고마운 분') + '께', lines(mail), sign) : sheet('고마운 분께', HELLO, FROM);
  };

  const face = c => `<div><div class="no"><span>${c.t == 'o' ? '구약' : '신약'}</span><span>${CARDS.indexOf(c) + 1}</span><span>${YEAR}</span></div><div class="pic">${art(c.id)}</div><h3>${c.n}</h3><p class="k">${c.k}</p><blockquote>${c.v}</blockquote><cite>${c.r}</cite><p class="pen">${link(sign)}</p></div>`;
  // 꼬마 양: 더빙한 글과 말풍선이 같아야 합니다. 글을 바꾸면 voice/의 녹음도 다시 만드세요.
  const LINES = { pick: '심부름 왔어요! 한 장 골라 보세요!', more: '한 장 더 골라 볼까요?', got1: '축하해요! 귀한 말씀을 받았어요!', got2: '우와, 정말 좋은 말씀이에요!', poke1: '메에에, 간지러워요!', poke2: '하나님은 당신을 사랑하세요!', mix: '섞어 섞어! 자, 다시 골라 보세요!', send: '편지는 제가 잘 전해 드릴게요!' };
  const looks = (el, eye, m) => el.querySelectorAll('.lamb').forEach(q => { q.dataset.eye = eye; q.dataset.m = m; });
  let mouth = 0;
  const speak = async (el, key) => { // 소리 크기에 맞춰 입을 움직인다
    const id = ++mouth; let last = 0; looks(el, 'happy', 2);
    const ok = await snd.say(key, t => { if (id != mouth || t - last < .07) return; last = t; const v = snd.level(); looks(el, 'happy', v > .16 ? 2 : v > .035 ? 1 : 0); });
    if (id == mouth) looks(el, 'happy', 2);
    return ok;
  };
  const say = (key, voice = true) => { $('talk').textContent = LINES[key]; const el = $('lamb'); el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); if (voice) return speak(el, key); looks(el, 'happy', 2); };
  setInterval(() => { if (snd.talking || document.hidden || calm) return; const [eye, m] = [['open', 0], ['open', 2], ['happy', 0], ['happy', 2], ['wink', 2]][rand(5)]; document.querySelectorAll('.face,#lamb').forEach(q => looks(q, eye, m)); }, 1700);
  const deal = (key, voice) => {
    snd.hush();
    let left = CARDS.map(c => c.id).filter(i => !round.includes(i));
    if (!left.length) { round = []; keep('word-round', round); left = CARDS.map(c => c.id); }
    hand = shuffle(left).slice(0, 7);
    const mid = (hand.length - 1) / 2;
    $('fan').innerHTML = hand.map((_, i) => `<button type="button" data-i="${i}" style="--i:${i - mid};--n:${i}" aria-label="${i + 1}번째 카드 뽑기">${art.back()}</button>`).join('');
    $('result').hidden = true; $('deal').hidden = false; $('note').textContent = '';
    say(key || (got.length ? 'more' : 'pick'), voice);
  };
  // 말씀 더빙: 구절과 축복의 글을 읽는 동안 그 글이 밝아진다
  const hear = async c => {
    const id = ++read, q = $('card').querySelector('blockquote'), b = $('bless');
    $('hear').textContent = '그만 듣기';
    const ok = await snd.say(c.id, t => { const second = t >= BLESS_AT[c.id] - .1; q.classList.toggle('on', !second); b.classList.toggle('on', second); });
    q.classList.remove('on'); if (id == read) { b.classList.remove('on'); $('hear').textContent = '말씀 듣기'; }
    return ok;
  };
  const show = c => {
    snd.hush(); now = c; $('deal').hidden = true; $('result').hidden = false; $('note').textContent = '';
    const el = $('card'); el.className = 'card'; el.innerHTML = face(c); void el.offsetWidth; el.classList.add('in');
    el.setAttribute('aria-label', `${c.n}, ${c.r}`);
    $('bless').textContent = (mail?.to ? mail.to + ', ' : '') + c.b;
    $('more').innerHTML = `<div><dt>${c.n}의 이야기</dt><dd>${c.s}</dd></div><div><dt>웨스트민스터 ${c.d[0]}</dt><dd>${c.d[1]}</dd></div>`;
    $('talk').textContent = `${c.n} 카드를 받았어요!`; looks($('lamb'), 'happy', 2);
  };
  const album = () => {
    $('got').textContent = `${CARDS.length}장 중 ${got.length}장 모았어요`;
    $('grid').innerHTML = CARDS.map(c => got.includes(c.id) ? `<button type="button" data-id="${c.id}" aria-label="${c.n} 카드 보기">${art(c.id)}<b>${c.n}</b></button>` : `<div class="no" role="img" aria-label="아직 뽑지 않은 카드">${art.back()}</div>`).join('');
  };
  const toCard = () => { $('table').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); $('card').focus({ preventScroll: true }); };
  const pick = async i => {
    if (busy || !hand[i]) return; busy = true;
    const c = CARDS.find(q => q.id == hand[i]), v = $('reveal');
    round.push(c.id); keep('word-round', round);
    if (!got.includes(c.id)) { got.push(c.id); keep('word-got', got); }
    snd.load(c.id); snd.play('whoosh');
    if (!calm) { v.hidden = false; v.classList.remove('off'); sky.play(2, 1.4); await Promise.race([Promise.all([wait(1700), speak(v, 'draw')]), wait(3600)]); v.classList.add('off'); }
    show(c); album(); toCard(); snd.play('chime');
    if (!calm) { [[.18, .3], [.82, .34], [.5, .16]].forEach(([a, b], k) => setTimeout(() => sky.burst(innerWidth * a, innerHeight * b, ['heart', 'star', 'glitter'][k], .8), 250 + k * 260)); await wait(900); v.hidden = true; }
    busy = false;
    if (now == c && !$('result').hidden && await hear(c) && now == c && !$('result').hidden) say(rand(2) ? 'got1' : 'got2');
  };

  // 카드 이미지 (1080×1740)
  const picture = async c => {
    const W = 1080, H = 1740, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = cv.getContext('2d');
    await Promise.all([['700 50px "Gowun Batang"', c.v + c.n + c.r + c.k], ['60px "Nanum Pen Script"', sign]].map(([f, t]) => document.fonts.load(f, t).catch(() => { })));
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art(c.id)); await img.decode();
    const box = (a, b, w, h, q) => { x.beginPath(); x.roundRect(a, b, w, h, q); };
    x.fillStyle = LOOKS[look].deep; x.fillRect(0, 0, W, H);
    x.fillStyle = '#f8efd8'; box(40, 40, W - 80, H - 80, 48); x.fill();
    x.strokeStyle = '#c9982f'; x.lineWidth = 5; box(62, 62, W - 124, H - 124, 34); x.stroke();
    x.save(); box(120, 150, 840, 900, 22); x.clip(); x.drawImage(img, 0, 9, 300, 321.43, 120, 150, 840, 900); x.restore();
    x.strokeStyle = '#b98a2c'; x.lineWidth = 9; box(120, 150, 840, 900, 22); x.stroke();
    x.fillStyle = '#33240f'; x.textBaseline = 'middle'; x.font = '34px "Gowun Batang",serif';
    x.textAlign = 'left'; x.fillText(c.t == 'o' ? '구약' : '신약', 124, 110); x.textAlign = 'right'; x.fillText(YEAR, 956, 110); x.textAlign = 'center'; x.fillText(CARDS.indexOf(c) + 1, 540, 110);
    x.font = '700 72px "Gowun Batang",serif'; x.fillText(c.n, 540, 1122);
    x.font = '34px "Gowun Batang",serif'; x.fillStyle = '#74571f'; x.fillText(c.k, 540, 1184);
    let s = 52, rows;
    for (; ; s -= 2) {
      x.font = `700 ${s}px "Gowun Batang",serif`; rows = ['']; const max = 830;
      for (const w of c.v.split(' ')) { const t = rows.at(-1) ? rows.at(-1) + ' ' + w : w; if (x.measureText(t).width > max) rows.push(w); else rows[rows.length - 1] = t; }
      if (rows.length * s * 1.45 <= 300 || s < 30) break;
    }
    x.fillStyle = '#33240f'; const top = 1376 - (rows.length - 1) * s * .725; rows.forEach((t, i) => x.fillText(t, 540, top + i * s * 1.45));
    x.fillStyle = '#a13a28'; x.font = '700 36px "Gowun Batang",serif'; x.fillText(c.r + ' (개역한글)', 540, 1565);
    x.fillStyle = '#155452'; x.font = '58px "Nanum Pen Script",cursive'; x.fillText(sign, 540, 1630);
    return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png'));
  };
  const words = c => `${c.n} · ${c.r}\n“${c.v}”\n\n${c.b}\n${sign}`;
  const copy = async t => { try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
  const guard = (id, f) => $(id).onclick = async () => { const b = $(id); if (b.disabled) return; b.disabled = true; try { await f(); } catch (e) { if (e?.name != 'AbortError') $('note').textContent = '지금은 할 수 없어요. 잠시 뒤 다시 눌러 주세요.'; } finally { b.disabled = false; } };
  guard('share', async () => {
    const file = new File([await picture(now)], `말씀카드-${now.n}.png`, { type: 'image/png' }), data = { files: [file], text: words(now) };
    if (navigator.canShare?.(data)) try { await navigator.share(data); return; } catch (e) { if (e.name == 'AbortError') return; }
    $('note').textContent = await copy(words(now)) ? '말씀을 복사했어요. 대화창에 붙여 넣어 나눠 보세요.' : '이 브라우저에서는 나눌 수 없어요. 이미지 저장을 써 보세요.';
  });
  guard('save', async () => {
    const data = await picture(now), filename = `말씀카드-${now.n}.png`;
    if (window.claude?.use) { const d = await Promise.race([claude.use('downloads'), wait(4000)]); if (!d) throw 0; await d.save({ filename, data }); }
    else { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(data), download: filename }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); }
    $('note').textContent = '카드 이미지를 저장했어요.';
  });

  // 보내기
  const pickOf = (id, list, on) => $(id).innerHTML = list.map((t, i) => `<label><input type="radio" name="${id}" id="${id}-${i}" value="${i}" ${i == on ? 'checked' : ''}><span>${t}</span></label>`).join('');
  pickOf('rel', rels, 0); pickOf('wish', wishes, 7);
  let n = 0;
  const form = () => ({ from: $('from').value.trim(), to: $('to').value.trim(), rel: +document.querySelector('[name=rel]:checked').value, wish: +document.querySelector('[name=wish]:checked').value, n });
  const draft = () => { const o = form(), all = LETTERS[rels[o.rel]].length; $('draft').innerHTML = sheet((o.to || '고마운 분') + '께', lines(o), o.from ? o.from + ' 드림' : FROM); $('count').textContent = `${rels[o.rel]} ${n + 1} / ${all}`; $('made').hidden = true; $('sent').textContent = ''; keep('word-from', o.from); };
  const turn = d => { const all = LETTERS[rels[form().rel]].length; n = (n + d + all) % all; draft(); };
  $('from').value = load('word-from', '').replace(/^(Moshua Choi|4laws\.life)$/, ''); // 예전에 저절로 채워진 이름은 지운다
  $('form').addEventListener('input', e => { if (e.target.id == 'link') return; if (e.target.name == 'rel') n = 0; draft(); });
  $('prev').onclick = () => turn(-1); $('fore').onclick = () => turn(1);
  const PREVIEW = 'https://claude.ai/artifact/2tEDiNbmoWizAbWA8fK14x'; // claude.ai 미리보기 주소. 다른 곳에 올리면 그곳 주소를 저절로 씁니다.
  $('form').onsubmit = e => { e.preventDefault(); const base = window.claude?.use && PREVIEW ? PREVIEW : location.href.split('#')[0]; $('link').value = base + pack(form()); $('made').hidden = false; $('link').focus(); $('link').select(); $('sent').textContent = LINES.send; speak($('lamb'), 'send'); };
  $('copy').onclick = async () => { $('sent').textContent = await copy($('link').value) ? '링크를 복사했어요. 카카오톡이나 문자에 붙여 넣어 보내세요.' : '링크를 길게 눌러 복사해 주세요.'; };

  $('fan').onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); };
  $('any').onclick = () => pick(rand(hand.length));
  $('mix').onclick = () => { snd.play('shuffle'); deal('mix'); };
  $('hear').onclick = () => { if ($('hear').textContent == '그만 듣기') return snd.hush(); if (!soundOn) flip(); hear(now); };
  $('next').onclick = () => { snd.play('shuffle'); deal('more'); $('hello').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); };
  $('grid').onclick = e => { const b = e.target.closest('button'); if (b && !busy) { const c = CARDS.find(c => c.id == b.dataset.id); show(c); toCard(); hear(c); } };
  let pokes = 0;
  $('lamb').onclick = () => { const r = $('lamb').getBoundingClientRect(); snd.play('baa'); sky.burst(r.x + r.width / 2, r.y + 20, 'heart', .6); say(pokes++ % 2 ? 'poke2' : 'poke1'); };
  addEventListener('pointermove', e => { const r = $('lamb').getBoundingClientRect(), f = (v, m) => Math.max(-m, Math.min(m, v / 60)); $('lamb').style.setProperty('--lx', f(e.clientX - r.x - r.width / 2, 4) + 'px'); $('lamb').style.setProperty('--ly', f(e.clientY - r.y - r.height / 2, 4) + 'px'); }, { passive: true });

  // 소리와 분위기
  let soundOn = load('word-sound', true);
  let musicOn = load('word-music', true);
  const tell = () => { $('music').textContent = musicOn ? '음악 켬' : '음악 끔'; $('music').setAttribute('aria-pressed', musicOn); $('sound').textContent = soundOn ? '소리 켬' : '소리 끔'; $('sound').setAttribute('aria-pressed', soundOn); snd.set(soundOn, soundOn, musicOn); };
  const flip = () => { soundOn = !soundOn; keep('word-sound', soundOn); tell(); };
  $('music').onclick = () => { musicOn = !musicOn; keep('word-music', musicOn); tell(); };
  $('sound').onclick = () => { flip(); snd.play('tap'); }; tell();
  $('looks').innerHTML = LOOKS.map((o, i) => `<label><input type="radio" name="look" id="look-${i}" value="${i}"><span><i style="background:linear-gradient(${o.sky[0]},${o.deep} 45%,${o.sky[1]})"><u style="background:${o.gold}"></u><s style="background:${o.awn}"></s><s style="background:${o.bg}"></s></i>${o.n}</span></label>`).join('');
  $('looks').onchange = e => { dress(+e.target.value); keep('word-look', look); $('made').hidden = true; sky.play(1.6, 1.5); };
  $('mood').onclick = () => $('moods').showModal();
  $('done').onclick = () => $('moods').close();
  $('moods').onclick = e => { if (e.target == $('moods')) $('moods').close(); };
  // 모든 단추의 효과음. 저마다 소리가 있는 단추는 뺀다
  const own = '#sound,.tap,#fan button,#any,#mix,#next,#lamb';
  document.addEventListener('click', e => { const ok = snd.wake(), b = e.target.closest('button,a'); ok.then(snd.music); if (b && !b.matches(own)) ok.then(() => snd.play(b.matches('#grid button,.turn button') ? 'page' : 'tap')); }, true);
  document.addEventListener('change', e => { if (e.target.type == 'radio') snd.play('soft'); });
  // 문서 안 이동은 주소(#)를 바꾸지 않아 받은 편지 링크가 그대로 남습니다.
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); $(a.getAttribute('href').slice(1)).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); } });
  const page = document.querySelectorAll('header,main,footer');
  const intro = () => { const v = $('intro'); stage = 0; v.classList.remove('party'); document.querySelector('.tap').textContent = '화면을 누르면 불꽃이 터져요'; page.forEach(q => q.inert = true); v.hidden = false; v.classList.remove('off'); document.body.classList.add('lock'); scrollTo(0, 0); sky.play(600, 1.7); document.querySelector('.tap').focus({ preventScroll: true }); };
  const enter = async () => { sky.stop(); page.forEach(q => q.inert = false); $('intro').classList.add('off'); document.body.classList.remove('lock'); await wait(calm ? 0 : 600); $('intro').hidden = true; if (!$('deal').hidden) say(got.length ? 'more' : 'pick'); };
  // 첫 터치: 피날레와 새해 인사. 한 번 더 누르면 바로 들어간다
  let stage = 0;
  $('intro').onclick = async e => {
    if (e.target.closest('a')) return;
    if (stage == 2) return; if (stage == 1 || calm) { stage = 2; return enter(); }
    stage = 1; document.querySelector('.tap').textContent = '새해 복 많이 받으세요!'; await snd.wake(); snd.load('hi', 'pick', 'more', 'draw');
    sky.burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 'glitter', 1.2); sky.finale(); $('intro').classList.add('party');
    wait(500).then(() => stage == 1 && speak($('intro'), 'hi')); await wait(3900); if (stage == 1) { stage = 2; enter(); }
  };
  sky.onjolt(() => { if ($('intro').hidden) return; const s = document.querySelector('#intro strong'); s.classList.remove('jolt'); void s.offsetWidth; s.classList.add('jolt'); });
  $('again').onclick = () => { snd.hush(); intro(); };
  addEventListener('hashchange', () => { open(); if (now && !$('result').hidden) show(now); if (mail) intro(); });
  document.querySelectorAll('.face').forEach(q => q.innerHTML = art.lamb(1));
  $('lamb').innerHTML = art.lamb(1);
  let li = 0; document.querySelector('#intro strong').innerHTML = ['새해', '복 많이', '받으세요!'].map(t => `<span class="ln">${[...t].map(q => q == ' ' ? ' ' : `<span style="--n:${li++}">${q}</span>`).join('')}</span>`).join('');
  document.querySelector('.stamp span').innerHTML = art.lamb(0);
  dress(look); open(); deal('', false); album(); draft(); intro();
}
