# Translator

Open https://nmoneta.github.io/cthuvian/. To run your own copy, use `npm start` and open http://localhost:4666.

Translation happens inside the browser. The text you type is not sent anywhere. The public page counts visits and button presses with GoatCounter, without cookies; copies of the site do not.

## What it does

- Translates Russian and English into Cthuvian and back.
- Switches between Latin and Cyrillic.
- Breaks every word down into root, prefixes and suffixes.
- Makes links to a phrase. The phrase is kept in the part of the address after `#`, which browsers do not send to the server.

## How translation into Cthuvian works

1. The text is split into sentences and words. Numbers, tags and placeholders such as `{count}` or `%s` are left alone.
2. Each word is reduced to its dictionary form: *cauldrons* → *cauldron*, plural.
3. When a word can be read in several ways, the reading that fits the whole sentence best wins.
4. Words are reordered: the verb goes last, modifiers go first.
5. Prefixes and suffixes are added.

## Unknown words

- Proper names are spelled with the sounds of the language.
- Any other unknown word gets a newly coined one. The same source word always gives the same result.
- The page saves coined words in your browser, so that they can be translated back later on the same device.

## Quality

It is a rule-based translator, not a neural network. Short interface lines and simple sentences usually come out right. Long sentences do not always.

| Check | Result |
|---|---|
| 100 unseen sentences, first run | about 85 correct (Russian 45 of 50, English 40 of 50) |
| 40 more unseen Russian sentences | 35 correct |

Claude, the AI model that helped build the project, graded both sets. The errors found were then fixed, so these sets no longer count as an independent test.

## Known weak spots

- Words with several meanings usually take the first one.
- Long sentences with nested clauses.
- The language has no gender, so *she* comes back into Russian as "he" and into English as "they".
- Verb aspect in Russian, and *the* and *a* in English, are guesses.
- Unknown English words sometimes get the wrong part of speech.

## Using it from code

```js
import { make } from './tools/try.mjs';

const t = make();
t.toCth('The witch sleeps.', 'en').latin; // "Yethra fhtagn."
t.fromCth('Yethra fhtagn.', 'en').text;   // "The witch sleeps."
```
