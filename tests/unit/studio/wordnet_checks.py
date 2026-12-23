import gzip
import sys
import unittest
import xml.etree.ElementTree as ET
from pathlib import Path
from tempfile import TemporaryDirectory

sys.path.insert(0, "scripts/craft/source")
import wordnet as source

HEADER = dict(id="oewn", label="Open English Wordnet", language="en",
              version="2025", url="https://github.com/globalwordnet/english-wordnet",
              license="https://creativecommons.org/licenses/by/4.0")


class SourceTests(unittest.TestCase):
    def test_pin(self):
        for data, reason in [(b"", "length"), (bytes(11_363_503), "SHA-256")]:
            with self.assertRaisesRegex(ValueError, reason):
                source.verify_bytes(data)

    def test_provenance(self):
        source.verify_header(HEADER)
        for key in HEADER:
            missing = HEADER.copy()
            del missing[key]
            for bad in [missing, HEADER | {key: HEADER[key] + "+"}]:
                with self.subTest(bad=bad), self.assertRaisesRegex(ValueError, key):
                    source.verify_header(bad)

    def test_normalization_and_counts(self):
        self.assertEqual(source.normalize("Ｓtraße"), "strasse")
        lexicon = ET.Element("Lexicon", HEADER)
        for name, key in [("Cat", "a"), ("cat", "b"), ("Ｃat", "b"), ("sea-lion", "c")]:
            entry = ET.SubElement(lexicon, "LexicalEntry")
            ET.SubElement(entry, "Lemma", writtenForm=name, partOfSpeech="n")
            ET.SubElement(entry, "Sense", synset=key)
            ET.SubElement(entry, "Form", writtenForm="cats")
        # Four entries, two normalized labels, three senses, one ambiguous probe hit.
        with self.assertRaisesRegex(ValueError, r"nouns: .*got \[4, 2, 3, 0, 1, 1, 144, 1, 1\]"):
            source.inventory(gzip.compress(ET.tostring(lexicon)))

    def test_distribution(self):
        with TemporaryDirectory() as folder:
            root = Path(folder)
            (root / "public/licenses").mkdir(parents=True)
            (root / "public/licenses/source.txt").write_text("Open English Wordnet")
            with self.assertRaises(FileNotFoundError):
                source.check_assets(root)
            (root / "dist/assets").mkdir(parents=True)
            source.check_assets(root)
            xml = b'<LexicalResource><Lexicon id="oewn"><LexicalEntry id="oewn-example-n">'
            for directory in ["public/licenses", "dist/assets"]:
                for payload in [xml, gzip.compress(xml), b"prefix" + gzip.compress(xml)]:
                    file = root / directory / "renamed.bin"
                    file.write_bytes(payload)
                    with self.assertRaisesRegex(ValueError, "renamed.bin"):
                        source.check_assets(root)
                    file.unlink()


if __name__ == "__main__":
    unittest.main()
