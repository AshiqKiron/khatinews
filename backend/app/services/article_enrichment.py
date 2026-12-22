"""Perspective, rumor, and topic signals at ingest time."""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import datetime, timezone
from html import unescape
from html.parser import HTMLParser
from re import Pattern

from app.models.source import Source

PERSPECTIVE_VALUES = frozenset({"neutral", "establishment", "opposition", "international"})

INTERNATIONAL_SOURCE_NAMES = frozenset(
    {
        "BBC Bangla",
        "DW Bangla",
        "Al Jazeera Bangla",
        "Voice of America Bangla",
        "Sangbad Pratidin",
    }
)

RUMOR_RE: Pattern[str] = re.compile(
    r"\b(rumour|rumou?rs?|unverified|unconfirmed|allegedly|hearsay)\b"
    r"|সূত্র\s*বলছে|সূত্র\s*আর\s*জানিয়েছে|গুজব|গুঞ্জন|যাচাই\s*হয়নি|যাচাই\s*হয়নি|অনিশ্চিত|কথিত",
    re.IGNORECASE,
)

# First match wins. Section, tags, and feed URL are tried before the headline.
# Earlier rows beat later ones, so "world cup" stays sports and a politics tag
# beats a world tag on the same item.
TOPIC_KEYWORDS: dict[str, tuple[str, str, str]] = {
    "economy": (
        "Economy",
        "অর্থনীতি",
        r"business|econom|finance|trade|market|\bbanks?\b|অর্থনীতি|বাণিজ্য|শেয়ার|বাজার|ব্যাংক|অর্থ-বাণিজ্য",
    ),
    "politics": ("Politics", "রাজনীতি", r"politic|election|parliament|vote|রাজনীতি|নির্বাচন|সংসদ|মন্ত্রী"),
    "environment": (
        "Environment",
        "পরিবেশ",
        r"climate|environment|flood|cyclone|weather|পরিবেশ|জলবায়ু|জলবায়ু|বন্যা|আবহাওয়া|আবহাওয়া",
    ),
    "sports": ("Sports", "খেলা", r"sport|cricket|football|match|cup|খেলা|ক্রিকেট|ফুটবল|বিশ্বকাপ"),
    "crime": (
        "Crime",
        "অপরাধ",
        r"\bcrime\b|\bcourt\b|law-courts|আইন\s*ও\s*অপরাধ|আদালত|অপরাধ|মামলা",
    ),
    "world": (
        "World",
        "আন্তর্জাতিক",
        r"\bworld\b|foreign affairs|\binternational\b|আন্তর্জাতিক|বিশ্ব\s*সংবাদ|(?<![\u0980-\u09FF])বিশ্ব(?!বিদ্যালয়|বিদ্যালয়|কাপ)",
    ),
    "education": ("Education", "শিক্ষা", r"\beducation\b|\bcampus\b|শিক্ষা|ভর্তি"),
    "technology": (
        "Technology",
        "প্রযুক্তি",
        r"\btechnology\b|\btech\b|\bscience\b|তথ্যপ্রযুক্তি|প্রযুক্তি|বিজ্ঞান",
    ),
    "entertainment": ("Entertainment", "বিনোদন", r"showtime|\bentertainment\b|বিনোদন"),
    "health": ("Health", "স্বাস্থ্য", r"\bhealth|স্বাস্থ্য"),
    "energy": ("Energy", "জ্বালানি", r"energy|জ্বালানি|বিদ্যুৎ"),
    "opinion": ("Opinion", "মতামত", r"\bopinion\b|\beditorial\b|মতামত"),
}

# Above news so a later article can replace a generic label.
# Existing order stays: sports < environment < economy < politics.
_TOPIC_PRIORITY: dict[str, int] = {
    "news": 0,
    "opinion": 1,
    "world": 2,
    "entertainment": 3,
    "technology": 4,
    "health": 5,
    "education": 6,
    "energy": 7,
    "crime": 8,
    "sports": 10,
    "environment": 20,
    "economy": 30,
    "politics": 40,
}

