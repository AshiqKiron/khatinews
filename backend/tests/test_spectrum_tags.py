"""Keyword lists in spectrum_tags.json — stance, reporting flags, and topics."""

from __future__ import annotations

import json
from pathlib import Path
from types import SimpleNamespace

from app.services.article_enrichment import infer_story_topic, resolve_article_perspective
from app.services.spectrum_tags import (
    infer_government_perspective,
    is_sensational_headline_text,
    is_unnamed_source_text,
    is_unverified_claim_text,
)

_BACKEND_JSON = Path(__file__).resolve().parents[1] / "app" / "data" / "spectrum_tags.json"
_FRONTEND_JSON = (
    Path(__file__).resolve().parents[2] / "frontend" / "src" / "lib" / "spectrum-tags.json"
)


def _source() -> SimpleNamespace:
    return SimpleNamespace(name="Prothom Alo", bias_score=0.0)


def test_spectrum_tags_json_lockstep() -> None:
    backend = json.loads(_BACKEND_JSON.read_text(encoding="utf-8"))
    frontend = json.loads(_FRONTEND_JSON.read_text(encoding="utf-8"))
    assert backend == frontend


def test_critical_templates_with_government_name() -> None:
    cases = [
        "সরকারের সমালোচনা করেছে বিরোধীদল",
        "সরকারের তীব্র সমালোচনা করেছেন নেতারা",
        "সরকারের কঠোর সমালোচনা",
        "সরকারের কড়া সমালোচনা",
        "সরকারের ব্যর্থতা সামনে এসেছে",
        "সরকার ব্যর্থ হয়েছে এই কাজে",
        "সরকারের নিন্দা জানিয়েছে দল",
        "সরকারের পদত্যাগ দাবি উঠেছে",
        "সরকারের পদত্যাগের দাবি",
        "সরকারের বিরুদ্ধে বিক্ষোভ হয়েছে রাজধানীতে",
        "সরকারের বিরুদ্ধে আন্দোলন চলছে",
        "সরকারের বিরুদ্ধে অভিযোগ তুলেছে বিএনপি",
        "সরকারকে হুঁশিয়ারি দিল বিরোধী দল",
        "Opposition criticises the government over the bill",
        "Lawmakers criticize the government",
        "Party slams the government",
        "Rivals blame the government",
        "Bloc condemns the government",
        "Leaders denounce the government",
        "MPs accuse the government",
        "Rivals attack the government",
        "The government failed to deliver",
        "The government fails again",
        "The government's failure is clear",
        "Protests against the government filled the streets",
        "A rally against the government",
        "Opposition demands the government's resignation",
    ]
    for headline in cases:
        assert infer_government_perspective(headline) == "opposition", headline


def test_favourable_templates_with_government_name() -> None:
    cases = [
        "সরকারের প্রশংসা করলেন নেতারা",
        "সরকারের ভূয়সী প্রশংসা করলেন তারা",
        "সরকারের সাফল্য দেখা গেছে নতুন নীতিতে",
        "সরকারের অর্জন তুলে ধরা হয়েছে",
        "সরকারকে সাধুবাদ জানি নেতারা",
        "সরকারকে স্বাগত জানি নেতারা",
        "সরকারকে ধন্যবাদ জানি নেতারা",
        "সরকারের প্রতি সমর্থন জানিয়েছেন তারা",
        "সরকারের প্রতি আস্থা প্রকাশ করেছেন",
        "Analysts praise the government after the address",
        "Editors hail the government",
        "Allies laud the government",
        "MPs applaud the government",
        "Party welcomes the government",
        "Leaders commend the government",
        "Voters thank the government",
        "Coalition backs the government",
        "Allies support the government",
        "The government's success is clear",
        "The government's achievement was noted",
        "Analysts praise Tarique Rahman after the address",
        "তারেক রহমানের প্রশংসা করলেন নেতারা",
    ]
    for headline in cases:
        assert infer_government_perspective(headline) == "establishment", headline


