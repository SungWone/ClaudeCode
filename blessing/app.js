{
  const $ = i => document.getElementById(i), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } };
  const rand = n => { const b = new Uint32Array(1), top = 4294967296 - 4294967296 % n; do crypto.getRandomValues(b); while (b[0] >= top); return b[0] % n; };
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = rand(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const rels = Object.keys(LETTERS), wishes = Object.keys(WISHES);
  const ids = new Set(CARDS.map(c => c.id));
  let got = load('word-got', []).filter(i => ids.has(i)), round = load('word-round', []).filter(i => ids.has(i)), now = null, hand = [], busy = false;

  // 링크: #m-(16진수). 이름과 편지 번호만 담고 서버에는 보내지 않습니다.
  const pack = o => '#m-' + [...new TextEncoder().encode(JSON.stringify([o.from, o.to, o.rel, o.n, o.wish]))].map(b => b.toString(16).padStart(2, '0')).join('');
  const unpack = h => {
    const m = /^#m-((?:[0-9a-f]{2})+)$/.exec(h); if (!m) return null;
    try {
      const [from, to, rel, n, wish] = JSON.parse(new TextDecoder().decode(Uint8Array.from(m[1].match(/../g), q => parseInt(q, 16))));
      if (!LETTERS[rels[rel]]?.[n] || !WISHES[wishes[wish]]) return null;
      return { from: String(from).slice(0, 20), to: String(to).slice(0, 20), rel, n, wish };
    } catch { return null; }
  };
  const lines = o => [...LETTERS[rels[o.rel]][o.n], WISHES[wishes[o.wish]]];
  const sheet = (to, body, sign) => `<p>${esc(to)}</p>` + body.map(t => `<p>${esc(t)}</p>`).join('') + `<div class="gap"></div><p>${esc(sign)}</p>`;
  let mail, sign;
  const open = () => {
    mail = unpack(location.hash); sign = mail?.from ? mail.from + ' 드림' : FROM;
    document.querySelector('.sign').textContent = (mail?.to ? mail.to + '께, ' : '') + sign;
    $('mail').innerHTML = mail ? sheet((mail.to || '고마운 분') + '께', lines(mail), sign) : sheet('고마운 분께', HELLO, FROM);
  };

  const face = c => `<div><div class="no"><span>${c.t == 'o' ? '구약' : '신약'}</span><span>${CARDS.indexOf(c) + 1}</span><span>${YEAR}</span></div><div class="pic">${art(c.id)}</div><h3>${c.n}</h3><p class="k">${c.k}</p><blockquote>${c.v}</blockquote><cite>${c.r}</cite><p class="pen">${esc(sign)}</p></div>`;
  const deal = () => {
    let left = CARDS.map(c => c.id).filter(i => !round.includes(i));
    if (!left.length) { round = []; keep('word-round', round); left = CARDS.map(c => c.id); }
    hand = shuffle(left).slice(0, 7);
    const mid = (hand.length - 1) / 2;
    $('fan').innerHTML = hand.map((_, i) => `<button type="button" data-i="${i}" style="--i:${i - mid};--n:${i}" aria-label="${i + 1}번째 카드 뽑기">${art.back()}</button>`).join('');
    $('result').hidden = true; $('deal').hidden = false; $('note').textContent = '';
    say(got.length ? '한 장 더 골라 볼까요?' : '심부름 왔어요. 한 장 골라 보세요!', 0);
  };
  const say = (t, m) => { $('talk').textContent = t; $('lamb').innerHTML = art.lamb(m); };
  const show = c => {
    now = c; $('deal').hidden = true; $('result').hidden = false; $('note').textContent = '';
    const el = $('card'); el.className = 'card'; el.innerHTML = face(c); void el.offsetWidth; el.classList.add('in');
    el.setAttribute('aria-label', `${c.n}, ${c.r}`);
    $('bless').textContent = (mail?.to ? mail.to + ', ' : '') + c.b;
    $('more').innerHTML = `<div><dt>${c.n}의 이야기</dt><dd>${c.s}</dd></div><div><dt>웨스트민스터 ${c.d[0]}</dt><dd>${c.d[1]}</dd></div>`;
    say(`${c.n} 카드를 받았어요. 축하해요!`, 1);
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
    if (!calm) { v.hidden = false; v.classList.remove('off'); sky.play(2.2); await wait(1700); v.classList.add('off'); }
    show(c); album(); toCard();
    if (!calm) { await wait(600); v.hidden = true; }
    busy = false;
  };

  // 카드 이미지 (1080×1740)
  const picture = async c => {
    const W = 1080, H = 1740, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = cv.getContext('2d');
    await Promise.all([['700 50px "Gowun Batang"', c.v + c.n + c.r + c.k], ['60px "Nanum Pen Script"', sign]].map(([f, t]) => document.fonts.load(f, t).catch(() => { })));
    const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(art(c.id)); await img.decode();
    const box = (a, b, w, h, q) => { x.beginPath(); x.roundRect(a, b, w, h, q); };
    x.fillStyle = '#0e3433'; x.fillRect(0, 0, W, H);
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
  $('from').value = load('word-from', '') || FROM.replace(/ 드림$/, '');
  $('form').addEventListener('input', e => { if (e.target.id == 'link') return; if (e.target.name == 'rel') n = 0; draft(); });
  $('prev').onclick = () => turn(-1); $('fore').onclick = () => turn(1);
  const PREVIEW = 'https://claude.ai/artifact/2tEDiNbmoWizAbWA8fK14x'; // claude.ai 미리보기 주소. 다른 곳에 올리면 그곳 주소를 저절로 씁니다.
  $('form').onsubmit = e => { e.preventDefault(); const base = window.claude?.use && PREVIEW ? PREVIEW : location.href.split('#')[0]; $('link').value = base + pack(form()); $('made').hidden = false; $('link').focus(); $('link').select(); };
  $('copy').onclick = async () => { $('sent').textContent = await copy($('link').value) ? '링크를 복사했어요. 카카오톡이나 문자에 붙여 넣어 보내세요.' : '링크를 길게 눌러 복사해 주세요.'; };

  $('fan').onclick = e => { const b = e.target.closest('button'); if (b) pick(+b.dataset.i); };
  $('any').onclick = () => pick(rand(hand.length));
  $('mix').onclick = deal;
  $('next').onclick = () => { deal(); $('hello').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); };
  $('grid').onclick = e => { const b = e.target.closest('button'); if (b) { show(CARDS.find(c => c.id == b.dataset.id)); toCard(); } };
  $('lamb').onclick = () => sky.play(1.5);
  // 문서 안 이동은 주소(#)를 바꾸지 않아 받은 편지 링크가 그대로 남습니다.
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (a) { e.preventDefault(); $(a.getAttribute('href').slice(1)).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); } });
  const page = document.querySelectorAll('header,main,footer');
  const intro = () => { const v = $('intro'); page.forEach(q => q.inert = true); v.hidden = false; v.classList.remove('off'); document.body.classList.add('lock'); scrollTo(0, 0); sky.play(600); v.focus({ preventScroll: true }); };
  $('intro').onclick = async () => { sky.stop(); page.forEach(q => q.inert = false); $('intro').classList.add('off'); document.body.classList.remove('lock'); await wait(calm ? 0 : 600); $('intro').hidden = true; };
  $('again').onclick = intro;
  addEventListener('hashchange', () => { open(); if (now && !$('result').hidden) show(now); if (mail) intro(); });
  document.querySelectorAll('.face').forEach(q => q.innerHTML = art.lamb(1));
  document.querySelector('.stamp span').innerHTML = art.lamb(0);
  open(); deal(); album(); draft(); intro();
}
