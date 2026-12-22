# Lexicon

## Base words

These words are fixed, and every example in the documentation is built on them. The full dictionary is in [dictionary.csv](../../data/dictionary.csv), which opens in any spreadsheet app.

### Nouns

| Latin | Cyrillic | English |
|---|---|---|
| yethra | йетхра | witch |
| ghorb | гхорб | cauldron |
| glugh | глугх | potion |
| magh | магх | magic |
| thlag | тхлаг | book |
| mraw | мрав | cat |
| wgah | вгах | house |
| lhun | лхун | moon |
| zyar | зьар | star |
| zyoth | зьотх | sky |
| nokh | нокх | night |
| margh | маргх | sea |
| wath | ватх | water |
| fhar | фхар | fire |
| durgh | дургх | earth |
| ghral | гхрал | forest |
| khra | кхра | blood |
| uln | улн | eye |
| drul | друл | level |

### Verbs and double roots

| Latin | Cyrillic | English |
|---|---|---|
| fhtagn | фхтагн | sleep, dream |
| mglw | мглв | die, death |
| nglui | нглуи | be |
| bulg | булг | brew |
| khag | кхаг | buy |
| ghekh | гхекх | sell |
| gha | гха | go |
| gai | гаи | open |
| mogh | могх | close |
| ilth | илтх | see |
| noth | нотх | know |
| rhogn | рхогн | speak |
| lyar | льар | give |
| kragh | крагх | take |
| wulth | вултх | live |
| yaur | йаур | want |
| thur | тхур | can |
| drogh | дрогх | must |

### Qualities

| Latin | Cyrillic | English |
|---|---|---|
| ghol | гхол | big |
| nith | нитх | small |
| uth | утх | old |
| nyi | ньи | new |
| mnag | мнаг | black |
| lhin | лхин | white |
| khor | кхор | red |
| yala | йала | good |
| gruth | грутх | bad |
| krog | крог | strong |
| mau | мау | many |
| ogh | огх | all |
| thro | тхро | more |

### Pronouns and function words

| Latin | Cyrillic | English |
|---|---|---|
| gho | гхо | I |
| lha | лха | you |
| rhe | рхе | he, she, it |
| hai | хаи | this |
| hau | хау | that |
| zhai | жаи | who? |
| zhau | жау | what? |
| kha | кха | which, that |
| uh | ух | and |
| ith | итх | or |
| nagh | нагх | but |
| zhul | жул | if |
| thoh | тхох | because |
| eh | ех | question word |
| hah | хах | yes, truly |
| ug | уг | no |

### Numbers

| Latin | Cyrillic | English |
|---|---|---|
| ogn | огн | zero |
| ngi | нги | one |
| yuth | йутх | two |
| thla | тхла | three |
| ghro | гхро | four |
| yolth | йолтх | five |
| shog | шог | six |
| zath | затх | seven |
| nyar | ньар | eight |
| fhul | фхул | nine |
| dagh | дагх | ten |
| loth | лотх | hundred |
| lhath | лхатх | thousand |
| azogh | азогх | million |
| yogul | йогул | billion |

## The full dictionary

An entry is a root, or a settled derived word with a meaning of its own. Case and tense forms are not counted.

### Fields

| Field | What it holds |
|---|---|
| `id` | permanent number, never changes |
| `word` | the word in Latin script; Cyrillic is computed |
| `pos` | part of speech |
| `ru`, `en` | translations, the main one first |
| `topic` | topic |
| `origin` | `core` base word, `hint` hint word, `generated` picked by the script, `derived` built from other words, `auto` coined for an unknown word |
| `der`, `parts` | what a derived word is built from |

### Adding or changing a word

Meanings live in `data/meanings/`, one `russian=english` pair per item. To choose the word yourself, write it after the English: `сова=owl=hukh`. Then rebuild:

```sh
node tools/gen-lexicon.mjs
python -X utf8 tools/build_morph.py
node tools/docs.mjs
npm test
```

Existing words do not change. The Python step needs `pip install -r requirements.txt`.

Never run `gen-lexicon.mjs --fresh`: it coins the whole dictionary again.

### Rules

1. The list of meanings comes first. A script then finds sounds for them, following the [sound rules](1-phonology.md).
2. If a word can be built clearly from existing ones, it gets no new root: "upgrade" is **krog'lui** (крог'луи).
3. Different meanings get different words: a *castle* and a *lock* are one word in Russian, but two in Cthuvian.