def test_unverified_claim_phrases() -> None:
    cases = [
        "A rumor spread in the city",
        "The rumour has not been checked",
        "The claim is unverified",
        "Police said the report is unconfirmed",
        "The story is hearsay",
        "There is speculation about the talks",
        "The figure is not yet verified",
        "The claim could not be independently verified",
        "গুজব ছড়াচ্ছে যে কিছু ঘটেছে",
        "গুঞ্জন উঠেছে রাজধানীতে",
        "জল্পনা চলছে রাজনৈতিক মহলে",
        "যাচাই করা যায়নি এই দাবি",
        "যাচাই করা সম্ভব হয়নি বলে জানা গেছে",
        "নিশ্চিত হওয়া যায়নি সংখ্যাটি",
        "সত্যতা নিশ্চিত করা যায়নি",
        "অযাচাইকৃত দাবি প্রচার করা হয়েছে",
    ]
    for text in cases:
        assert is_unverified_claim_text(text) is True, text
    assert is_unverified_claim_text("সূত্র বলছে কিছু ঘটেছে") is False


def test_unnamed_source_phrases() -> None:
    cases = [
        "Sources say the talks stalled",
        "Sources said the file moved",
        "A source says the meeting is set",
        "A source said the plan changed",
        "A source close to the ministry confirmed it",
        "Officials spoke on condition of anonymity",
        "The aide was requesting anonymity",
        "An unnamed source described the meeting",
        "An unnamed official confirmed the date",
        "সূত্র বলছে বৈঠক হয়েছে",
        "সূত্র জানায় সিদ্ধান্ত হয়েছে",
        "সূত্র জানিয়েছে নতুন তথ্য",
        "সূত্রটি জানায় সময় বদলেছে",
        "সূত্রে জানা গেছে বৈঠক স্থগিত",
        "একাধিক সূত্র একই কথা বলেছে",
        "বিশ্বস্ত সূত্র নিশ্চিত করেছে",
        "নাম প্রকাশে অনিচ্ছুক এক কর্মকর্তা",
        "নাম প্রকাশ না করার শর্তে জানান তিনি",
    ]
    for text in cases:
        assert is_unnamed_source_text(text) is True, text
    assert is_unnamed_source_text("এখানে সূত্রপাত হয়েছে নতুন অধ্যায়ের") is False


def test_sensational_headline_phrases_and_punctuation() -> None:
    cases = [
        "You won't believe it's what happened next",
        "You won't believe what happened next",
        "Shocking scenes in the capital",
        "Unbelievable twist in the case",
        "Jaw-dropping footage released",
        "Bombshell claim in parliament",
        "A must-read report tonight",
        "Must-see pictures from the ground",
        "Shocker at the press conference",
        "Mind-blowing figures revealed",
        "চাঞ্চল্যকর তথ্য প্রকাশ",
        "অবিশ্বাস্য ঘটনা ঘটেছে",
        "চমকে যাবেন এই খবর শুনলে",
        "অবাক করা তথ্য দিয়েছেন তিনি",
        "শুনলে চমকে উঠবেন এই খবরে",
        "দেখলে অবাক হবেন ছবিগুলো",
        "তোলপাড় ফেলেছে এই খবর",
        "রাজধানীতে ধাক্কা!!",
        "কী ঘটেছে??",
        "এমন কী!?",
        "সত্যি?! এই খবর",
    ]
    for text in cases:
        assert is_sensational_headline_text(text) is True, text
    assert is_sensational_headline_text("Cabinet meets tonight") is False


