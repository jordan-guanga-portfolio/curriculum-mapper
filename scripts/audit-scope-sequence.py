#!/usr/bin/env python3
"""Report which courses still have no scope & sequence document.

Compares a folder of scope & sequence files against data/course-inventory.json
(built from the 2026/27 timetables) and prints what is missing, by teacher.

    python3 scripts/audit-scope-sequence.py ~/Desktop/"New Folder With Items"
    python3 scripts/audit-scope-sequence.py <folder> --division Secondary
    python3 scripts/audit-scope-sequence.py <folder> --grades 9,10,11,12

Matching is deliberately conservative: a course counts as covered only when a
filename contains both its grade and a distinctive word from its name. An
unmatched course is reported as MISSING TO CHECK, not asserted as absent --
the same distinction the heat map draws between "no evidence" and "not matched".
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
INVENTORY = REPO / "data" / "course-inventory.json"
DOC_SUFFIXES = {".docx", ".doc", ".pdf", ".xlsx", ".pages"}

# Words too common to identify a course on their own.
STOP = {
    "the", "and", "with", "for", "of", "in", "a", "an", "to",
    "unit", "overview", "scope", "sequence", "plan", "year", "semester",
    "fall", "spring", "draft", "approved", "review", "needed", "integrated",
    "tft", "grade", "lab", "honors", "h", "r", "se", "online", "class",
    # "ap" appears in every AP course name, so it identifies nothing on its
    # own -- leaving it in matched "AP Physics" to "AP Biology".
    "ap", "g", "unitoverview",
}

# Course-name spelling variants seen in the real documents.
SYNONYMS = {
    "l/a": "languagearts", "la": "languagearts", "languagearts": "languagearts",
    "w-seminar": "writingseminar", "writingseminar": "writingseminar",
    "phy-science": "physicalscience", "physicalscience": "physicalscience",
    "pre-calculus": "precalculus", "precalculus": "precalculus",
    "c/b": "characterleadership", "c&l": "characterleadership",
    "heroic": "hero", "hero": "hero",
    "identity": "korean", "korean": "korean",
    "comparative": "comparativegovernment",
}


def fold(text: str) -> str:
    """Lowercase, strip accents and punctuation, collapse to bare tokens."""
    text = unicodedata.normalize("NFKD", text)
    return re.sub(r"[^a-z0-9가-힣]+", " ", text.lower()).strip()


def tokens(text: str) -> set[str]:
    """Distinctive tokens, with digits stripped so 'Algebra1' meets 'Algebra'."""
    out = set()
    for raw in fold(text).split():
        raw = SYNONYMS.get(raw, raw)
        for form in {raw, re.sub(r"\d+", "", raw)}:
            if form and form not in STOP and len(form) > 1 and not form.isdigit():
                out.add(form)
    return out


def overlaps(a: set[str], b: set[str]) -> bool:
    """True when the two token sets share a distinctive word.

    Exact hits first; then containment for long tokens, so 'precalculus'
    matches 'calculus' while short words cannot pull unrelated courses
    together.
    """
    if a & b:
        return True
    for x in a:
        for y in b:
            if len(x) >= 6 and len(y) >= 6 and (x in y or y in x):
                return True
    return False


def grades_in(text: str) -> set[str]:
    """Grade numbers mentioned, expanding ranges like '11-12' to {11, 12}.

    Ranges are read from the raw text (hyphens intact); individual grades from
    the folded text. Folding matters because `_` is a regex word character, so
    `\\b` never fires in `9_Korean_Identity` and the grade would be missed --
    which silently disables the caller's grade filter rather than erroring.
    `G9`-style prefixes are unglued for the same reason.
    """
    found: set[str] = set()
    for a, b in re.findall(r"(?<!\d)(\d{1,2})\s*-\s*(\d{1,2})(?!\d)", text):
        if int(a) <= int(b) <= 12:
            found |= {str(g) for g in range(int(a), int(b) + 1)}
    flat = re.sub(r"\bg(?=\d)", " ", fold(text))
    # Section suffixes: "1L"/"3J" are grade + Love/Joy, not a course name.
    flat = re.sub(r"\b(\d{1,2})[lj]\b", r"\1 ", flat)
    # Digits glued to letters are part of a course name ("Algebra1"), not a
    # grade -- require the number to stand alone.
    for g in re.findall(r"(?<![\da-z])(\d{1,2})(?![\da-z])", flat):
        if 1 <= int(g) <= 12:
            found.add(g)
    return found


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("folder", help="folder of scope & sequence documents")
    ap.add_argument("--division", help="Elementary | Secondary")
    ap.add_argument("--grades", help="comma-separated, e.g. 9,10,11,12")
    ap.add_argument("--inventory", default=str(INVENTORY))
    args = ap.parse_args()

    folder = Path(args.folder).expanduser()
    if not folder.is_dir():
        print(f"not a folder: {folder}", file=sys.stderr)
        return 1

    courses = json.loads(Path(args.inventory).read_text(encoding="utf-8"))["courses"]
    if args.division:
        courses = [c for c in courses if c["division"] == args.division]
    if args.grades:
        want = {g.strip() for g in args.grades.split(",")}
        courses = [c for c in courses if want & grades_in(c["grade"])]

    docs = [p for p in sorted(folder.iterdir())
            if p.suffix.lower() in DOC_SUFFIXES and not p.name.startswith((".", "~$"))]
    doc_info = [(p, tokens(p.stem), grades_in(p.stem)) for p in docs]

    matched: dict[str, list[Path]] = defaultdict(list)
    used: set[Path] = set()
    for c in courses:
        ctoks = tokens(c["course"])
        cgrades = grades_in(c["grade"])
        for path, dtoks, dgrades in doc_info:
            if cgrades and dgrades and not (cgrades & dgrades):
                continue
            if overlaps(ctoks, dtoks):
                matched[c["course"]].append(path)
                used.add(path)

    missing = [c for c in courses if c["course"] not in matched]

    print(f"scope & sequence audit — {folder}")
    print(f"  courses in scope : {len(courses)}")
    print(f"  documents found  : {len(docs)}")
    print(f"  courses covered  : {len(courses) - len(missing)}")
    print(f"  MISSING TO CHECK : {len(missing)}\n")

    by_teacher: dict[str, list[dict]] = defaultdict(list)
    for c in missing:
        by_teacher[c["teacher"] or "(no teacher listed)"].append(c)
    if missing:
        print("=== NO DOCUMENT MATCHED, BY TEACHER ===")
        for t in sorted(by_teacher, key=lambda k: (-len(by_teacher[k]), k)):
            print(f"\n{t}  ({len(by_teacher[t])})")
            for c in by_teacher[t]:
                units = f"{c['units']}U" if c.get("units") else "—"
                print(f"    · {c['course']:<50} {c['subject']:<22} {units}")

    unclaimed = [p for p in docs if p not in used]
    if unclaimed:
        print(f"\n=== DOCUMENTS MATCHING NO TIMETABLED COURSE ({len(unclaimed)}) ===")
        print("    (a course not in the timetable, or a naming mismatch — check each)")
        for p in unclaimed:
            print(f"    · {p.name}")

    dupes = {k: v for k, v in matched.items() if len(v) > 1}
    if dupes:
        print(f"\n=== COURSES MATCHING SEVERAL DOCUMENTS ({len(dupes)}) ===")
        for k, v in dupes.items():
            print(f"    · {k}")
            for p in v:
                print(f"        {p.name}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
