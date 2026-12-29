// node mobile/web.mjs   앱에 담을 화면 파일을 mobile/web 에 모은다. 글꼴도 함께 담아 인터넷 없이 쓸 수 있게 한다.
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), app = here + '../', web = here + 'web/';
fs.rmSync(web, { recursive: true, force: true }); fs.mkdirSync(web);
for (const f of ['app.js', 'hand.js', 'narrator.js', 'sand.js', 'scenes.js', 'sound.js', 'story.js', 'style.css', 'icon.png']) fs.copyFileSync(app + f, web + f);
fs.cpSync(app + 'music', web + 'music', { recursive: true, filter: f => !f.endsWith('.DS_Store') }); fs.cpSync(app + 'voice', web + 'voice', { recursive: true, filter: f => !f.endsWith('.DS_Store') }); fs.cpSync(here + 'fonts', web + 'fonts', { recursive: true });
fs.writeFileSync(web + 'fonts.css', [[400, 'Regular'], [700, 'Bold']].map(([w, n]) => `@font-face{font-family:"Gowun Batang";font-weight:${w};src:url(fonts/GowunBatang-${n}.ttf)}\n`).join(''));
const html = fs.readFileSync(app + 'index.html', 'utf8'), out = html.replace(/<link rel="preconnect"[^>]*>\n/g, '').replace(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/, '<link rel="stylesheet" href="fonts.css">');
if (/(src|href)="https?:/.test(out) || !out.includes('fonts.css')) throw new Error('바깥 주소가 남아 있습니다');
fs.writeFileSync(web + 'index.html', out); console.log('web ready', fs.readdirSync(web + 'voice').length + fs.readdirSync(web + 'voice/f').length - 2, 'voices');