MAX_BODY_CHARS = 50_000


@dataclass(frozen=True)
class TopicGuess:
    topic_id: str
    category: str
    category_bn: str


@dataclass(frozen=True)
class RumorAssessment:
    is_rumor: bool
    reason: str | None


_SKIP_HTML_TAGS = frozenset(
    {"script", "style", "iframe", "object", "embed", "noscript", "template", "svg", "math"}
)


class _PlainTextExtractor(HTMLParser):
    """Drop markup and the bodies of active content. Keep visible text."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self._skip_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() in _SKIP_HTML_TAGS:
            self._skip_depth += 1

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() in _SKIP_HTML_TAGS and self._skip_depth:
            self._skip_depth -= 1

    def handle_data(self, data: str) -> None:
        if self._skip_depth == 0:
            self.parts.append(data)


def strip_html_to_text(html: str | None) -> str | None:
    """Plain Unicode text. Feeds often double-escape quotes as ``&amp;lsquo;``."""
    if not html:
        return None
    text = html
    for _ in range(3):
        decoded = unescape(text)
        if decoded == text:
            break
        text = decoded
    parser = _PlainTextExtractor()
    try:
        parser.feed(text)
        parser.close()
        extracted = "".join(parser.parts)
    except (ValueError, AssertionError):
        extracted = re.sub(r"(?is)<(script|style|iframe|object|embed|svg|math)[^>]*>.*?</\1>", " ", text)
        extracted = re.sub(r"<[^>]+>", " ", extracted)
    cleaned = " ".join(extracted.split())
    if not cleaned:
        return None
    return cleaned[:MAX_BODY_CHARS]


def bias_score_to_perspective(bias_score: float | None) -> str:
    """Map a −1..+1 outlet score. Coverage spectrum does not use this."""
    if bias_score is None:
        return "neutral"
    if bias_score <= -0.2:
        return "opposition"
    if bias_score >= 0.2:
        return "establishment"
    return "neutral"


# Headline matches count twice so a buried excerpt does not flip a straight lead.
_HEADLINE_WEIGHT = 2

# For / against government from this piece's wording — not the newspaper's brand.
_FOR_GOVERNMENT_RE: Pattern[str] = re.compile(
    r"সরকারের\s*সাফল্য"
    r"|সরকার(?:ের)?\s*(?:প্রশংসা|সফল)"
    r"|প্রধান\s*উপদেষ্টার?\s*প্রশংসা"
    r"|অন্তর্বর্তী(?:কালীন)?\s*সরকারের?\s*(?:সাফল্য|প্রশংসা)"
    r"|সুষ্ঠু\s*ভোটের\s*(?:প্রস্তুতি|স্বার্থে)"
    r"|জনকল্যাণমুখী"
    r"|\bgovernment\s+(?:success|succeeds|achieves|defends)\b"
    r"|\bhails?\s+(?:the\s+)?(?:interim\s+)?(?:government|chief\s+adviser)\b"
    r"|\bpraises?\s+(?:the\s+)?(?:government|chief\s+adviser|yunus)\b"
    r"|\bfair\s+(?:poll|election|vote)\b"
    r"|\byunus\s+vows\b",
    re.IGNORECASE,
)

_AGAINST_GOVERNMENT_RE: Pattern[str] = re.compile(
    r"সরকারের\s*(?:বিরুদ্ধে|ব্যর্থতা|সমালোচনা|দুর্নীতি)"
    r"|সরকার\s*(?:ব্যর্থ|পিছিয়ে)"
    r"|তারিখ\s*পেছানোর\s*(?:প্রতিবাদ|চেষ্টা)"
    r"|ভোট\s*আটকে"
    r"|পদত্যাগের\s*দাবি"
    r"|প্রধান\s*উপদেষ্টার?\s*সমালোচনা"
    r"|অন্তর্বর্তী(?:কালীন)?\s*সরকারের?\s*(?:সমালোচনা|বিরুদ্ধে|ব্যর্থতা)"
    r"|\bagainst\s+the\s+(?:interim\s+)?government\b"
    r"|\bgovernment\s+(?:fails?|failed|failure|blamed|accused)\b"
    r"|\bprotests?\s+against\b"
    r"|\bdelay(?:s|ing|ed)?\s+(?:the\s+)?(?:election|vote|poll)\b"
    r"|\bdemands?\s+(?:\w+\s+){0,3}resign"
    r"|\bunder\s+fire\b"
    r"|\bcriticizes?\s+(?:the\s+)?(?:government|chief\s+adviser|yunus)\b",
    re.IGNORECASE,
)


def _lean_hit_score(pattern: Pattern[str], title: str, excerpt: str) -> int:
    score = _HEADLINE_WEIGHT * len(pattern.findall(title))
    if excerpt:
        score += len(pattern.findall(excerpt))
    return score


def infer_government_perspective(title: str, excerpt: str | None = None) -> str:
    """For / against / neutral from this article's headline and excerpt."""
    body = excerpt or ""
    for_score = _lean_hit_score(_FOR_GOVERNMENT_RE, title, body)
    against_score = _lean_hit_score(_AGAINST_GOVERNMENT_RE, title, body)
    if for_score > against_score:
        return "establishment"
    if against_score > for_score:
        return "opposition"
    return "neutral"


