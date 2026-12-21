"""Rebuild race word counts from the ISIP Switchboard MS98 transcriptions."""
import collections
import hashlib
import json
import pathlib
import re
import sys
import tarfile

source = pathlib.Path(sys.argv[1])
words = collections.Counter()
target = pathlib.Path("src/games/edition/spoken.json")
terms = set(json.loads(target.read_text())) | {
    "water gun","soccer ball","tree trunk","grappling hook","climbing claws","zip line","rope gun","pogo stick"
}
with tarfile.open(source, "r|gz") as archive:
    for member in archive:
        if member.name.endswith("-trans.text"):
            for row in archive.extractfile(member):
                previous = ""
                for word in row.decode("latin1").lower().split()[3:]:
                    if re.fullmatch("[a-z]+", word):
                        words[word] += 1
                        if previous + " " + word in terms:
                            words[previous + " " + word] += 1
                    previous = word

counts = {word: words[word] for word in sorted(terms)}
target.write_text(json.dumps(counts, indent=2) + "\n")
print(hashlib.sha256(source.read_bytes()).hexdigest(), sum(n for w, n in words.items() if " " not in w))
