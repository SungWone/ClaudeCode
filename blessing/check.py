"""카드의 성경 본문이 개역한글과 글자까지 같은지 확인한다. 영어 본문 파일을 함께 주면 en.js도 확인한다.
사용: python3 check.py <crizin/bible-db 폴더>/data/krv/krv_bskorea.jsonl [engwebp_vpl.txt]
영어 본문은 https://ebible.org 의 World English Bible(engwebp) VPL 파일이다."""
import json, re, sys, pathlib
CODES = ('gen exo lev num deu jos jdg rut 1sa 2sa 1ki 2ki 1ch 2ch ezr neh est job psa pro ecc sng isa jer lam ezk dan hos jol amo oba jon mic nam hab zep hag zec mal '
         'mat mrk luk jhn act rom 1co 2co gal eph php col 1th 2th 1ti 2ti tit phm heb jas 1pe 2pe 1jn 2jn 3jn jud rev').split()
D, names = {}, {}
if sys.argv[1].endswith('.jsonl'):
    for line in open(sys.argv[1], encoding='utf-8'):
        o = json.loads(line); D[o['code'].lower(), o['chapter'], o['verse']] = o['text']; names[o['code'].lower()] = o['name_kr']
else:  # [{name, chapters: [[절, ...], ...]}, ...] 66권
    for code, o in zip(CODES, json.load(open(sys.argv[1], encoding='utf-8-sig')), strict=True):
        names[code] = o['name']
        for c, vs in enumerate(o['chapters'], 1):
            for n, t in enumerate(vs, 1): D[code, c, n] = t
src = (pathlib.Path(__file__).parent / 'cards.js').read_text(encoding='utf-8')
bad = 0
rows = re.findall(r"id: '(\w+)'.*? v: '([^']+)', r: '([^']+)', q: '([^']+)'", src)
for i, v, r, q in rows:
    b, c, a, z = re.fullmatch(r'(\w+)\.(\d+):(\d+)(?:-(\d+))?', q).groups()
    full = ' '.join(D[b, int(c), n] for n in range(int(a), int(z or a) + 1))
    whole, label = v == full, f"{names[b]} {q.split('.')[1]}" + ('' if v == full else ' 중')
    ok = v in full and r == label
    if i == 'aaron': ok = all(p in full for p in re.findall(r'.*?(?:원하며|원하노라)', v)) and r == label
    if not ok: bad += 1; print('다름', i, r, label, '|', full)
print(len(rows), '장 확인,', bad, '장 다름')
if len(sys.argv) > 2:
    E, order = {}, []
    for l in open(sys.argv[2], encoding='utf-8'):
        m = re.match(r'(\w+) (\d+):(\d+) (.*)', l)
        if m: E[m[1], int(m[2]), int(m[3])] = m[4]; order += [m[1]] if m[1] not in order else []
    book = dict(zip(CODES, order, strict=True)); q = {i: w for i, _, _, w in rows}
    names = dict(zip(CODES, ('Genesis Exodus Leviticus Numbers Deuteronomy Joshua Judges Ruth 1_Samuel 2_Samuel 1_Kings 2_Kings 1_Chronicles 2_Chronicles Ezra Nehemiah Esther Job Psalm Proverbs Ecclesiastes Song_of_Solomon Isaiah Jeremiah Lamentations Ezekiel Daniel Hosea Joel Amos Obadiah Jonah Micah Nahum Habakkuk Zephaniah Haggai Zechariah Malachi '
             'Matthew Mark Luke John Acts Romans 1_Corinthians 2_Corinthians Galatians Ephesians Philippians Colossians 1_Thessalonians 2_Thessalonians 1_Timothy 2_Timothy Titus Philemon Hebrews James 1_Peter 2_Peter 1_John 2_John 3_John Jude Revelation').replace('_', '\u00a0').split(' '), strict=True))
    en = re.findall(r"^    (\w+): \{ n: .*? v: '([^']+)', r: '([^']+)'", (pathlib.Path(__file__).parent / 'en.js').read_text(encoding='utf-8'), re.M); wrong = 0
    for i, v, r in en:
        b, c, a, z = re.fullmatch(r'(\w+)\.(\d+):(\d+)(?:-(\d+))?', q[i]).groups()
        full = ' '.join(E[book[b], int(c), n] for n in range(int(a), int(z or a) + 1))
        if v not in full or r != names[b].replace('\u00a0', ' ') + ' ' + q[i].split('.')[1]: wrong += 1; print('다름', i, r, v, '|', full)
    print('영어', len(en), '장 확인,', wrong, '장 다름'); bad += wrong + (len(en) != len(rows))
sys.exit(bool(bad))
