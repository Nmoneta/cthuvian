"""Русские склонения и спряжения для слов словаря -> data/ru-morph.json (берутся из pymorphy3)."""
import json, pathlib
import pymorphy3

root = pathlib.Path(__file__).resolve().parent.parent
m = pymorphy3.MorphAnalyzer()
D = json.loads((root / 'data/dictionary.json').read_text('utf8'))
CASES = ['nomn', 'gent', 'datv', 'accs', 'ablt', 'loct']
GEN = ['masc', 'femn', 'neut']
WANT = {'noun': ['NOUN'], 'verb': ['INFN'], 'adj': ['ADJF', 'PRTF']}
paradigms, pindex, lex, missing = [], {}, {}, []




def get(p, *g):
    x = p.inflect(set(g))
    return x.word if x else ''


def pack(word, forms):
    stem = word
    for f in forms:
        while f and not f.startswith(stem):
            stem = stem[:-1]
    suf = tuple(f[len(stem):] if f else None for f in forms)
    if suf not in pindex:
        pindex[suf] = len(paradigms)
        paradigms.append(suf)
    return [len(stem), pindex[suf]]


def noun(w):
    ps = [p for p in m.parse(w) if p.tag.POS == 'NOUN' and 'nomn' in p.tag and p.word == w]
    ps.sort(key=lambda p: (p.normal_form != w, -p.score))
    if ps:
        p = ps[0]
        plural_only = 'plur' in p.tag and p.normal_form == w
        f = [('' if plural_only else get(p, 'sing', c)) for c in CASES] + [get(p, 'plur', c) for c in CASES]
        if plural_only:
            f[:6] = [''] * 6
        return ['n', *pack(w, f), p.tag.gender or ('plur' if plural_only else 'masc'), 1 if p.tag.animacy == 'anim' else 0]
    ps = [p for p in m.parse(w) if p.tag.POS in ('ADJF', 'PRTF') and 'nomn' in p.tag]
    if ps:
        p = ps[0]
        g = str(p.tag.gender or 'masc')
        an = 0 if g == 'neut' else 1
        f = []
        for num in (g, 'plur'):
            for c in CASES:
                if c == 'accs' and (num == 'plur' or g == 'masc'):
                    f.append(get(p, num, 'gent' if an else 'nomn'))
                else:
                    f.append(get(p, num, c))
        return ['n', *pack(w, f), g, an]


LIKE = {'голем': 'тотем', 'огр': 'тигр'}  # нет в pymorphy3, склоняются по образцу
_noun = noun


def noun(w):
    if w not in LIKE:
        return _noun(w)
    x = _noun(LIKE[w])
    return ['n', len(w), x[2], x[3], 1]


def adj(w):
    ps = [p for p in m.parse(w) if p.tag.POS in ('ADJF', 'PRTF') and 'nomn' in p.tag]
    if not ps:
        return None
    ps.sort(key=lambda p: (p.tag.POS != 'ADJF', -p.score))
    p = ps[0]
    f = []
    for g in GEN + ['plur']:
        for c in CASES:
            if c == 'accs' and g in ('masc', 'plur'):
                f.append(get(p, g, 'nomn'))
            else:
                f.append(get(p, g, c))
    short = 'PRTS' if p.tag.POS == 'PRTF' else 'ADJS'
    f += [get(p, short, g) for g in GEN + ['plur']]
    comp = ''
    if p.tag.POS == 'ADJF':
        c = p.inflect({'COMP'})
        comp = c.word if c else ''
    f.append(comp)
    adv = ''
    for base, end in (('ый', 'о'), ('ий', 'о'), ('ой', 'о'), ('ий', 'е'), ('ский', 'ски')):
        if w.endswith(base):
            cand = w[:-len(base)] + end
            if any(x.tag.POS == 'ADVB' for x in m.parse(cand) if x.is_known):
                adv = cand
                break
    f.append(adv)
    return ['a', *pack(w, f)]


def verb(w):
    ps = [p for p in m.parse(w) if p.tag.POS == 'INFN']
    if not ps:
        return None
    p = next((x for x in ps if 'Impe' not in x.tag), ps[0])  # «стоить» — личный глагол, а не безличное «стоило»
    asp = p.tag.aspect
    t = 'pres' if asp == 'impf' else 'futr'
    f = [w] + [get(p, t, n, x) for n in ('sing', 'plur') for x in ('1per', '2per', '3per')]
    f += [get(p, 'past', 'VERB', g) for g in GEN + ['plur']]
    f += [get(p, 'impr', 'excl', 'sing'), get(p, 'impr', 'excl', 'plur'), get(p, 'GRND')]
    f += [get(p, 'PRTF', 'pssv', 'past', 'masc', 'nomn')] + [get(p, 'PRTS', 'pssv', 'past', g) for g in GEN + ['plur']]
    f += [get(p, 'PRTF', 'actv', 'pres', 'masc', 'nomn'), get(p, 'PRTF', 'actv', 'past', 'masc', 'nomn'), get(p, 'PRTF', 'pssv', 'pres', 'masc', 'nomn')]
    return ['v', *pack(w, f), 1 if asp == 'perf' else 0, 1 if 'tran' in p.tag else 0]


def pron_adj(t):
    return None


FN = {'noun': noun, 'adj': adj, 'verb': verb}
multi = {}
for e in D:
    for r in e['ru']:
        k = e['pos'][0] + ':' + r
        if ' ' in r or ('-' in r and e['pos'] in ('noun', 'verb') and not m.word_is_known(r)):
            toks = r.split(' ')
            info, head = [], None
            for i, t in enumerate(toks):
                want = 'INFN' if e['pos'] == 'verb' else 'NOUN'
                ps = m.parse(t)
                p = next((x for x in ps if x.tag.POS == want and (want == 'INFN' or 'nomn' in x.tag)), None)
                if p and head is None:
                    head = i
                info.append(t)
            if head is not None and e['pos'] in ('noun', 'verb'):
                h = FN[e['pos']](toks[head])
                # прилагательные перед главным существительным согласуются
                mods = [i for i in range(head) if any(x.tag.POS in ('ADJF', 'PRTF') and 'nomn' in x.tag for x in m.parse(toks[i]))]
                multi[k] = [toks, head, h, [[i, adj(toks[i]) or pron_adj(toks[i])] for i in mods] if e['pos'] == 'noun' else []]
            else:
                multi[k] = [toks, -1, None, []]
            continue
        if e['pos'] in FN and k not in lex:
            x = FN[e['pos']](r)
            if x:
                lex[k] = x
            else:
                missing.append(k)
out = {'cases': CASES, 'paradigms': paradigms, 'lex': lex, 'multi': multi}
s = json.dumps(out, ensure_ascii=False, separators=(',', ':'))
(root / 'data/ru-morph.json').write_text(s, 'utf8')
print('слов', len(lex), 'парадигм', len(paradigms), 'фраз', len(multi), 'КБ', len(s.encode()) // 1024)
print('не нашлось:', missing)
