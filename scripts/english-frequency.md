# English frequency targets for the shared maker course

The ranked list in [english-frequency.json](english-frequency.json) uses the
[Universal Dependencies English Web Treebank r2.16](https://github.com/UniversalDependencies/UD_English-EWT/tree/4c89b5833a70aa5ed3a00bad2f23f57992cc7df8).
Zipf describes rank and frequency. It does not specify a corpus or a fixed
dictionary. We use observed counts, accumulated separately for common nouns
and adjectives until each reaches 99% of its token count. All words tied at
that rank are included. This is a sample of web English with some specialist
terms, particularly from email.

Count lowercased lemmas from integer token rows across train, dev and test.
Keep NOUN and ADJ, including a spelling in both when appropriate. Count words
made of English letters with optional internal hyphens or apostrophes.
Proper names tagged PROPN, numeric forms, file paths and punctuation are
outside this definition.

| Part of speech | Lemmas | Selected tokens | Eligible tokens | Cutoff |
| -------------- | -----: | --------------: | --------------: | -----: |
| NOUN           |  5,925 |          42,248 |          42,248 |      1 |
| ADJ            |  2,240 |          16,743 |          16,743 |      1 |

The 99% cutoff includes singletons in both lists. This covers all eligible tokens in this particular corpus, including unusual names tagged as common nouns, abbreviations and spelling variants.

Run `node scripts/recount-english.mjs path/to/UD_English-EWT` on that checkout.
Run `node scripts/check-english.mjs` to load every entry through Vite, check
a modifier on a compatible noun or edit, reload the shared course and run
twelve simulation ticks with six racers. Set RELEASE_SHA to also place each
entry in Chromium and check the public editor's copied course. The published
online match checks scoring and maker rotation separately.

The frequency table derives from Universal Dependencies English Web Treebank
annotations © 2013–2021 by The Board of Trustees of The Leland Stanford Junior
University. The aggregated and filtered frequency table is distributed under
[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).

## British National Corpus additions

[bnc-frequency.json](bnc-frequency.json) records the 536 noun and 247 adjective
gaps at revision b6ce90d against [Adam Kilgarriff's lemmatised BNC list](https://kilgarriff.co.uk/bnc-readme.html).
Each value is the observed count in [lemma.num](https://kilgarriff.co.uk/BNClists/lemma.num)
for that exact headword and part of speech (n or a). The source has 6,318
ranked rows including 3,262 nouns and 1,124 adjectives. Preserve spelling
variants and separate grammatical roles. Existing collectible subjects count
as known nouns. Laboratory and ridge gained terrain models after the comparison.

Run `node scripts/check-english.mjs --bnc` to check these 783 entries alone.
The default run includes both lists. The EWT recount remains independent.
