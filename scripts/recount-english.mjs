import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import targets from "./english-frequency.json" with { type: "json" };

// Recount the pinned UD English EWT treebank. Skip range and empty node IDs.
const counts = { NOUN: new Map(), ADJ: new Map() };
for (const split of ["train", "dev", "test"]) {
  const file = join(process.argv[2], "en_ewt-ud-" + split + ".conllu");
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const [id, , lemma, pos] = line.split("\t");
    if (
      !Object.hasOwn(counts, pos) ||
      !/^\d+$/.test(id) ||
      !/^[A-Za-z]+(?:['-][A-Za-z]+)*$/.test(lemma)
    )
      continue;
    const word = lemma.toLowerCase();
    counts[pos].set(word, (counts[pos].get(word) ?? 0) + 1);
  }
}
for (const [pos, words] of Object.entries(counts)) {
  const total = [...words.values()].reduce((a, b) => a + b, 0);
  const selected = {};
  let mass = 0,
    cutoff = 0;
  for (const [word, count] of [...words].sort((a, b) => b[1] - a[1])) {
    if (mass * 100 >= total * 99 && count < cutoff) break;
    cutoff = count;
    selected[word] = count;
    mass += count;
  }
  assert.deepEqual(selected, targets[pos]);
  console.log(
    pos,
    Object.keys(selected).length,
    "lemmas",
    mass,
    "of",
    total,
    "tokens. Minimum count",
    cutoff,
  );
}
