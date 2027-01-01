// node mobile/web.mjs  앱에 담을 화면 파일을 mobile/web 에 모은다. 사이트와 다른 점은 여기서만 바꾼다
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), app = here + '../', web = here + 'web/';
fs.rmSync(web, { recursive: true, force: true }); fs.mkdirSync(web);
for (const f of ['style.css', ...fs.readdirSync(app).filter(f => f.endsWith('.js'))]) fs.copyFileSync(app + f, web + f);
fs.cpSync(app + 'voice', web + 'voice', { recursive: true, filter: f => !f.endsWith('.DS_Store') });
fs.cpSync(here + 'fonts', web + 'fonts', { recursive: true });
let html = fs.readFileSync(app + 'index.html', 'utf8');
const swap = (a, b) => { const n = html.split(a).length - 1; if (n !== 1) throw new Error(`index.html 이 바뀌었어요 (${n}번 나옴): ${a}`); html = html.replace(a, () => b); };
const font = html.match(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]+>/)?.[0]; if (!font) throw new Error('글꼴 줄을 찾지 못했어요');
// 한글 글꼴과 손글씨는 앱 안에 있다. 영문 Hanken Grotesk 만 인터넷이 될 때 받아 오고, 안 되면 Gothic A1 로 보인다
swap(font, `<style>
@font-face{font-family:"Gothic A1";src:url(fonts/GothicA1-Regular.ttf);font-weight:100 500}
@font-face{font-family:"Gothic A1";src:url(fonts/GothicA1-Bold.ttf);font-weight:600 900}
@font-face{font-family:"Nanum Pen Script";src:url(fonts/NanumPenScript-Regular.ttf)}
</style>
<link rel="stylesheet" media="print" onload="this.media='all'" href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;700;800&display=swap">`);
const get = html.match(/<a class="white" id="apk".*?<\/a>/)?.[0]; if (!get) throw new Error('앱 받기 단추를 찾지 못했어요'); swap(get, ''); // 앱 안에는 필요 없다
// 뒤로 가기: 분위기 창 닫기 → 맨 위로 → 앱 닫기
swap('<script src="app.js"></script>', `<script src="app.js"></script>
<script>window.appBack = () => { const m = document.getElementById('moods'); if (m.open) { m.close(); return 1; } if (scrollY > 40) { scrollTo({ top: 0, behavior: 'smooth' }); return 1; } return 0; };</script>`);
fs.writeFileSync(web + 'index.html', html); console.log('web ready');
