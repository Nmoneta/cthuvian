# Third-party data

`ru-morph.json` and `ru-guess.json` contain Russian inflection data derived from the [OpenCorpora](https://opencorpora.org) dictionary, revision 417150, through the packages `pymorphy3` 2.0.6 and `pymorphy3-dicts-ru` 2.4.417150.4580142.

- License of both files: [Creative Commons Attribution-ShareAlike 3.0](https://creativecommons.org/licenses/by-sa/3.0/)
- Changes made: only the forms of words in this dictionary, and a table of common word endings, were extracted and packed into JSON by `tools/build_morph.py` and `tools/build_guess.py`.

Everything else in this repository is under the MIT License in the root folder.
