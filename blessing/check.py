"""카드의 성경 본문이 개역한글과 글자까지 같은지 확인한다.
사용: python3 check.py <crizin/bible-db 폴더>/data/krv/krv_bskorea.jsonl"""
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
print(len(rows), '장 확인,', bad, '장 다름'); sys.exit(bool(bad))