def resolve_article_perspective(
    source: Source,
    title: str,
    excerpt: str | None = None,
) -> str:
    """Score this article. Foreign desks stay international; domestic copy is not the outlet's brand."""
    if source.name in INTERNATIONAL_SOURCE_NAMES:
        return "international"
    return infer_government_perspective(title, excerpt)


def assess_rumor_coverage(title: str, excerpt: str | None) -> RumorAssessment:
    combined = f"{title}\n{excerpt or ''}"
    if RUMOR_RE.search(combined):
        return RumorAssessment(is_rumor=True, reason="keyword")
    return RumorAssessment(is_rumor=False, reason=None)


def _match_topic(haystack: str) -> TopicGuess | None:
    if not haystack.strip():
        return None
    for topic_id, (category, category_bn, pattern) in TOPIC_KEYWORDS.items():
        if re.search(pattern, haystack, re.IGNORECASE):
            return TopicGuess(topic_id=topic_id, category=category, category_bn=category_bn)
    return None


def infer_story_topic(
    *,
    title: str,
    section: str | None,
    tags: tuple[str, ...],
    feed_url: str | None,
) -> TopicGuess:
    """Prefer the outlet's RSS section over words in the headline."""
    meta = " ".join(part for part in (section, " ".join(tags), feed_url) if part)
    from_meta = _match_topic(meta)
    if from_meta is not None:
        return from_meta
    from_title = _match_topic(title)
    if from_title is not None:
        return from_title
    return TopicGuess(topic_id="news", category="News", category_bn="সংবাদ")


def apply_topic_to_cluster(cluster, guess: TopicGuess) -> None:
    if not cluster.category:
        cluster.topic_id = guess.topic_id
        cluster.category = guess.category
        cluster.category_bn = guess.category_bn
        return
    if _TOPIC_PRIORITY.get(guess.topic_id, 0) > _TOPIC_PRIORITY.get(cluster.topic_id or "news", 0):
        cluster.topic_id = guess.topic_id
        cluster.category = guess.category
        cluster.category_bn = guess.category_bn


def stamp_rumor_fields(article, assessment: RumorAssessment) -> None:
    article.is_rumor = assessment.is_rumor
    article.rumor_flag_reason = assessment.reason
    if assessment.is_rumor and article.rumor_marked_at is None:
        article.rumor_marked_at = datetime.now(timezone.utc)
