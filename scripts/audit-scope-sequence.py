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


def grades_in(text: str, glued: bool = False) -> set[str]:
    """Grade numbers mentioned, expanding ranges like '11-12' to {11, 12}.

    Ranges are read from the raw text (hyphens intact); individual grades from
    the folded text. Folding matters because `_` is a regex word character, so
    `\\b` never fires in `9_Korean_Identity` and the grade would be missed --
    which silently disables the caller's grade filter rather than erroring.
    `G9`-style prefixes are unglued for the same reason.

    `glued=True` also reads a number welded to the end of a word, which is how
    every document in the corpus is named: `Biology10`, `Physical Science8`,
    `Bible12`, `Bio9&10`. Pass it for FILENAMES ONLY. Course rows are safe
    without it -- their grade arrives in its own `grade` field, and where a
    course name does carry a level it is spaced (`Algebra 2`, `Chinese 1`,
    `Writing Seminar 2`), so nothing in the inventory needs the protection.
    Year stamps survive either way: `Fall2022` and `Spring2024` leave their
    trailing pair preceded by a digit, and `Fall22-23` exceeds grade 12.
    """
    found: set[str] = set()
    for a, b in re.findall(r"(?<!\d)(\d{1,2})\s*-\s*(\d{1,2})(?!\d)", text):
        if int(a) <= int(b) <= 12:
            found |= {str(g) for g in range(int(a), int(b) + 1)}
    flat = re.sub(r"\bg(?=\d)", " ", fold(text))
    # Section suffixes: "1L"/"3J" are grade + Love/Joy, not a course name.
    flat = re.sub(r"\b(\d{1,2})[lj]\b", r"\1 ", flat)
    # A number standing alone is a grade anywhere; one glued to a word is a
    # grade only in a filename.
    pattern = r"(?<![\d])(\d{1,2})(?![\da-z])" if glued else r"(?<![\da-z])(\d{1,2})(?![\da-z])"
    for g in re.findall(pattern, flat):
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
    doc_info = [(p, tokens(p.stem), grades_in(p.stem, glued=True)) for p in docs]

    # A match is only CONFIRMED when both sides named a grade and they agree.
    # When either side is silent the subject words still overlap, but nothing
    # ties the document to this grade -- that is a lead to check by hand, not
    # coverage. Counting those as covered is what made a grade 8 physical
    # science document look like evidence for "1L Science".
    matched: dict[str, list[Path]] = defaultdict(list)
    unverified: dict[str, list[Path]] = defaultdict(list)
    used: set[Path] = set()
    for c in courses:
        ctoks = tokens(c["course"])
        cgrades = grades_in(c["grade"])
        for path, dtoks, dgrades in doc_info:
            if not overlaps(ctoks, dtoks):
                continue
            if cgrades and dgrades:
                if not (cgrades & dgrades):
                    continue
                matched[c["course"]].append(path)
            else:
                unverified[c["course"]].append(path)
            used.add(path)

    missing = [c for c in courses if c["course"] not in matched]

    print(f"scope & sequence audit — {folder}")
    print(f"  courses in scope : {len(courses)}")
    print(f"  documents found  : {len(docs)}")
    print(f"  courses covered  : {len(courses) - len(missing)}  (grade confirmed)")
    print(f"  MISSING TO CHECK : {len(missing)}")
    leads = [c for c in missing if c["course"] in unverified]
    print(f"    of which, leads: {len(leads)}  (subject matched, grade unconfirmed)\n")

    # Before this output goes anywhere near a teacher's name: when a folder
    # holds far fewer documents than courses, the likeliest explanation is that
    # it is the wrong folder or a stale archive -- not that every listed
    # teacher failed to write one. Say so rather than let the reader infer it.
    if docs and len(docs) < len(courses) / 4:
        print("!! READ THIS BEFORE ACTING ON THE LIST BELOW")
        print(f"   {len(docs)} documents against {len(courses)} courses. A gap this size")
        print("   usually means an incomplete or out-of-date folder, not that these")
        print("   teachers produced nothing. Confirm where current documents live")
        print("   before treating any name below as missing work.\n")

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

    if unverified:
        print(f"\n=== SUBJECT MATCHED, GRADE UNCONFIRMED ({len(unverified)}) ===")
        print("    (one side named no grade — confirm by opening the document)")
        for k, v in unverified.items():
            flag = "" if k in matched else "   ← otherwise uncovered"
            print(f"    · {k}{flag}")
            for p in v:
                print(f"        {p.name}")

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
