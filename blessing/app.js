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
  const rels = Object.keys(LETTERS), wishes = Object.keys(WISHES); // 링크의 번호는 이 순서다
  const ids = new Set(CARDS.map(c => c.id));
  // 언어: 주소의 ?lang= → 전에 고른 언어 → 받은 편지(한국어) → 기기 언어. 영어 글은 en.js에 있다
  const KO = {
    FROM, HELLO, LINES: { hi: '새해 복 많이 받으세요!', draw: '올해 당신의 말씀은…', pick: '심부름 왔어요! 한 장 골라 보세요!', more: '한 장 더 골라 볼까요?', got1: '축하해요! 귀한 말씀을 받았어요!', got2: '우와, 정말 좋은 말씀이에요!', poke1: '메에에, 간지러워요!', poke2: '하나님은 당신을 사랑하세요!', mix: '섞어 섞어! 자, 다시 골라 보세요!', send: '편지는 제가 잘 전해 드릴게요!' },
    CARDS: Object.fromEntries(CARDS.map(c => [c.id, c])), LETTERS: Object.entries(LETTERS), WISHES: Object.entries(WISHES), LOOKS: LOOKS.map(o => o.n), COINS: ['은혜', '평강', '소망', '사랑', '기쁨', '감사'],
    PAGE: Object.fromEntries([...document.querySelectorAll('[data-t]')].map(q => [q.dataset.t, q.innerHTML])),
    UI: {
      toLine: a => a + '께', gift: a => a + ' 말씀 카드 보내기', giftMsg: a => a + ' 말씀 카드를 보내 드려요', qr: '이 카드 보내기', born: '카드가 생성된 때',
      left: '상자를 왼쪽으로 돌리기', right: '상자를 오른쪽으로 돌리기', fromPh: '예: Moshua 집사', toPh: '예: 김집사님', lamb: '꼬마 양 쓰다듬기', prev: '이전 편지', fore: '다음 편지',
      tap: '화면을 누르면 불꽃이 터져요', party: '새해 복 많이 받으세요!', intro: ['새해', '복 많이', '받으세요!'],
      musicOn: '음악 켬', musicOff: '음악 끔', soundOn: '소리 켬', soundOff: '소리 끔', hear: '말씀 듣기', stop: '그만 듣기',
      ot: '구약', nt: '신약', bible: '개역한글',
      fail: '지금은 할 수 없어요. 잠시 뒤 다시 눌러 주세요.', copied: '말씀을 복사했어요. 대화창에 붙여 넣어 나눠 보세요.', noShare: '이 브라우저에서는 나눌 수 없어요. 이미지 저장을 써 보세요.', saved: '카드 이미지를 저장했어요.',
      linkCopied: '링크를 복사했어요. 카카오톡이나 문자에 붙여 넣어 보내세요.', linkHold: '링크를 길게 눌러 복사해 주세요.', unseen: '아직 뽑지 않은 카드',
      sign: a => a + ' 드림', dear: a => (a || '고마운 분') + '께', forYou: a => a + ', ', draw: i => i + '번째 카드 뽑기', got: a => a + ' 카드를 받았어요!',
      story: a => a + '의 이야기', wcs: a => '웨스트민스터 ' + a, count: (a, b) => `${a}장 중 ${b}장 모았어요`, view: a => a + ' 카드 보기', file: a => `말씀카드-${a}.png`,
    },
  };
  const asked = new URLSearchParams(location.search).get('lang'), known = { ko: KO, en: EN };
  let lang = [asked, load('word-lang', '')].find(l => Object.hasOwn(known, l)) || (/^#[mc]-/.test(location.hash) || (navigator.languages || [navigator.language]).some(l => /^ko/i.test(l)) ? 'ko' : 'en');
  let L = known[lang], U = L.UI;
  const tr = c => L.CARDS[c.id], voice = n => lang == 'en' ? 'en/' + n : n;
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
  const lines = o => [...L.LETTERS[o.rel][1][o.n], L.WISHES[o.wish][1]];
  const sheet = (to, body, sign) => `<p>${esc(to)}</p>` + body.map(t => `<p>${esc(t)}</p>`).join('') + `<div class="gap"></div><p>${link(sign)}</p>`;
  // 분위기 13가지 (looks.js). 고르지 않았으면 마지막의 '새해 등불'
  let look = load('word-look', LOOKS.length - 1); if (!LOOKS[look]) look = LOOKS.length - 1;
  const dress = i => {
    look = i; const o = LOOKS[i], s = document.body.style;
    s.setProperty('--box', o.box);
    sky.look(o); const r = $('look-' + i); if (r) r.checked = true;
  };
  // 편지(#m-)나 QR(#c-인물.보낸이름)로 받은 카드. QR의 이름은 base64url로 담는다
  let mail, sign, to = '', gift = null;
  const ungift = h => {
    const m = /^#c-([a-z]+)(?:\.([\w-]+))?$/.exec(h), c = m && CARDS.find(q => q.id == m[1]); if (!c) return null;
    try { return { c, from: m[2] ? new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), q => q.charCodeAt(0))).slice(0, 20) : '' }; } catch { return { c, from: '' }; }
  };
  const SITE = 'https://happynewyear2027.4laws.life/'; // 편지와 QR 링크는 어디서 만들든 이 주소로 시작한다
  const giftLink = c => { const n = $('from').value.trim(); return SITE + (lang == 'en' ? 'en/' : '') + '#c-' + c.id + (n ? '.' + btoa(String.fromCharCode(...new TextEncoder().encode(n))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '') : ''); };
  const open = () => {
    mail = unpack(location.hash); gift = ungift(location.hash); const from = mail?.from || gift?.from; to = mail?.to || ''; sign = from ? U.sign(from) : L.FROM;
    names();
    document.querySelector('.sign').innerHTML = esc(mail?.to ? (lang == 'en' ? U.forYou(mail.to) : U.dear(mail.to) + ', ') : '') + link(sign);
    if (LOOKS[mail?.mood]) dress(mail.mood);
    $('mail').innerHTML = mail ? sheet(U.dear(mail.to), lines(mail), sign) : sheet(U.dear(), L.HELLO, L.FROM);
  };

  // 카드 상자에도 보낸 사람과 받는 분을 적는다
  const names = () => document.querySelectorAll('#box .f1,#box .f2').forEach(q => { q.querySelector('.who2')?.remove(); q.classList.toggle('named', !!(mail || gift?.from)); if (mail || gift?.from) q.insertAdjacentHTML('beforeend', `<em class="pen who2">${to ? `<i>${esc(U.toLine(to))}</i>` : ''}<i>${esc(sign)}</i></em>`); });
  // 카드가 생성된 때. 뽑을 때마다 새로 찍고 이 기기에 남긴다
  let born = load('word-born', {});
  const stamp = t => { const d = new Date(t), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}.${z(d.getMonth() + 1)}.${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}:${z(d.getSeconds())}`; };
  const mint = c => { born[c.id] = Date.now(); keep('word-born', born); };
  // 카드: 앞면은 그림 위에 반투명한 글(이름·말씀·구절·받는 분·보낸 사람), 뒷면은 움직이는 이야기와 생성 시각, QR. 축복의 글은 카드 옆(#word)에 있다
  const long = c => { const n = tr(c).v.length / (lang == 'en' ? 1.9 : 1); return n > 52 ? 'long' : n > 34 ? 'mid' : ''; };
  const face = c => `<div class="turner">${[-6, -3, 0, 3, 6].map(z => `<div class="slab" style="--z:${z}px"></div>`).join('')}<div class="front"><div class="pic">${art(c.id)}</div><div class="cap"><h3>${tr(c).n}</h3><p>${tr(c).k}</p><blockquote class="${long(c)}">${tr(c).v}</blockquote><cite>${tr(c).r}</cite><p class="pen names"><span>${to ? esc(U.toLine(to)) : ''}</span><span>${link(sign)}</span></p></div></div><div class="rear" inert><div class="plate"></div><div class="story"></div><div class="foot"><p class="tale"></p><div class="low"><div>${to ? `<p class="pen">${esc(U.toLine(to))}</p>` : ''}<p class="pen">${esc(sign)}</p><p class="born"><time title="${U.born}" datetime="${new Date(born[c.id]).toISOString()}">${stamp(born[c.id])}</time><span>${c.t == 'o' ? U.ot : U.nt} ${CARDS.indexOf(c) + 1}/${CARDS.length}</span></p></div><button class="qr" type="button" aria-label="${U.qr}">${qr.svg(giftLink(c))}<b>${U.qr}</b></button></div></div></div></div>`;
  // 뒷면 이야기: 세 장면이 차례로 바뀐다. 뒤집혀 있을 때만 움직인다
  let scene = 0, reel = 0;
  const tell3 = i => { const q = $('card').querySelector('.rear'); if (!q || !now) return; scene = i % story.count(now.id); q.querySelector('.story').innerHTML = `<div class="shot">${story.draw(now.id, scene)}</div><p class="dots">${Array.from({ length: story.count(now.id) }, (_, k) => `<i${k == scene ? ' class="on"' : ''}></i>`).join('')}</p>`; q.querySelector('.tale').textContent = story.text(now.id, scene, lang); };
  const turnOver = on => { const k = $('card'); k.classList.toggle('over', on); k.querySelector('.front').inert = on; k.querySelector('.rear').inert = !on; clearInterval(reel); if (on) { tell3(0); reel = setInterval(() => { if (!document.hidden && !$('gift').open) tell3(scene + 1); }, 5600); } };
  // 꼬마 양: 더빙한 글과 말풍선이 같아야 합니다. 글(KO.LINES, en.js의 LINES)을 바꾸면 voice/의 녹음도 다시 만드세요.
  const looks = (el, eye, m) => el.querySelectorAll('.lamb').forEach(q => { q.dataset.eye = eye; q.dataset.m = m; });
  let mouth = 0;
  const speak = async (el, key) => { // 소리 크기에 맞춰 입을 움직인다
    const id = ++mouth; let last = 0; looks(el, 'happy', 2);
    const ok = await snd.say(voice(key), t => { if (id != mouth || t - last < .07) return; last = t; const v = snd.level(); looks(el, 'happy', v > .16 ? 2 : v > .035 ? 1 : 0); });
    if (id == mouth) looks(el, 'happy', 2);
    return ok;
  };
  let talk = () => ''; // 말풍선의 글. 언어를 바꾸면 다시 부른다
  const tellTalk = f => { talk = f; $('talk').textContent = f(); };
  const say = (key, aloud = true) => { tellTalk(() => L.LINES[key]); const el = $('lamb'); el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); if (aloud) return speak(el, key); looks(el, 'happy', 2); };
  setInterval(() => { if (snd.talking || document.hidden || calm) return; const [eye, m] = [['open', 0], ['open', 2], ['happy', 0], ['happy', 2], ['wink', 2]][rand(5)]; document.querySelectorAll('.face,#lamb').forEach(q => looks(q, eye, m)); }, 1700);
  const deal = (key, aloud) => {
    snd.hush();
    let left = CARDS.map(c => c.id).filter(i => !round.includes(i));
    if (!left.length) { round = []; keep('word-round', round); left = CARDS.map(c => c.id); }
    hand = shuffle(left).slice(0, 7);
    const mid = (hand.length - 1) / 2;
    $('fan').innerHTML = hand.map((_, i) => `<button type="button" data-i="${i}" style="--i:${i - mid};--n:${i}" aria-label="${U.draw(i + 1)}">${art.back()}</button>`).join('');
    $('result').hidden = true; $('deal').hidden = false; $('note').textContent = '';
    say(key || (got.length ? 'more' : 'pick'), aloud);
  };
  // 말씀 더빙: 구절과 축복의 글을 읽는 동안 그 글이 밝아진다
  let reading = false;
  const hear = async c => {
    const id = ++read, q = $('card').querySelector('blockquote'), b = $('bless');
    reading = true; $('hear').textContent = U.stop;
    const at = (lang == 'en' ? BLESS_AT_EN : BLESS_AT)[c.id], ok = await snd.say(voice(c.id), t => { const second = t >= at - .1; q.classList.toggle('on', !second); b.classList.toggle('on', second); });
    q.classList.remove('on'); if (id == read) { b.classList.remove('on'); reading = false; $('hear').textContent = U.hear; }
    return ok;
  };
  const fill = c => {
    const w = tr(c), over = $('card').classList.contains('over'); if (!born[c.id]) mint(c);
    $('card').innerHTML = face(c); turnOver(over);
    $('card').setAttribute('aria-label', `${w.n}, ${w.r}`);
    $('bless').textContent = (to ? (lang == 'en' ? to + ': ' : U.forYou(to)) : '') + w.b;
    $('more').innerHTML = `<div><dt>${U.story(w.n)}</dt><dd>${w.s}</dd></div><div><dt>${U.wcs(w.d[0])}</dt><dd>${w.d[1]}</dd></div>`;
  };
  const show = c => {
    snd.hush(); now = c; $('deal').hidden = true; $('result').hidden = false; $('note').textContent = '';
    const el = $('card'); el.className = 'card'; now = c; fill(c); void el.offsetWidth; el.classList.add('in');
    tellTalk(() => U.got(tr(c).n)); looks($('lamb'), 'happy', 2);
  };
  const album = () => {
    $('got').textContent = U.count(CARDS.length, got.length);
    $('grid').innerHTML = CARDS.map(c => got.includes(c.id) ? `<button type="button" data-id="${c.id}" aria-label="${U.view(tr(c).n)}">${art(c.id)}<b>${tr(c).n.replace('The ', '')}</b></button>` : `<div class="no" role="img" aria-label="${U.unseen}">${art.back()}</div>`).join('');
  };
  const toCard = () => { $('table').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); $('card').focus({ preventScroll: true, focusVisible: false }); };
  const pick = async i => {
    if (busy || !hand[i]) return; busy = true;
    const c = CARDS.find(q => q.id == hand[i]);
    round.push(c.id); await bring(c);
  };
  // 뽑거나 QR로 받은 카드를 보여 준다
  const bring = async c => {
    busy = true; const v = $('reveal'); mint(c); keep('word-round', round);
    if (!got.includes(c.id)) { got.push(c.id); keep('word-got', got); }
    snd.load(voice(c.id)); snd.play('whoosh');
    if (!calm) { v.hidden = false; v.classList.remove('off'); sky.play(2, 1.4); await Promise.race([Promise.all([wait(1700), speak(v, 'draw')]), wait(3600)]); v.classList.add('off'); }
    show(c); album(); toCard(); snd.play('chime');
    if (!calm) { [[.18, .3], [.82, .34], [.5, .16]].forEach(([a, b], k) => setTimeout(() => sky.burst(innerWidth * a, innerHeight * b, ['heart', 'star', 'glitter'][k], .8), 250 + k * 260)); await wait(900); v.hidden = true; }
    busy = false;
    if (now == c && !$('result').hidden && await hear(c) && now == c && !$('result').hidden) say(rand(2) ? 'got1' : 'got2');
  };

  // 카드 이미지 (1080×1740)
  const picture = async o => {
    const c = { ...o, ...tr(o) };
    const W = 1080, E = to ? 64 : 0, H = 1740 + E, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = cv.getContext('2d');
    const F = '"Hanken Grotesk","Gothic A1",sans-serif', box = LOOKS[look].box;
    await Promise.all([['700 50px "Gothic A1"', c.v + c.n + c.r + c.k], ['700 50px "Hanken Grotesk"', 'Aa'], ['500 50px "Gothic A1"', c.k + c.r], ['60px "Nanum Pen Script"', sign + to]].map(([f, t]) => document.fonts.load(f, t).catch(() => { })));
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art(c.id)); await img.decode();
    const light = x.createRadialGradient(540, 700, 0, 540, 700, 1250); light.addColorStop(0, '#33383a'); light.addColorStop(.5, '#1b1e1e'); light.addColorStop(1, '#111312');
    x.fillStyle = light; x.fillRect(0, 0, W, H);
    x.save(); x.beginPath(); x.roundRect(60, 60, 960, 960, 44); x.clip(); x.drawImage(img, 0, 20, 300, 300, 60, 60, 960, 960); x.restore();
    const fit = (t, size, w, max) => { do x.font = `${w} ${size}px ${F}`; while (x.measureText(t).width > max && (size -= 2) > 20); };
    x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = '#fff'; fit(c.n, 92, 700, 960); x.fillText(c.n, 60, 1138);
    x.fillStyle = '#b9c0bd'; fit(c.k, 36, 500, 960); x.fillText(c.k, 62, 1196);
    let s = 62, rows;
    for (; ; s -= 2) {
      x.font = `700 ${s}px ${F}`; rows = [''];
      for (const w of c.v.split(' ')) { const t = rows.at(-1) ? rows.at(-1) + ' ' + w : w; if (x.measureText(t).width > 960) rows.push(w); else rows[rows.length - 1] = t; }
      if (rows.length * s * 1.28 <= 340 || s < 30) break;
    }
    x.fillStyle = '#fff'; rows.forEach((t, i) => x.fillText(t, 60, 1262 + s * .8 + i * s * 1.28));
    x.fillStyle = box; x.font = `700 38px ${F}`; x.fillText(`${c.r} (${U.bible})`, 60, 1672 + E);
    x.fillStyle = '#fff'; x.textAlign = 'right'; x.font = '56px "Nanum Pen Script",cursive'; x.fillText(sign, 1020, 1674 + E); if (to) { x.fillStyle = '#b9c0bd'; x.fillText(U.toLine(to), 1020, 1674); }
    return new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/png'));
  };
  const words = o => { const c = tr(o); return `${c.n} · ${c.r}\n“${c.v}”\n\n${c.b}\n${sign}`; };
  // 안드로이드 앱(mobile/android)에서는 저장·나누기·복사를 휴대폰 기능으로 한다
  const native = window.WordNative, b64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = no; r.readAsDataURL(f); });
  const copy = async t => { if (native) { native.copy(t); return true; } try { await navigator.clipboard.writeText(t); return true; } catch { return false; } };
  const guard = (id, f) => $(id).onclick = async () => { const b = $(id); if (b.disabled) return; b.disabled = true; try { await f(); } catch (e) { if (e?.name != 'AbortError') $('note').textContent = U.fail; } finally { b.disabled = false; } };
  guard('share', async () => {
    const file = new File([await picture(now)], U.file(tr(now).n), { type: 'image/png' }), data = { files: [file], text: words(now) };
    if (native) { if (!native.share(await b64(file), file.name, data.text)) throw 0; return; }
    if (navigator.canShare?.(data)) try { await navigator.share(data); return; } catch (e) { if (e.name == 'AbortError') return; }
    $('note').textContent = await copy(words(now)) ? U.copied : U.noShare;
  });
  guard('save', async () => {
    const data = await picture(now), filename = U.file(tr(now).n);
    if (native) { if (!native.save(await b64(data), filename)) throw 0; }
    else if (window.claude?.use) { const d = await Promise.race([claude.use('downloads'), wait(4000)]); if (!d) throw 0; await d.save({ filename, data }); }
    else { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(data), download: filename }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); }
    $('note').textContent = U.saved;
  });

  // 보내기
  const pickOf = (id, list, on, order = [...list.keys()]) => $(id).innerHTML = order.map(i => [list[i], i]).map(([t, i]) => `<label><input type="radio" name="${id}" id="${id}-${i}" value="${i}" ${i == on ? 'checked' : ''}><span>${t}</span></label>`).join('');
  const chips = (a, b) => { pickOf('rel', L.LETTERS.map(q => q[0]), a, REL_ORDER); pickOf('wish', L.WISHES.map(q => q[0]), b); }; chips(0, 7);
  let n = 0;
  const form = () => ({ from: $('from').value.trim(), to: $('to').value.trim(), rel: +document.querySelector('[name=rel]:checked').value, wish: +document.querySelector('[name=wish]:checked').value, n });
  const draft = () => { const o = form(), all = LETTERS[rels[o.rel]].length; $('draft').innerHTML = sheet(U.dear(o.to), lines(o), o.from ? U.sign(o.from) : L.FROM); $('count').textContent = `${L.LETTERS[o.rel][0]} ${n + 1} / ${all}`; $('made').hidden = true; $('sent').textContent = ''; keep('word-from', o.from); const q = now && $('card').querySelector('.qr svg'); if (q) q.outerHTML = qr.svg(giftLink(now)); };
  const turn = d => { const all = LETTERS[rels[form().rel]].length; n = (n + d + all) % all; draft(); };
  $('from').value = load('word-from', '').replace(/^(Moshua Choi|4laws\.life)$/, ''); // 예전에 저절로 채워진 이름은 지운다
  $('form').addEventListener('input', e => { if (e.target.id == 'link') return; if (e.target.name == 'rel') n = 0; draft(); });
  $('prev').onclick = () => turn(-1); $('fore').onclick = () => turn(1);
  $('form').onsubmit = e => { e.preventDefault(); $('link').value = SITE + (lang == 'en' ? 'en/' : '') + pack(form()); $('made').hidden = false; $('link').focus(); $('link').select(); $('sent').textContent = L.LINES.send; speak($('lamb'), 'send'); };
  $('copy').onclick = async () => { $('sent').textContent = await copy($('link').value) ? U.linkCopied : U.linkHold; };

  $('fan').onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); };
  $('any').onclick = () => pick(rand(hand.length));
  $('first').onclick = () => { if (busy) return; if ($('deal').hidden) deal('more', false); pick(rand(hand.length)); };
  const flipCard = e => { if (e.target.closest('.qr')) return openGift(); if (!busy && now && !e.target.closest('a')) turnOver(!$('card').classList.contains('over')); };
  // 카드를 손끝 쪽으로 기울인다 (2.5D). 손을 떼면 혼자 천천히 흔들린다
  $('card').onpointermove = e => { if (calm || e.pointerType == 'touch') return; const q = $('card').getBoundingClientRect(), t = $('card').querySelector('.turner'); $('card').classList.add('hand'); t.style.setProperty('--tx', ((e.clientX - q.x) / q.width * 2 - 1).toFixed(3)); t.style.setProperty('--ty', ((e.clientY - q.y) / q.height * 2 - 1).toFixed(3)); };
  $('card').onpointerleave = () => { $('card').classList.remove('hand'); const t = $('card').querySelector('.turner'); t?.style.removeProperty('--tx'); t?.style.removeProperty('--ty'); };
  // QR로 보내기
  const openGift = () => { $('gift-t').textContent = U.gift(tr(now).n); $('gift-qr').innerHTML = qr.svg(giftLink(now)); $('gift-n').textContent = ''; $('gift').showModal(); };
  $('gift-x').onclick = () => $('gift').close(); $('gift').onclick = e => { if (e.target == $('gift')) $('gift').close(); };
  $('gift-copy').onclick = async () => { $('gift-n').textContent = await copy(giftLink(now)) ? U.linkCopied : U.linkHold; };
  $('gift-go').onclick = async () => { const text = U.giftMsg(tr(now).n) + '\n' + giftLink(now); if (native?.send) return native.send(text); if (navigator.share) try { return await navigator.share({ text }); } catch (e) { if (e.name == 'AbortError') return; } $('gift-copy').click(); };
  $('flip').onclick = flipCard; $('card').onclick = flipCard;
  // 첫 화면의 상자: 단추로 반의반 바퀴씩, 끌면 손을 따라 돈다
  let deg = -32, grab = null;
  const spin = d => $('box').style.setProperty('--deg', (deg += d) + 'deg');
  $('left').onclick = () => spin(-90); $('right').onclick = () => spin(90);
  $('stage').onpointerdown = e => { grab = e.clientX; $('stage').setPointerCapture(e.pointerId); $('box').classList.add('held'); };
  $('stage').onpointermove = e => { if (grab === null) return; spin((e.clientX - grab) * .5); grab = e.clientX; };
  $('stage').onpointerup = $('stage').onpointercancel = () => { grab = null; $('box').classList.remove('held'); };
  $('mix').onclick = () => { snd.play('shuffle'); deal('mix'); };
  $('hear').onclick = () => { if (reading) return snd.hush(); if (!soundOn) flip(); hear(now); };
  $('next').onclick = () => { snd.play('shuffle'); deal('more'); $('hello').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); };
  $('grid').onclick = e => { const b = e.target.closest('button'); if (b && !busy) { const c = CARDS.find(c => c.id == b.dataset.id); show(c); toCard(); hear(c); } };
  let pokes = 0;
  $('lamb').onclick = () => { const r = $('lamb').getBoundingClientRect(); snd.play('baa'); sky.burst(r.x + r.width / 2, r.y + 20, 'heart', .6); say(pokes++ % 2 ? 'poke2' : 'poke1'); };
  addEventListener('pointermove', e => { const r = $('lamb').getBoundingClientRect(), f = (v, m) => Math.max(-m, Math.min(m, v / 60)); $('lamb').style.setProperty('--lx', f(e.clientX - r.x - r.width / 2, 4) + 'px'); $('lamb').style.setProperty('--ly', f(e.clientY - r.y - r.height / 2, 4) + 'px'); }, { passive: true });

  // 소리와 분위기
  let soundOn = load('word-sound', true);
  let musicOn = load('word-music', true);
  const aloud = () => { if (mail || gift) soundOn = musicOn = true; }; // 주고받은 카드는 늘 음악과 소리를 켠 채로 연다
  const tell = () => { $('music').textContent = musicOn ? U.musicOn : U.musicOff; $('music').setAttribute('aria-pressed', musicOn); $('sound').textContent = soundOn ? U.soundOn : U.soundOff; $('sound').setAttribute('aria-pressed', soundOn); snd.set(soundOn, soundOn, musicOn); };
  const flip = () => { soundOn = !soundOn; keep('word-sound', soundOn); tell(); };
  $('music').onclick = () => { musicOn = !musicOn; keep('word-music', musicOn); tell(); };
  $('sound').onclick = () => { flip(); snd.play('tap'); }; tell();
  $('looks').innerHTML = LOOKS.map((o, i) => `<label><input type="radio" name="look" id="look-${i}" value="${i}"><span><i style="--box:${o.box}"></i><b>${L.LOOKS[i]}</b></span></label>`).join('');
  $('looks').onchange = e => { dress(+e.target.value); keep('word-look', look); $('made').hidden = true; sky.play(1.6, 1.5); };
  $('mood').onclick = () => $('moods').showModal();
  $('done').onclick = () => $('moods').close();
  $('moods').onclick = e => { if (e.target == $('moods')) $('moods').close(); };
  // 모든 단추의 효과음. 저마다 소리가 있는 단추는 뺀다
  const own = '#sound,.qr,#lang button,.tap,#fan button,#any,#first,#mix,#next,#lamb';
  document.addEventListener('click', e => { const ok = snd.wake(), b = e.target.closest('button,a'); ok.then(snd.music); if (b && !b.matches(own)) ok.then(() => snd.play(b.matches('#grid button,.turn button,#flip,#spin button') ? 'page' : 'tap')); }, true);
  document.addEventListener('change', e => { if (e.target.type == 'radio') snd.play('soft'); });
  // 문서 안 이동은 주소(#)를 바꾸지 않아 받은 편지 링크가 그대로 남습니다.
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); $(a.getAttribute('href').slice(1)).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); } });
  // 메신저 안 브라우저라면 휴대폰의 브라우저로 여는 길을 보여 준다. 받은 편지(#)도 그대로 넘어간다
  const outside = () => {
    const ua = navigator.userAgent, u = location.href; if (native) return '';
    if (/KAKAOTALK/i.test(ua)) return 'kakaotalk://web/openExternal?url=' + encodeURIComponent(u);
    if (/\bLine\//i.test(ua)) { const q = new URL(u); q.searchParams.set('openExternalBrowser', '1'); return q.href; }
    if (/Android/.test(ua) && /; wv\)|FBAN|FBAV|Instagram|NAVER\(|DaumApps/.test(ua)) return `intent://${u.replace(/^https?:\/\//, '')}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;end`;
    return '';
  };
  document.querySelectorAll('.out').forEach(q => { const to = outside(); q.hidden = !to; if (to) { q.href = to; q.addEventListener('click', () => { q.href = outside(); snd.hush(); }, true); } });
  const page = document.querySelectorAll('header,main,footer');
  const intro = () => { const v = $('intro'); stage = 0; v.classList.remove('party'); document.querySelector('.tap').textContent = U.tap; page.forEach(q => q.inert = true); v.hidden = false; v.classList.remove('off'); document.body.classList.add('lock'); scrollTo(0, 0); sky.play(600, 1.7); document.querySelector('.tap').focus({ preventScroll: true }); };
  const enter = async () => { sky.stop(); page.forEach(q => q.inert = false); $('intro').classList.add('off'); document.body.classList.remove('lock'); await wait(calm ? 0 : 600); $('intro').hidden = true; spin(360); if (gift) { const c = gift.c; await wait(calm ? 0 : 500); if (!round.includes(c.id)) round.push(c.id); return bring(c); } if (!$('deal').hidden) say(got.length ? 'more' : 'pick'); };
  // 첫 터치: 피날레와 새해 인사. 한 번 더 누르면 바로 들어간다
  let stage = 0;
  $('intro').onclick = async e => {
    if (e.target.closest('a')) return;
    if (stage == 2) return; if (stage == 1 || calm) { stage = 2; return enter(); }
    stage = 1; document.querySelector('.tap').textContent = U.party; await snd.wake(); snd.load(...['hi', 'pick', 'more', 'draw'].map(voice));
    sky.burst(e.clientX || innerWidth / 2, e.clientY || innerHeight / 2, 'glitter', 1.2); sky.finale(); $('intro').classList.add('party');
    wait(500).then(() => stage == 1 && speak($('intro'), 'hi')); await wait(3900); if (stage == 1) { stage = 2; enter(); }
  };
  sky.onjolt(() => { if ($('intro').hidden) return; const s = document.querySelector('#intro strong'); s.classList.remove('jolt'); void s.offsetWidth; s.classList.add('jolt'); });
  addEventListener('hashchange', () => { open(); aloud(); tell(); if (now && !$('result').hidden) show(now); if (mail || gift) intro(); });
  document.querySelectorAll('.face').forEach(q => q.innerHTML = art.lamb(1));
  $('lamb').innerHTML = art.lamb(1);
  document.querySelector('.stamp span').innerHTML = art.lamb(0);
  // 언어 바꾸기: 새로 고치지 않고 보이는 글만 바꾼다. 뽑은 카드와 적던 이름은 그대로 남는다
  const tongue = l => {
    lang = l; L = known[l]; U = L.UI; document.documentElement.lang = l;
    document.querySelectorAll('[data-t]').forEach(q => q.innerHTML = L.PAGE[q.dataset.t]);
    document.querySelectorAll('#lang button').forEach(q => q.setAttribute('aria-pressed', q.dataset.l == l));
    $('from').placeholder = U.fromPh; $('to').placeholder = U.toPh;
    $('box').querySelector('.f1').innerHTML = `${art.lid()}<b>${L.PAGE.h1}</b>`; $('box').querySelector('.f2').innerHTML = `${art.base()}<b>${L.PAGE.h1}</b>`;
    for (const i of ['lamb', 'prev', 'fore', 'left', 'right']) $(i).setAttribute('aria-label', U[i]);
    const s = document.querySelector('#intro strong'); let li = 0; s.setAttribute('aria-label', U.party);
    s.innerHTML = U.intro.map(t => `<span class="ln">${[...t].map(q => q == ' ' ? ' ' : `<span style="--n:${li++}">${q}</span>`).join('')}</span>`).join('');
    document.querySelector('.tap').textContent = stage ? U.party : U.tap;
    LOOKS.forEach((_, i) => document.querySelector(`#look-${i}+span b`).textContent = L.LOOKS[i]);
    document.querySelectorAll('#fan button').forEach((q, i) => q.setAttribute('aria-label', U.draw(i + 1)));
    sky.words(L.COINS); $('hear').textContent = U.hear; $('note').textContent = ''; $('talk').textContent = talk();
    const o = form(); chips(o.rel, o.wish); tell(); open(); if (now) { $('card').classList.remove('in'); fill(now); } album(); draft();
  };
  $('lang').onclick = e => {
    const l = e.target.closest('button')?.dataset.l; if (!l || l == lang) return;
    snd.hush(); keep('word-lang', l); tongue(l); snd.wake().then(() => snd.play('tap'));
    if (asked) try { const u = new URL(location.href); u.searchParams.delete('lang'); history.replaceState(null, '', u); } catch { }
  };
  dress(look); open(); aloud(); deal('', false); tongue(lang); intro();
}
