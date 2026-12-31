"""Generate local speech offsets from public domain USFM, without storing verse text.
Run from repo root with the three downloaded zip paths in this order:
https://bereanbible.com/bsb_usfm.zip
https://ebible.org/Scriptures/engwebp_usfm.zip
https://ebible.org/Scriptures/eng-kjv_usfm.zip
"""
import json
import re
import sys
import zipfile
from pathlib import Path


def verses(archive):
    with zipfile.ZipFile(archive) as source:
        for name in sorted(source.namelist()):
            if not name.endswith(".usfm"):
                continue
            text = source.read(name).decode("utf-8-sig")
            if r"\wj " not in text:
                continue
            book = re.search(r"\\id (\w+)", text)[1]
            # Exclude notes, headings, cross references and Strong's attributes.
            text = re.sub(r"\\(f|x) .*?\\\1\*", "", text, flags=re.S)
            text = re.sub(r"^\\(?:s\d*|r|ms\d*|mr|d)\s.*$", "", text, flags=re.M)
            text = re.sub(r"\\\+?w ([^|]+)\|[^\\]*\\\+?w\*", r"\1", text)
            for chapter in re.split(r"\\c ", text)[1:]:
                number = int(chapter.split()[0])
                for verse in re.split(r"\\v ", chapter)[1:]:
                    n, _, content = verse.partition(" ")
                    yield book + str(number), int(n.strip()), content


def encode(content):
    # Count Latin letters only so whitespace, punctuation and quotes can vary.
    letters = ""
    boundaries = []
    for token in re.split(r"(\\wj\*?)", content):
        if token.startswith(r"\wj"):
            assert token == (r"\wj*" if len(boundaries) % 2 else r"\wj")
            if boundaries and boundaries[-1] == len(letters):
                boundaries.pop()
            else:
                boundaries.append(len(letters))
        else:
            plain = re.sub(r"\\\+?\w+\*?", "", token)
            letters += re.sub("[^a-zA-Z]", "", plain).lower()
    assert len(boundaries) % 2 == 0, content
    if not boundaries:
        return 0
    if boundaries == [0, len(letters)]:
        return 1
    # Guard against applying partial offsets to a differently worded edition.
    check = 0
    for char in letters:
        check = (check * 31 + ord(char)) % 65536
    return [check, *boundaries]


def edition(path):
    chapters = {}
    for key, n, content in verses(path):
        code = encode(content)
        if code:
            row = chapters.setdefault(key, [])
            assert len(row) < n
            row.extend([0] * (n - len(row) - 1))
            row.append(code)
    assert all(book + "1" in chapters for book in ("JHN", "MRK"))
    return chapters


if __name__ == "__main__":
    bsb, web, kjv = sys.argv[1:]
    data = {key: edition(path) for key, path in zip(("bsb", "web", "kjv"), (bsb, web, kjv))}
    Path("public/bible-red-letters.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
