"""Дополняет data/blocked.txt словами, которые случайно совпали с обычными русскими или английскими.
Запуск: .venv/Scripts/python -X utf8 tools/block_words.py  -> код 1, если нашлись новые."""
import json, pathlib, subprocess, sys
import pymorphy3

root = pathlib.Path(__file__).resolve().parent.parent
m = pymorphy3.MorphAnalyzer()
d = json.loads((root / 'data/dictionary.json').read_text('utf8'))
words = sorted({e['word'] for e in d if e['origin'] == 'generated'})
src = "import {toCyr} from './src/phono.mjs';let s='';process.stdin.on('data',c=>s+=c).on('end',()=>process.stdout.write(s.split('\\n').map(toCyr).join('\\n')))"
cyr = subprocess.run(['node', '--input-type=module', '-e', src], input='\n'.join(words), capture_output=True, text=True, encoding='utf8', cwd=root, check=True).stdout.split('\n')
english = set((root / 'data/english-common.txt').read_text('utf8').split())
for e in d:
    english.update(w for g in e['en'] for w in g.lower().split())
p = root / 'data/blocked.txt'
old = set(p.read_text('utf8').split()) if p.exists() else set()
pairs = [l.split() for l in subprocess.run(['node', 'tools/list-syllables.mjs'], capture_output=True, text=True, encoding='utf8', cwd=root, check=True).stdout.splitlines()]
words += [a for a, _ in pairs]; cyr += [b for _, b in pairs]
new = {w for w, c in zip(words, cyr) if m.word_is_known(c) or w in english} - old
p.write_text('\n'.join(sorted(old | new)) + '\n', 'utf8')
print(len(new), 'новых:', ' '.join(sorted(new)[:60]))
sys.exit(1 if new else 0)
