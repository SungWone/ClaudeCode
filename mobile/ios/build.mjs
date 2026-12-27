// node mobile/ios/build.mjs [--sim]   화면 파일을 ios/web 에 담고 빌드한다. --sim: 시뮬레이터용 .app, 기본: 서명 없는 ipa (ios/dist)
// 실제 iPhone 에 넣으려면 Sayeongri.xcodeproj 를 Xcode 로 열고 Signing & Capabilities 에서 자기 Apple 계정(Team)을 고른 뒤 ▶ 실행한다.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), env = { ...process.env, DEVELOPER_DIR: process.env.DEVELOPER_DIR || '/Applications/Xcode.app/Contents/Developer' };
const run = (c, a, o = {}) => execFileSync(c, a, { cwd: here, stdio: 'inherit', env, ...o }), sim = process.argv.includes('--sim');
run(process.execPath, ['../web.mjs']);
run('rsync', ['-a', '--delete', '--exclude', '.DS_Store', '../web/', 'web/']);
const v = JSON.parse(fs.readFileSync(here + '../version.json')).version;
run('xcodebuild', ['-project', 'Sayeongri.xcodeproj', '-target', 'Sayeongri', '-configuration', 'Release', '-sdk', sim ? 'iphonesimulator' : 'iphoneos', 'CODE_SIGNING_ALLOWED=NO', `MARKETING_VERSION=${v}`, `SYMROOT=${here}.build`, `OBJROOT=${here}.build/obj`, '-quiet', 'build']);
if (sim) { console.log(here + '.build/Release-iphonesimulator/Sayeongri.app'); process.exit(0); }
const pay = here + '.build/ipa/Payload'; fs.rmSync(pay, { recursive: true, force: true }); fs.mkdirSync(pay, { recursive: true }); fs.mkdirSync(here + 'dist', { recursive: true });
run('cp', ['-R', '.build/Release-iphoneos/Sayeongri.app', pay]); const ipa = `${here}dist/Sayeongri-${v}-ios-unsigned.ipa`; fs.rmSync(ipa, { force: true }); run('zip', ['-qry', ipa, 'Payload'], { cwd: here + '.build/ipa' }); console.log(ipa);
