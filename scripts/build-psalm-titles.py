"""Run with engwebp_usfm.zip and eng-kjv_usfm.zip from https://ebible.org/Scriptures/.
Extract public-domain Psalm superscriptions omitted from the plain-text API.
"""
import json
import re
import sys
import zipfile
from pathlib import Path


def titles(path):
    result = {}
    with zipfile.ZipFile(path) as archive:
        book = archive.read(next(n for n in archive.namelist() if "PSA" in n and n.endswith(".usfm"))).decode()
    for chapter in re.split(r"\\c ", book)[1:]:
        n = int(chapter.split()[0])
        if n == 119:  # Acrostic stanza labels, not a Psalm superscription.
            continue
        lines = re.findall(r"^\\d (.*)", chapter.split(r"\v ")[0], re.M)
        title = re.sub(r"\\f .*?\\f\*", "", " ".join(lines))
        title = re.sub(r"\\\+?w ([^|]+)\|[^\\]*\\\+?w\*", r"\1", title)
        title = re.sub(r"\\(?:add|nd)\*?", "", title)
        if title.strip():
            assert "\\" not in title, title
            result[n] = " ".join(title.split())
    return result


web, kjv = sys.argv[1:]
Path("data/psalmTitles.json").write_text(json.dumps({"web": titles(web), "kjv": titles(kjv)}, indent=2, ensure_ascii=False) + "\n")
