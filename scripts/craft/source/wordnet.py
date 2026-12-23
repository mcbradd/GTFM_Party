"""K10a. Run from repo root after npm run build with Python 3.14.

curl -fL https://en-word.net/downloads/english-wordnet-2025.xml.gz -o wordnet.local
python scripts/craft/source/wordnet.py wordnet.local
Only aggregate measurements leave this process. No selected export or game credit.
"""

import argparse
import gzip
import hashlib
import json
import re
import unicodedata
import xml.etree.ElementTree as ET
import zlib
from collections import defaultdict
from io import BytesIO
from pathlib import Path

URL = "https://en-word.net/downloads/english-wordnet-2025.xml.gz"
SHA256 = "9ca6d1dcb75f822fdd66617f7d9da48142ace38dd544d6ad5e2feca1674ad3fe"
HEADER = dict(id="oewn", label="Open English Wordnet", language="en",
              version="2025", url="https://github.com/globalwordnet/english-wordnet",
              license="https://creativecommons.org/licenses/by/4.0")


def compare(name, actual, expected):
    if actual != expected:
        raise ValueError(f"{name}: expected {expected}, got {actual}")


def verify_bytes(data):
    compare("compressed length", len(data), 11_363_503)
    compare("SHA-256", hashlib.sha256(data).hexdigest(), SHA256)


def verify_header(header):
    for field, value in HEADER.items():
        compare(field, header.get(field), value)


def contains_xml(data):
    return b"<LexicalResource" in data and b"oewn" in data


def check_assets(root):
    for directory in ("public", "dist"):
        # iterdir fails closed when the build is absent.
        pending = list((root / directory).iterdir())
        while pending:
            path = pending.pop()
            if path.is_symlink():
                raise ValueError(f"Cannot verify symlink {path}")
            if path.is_dir():
                pending.extend(path.iterdir())
                continue
            data = path.read_bytes()
            if contains_xml(data):
                raise ValueError(f"Wordnet XML in {path}")
            # Inspect embedded gzip headers too, independently of asset names.
            for match in re.finditer(b"\x1f\x8b\x08", data):
                try:
                    prefix = zlib.decompressobj(31).decompress(
                        memoryview(data)[match.start():], 4096)
                except zlib.error:
                    continue
                if contains_xml(prefix):
                    raise ValueError(f"Wordnet gzip in {path}")


def normalize(label):
    return unicodedata.normalize("NFKC", label).casefold()


def inventory(data):
    labels = {"n": defaultdict(set), "a": defaultdict(set)}
    counts = {"n": 0, "a": 0}
    short = defaultdict(set)
    families = defaultdict(set)
    children = defaultdict(set)
    headers = 0
    with gzip.GzipFile(fileobj=BytesIO(data)) as xml:
        for _, node in ET.iterparse(xml):
            if node.tag == "Lexicon":
                verify_header(node.attrib)
                headers += 1
            elif node.tag == "LexicalEntry":
                lemma = node.find("Lemma").attrib
                pos = lemma["partOfSpeech"]
                if pos == "s":
                    pos = "a"
                if pos in labels:
                    counts[pos] += 1
                    raw = lemma["writtenForm"]
                    ids = {sense.attrib["synset"] for sense in node.findall("Sense")}
                    labels[pos][normalize(raw)].update(ids)
                    if pos == "n" and len(raw) <= 24 and re.fullmatch(r"[a-z]+(?:[- ][a-z]+){0,2}", raw):
                        for key in ids:
                            short[key].add(raw)
                node.clear()
            elif node.tag == "Synset":
                key = node.attrib["id"]
                families[node.attrib["lexfile"]].add(key)
                for edge in node.findall("SynsetRelation"):
                    if edge.get("relType") == "hypernym":
                        children[edge.attrib["target"]].add(key)
                node.clear()
    compare("Lexicon count", headers, 1)

    document = Path("docs/production2/language.md").read_text(encoding="utf8")
    report = {}
    for pos, name, family, expected in [
        ("n", "nouns", "Noun family", [98220, 97618, 71864, 48961, 3851, 14783, 144, 142, 79]),
        ("a", "adjectives", "Modifier dimension", [21643, 21575, 18219, 509, 2915, 5025, 72, 65, 43]),
    ]:
        index = labels[pos]
        table = document.split(f"| {family} | Twelve probes |", 1)[1].split("\n\n", 1)[0]
        probes = {word for row in table.splitlines()[2:]
                  for word in row.split("|")[2].strip().split(", ")}
        hits = probes.intersection(index)
        report[name] = [
            counts[pos], len(index), len(set().union(*index.values())),
            sum(" " in label for label in index), sum("-" in label for label in index),
            sum(len(ids) > 1 for ids in index.values()), len(probes), len(hits),
            sum(len(index[label]) > 1 for label in hits),
        ]
        compare(name, report[name], expected)

    def measure(name, ids, expected):
        eligible = ids.intersection(short)
        forms = set().union(*(short[key] for key in eligible))
        report[name] = [len(ids), len(eligible), len(forms),
                        sum(len(labels["n"][form]) == 1 for form in forms)]
        compare(name, report[name], expected)

    union = set()
    for name, expected in {
        "noun.artifact": [11985, 11512, 15627, 11983],
        "noun.plant": [5588, 4856, 7251, 5844],
        "noun.animal": [4654, 4105, 5866, 4802],
        "noun.food": [2670, 2398, 3273, 2171],
    }.items():
        measure(name, families[name], expected)
        union.update(families[name])
    measure("union", union, [24897, 22871, 30772, 24800])

    for root, expected in {
        "oewn-02861626-n": [65, 65, 93, 65],
        "oewn-03494245-n": [163, 155, 225, 186],
        "oewn-03486255-n": [10, 8, 14, 10],
        "oewn-03921556-n": [35, 35, 70, 55],
        "oewn-02086723-n": [190, 109, 147, 122],
        "oewn-01848972-n": [44, 42, 66, 50],
    }.items():
        visited = set()
        pending = [root]
        while pending:
            key = pending.pop()
            if key not in visited:
                visited.add(key)
                pending.extend(children[key])
        measure(root, visited, expected)
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archive", type=Path)
    data = parser.parse_args().archive.read_bytes()
    verify_bytes(data)
    check_assets(Path.cwd())
    print(json.dumps(dict(source=URL, sha256=SHA256, bytes=len(data), header=HEADER,
                          unicode=unicodedata.unidata_version, inventory=inventory(data),
                          checked=["public", "dist"])))
