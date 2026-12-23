"""Load spectrum tag config and match political stance / reporting flags / topics.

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

TOPIC_NEWS = "news"
TOPIC_POLITICS = "politics"
TOPIC_OPINION = "opinion"
TOPIC_NEWS_LABELS = ("News", "সংবাদ")

_HEADLINE_WEIGHT = 2
_CONTEXT_WINDOW = 48
_G_TOKEN = "{G}"
# Film/song titles in quotes should not trip unverified or sensational flags.
_QUOTED_SPAN = re.compile(
    r'["“«『「][^"“”«»『』「」]{0,80}["”»』」]'
    r"|‘[^’]{0,80}’"
)
_EN_THEABLE = frozenset({"government", "prime minister"})

_BN_CHAR = r"\u0980-\u09FF"
# Inflectional endings only — not compound tails (বিশ্বকাপ, বিশ্ববিদ্যালয়).
_BN_ENDINGS = (
    "ের",
    "কে",
    "তে",
    "েই",
    "গুলো",
    "গুলি",
    "দের",
    "রা",
    "টি",
    "টা",
    "য়",
    "ে",
    "ও",
    "ই",
    "র",
)
_BN_ENDINGS_GROUP = "(?:" + "|".join(re.escape(e) for e in sorted(_BN_ENDINGS, key=len, reverse=True)) + ")?"


def _normalize_bangla(text: str) -> str:
    """Fold য়/ড়/ঢ় into য+় / ড+় / ঢ+় so one spelling matches both."""
    return (
        text.replace("\u09df", "\u09af\u09bc")
        .replace("\u09dc", "\u09a1\u09bc")
        .replace("\u09dd", "\u09a2\u09bc")
    )


@lru_cache(maxsize=1)
def load_spectrum_tags() -> dict[str, Any]:
    with _CONFIG_PATH.open(encoding="utf-8") as handle:
        data = json.load(handle)
    if not isinstance(data, dict):
        raise ValueError("spectrum_tags.json must be an object")
    return data


def _bangla_token_to_pattern(token: str) -> str:
    escaped = re.escape(_normalize_bangla(token))
    return rf"(?<![{_BN_CHAR}]){escaped}{_BN_ENDINGS_GROUP}(?![{_BN_CHAR}])"


def _phrase_to_pattern(phrase: str, *, english: bool) -> str:
    if not english:
        tokens = phrase.split()
        if not tokens:
            return ""
        return r"\s+".join(_bangla_token_to_pattern(token) for token in tokens)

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
    return rf"\b{body}\b"


def _compile_phrases(phrases: list[str], *, english: bool) -> Pattern[str] | None:
    unique = sorted({p.strip() for p in phrases if p.strip()}, key=len, reverse=True)
    if not unique:
        return None
    joined = "|".join(_phrase_to_pattern(p, english=english) for p in unique)
    return re.compile(joined, re.IGNORECASE)


def _english_government_names(names: list[str]) -> list[str]:
    out: list[str] = []
    seen: set[str] = set()
    for name in names:
        variants = [name]
        if name.lower() in _EN_THEABLE:
            variants.append(f"the {name}")
        for variant in variants:
            key = variant.lower()
            if key in seen:
                continue
            seen.add(key)
            out.append(variant)
    return out


def _expand_government_phrases(phrases: list[str], names: list[str]) -> list[str]:
    out: list[str] = []
    for phrase in phrases:
        stripped = phrase.strip()
        if not stripped:
            continue
        if _G_TOKEN not in stripped:
            out.append(stripped)
            continue
        for name in names:
            out.append(stripped.replace(_G_TOKEN, name))
    return out


def _admin_names(config: dict[str, Any]) -> tuple[list[str], list[str]]:
    admin = config.get("current_administration") or {}
    en_names = [str(n).strip() for n in admin.get("en") or [] if str(n).strip()]
    bn_names = [str(n).strip() for n in admin.get("bn") or [] if str(n).strip()]
    return _english_government_names(en_names), bn_names


@lru_cache(maxsize=1)
def _compiled() -> dict[str, Any]:
    config = load_spectrum_tags()
    stance = config["political_stance"]
    fav = stance["favourable_to_government"]
    crit = stance["critical_of_government"]
    en_names, bn_names = _admin_names(config)

    guard = config.get("matcher_guardrails") or {}
    skip_bn = [str(p) for p in guard.get("skip_if_nearby_bn") or [] if str(p).strip()]
    skip_en = [str(p) for p in guard.get("skip_if_nearby_en") or [] if str(p).strip()]
    neg_en = [str(p) for p in guard.get("negation_en") or [] if str(p).strip()]
    neg_bn = [str(p) for p in guard.get("negation_bn") or [] if str(p).strip()]

    skip_patterns: list[Pattern[str]] = []
    if skip_bn:
        skip_patterns.append(
            re.compile("|".join(re.escape(_normalize_bangla(p)) for p in skip_bn))
        )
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
        neg_patterns.append(
            re.compile("|".join(_bangla_token_to_pattern(p) for p in neg_bn))
        )

    flags = config["reporting_flags"]
    unverified = flags["unverified_claim"]
    sensational = flags["sensational_headline"]
    unnamed = flags["unnamed_source"]
    punct = str(sensational.get("punctuation_regex") or "").strip() or r"[!?]{2,}"

    overlay = config["source_overlay"]["international_outlet"]
    outlets = frozenset(str(n) for n in overlay.get("outlets") or [])

    exclude_bn = [str(p) for p in unnamed.get("exclude_bn") or [] if str(p).strip()]

    topics_config = config.get("topics") or {}
    match_order = [str(t) for t in topics_config.get("match_order") or [] if str(t).strip()]
    topic_items: list[dict[str, Any]] = []
    for topic_id in match_order:
        block = topics_config.get(topic_id) or {}
        if not isinstance(block, dict):
            continue
        topic_items.append(
            {
                "id": topic_id,
                "category_en": str(block.get("category_en") or topic_id.title()),
                "category_bn": str(block.get("category_bn") or ""),
                "en": _compile_phrases([str(p) for p in block.get("en") or []], english=True),
                "bn": _compile_phrases([str(p) for p in block.get("bn") or []], english=False),
            }
        )

    return {
        "favourable": _compile_phrases(
            _expand_government_phrases([str(p) for p in fav.get("en") or []], en_names),
            english=True,
        ),
        "favourable_bn": _compile_phrases(
            _expand_government_phrases([str(p) for p in fav.get("bn") or []], bn_names),
            english=False,
        ),
        "critical": _compile_phrases(
            _expand_government_phrases([str(p) for p in crit.get("en") or []], en_names),
            english=True,
        ),
        "critical_bn": _compile_phrases(
            _expand_government_phrases([str(p) for p in crit.get("bn") or []], bn_names),
            english=False,
        ),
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
        "topics": topic_items,
    }


def international_outlet_names() -> frozenset[str]:
    return _compiled()["international_outlets"]


def is_international_outlet(source_name: str | None) -> bool:
    return bool(source_name) and source_name in international_outlet_names()


def _strip_quoted_spans(text: str) -> str:
    return _QUOTED_SPAN.sub(" ", text)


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
    haystack = _normalize_bangla(text)
    hits = 0
    for match in pattern.finditer(haystack):
        if guard and _should_skip(haystack, match.start(), match.end()):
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
    haystack = _strip_quoted_spans(text)
    return bool(
        _count_hits(compiled["unverified"], haystack, guard=True)
        or _count_hits(compiled["unverified_bn"], haystack, guard=True)
    )


def is_sensational_headline_text(text: str) -> bool:
    compiled = _compiled()
    haystack = _strip_quoted_spans(text)
    if compiled["sensational_punct"].search(haystack):
        return True
    return bool(
        _count_hits(compiled["sensational"], haystack, guard=True)
        or _count_hits(compiled["sensational_bn"], haystack, guard=True)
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


def topic_labels(topic_id: str) -> tuple[str, str]:
    if topic_id == TOPIC_NEWS:
        return TOPIC_NEWS_LABELS
    for item in _compiled()["topics"]:
        if item["id"] == topic_id:
            return str(item["category_en"]), str(item["category_bn"])
    return TOPIC_NEWS_LABELS


def first_matching_topic_id(haystack: str, *, only: frozenset[str] | None = None) -> str | None:
    """Keywords in `match_order`. If politics and a desk both hit, keep the desk."""
    if not haystack.strip():
        return None
    hits: list[str] = []
    for item in _compiled()["topics"]:
        topic_id = str(item["id"])
        if only is not None and topic_id not in only:
            continue
        if _count_hits(item["en"], haystack, guard=False) or _count_hits(
            item["bn"], haystack, guard=False
        ):
            hits.append(topic_id)
    if not hits:
        return None
    desks = [topic_id for topic_id in hits if topic_id != TOPIC_POLITICS]
    if desks:
        return desks[0]
    return hits[0]
