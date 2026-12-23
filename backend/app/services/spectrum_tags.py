"""Load spectrum tag config and match political stance / reporting flags.

Keep in lockstep with `frontend/src/lib/spectrum-matcher.ts` and
`frontend/src/lib/spectrum-tags.json`.
"""

from __future__ import annotations

import json
import re
from functools import lru_cache
from pathlib import Path
from re import Pattern
from typing import Any

_CONFIG_PATH = Path(__file__).resolve().parent.parent / "data" / "spectrum_tags.json"

# Stored on articles — do not rename without a migration.
STANCE_FAVOURABLE = "establishment"
STANCE_CRITICAL = "opposition"
STANCE_NO_LEAN = "neutral"

_HEADLINE_WEIGHT = 2
_CONTEXT_WINDOW = 48


@lru_cache(maxsize=1)
def load_spectrum_tags() -> dict[str, Any]:
    with _CONFIG_PATH.open(encoding="utf-8") as handle:
        data = json.load(handle)
    if not isinstance(data, dict):
        raise ValueError("spectrum_tags.json must be an object")
    return data


def _phrase_to_pattern(phrase: str, *, english: bool) -> str:
    parts = re.split(r"(\(s\))", phrase.strip())
    chunks: list[str] = []
    for part in parts:
        if part == "(s)":
            chunks.append("s?")
            continue
        escaped = re.escape(part)
        escaped = escaped.replace(r"\ ", r"\s+")
        escaped = escaped.replace(r"\-", r"-?")
        escaped = escaped.replace(r"\'", r"'?")
        chunks.append(escaped)
    body = "".join(chunks)
    if english:
        return rf"\b{body}\b"
    return body


def _compile_phrases(phrases: list[str], *, english: bool) -> Pattern[str] | None:
    unique = sorted({p.strip() for p in phrases if p.strip()}, key=len, reverse=True)
    if not unique:
        return None
    joined = "|".join(_phrase_to_pattern(p, english=english) for p in unique)
    return re.compile(joined, re.IGNORECASE)


def _admin_phrases(config: dict[str, Any]) -> tuple[list[str], list[str], list[str], list[str]]:
    admin = config.get("current_administration") or {}
    en_names = [str(n) for n in admin.get("en") or [] if str(n).strip()]
    bn_names = [str(n) for n in admin.get("bn") or [] if str(n).strip()]
    fav_en = [f"praise(s) {name}" for name in en_names] + [f"praise(s) the {name}" for name in en_names]
    crit_en = [f"criticize(s) {name}" for name in en_names] + [
        f"criticize(s) the {name}" for name in en_names
    ]
    fav_bn = [f"{name}ের প্রশংসা" for name in bn_names]
    crit_bn = [f"{name}ের সমালোচনা" for name in bn_names]
    return fav_en, crit_en, fav_bn, crit_bn


@lru_cache(maxsize=1)
def _compiled() -> dict[str, Any]:
    config = load_spectrum_tags()
    stance = config["political_stance"]
    fav = stance["favourable_to_government"]
    crit = stance["critical_of_government"]
    fav_en_admin, crit_en_admin, fav_bn_admin, crit_bn_admin = _admin_phrases(config)

    guard = config.get("matcher_guardrails") or {}
    skip_bn = [str(p) for p in guard.get("skip_if_nearby_bn") or [] if str(p).strip()]
    skip_en = [str(p) for p in guard.get("skip_if_nearby_en") or [] if str(p).strip()]
    neg_en = [str(p) for p in guard.get("negation_en") or [] if str(p).strip()]
    neg_bn = [str(p) for p in guard.get("negation_bn") or [] if str(p).strip()]

    skip_patterns: list[Pattern[str]] = []
    if skip_bn:
        skip_patterns.append(re.compile("|".join(re.escape(p) for p in skip_bn)))
    if skip_en:
        skip_patterns.append(
            re.compile("|".join(_phrase_to_pattern(p, english=True) for p in skip_en), re.IGNORECASE)
        )

    neg_patterns: list[Pattern[str]] = []
    if neg_en:
        neg_patterns.append(
            re.compile(
                r"\b(?:" + "|".join(re.escape(p) for p in neg_en) + r")\b",
                re.IGNORECASE,
            )
        )
    if neg_bn:
        neg_patterns.append(re.compile("|".join(re.escape(p) for p in neg_bn)))

    flags = config["reporting_flags"]
    unverified = flags["unverified_claim"]
    sensational = flags["sensational_headline"]
    unnamed = flags["unnamed_source"]
    punct = str(sensational.get("punctuation_regex") or "").strip() or r"[!?]{2,}"

    overlay = config["source_overlay"]["international_outlet"]
    outlets = frozenset(str(n) for n in overlay.get("outlets") or [])

    exclude_bn = [str(p) for p in unnamed.get("exclude_bn") or [] if str(p).strip()]

    return {
        "favourable": _compile_phrases(list(fav.get("en") or []) + fav_en_admin, english=True),
        "favourable_bn": _compile_phrases(list(fav.get("bn") or []) + fav_bn_admin, english=False),
        "critical": _compile_phrases(list(crit.get("en") or []) + crit_en_admin, english=True),
        "critical_bn": _compile_phrases(list(crit.get("bn") or []) + crit_bn_admin, english=False),
        "unverified": _compile_phrases(
            list(unverified.get("en") or []),
            english=True,
        ),
        "unverified_bn": _compile_phrases(list(unverified.get("bn") or []), english=False),
        "sensational": _compile_phrases(list(sensational.get("en") or []), english=True),
        "sensational_bn": _compile_phrases(list(sensational.get("bn") or []), english=False),
        "sensational_punct": re.compile(punct),
        "unnamed": _compile_phrases(list(unnamed.get("en") or []), english=True),
        "unnamed_bn": _compile_phrases(list(unnamed.get("bn") or []), english=False),
        "unnamed_exclude": [re.compile(re.escape(p)) for p in exclude_bn],
        "skip_nearby": skip_patterns,
        "negation": neg_patterns,
        "international_outlets": outlets,
        "overlay_label_en": str(overlay.get("label_en") or "International outlet"),
        "overlay_label_bn": str(overlay.get("label_bn") or ""),
    }