def test_topic_keywords_from_headline() -> None:
    cases = [
        ("রাজনীতি নিয়ে আলোচনা", "politics"),
        ("নির্বাচন কমিশনের বৈঠক", "politics"),
        ("সংসদে বিল পাস", "politics"),
        ("সরকার নতুন নীতি ঘোষণা করেছে", "politics"),
        ("প্রধানমন্ত্রী সফরে গেছেন", "politics"),
        ("মন্ত্রী সাংবাদিকদের বললেন", "politics"),
        ("বিরোধী দল সভা করেছে", "politics"),
        ("বিএনপি নেতা বক্তব্য দিয়েছেন", "politics"),
        ("জামায়াতের কর্মীরা জড়ো হয়েছেন", "politics"),
        ("আওয়ামী লীগের সভা", "politics"),
        ("এনসিপির নেতারা বৈঠক করেছেন", "politics"),
        ("Parliament sits tomorrow", "politics"),
        ("The opposition walked out", "politics"),
        ("অর্থনীতি নিয়ে প্রতিবেদন", "economy"),
        ("বাণিজ্য বাড়ছে এ বছর", "economy"),
        ("শেয়ারবাজার চড়ছে", "economy"),
        ("পুঁজিবাজারে ধস", "economy"),
        ("ব্যাংক ঋণ বাড়িয়েছে", "economy"),
        ("বাজেট পেশ করা হয়েছে", "economy"),
        ("মূল্যস্ফীতি কমছে", "economy"),
        ("রপ্তানি বেড়েছে", "economy"),
        ("আমদানি কমেছে", "economy"),
        ("রেমিট্যান্স বেড়েছে", "economy"),
        ("রিজার্ভ স্থিতিশীল", "economy"),
        ("রাজস্ব আদায় বেড়েছে", "economy"),
        ("Inflation eased last month", "economy"),
        ("The stock market rallied", "economy"),
        ("Remittance inflows rose", "economy"),
        ("ক্রিকেট দল জিতেছে", "sports"),
        ("ফুটবল ম্যাচ রাতে", "sports"),
        ("বিশ্বকাপ ফাইনাল আজ", "sports"),
        ("বিপিএলের খেলা বিকেলে", "sports"),
        ("অলিম্পিকে পদক", "sports"),
        ("উইকেট পড়ল শুরুতে", "sports"),
        ("BPL match starts tonight", "sports"),
        ("World Cup final is today", "sports"),
        ("A late wicket changed the innings", "sports"),
        ("বিনোদন জগতের খবর", "entertainment"),
        ("নতুন সিনেমা মুক্তি পাচ্ছে", "entertainment"),
        ("চলচ্চিত্র উৎসব শুরু", "entertainment"),
        ("নতুন নাটক আসছে", "entertainment"),
        ("অভিনেতা পুরস্কার পেয়েছেন", "entertainment"),
        ("অভিনেত্রী সাক্ষাৎকার দিয়েছেন", "entertainment"),
        ("সংগীত অনুষ্ঠান রাতে", "entertainment"),
        ("ওটিটি মঞ্চে নতুন সিরিজ", "entertainment"),
        ("Showbiz awards tonight", "entertainment"),
        ("OTT series drops Friday", "entertainment"),
        ("অপরাধ বেড়েছে এলাকায়", "crime"),
        ("আদালতে শুনানি", "crime"),
        ("মামলা দায়ের করা হয়েছে", "crime"),
        ("পুলিশ তল্লাশি চালিয়েছে", "crime"),
        ("গ্রেপ্তার করা হয়েছে তাকে", "crime"),
        ("খুনের মামলা", "crime"),
        ("ডাকাতি হয়েছে রাতে", "crime"),
        ("The verdict came at noon", "crime"),
        ("Police made an arrest", "crime"),
        ("শিক্ষা নীতিতে পরিবর্তন", "education"),
        ("বিশ্ববিদ্যালয়ে ভর্তি", "education"),
        ("পরীক্ষা স্থগিত", "education"),
        ("এসএসসি ফল প্রকাশ", "education"),
        ("এইচএসসি সময়সূচি", "education"),
        ("University admission lists are out", "education"),
        ("SSC exams begin Monday", "education"),
        ("স্বাস্থ্য খাতে বরাদ্দ", "health"),
        ("হাসপাতালে রোগী বাড়ছে", "health"),
        ("চিকিৎসা সেবা বাড়বে", "health"),
        ("ডেঙ্গু রোগী বাড়ছে", "health"),
        ("টিকা ক্যাম্প শুরু", "health"),
        ("Dengue cases rose", "health"),
        ("প্রযুক্তি মেলা শুরু", "technology"),
        ("তথ্যপ্রযুক্তি খাতে বিনিয়োগ", "technology"),
        ("বিজ্ঞান মেলা আজ", "technology"),
        ("নতুন স্মার্টফোন বাজারে", "technology"),
        ("সাইবার হামলার খবর", "technology"),
        ("কৃত্রিম বুদ্ধিমত্তা নিয়ে আলোচনা", "technology"),
        ("New smartphone launches", "technology"),
        ("পরিবেশ রক্ষায় সভা", "environment"),
        ("জলবায়ু সম্মেলন শুরু", "environment"),
        ("বন্যায় ক্ষতি", "environment"),
        ("ঘূর্ণিঝড়ের সতর্কতা", "environment"),
        ("আবহাওয়া খারাপ থাকবে", "environment"),
        ("দূষণ বেড়েছে শহরে", "environment"),
        ("জ্বালানি মূল্য বাড়ছে", "energy"),
        ("বিদ্যুৎ উৎপাদন কমছে", "energy"),
        ("গ্যাস সংকট চলছে", "energy"),
        ("লোডশেডিং বাড়ছে", "energy"),
        ("Load shedding overnight", "energy"),
        ("A gas crisis hit the plants", "energy"),
        ("আন্তর্জাতিক বৈঠক শুরু", "world"),
        ("বিশ্ব সংবাদ সারাংশ", "world"),
        ("Foreign affairs briefing today", "world"),
        ("World news at a glance", "world"),
        ("মতামত পাতায় লেখা", "opinion"),
        ("সম্পাদকীয়তে বলা হয়েছে", "opinion"),
        ("নতুন কলাম প্রকাশ", "opinion"),
        ("An editorial on the bill", "opinion"),
    ]
    for title, topic_id in cases:
        guess = infer_story_topic(title=title, section=None, tags=(), feed_url=None)
        assert guess.topic_id == topic_id, f"{title!r} -> {guess.topic_id} (want {topic_id})"


