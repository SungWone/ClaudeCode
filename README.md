# 4영리에 대해서 들어보셨습니까?

선택에 따라 샌드아트가 실시간으로 그려지는 사영리 스토리 웹앱입니다. 빌드가 필요 없고, `index.html`을 브라우저로 열면 바로 실행됩니다.

| 파일 | 내용 |
| --- | --- |
| `story.js` | 글, 선택지, 성경 구절, 기도문. 문구는 여기만 고치면 됩니다 |
| `scenes.js` | 장면별 모래 그림 |
| `sand.js` | 모래 엔진 (붓기, 긋기, 손으로 쓸기, 그림 방식) |
| `sound.js` | 배경음과 모래 소리 |
| `narrator.js`, `voice/` | 문단별 내레이션 재생과 녹음 파일(AI 음성). `voice/`는 남성, `voice/f/`는 여성 목소리이고 메뉴에서 고릅니다. `story.js`의 글을 고치면 그 문단은 다시 녹음하기 전까지 소리 없이 넘어갑니다 |
| `app.js` | 진행, 메뉴, 기도, 기념 카드 |

성경 본문은 개역한글판입니다. 글과 기도문은 사영리의 흐름을 따라 새로 쓴 것이며 공식 소책자의 본문이 아닙니다.

## 휴대폰 앱 (`mobile/`)

화면과 녹음, 글꼴을 모두 앱에 담아 인터넷 없이 동작합니다. 버전은 `mobile/version.json`에서 올립니다.

- 안드로이드(8.0 이상): `node mobile/android/build.mjs` → `mobile/android/dist/`에 APK. 처음 빌드할 때 `mobile/android/secrets/`에 서명 열쇠가 생깁니다. 잃어버리면 설치된 앱을 업데이트할 수 없으니 따로 보관하세요. 저장소에는 올리지 않습니다. 웹의 내려받기는 `download/sayeongri.apk`와 `download/sayeongri.ipa`이므로, 새로 빌드하면 그 이름으로 복사한 뒤 배포합니다.
- iPhone·iPad(iOS 15 이상): `node mobile/ios/build.mjs` → `mobile/ios/dist/`에 서명 없는 ipa. 기기에 넣으려면 `mobile/ios/Sayeongri.xcodeproj`를 Xcode로 열고 자기 Apple 계정을 고른 뒤 실행합니다. `--sim`은 시뮬레이터용입니다.
- 글꼴 고운바탕은 SIL Open Font License 1.1입니다(`mobile/fonts/`).
