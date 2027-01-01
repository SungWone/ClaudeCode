# 말씀 카드 뽑기

부채처럼 펼친 카드에서 한 장을 뽑으면 성경 인물 그림과 말씀, 축복의 글이 나오는 새해 인사 웹앱입니다. 빌드가 필요 없고 `index.html`을 열면 바로 실행됩니다(더빙은 웹 서버로 열어야 들립니다). 주소는 `/blessing/`입니다.

| 파일 | 내용 |
| --- | --- |
| `cards.js` | 카드 52장의 글, 보내는 이름(`FROM`), 해(`YEAR`), 편지(`HELLO`, `LETTERS`), 기도 제목(`WISHES`) |
| `en.js` | 영어판의 카드·편지·화면 문구. 순서와 id는 `cards.js`와 같아야 합니다. 한국어 화면 문구는 `index.html`과 `app.js`의 `KO` |
| `en/index.html` | 영어 편지 링크의 첫 문. 메신저 미리보기를 영어로 보여 주고 `/?lang=en`으로 보냅니다 |
| `art.js` | 인물 52명, 카드 뒷면, 첫 화면의 상자, 꼬마 양 그림(코드로 그린 SVG) |
| `story.js` | 카드 뒷면의 움직이는 이야기. 인물마다 세 장면(한국어·영어 글과 그림) |
| `qr.js` | QR 코드 만들기. 카드 뒷면의 QR은 `#c-<인물>.<보낸 이름>` 링크를 담습니다 |
| `sky.js` | 불꽃놀이와 흩날리는 조각 |
| `looks.js` | 배경 분위기 13가지의 색(`box`가 상자와 단추의 강조색)과 흩날리는 조각 |
| `sound.js` | 효과음(코드로 합성)과 더빙·배경음악 재생 |
| `voice/` | 더빙 녹음. 카드는 `<id>.mp3`, 꼬마 양은 나머지, 배경음악은 `music.mp3`. 영어는 `voice/en/`. `times.js`는 축복의 글이 시작되는 때 |
| `app.js` | 뽑기, 모으기, 이미지 저장, 편지 링크 |
| `check.py` | 성경 본문 대조: `python3 check.py <bible-db>/data/krv/krv_bskorea.jsonl` ([crizin/bible-db](https://github.com/crizin/bible-db)). 창세기부터 차례로 담은 `ko_krv.json`도 쓸 수 있습니다. 뒤에 World English Bible의 `engwebp_vpl.txt`([ebible.org](https://ebible.org))를 더하면 영어 본문도 대조합니다 |

- 52장을 다 뽑을 때까지 같은 카드가 다시 나오지 않습니다. 기록은 기기(localStorage)에만 저장됩니다.
- 편지 링크의 이름과 편지 번호는 주소의 `#` 뒤에 담겨 서버로 가지 않습니다. 암호화한 것은 아니므로 링크를 가진 사람은 읽을 수 있습니다. 이미 보낸 링크가 바뀌지 않도록 `LETTERS`와 `WISHES`는 순서를 바꾸지 말고 끝에 더하세요. 관계가 화면에 보이는 차례는 `REL_ORDER`로 정합니다.
- 브라우저 규칙에 따라 소리는 화면을 한 번 누른 뒤부터 납니다. 한국어 더빙과 꼬마 양의 영어 대사는 ElevenLabs, 영어 카드 낭독은 이 컴퓨터의 VoxCPM2로 만든 AI 목소리이므로 카드의 말씀·축복 글(`cards.js`)이나 양의 대사(`app.js`의 `KO.LINES`, `en.js`의 `LINES`)를 고치면 녹음도 다시 만들어야 합니다.
- 메신저 안 브라우저 대비: 아이폰 무음 모드에서도 들리도록 '재생' 소리로 알리고, Web Audio가 깨어나지 않으면 `<audio>`로 바꿔 틉니다(`sound.js`). 카카오톡·라인·안드로이드 앱 안에서는 휴대폰 브라우저로 여는 링크(`.out`)도 보여 줍니다.
- 언어는 주소의 `?lang=ko|en`, 전에 고른 언어, 받은 편지(한국어), 기기 언어 차례로 정합니다.
- 인물의 움직임은 `art.js`의 `ACT`(팔 동작, 몸짓)와 `style.css`의 '카드 속 움직임'에서 정합니다.
- 성경 본문은 개역한글판입니다. 웨스트민스터 표준문서는 요지를 풀어 쓴 것이며 공식 번역문이 아닙니다.
- 안드로이드 앱: `node mobile/android/build.mjs`가 `mobile/web.mjs`로 화면 파일을 모아 `mobile/android/dist`에 APK를 만들고, 사이트에서 내려받는 `download/VerseCards2027-android.apk`에 복사합니다. 화면을 고치면 `mobile/version.json`의 버전을 올려 다시 만든 뒤 배포하세요. 서명 열쇠 `mobile/android/secrets/`는 GitHub에도 사이트에도 올리지 않으며, 잃어버리면 설치된 앱을 업데이트할 수 없습니다.
- 배포: 이 폴더에서 `vercel deploy --prod --yes` (Vercel 프로젝트 `happynewyear2027`, 주소 https://happynewyear2027.4laws.life). GitHub에 올려도 저절로 배포되지는 않습니다.
