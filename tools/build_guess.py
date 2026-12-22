"""Таблица «окончание -> часть речи и начальная форма» для незнакомых русских слов -> data/ru-guess.json."""
import collections, json, pathlib, zlib
import pymorphy3

root = pathlib.Path(__file__).resolve().parent.parent
m = pymorphy3.MorphAnalyzer()
C = {'nomn': 'n', 'gent': 'g', 'datv': 'd', 'accs': 'a', 'ablt': 'i', 'loct': 'l', 'voct': 'n', 'gen2': 'g', 'loc2': 'l', 'acc2': 'a', 'gen1': 'g'}
SKIP = ('Name', 'Surn', 'Patr', 'Geox', 'Orgn', 'Trad', 'Abbr', 'Arch', 'Erro', 'Dist', 'Init')
cnt = collections.defaultdict(collections.Counter)
n = 0
for word, tag, nf, para, idx in m.dictionary.iter_known_words():
    if len(word) < 4 or zlib.crc32(nf.encode()) % 12:
        continue
    t = str(tag)
    if any(s in t for s in SKIP):
        continue
    pos = tag.POS
    if pos == 'NOUN':
        a = 'N' + C.get(tag.case, 'n') + ('p' if tag.number == 'plur' else 's') + (tag.gender or 'm')[0] + ('a' if tag.animacy == 'anim' else 'i')
    elif pos == 'ADJF':
        a = 'A' + C.get(tag.case, 'n') + ('p' if tag.number == 'plur' else 's') + (tag.gender or '-')[0]
    elif pos == 'ADJS':
        a = 'S' + ('p' if tag.number == 'plur' else 's')
    elif pos == 'INFN':
        a = 'I'
    elif pos == 'VERB':
        if tag.tense == 'past':
            a = 'Vp' + ('p' if tag.number == 'plur' else 's') + (tag.gender or '-')[0]
        elif tag.mood == 'impr':
            a = 'Vi'
        else:
            a = 'V' + ('f' if tag.aspect == 'perf' else 'r') + ('p' if tag.number == 'plur' else 's') + (tag.person or '3')[0]
    elif pos in ('ADVB',):
        a = 'D'
    else:
        continue
    k = 0
    while k < min(len(word), len(nf)) and word[k] == nf[k]:
        k += 1
    if len(word) - k > 5:
        continue
    a += f'|{len(word) - k}|{nf[k:]}'
    n += 1
    for L in (1, 2, 3, 4):
        if len(word) > L:
            cnt[word[-L:]][a] += 1
table = {}
for L in (1, 2, 3, 4):
    for suf, c in cnt.items():
        if len(suf) != L or sum(c.values()) < (1 if L < 3 else 12):
            continue
        top = [a for a, _ in c.most_common(3 if L > 1 else 2)]
        if L > 1 and table.get(suf[1:]) == top:
            continue
        table[suf] = top
codes = sorted({a for t in table.values() for a in t})
ix = {a: i for i, a in enumerate(codes)}
s = json.dumps({'codes': codes, 'table': {k: [ix[a] for a in v] for k, v in table.items()}}, ensure_ascii=False, separators=(',', ':'))
(root / 'data/ru-guess.json').write_text(s, 'utf8')
print('форм', n, 'окончаний', len(table), 'КБ', len(s.encode()) // 1024)
