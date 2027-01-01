// node mobile/android/build.mjs [--debug]  새해 말씀 카드 안드로이드 APK 를 mobile/android/dist 에 만든다. Gradle 없이 SDK 도구만 쓴다.
import { execFileSync } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import { randomBytes } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), app = here + '../', debug = process.argv.includes('--debug'), tool = process.env.ANDROID_TOOLCHAIN || os.homedir() + '/.local/share/android-toolchain';
const sdk = process.env.ANDROID_HOME || tool + '/sdk', bt = sdk + '/build-tools/36.1.0/', jar = sdk + '/platforms/android-36/android.jar', JAVA_HOME = process.env.JAVA_HOME || tool + '/jdk/Contents/Home', env = { ...process.env, JAVA_HOME, PATH: JAVA_HOME + '/bin:' + process.env.PATH };
const run = (c, a, o = {}) => execFileSync(c, a, { cwd: here, stdio: ['ignore', 'inherit', 'inherit'], env, ...o }), out = here + '.build/';
const version = JSON.parse(fs.readFileSync(here + '../version.json')).version, code = version.split('.').reduce((a, n) => a * 100 + +n, 0);
fs.rmSync(out, { recursive: true, force: true }); for (const d of ['classes', 'dex', 'apk/assets']) fs.mkdirSync(out + d, { recursive: true }); fs.mkdirSync(here + 'dist', { recursive: true });
run(process.execPath, [app + 'web.mjs']);
run('rsync', ['-a', '--delete', '--exclude', '.DS_Store', here + '../web/', out + 'apk/assets/web/']);
run(bt + 'aapt2', ['compile', '--dir', 'res', '-o', out + 'res.zip']);
run(bt + 'aapt2', ['link', '-I', jar, '--manifest', 'AndroidManifest.xml', '--java', out + 'gen', '--min-sdk-version', '26', '--target-sdk-version', '36', '--version-code', String(code), '--version-name', version, ...(debug ? ['--debug-mode'] : []), '-o', out + 'a.apk', out + 'res.zip']);
const src = 'src/life/fourlaws/versecards/'; run('javac', ['-encoding', 'UTF-8', '--release', '17', '-Xlint:-options', '-nowarn', '-cp', jar, '-d', out + 'classes', out + 'gen/life/fourlaws/versecards/R.java', ...fs.readdirSync(here + src).map(f => src + f)]);
const cls = out + 'classes/life/fourlaws/versecards/'; run(bt + 'd8', ['--release', '--min-api', '26', '--lib', jar, '--output', out + 'dex', ...fs.readdirSync(cls).map(f => cls + f)]);
fs.copyFileSync(out + 'dex/classes.dex', out + 'apk/classes.dex'); run('zip', ['-qrX', out + 'a.apk', 'classes.dex', 'assets'], { cwd: out + 'apk' });
run(bt + 'zipalign', ['-f', '-P', '16', '4', out + 'a.apk', out + 'b.apk']);
// 서명 열쇠: 처음 한 번 만든다. 잃어버리면 이미 깔린 앱을 업데이트할 수 없으니 secrets 폴더를 따로 보관한다
const key = here + 'secrets/release.keystore', pw = here + 'secrets/password.txt';
if (!fs.existsSync(key)) { fs.mkdirSync(here + 'secrets', { recursive: true }); fs.writeFileSync(pw, randomBytes(24).toString('base64url'), { mode: 0o600 }); run('keytool', ['-genkeypair', '-keystore', key, '-storetype', 'PKCS12', '-storepass:file', pw, '-alias', 'versecards', '-keyalg', 'RSA', '-keysize', '4096', '-validity', '10950', '-dname', 'CN=VerseCards2027'], { stdio: 'ignore' }); fs.chmodSync(key, 0o600); }
const apk = `${here}dist/VerseCards2027-${version}-android${debug ? '-debug' : ''}.apk`;
run(bt + 'apksigner', ['sign', '--ks', key, '--ks-pass', 'file:' + pw, '--ks-key-alias', 'versecards', '--out', apk, out + 'b.apk']); fs.rmSync(apk + '.idsig', { force: true });
run(bt + 'apksigner', ['verify', '--min-sdk-version', '26', apk]); fs.rmSync(out, { recursive: true, force: true }); console.log(apk, (fs.statSync(apk).size / 1e6).toFixed(1) + ' MB');
if (!debug) { fs.mkdirSync(app + '../download', { recursive: true }); fs.copyFileSync(apk, app + '../download/VerseCards2027-android.apk'); } // 사이트의 '안드로이드 앱 받기'가 주는 파일
