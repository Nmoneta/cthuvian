# Cthuvian

A constructed language in the spirit of H. P. Lovecraft, with a grammar, a 3,300-word dictionary and a translator for English and Russian. [Try it online](https://nmoneta.github.io/cthuvian/).

> **Yethra ghorb'nagl mnag glugh'og ah'bulg.** (Йетхра гхорб'нагл мнаг глугх'ог ах'булг.)
> "The witch was brewing a black potion in the cauldron."

[![The translator page: a night sea with tentacles under a sleeping moon, with an English sentence and its Cthuvian translation](docs/screenshot.png)](https://nmoneta.github.io/cthuvian/)

Lovecraft left only a handful of phrases, such as **Ph'nglui mglw'nafh Cthulhu R'lyeh wgah'nagl fhtagn.** (Пх'нглуи мглв'нафх Ктулху Р'льех вгах'нагл фхтагн.) In Cthuvian that phrase obeys real rules, and those rules can say anything else.

## What is inside

- **A dictionary** of 3,311 entries, as [JSON](data/dictionary.json) and as a [CSV table](data/dictionary.csv). Nearly 95% of roots have a single syllable.
- **Two scripts**, Latin and Cyrillic, with lossless conversion between them.
- **A translator** from English and Russian into Cthuvian and back, with a breakdown of every word.
- **No dependencies.** The translator runs entirely in the browser or in Node.js.

## Try it

**[Open the translator in your browser](https://nmoneta.github.io/cthuvian/)**. Nothing to install, and your text never leaves your device.

### Run it yourself

You need [Node.js](https://nodejs.org) 22 or newer.

```sh
npm start
```

Then open http://localhost:4666.

From the command line, with `en`, `ru` or `cth` as the source language:

```sh
node tools/try.mjs "The moon sleeps." en
```

## The language in a minute

- The verb comes last: "witch potion brews".
- An apostrophe separates the parts of a word: **ah'bulg** (ах'булг) is "brewed", **ghorb'nagl** (гхорб'нагл) is "in the cauldron".
- The suffix 'or marks the plural, 'og marks the object, and the prefix ug' means "not".
- There is a timeless tense, ph', for things that were, are and always will be: **Lhun ph'fhtagn.** (Лхун пх'фхтагн.) "The moon sleeps eternally."

## Documentation

1. [Sounds and writing](docs/en/1-phonology.md)
2. [Grammar](docs/en/2-grammar.md)
3. [The Lovecraft canon](docs/en/3-canon.md)
4. [Lexicon](docs/en/4-lexicon.md)
5. [Translator](docs/en/5-translator.md)
6. [Examples](docs/en/6-examples.md)

По-русски: [README](README.ru.md) и [документация](docs/1-phonology.md).

## How good is the translator?

It follows rules and does not use a neural network. Short interface lines and simple sentences usually come out right, while long or ambiguous ones often need a human eye. On 100 unseen sentences the first run got about 85 right, as graded by Claude. See the [test results and known weak spots](docs/en/5-translator.md#quality).

## Project layout

| Folder | Contents |
|---|---|
| `src/` | the engine: sounds, word coining, Russian, English, translation |
| `data/` | the dictionary and the meanings it is generated from |
| `docs/` | documentation in Russian, with the English version in `docs/en/` |
| `site/` | the translator page |
| `tests/` | run with `npm test` |
| `tools/` | scripts that rebuild the dictionary |

Code comments and test output are in Russian.

## Contributing

Found a word that sounds wrong, or a sentence that translates badly? Open an issue with the sentence and what you expected. To add a word yourself, see [Lexicon](docs/en/4-lexicon.md#adding-or-changing-a-word).

## License

The code, the dictionary and the documentation are under the [MIT License](LICENSE).

Two files, `data/ru-morph.json` and `data/ru-guess.json`, hold Russian word forms derived from [OpenCorpora](https://opencorpora.org) through [pymorphy3](https://github.com/no-plagiarism/pymorphy3). They are under [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/); see [data/NOTICE.md](data/NOTICE.md).

This is an independent project. It is not affiliated with any Cthulhu Mythos publisher.
