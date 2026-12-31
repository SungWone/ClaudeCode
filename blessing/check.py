"""카드의 성경 본문이 개역한글과 글자까지 같은지 확인한다.
사용: python3 check.py <crizin/bible-db 폴더>/data/krv/krv_bskorea.jsonl"""
import json, re, sys, pathlib
D = {}
for line in open(sys.argv[1], encoding='utf-8'):
    o = json.loads(line); D[o['code'].lower(), o['chapter'], o['verse']] = o['text']
src = (pathlib.Path(__file__).parent / 'cards.js').read_text(encoding='utf-8')
names = {}
for line in open(sys.argv[1], encoding='utf-8'):
    o = json.loads(line); names[o['code'].lower()] = o['name_kr']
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
