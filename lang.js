/* 언어. 원문은 한국어(story.js, index.html, app.js)이고, lang/<언어>.js 가 한국어 문장을 열쇠로 번역을 담는다.
   번역에서 {name} 은 읽는 사람의 이름이다. [이름 없이, 이름 넣어] 두 개로 적은 문장은 이름을 적었을 때 둘째 것을 보여 준다. 낭독은 늘 첫째 것을 읽는다. */
const LANGS = { ko: '한국어', en: 'English', zh: '简体中文', 'zh-TW': '繁體中文（台灣）', ja: '日本語', es: 'Español', pt: 'Português', fr: 'Français', de: 'Deutsch', id: 'Bahasa Indonesia', ms: 'Bahasa Melayu', iba: 'Jaku Iban', th: 'ไทย', tl: 'Filipino' };
const WORDS = {}, VOICES = {};
const Lang = (() => {
  // 나라별로 쓰는 언어. 첫째가 기본이고, 여러 언어를 쓰는 나라에서는 기기에 설정된 언어가 목록에 있으면 그것을 고른다.
  const LAND = {}, put = (langs, lands) => lands.split(' ').forEach(c => { LAND[c] = langs.split(' '); });
  put('ko', 'KR KP'); put('ja', 'JP'); put('zh', 'CN'); put('zh-TW', 'TW'); put('zh-TW en zh', 'HK'); put('zh-TW pt zh en', 'MO'); put('en zh ms', 'SG'); put('ms en zh iba', 'MY'); put('ms en iba', 'BN'); put('id', 'ID'); put('th', 'TH'); put('tl en', 'PH');
  put('en es', 'US'); put('en fr', 'CA'); put('en', 'GB IE AU NZ ZA NG GH KE UG ZM ZW JM TT BB BS GY LR SL GM BW NA MT IN PK LK FJ PG'); put('en fr', 'MU CM'); put('en es', 'BZ');
  put('es', 'ES MX AR CO PE VE CL EC GT CU BO DO HN PY SV NI CR PA UY'); put('es en', 'PR'); put('es fr pt', 'GQ AD'); put('pt', 'BR PT AO MZ CV GW ST'); put('pt id en', 'TL');
  put('fr', 'FR MC SN CI ML BF NE TG BJ GN GA CG CD MG HT RE GP MQ GF NC PF TD CF DJ KM'); put('fr de en', 'BE'); put('fr de', 'LU'); put('de', 'DE AT LI'); put('de fr', 'CH');
  const FONT = { zh: ['Noto Serif SC', 'Songti SC'], 'zh-TW': ['Noto Serif TC', 'Songti TC'], ja: ['Noto Serif JP', 'Hiragino Mincho ProN'], th: ['Noto Serif Thai', 'Thonburi'] };
  let now = 'ko', here = '';
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error(src)); }; document.head.append(s); });
  const known = t => { // 기기 언어 표시(zh-Hant-HK, fil, pt-BR …)를 우리가 가진 언어로
    t = t.toLowerCase(); if (/^zh/.test(t)) return /hant|tw|hk|mo/.test(t) ? 'zh-TW' : 'zh'; t = t.split('-')[0]; return t === 'fil' ? 'tl' : t === 'in' ? 'id' : LANGS[t] ? t : ''; };
  const mine = () => (navigator.languages?.length ? navigator.languages : [navigator.language || '']).map(known).filter(Boolean);
  async function country() {
    if (window.SandNative) return window.SandNative.country?.() || ''; // 휴대폰 앱: 통신사가 알려 주는 나라
    if (window.claude || !/^http/.test(location.protocol)) return '';
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 1500);
    try { const r = await fetch('api/where', { signal: stop.signal }); return r.ok ? (await r.json()).country || '' : ''; } catch { return ''; } finally { clearTimeout(t); }
  }
  const pick = (land, own) => { const l = LAND[land.toUpperCase()]; return l ? own.find(x => l.includes(x)) || l[0] : own[0] || (land ? 'en' : 'ko'); };
  async function use(l) {
    if (!LANGS[l]) l = 'ko';
    if (l !== 'ko' && !WORDS[l]) await script(`lang/${l}.js`);
    if (l !== 'ko' && !VOICES[l]) await script(`voice/${l}/keys.js`).catch(() => {}); // 녹음이 없으면 글만 보여 준다
    now = l; const h = document.documentElement, f = FONT[l]; h.lang = l === 'zh' ? 'zh-Hans' : l === 'zh-TW' ? 'zh-Hant-TW' : l;
    if (f && !window.SandNative && !document.getElementById('font-' + l)) { const c = document.createElement('link'); c.id = 'font-' + l; c.rel = 'stylesheet'; c.href = `https://fonts.googleapis.com/css2?family=${f[0].replace(/ /g, '+')}:wght@400;700&display=swap`; document.head.append(c); }
    h.style.setProperty('--font', (f ? f.map(x => `"${x}",`).join('') : '') + '"Gowun Batang","Nanum Myeongjo",AppleMyungjo,Batang,serif');
    return l;
  }
  function T(ko, o) { // o: { name, … } 는 {name} 같은 빈칸을 채운다
    let w = now === 'ko' ? ko : WORDS[now].text[ko] ?? ko; const name = o?.name || '';
    if (Array.isArray(w)) w = w[name ? 1 : 0];
    w = w.replaceAll('{me}', name ? name + '님' : '당신'); return o ? w.replace(/\{(\w+)\}/g, (m, k) => o[k] ?? m) : w;
  }
  return { use, T, pick, get now() { return now; }, verse: k => (now === 'ko' ? VERSES : WORDS[now].verses)[k] || VERSES[k], guess: async () => pick(here = await country(), mine()), get iban() { return /^(MY|BN)$/i.test(here) || now === 'ms' || now === 'iba'; },
    voices: () => now === 'ko' ? VOICE_KEYS : VOICES[now] || [], date: d => new Intl.DateTimeFormat(now === 'iba' ? 'ms' : document.documentElement.lang, { dateStyle: 'long' }).format(d),
    split: t => /^(zh|ja|th)/.test(now) && Intl.Segmenter ? [...new Intl.Segmenter(document.documentElement.lang, { granularity: 'word' }).segment(t)].map(x => x.segment) : t.split(/(?<= )/) };
})();
const T = Lang.T;