def international_outlet_names() -> frozenset[str]:
    return _compiled()["international_outlets"]


def is_international_outlet(source_name: str | None) -> bool:
    return bool(source_name) and source_name in international_outlet_names()


def _window(text: str, start: int, end: int) -> str:
    lo = max(0, start - _CONTEXT_WINDOW)
    hi = min(len(text), end + _CONTEXT_WINDOW)
    return text[lo:hi]


def _should_skip(text: str, start: int, end: int) -> bool:
    compiled = _compiled()
    nearby = _window(text, start, end)
    before = text[max(0, start - _CONTEXT_WINDOW) : start]
    for pattern in compiled["skip_nearby"]:
        if pattern.search(nearby):
            return True
    for pattern in compiled["negation"]:
        if pattern.search(before):
            return True
    return False


def _count_hits(pattern: Pattern[str] | None, text: str, *, guard: bool) -> int:
    if pattern is None or not text:
        return 0
    hits = 0
    for match in pattern.finditer(text):
        if guard and _should_skip(text, match.start(), match.end()):
            continue
        hits += 1
    return hits


def _stance_score(title: str, excerpt: str, kind: str) -> int:
    compiled = _compiled()
    en = compiled[kind]
    bn = compiled[f"{kind}_bn"]
    score = _HEADLINE_WEIGHT * (
        _count_hits(en, title, guard=True) + _count_hits(bn, title, guard=True)
    )
    if excerpt:
        score += _count_hits(en, excerpt, guard=True) + _count_hits(bn, excerpt, guard=True)
    return score


def infer_government_perspective(title: str, excerpt: str | None = None) -> str:
    """Favourable / critical / no clear lean from this article's headline and excerpt."""
    body = excerpt or ""
    for_score = _stance_score(title, body, "favourable")
    against_score = _stance_score(title, body, "critical")
    if for_score > against_score:
        return STANCE_FAVOURABLE
    if against_score > for_score:
        return STANCE_CRITICAL
    return STANCE_NO_LEAN


def is_unverified_claim_text(text: str) -> bool:
    compiled = _compiled()
    return bool(
        _count_hits(compiled["unverified"], text, guard=False)
        or _count_hits(compiled["unverified_bn"], text, guard=False)
    )


def is_sensational_headline_text(text: str) -> bool:
    compiled = _compiled()
    if compiled["sensational_punct"].search(text):
        return True
    return bool(
        _count_hits(compiled["sensational"], text, guard=False)
        or _count_hits(compiled["sensational_bn"], text, guard=False)
    )


def is_unnamed_source_text(text: str) -> bool:
    compiled = _compiled()
    for exclude in compiled["unnamed_exclude"]:
        if exclude.search(text):
            # Drop excluded spans so সূত্রপাত is not treated as সূত্র.
            text = exclude.sub(" ", text)
    return bool(
        _count_hits(compiled["unnamed"], text, guard=False)
        or _count_hits(compiled["unnamed_bn"], text, guard=False)
    )