def test_world_cup_is_sports_not_world() -> None:
    guess = infer_story_topic(title="বিশ্বকাপ ফাইনাল আজ", section=None, tags=(), feed_url=None)
    assert guess.topic_id == "sports"


def test_bishwo_alone_is_not_world() -> None:
    guess = infer_story_topic(title="বিশ্ব দেখার সময়", section=None, tags=(), feed_url=None)
    assert guess.topic_id == "news"


def test_opinion_section_beats_economy_tags_and_url() -> None:
    guess = infer_story_topic(
        title="বাজেট নিয়ে কথা",
        section="মতামত",
        tags=("অর্থনীতি", "বাজেট"),
        feed_url="https://www.thedailystar.net/business/rss.xml",
    )
    assert guess.topic_id == "opinion"


def test_opinion_feed_url_beats_economy_headline() -> None:
    guess = infer_story_topic(
        title="Budget speech in parliament",
        section=None,
        tags=(),
        feed_url="https://www.thedailystar.net/opinion/rss.xml",
    )
    assert guess.topic_id == "opinion"


def test_unmatched_section_does_not_fall_through_to_headline() -> None:
    guess = infer_story_topic(
        title="ক্রিকেট দল জিতেছে",
        section="Bangladesh",
        tags=(),
        feed_url="https://www.prothomalo.com/stories.rss",
    )
    assert guess.topic_id == "news"


def test_non_political_topic_never_gets_government_stance() -> None:
    headline = "Analysts praise the government after the budget"
    assert (
        resolve_article_perspective(_source(), headline, None, topic_id="economy") == "neutral"
    )
    assert (
        resolve_article_perspective(_source(), headline, None, topic_id="sports") == "neutral"
    )
    assert (
        resolve_article_perspective(_source(), headline, None, topic_id="entertainment")
        == "neutral"
    )
    assert (
        resolve_article_perspective(_source(), headline, None, topic_id="politics")
        == "establishment"
    )


def test_reporting_flags_still_apply_on_non_political_copy() -> None:
    sports = "Shocking wicket, sources say the dressing room is split"
    assert is_sensational_headline_text("Shocking wicket") is True
    assert is_unnamed_source_text(sports) is True
    assert (
        resolve_article_perspective(_source(), sports, None, topic_id="sports") == "neutral"
    )
