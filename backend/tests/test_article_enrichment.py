from types import SimpleNamespace

from app.services.article_enrichment import (
    TopicGuess,
    apply_topic_to_cluster,
    assess_rumor_coverage,
    infer_government_perspective,
    infer_story_topic,
    maybe_refresh_perspectives_after_topic_change,
    refresh_cluster_article_perspectives,
    resolve_article_perspective,
    strip_html_to_text,
    topic_haystack_from_article_url,
)
from app.services.spectrum_tags import (
    is_sensational_headline_text,
    is_unverified_claim_text,
)
from app.services.rss_parser import _parse_feed_body


def test_strip_html_decodes_double_escaped_bangla_quotes() -> None:
    text = strip_html_to_text("বলেন, &amp;lsquo;রুনু&amp;rsquo;।")
    assert text == "বলেন, ‘রুনু’।"


def test_parse_feed_extracts_image_from_description_html() -> None:
    xml = """<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel><item>
      <title>Photo story</title>
      <link>https://www.thedailystar.net/news/photo-story</link>
      <description><![CDATA[<p>Lead</p><img src="https://cdn.example.com/2024/lead-photo.jpg" alt="" />]]></description>
    </item></channel></rss>"""
    items = _parse_feed_body(xml)
    assert len(items) == 1
    assert items[0].image_url == "https://cdn.example.com/2024/lead-photo.jpg"


def test_parse_feed_keeps_bangla_headline_unicode() -> None:
    xml = """<?xml version="1.0" encoding="UTF-8"?>
    <rss version="2.0"><channel><item>
      <title>বলেন, &amp;lsquo;রুনু&amp;rsquo;</title>
      <link>https://samakal.com/whole-country/article/1</link>
      <description>বলেন, &amp;lsquo;রুনু&amp;rsquo; আরও খবর।</description>
    </item></channel></rss>"""
    items = _parse_feed_body(xml)
    assert len(items) == 1
    assert items[0].title == "বলেন, ‘রুনু’"
    assert items[0].excerpt is not None
    assert "‘রুনু’" in items[0].excerpt
    assert "&" not in items[0].title


def test_assess_rumor_bengali_keyword() -> None:
    assessment = assess_rumor_coverage("শিরোনাম", "গুজব ছড়াচ্ছে যে কিছু ঘটেছে")
    assert assessment.is_rumor is True
    assert assessment.reason == "keyword"


def test_unnamed_source_phrase_is_not_unverified_claim() -> None:
    assessment = assess_rumor_coverage("শিরোনাম", "সূত্র বলছে কিছু ঘটেছে")
    assert assessment.is_rumor is False


def test_infer_story_topic_sports_from_feed_url() -> None:
    guess = infer_story_topic(
        title="টিম জিতেছে",
        section=None,
        tags=(),
        feed_url="https://www.thedailystar.net/sports/rss.xml",
    )
    assert guess.topic_id == "sports"
    assert guess.category == "Sports"


def test_infer_story_topic_uses_rss_section_before_title() -> None:
    guess = infer_story_topic(
        title="মন্ত্রী বললেন",
        section="আন্তর্জাতিক",
        tags=("বিশ্ব সংবাদ",),
        feed_url=None,
    )
    assert guess.topic_id == "world"
    assert guess.category_bn == "আন্তর্জাতিক"


def test_infer_story_topic_section_labels() -> None:
    cases = [
        ("law-courts", "crime"),
        ("Showtime", "entertainment"),
        ("education", "education"),
        ("ব্যাংক", "economy"),
        ("আবহাওয়া", "environment"),
        ("Opinion", "opinion"),
        ("স্বাস্থ্য", "health"),
    ]
    for section, topic_id in cases:
        guess = infer_story_topic(title="শিরোনাম", section=section, tags=(), feed_url=None)
        assert guess.topic_id == topic_id, section


def test_infer_story_topic_university_is_not_world() -> None:
    guess = infer_story_topic(
        title="ঢাকা বিশ্ববিদ্যালয়ে ভর্তি পরীক্ষা",
        section=None,
        tags=(),
        feed_url=None,
    )
    assert guess.topic_id == "education"


def test_infer_story_topic_tech_section_feed() -> None:
    guess = infer_story_topic(
        title="নতুন অ্যাপ",
        section=None,
        tags=(),
        feed_url="https://www.thedailystar.net/tech-startup/rss.xml",
    )
    assert guess.topic_id == "technology"


def _source(name: str = "Prothom Alo", bias_score: float = 0.9) -> SimpleNamespace:
    return SimpleNamespace(name=name, bias_score=bias_score)


def test_same_outlet_two_headlines_different_leans() -> None:
    outlet = _source("Jugantor", bias_score=0.9)
    for_gov = resolve_article_perspective(
        outlet,
        "সরকারের সাফল্য দেখা গেছে নতুন নীতিতে",
        None,
    )
    against = resolve_article_perspective(
        outlet,
        "সরকারের সমালোচনা, পদত্যাগের দাবি উঠেছে",
        None,
    )
    assert for_gov == "establishment"
    assert against == "opposition"


def test_outlet_bias_score_does_not_paint_the_article() -> None:
    opposition_paper = _source("Samakal", bias_score=-0.9)
    assert (
        resolve_article_perspective(
            opposition_paper,
            "EC notice confirms schedule review; parties wait on a date",
            None,
        )
        == "neutral"
    )


def test_international_outlet_still_gets_political_stance() -> None:
    assert (
        resolve_article_perspective(
            _source("BBC Bangla", bias_score=0.0),
            "সরকারের সমালোচনা করেছে বিরোধীদল",
            None,
        )
        == "opposition"
    )


def test_sangbad_pratidin_is_not_an_international_overlay() -> None:
    from app.services.spectrum_tags import is_international_outlet

    assert is_international_outlet("BBC Bangla") is True
    assert is_international_outlet("Sangbad Pratidin") is False


def test_straight_government_news_stays_neutral() -> None:
    assert infer_government_perspective("সরকার বৈঠক করেছে, নতুন নীতি ঘোষণা") == "neutral"


def test_english_against_government_headline() -> None:
    assert (
        infer_government_perspective("Protests against the government as cabinet under fire")
        == "opposition"
    )


def test_current_administration_praise_is_favourable() -> None:
    assert infer_government_perspective("Analysts praise Tarique Rahman after the address") == "establishment"
    assert infer_government_perspective("তারেক রহমানের প্রশংসা করলেন নেতারা") == "establishment"


def test_critical_collocation_skip_campaign_against() -> None:
    assert (
        infer_government_perspective("সরকারের বিরুদ্ধে অভিযান শুরু করেছে প্রশাসন")
        == "neutral"
    )
    assert infer_government_perspective("সরকারের বিরুদ্ধে বিক্ষোভ হয়েছে রাজধানীতে") == "opposition"


def test_economy_section_beats_government_in_headline() -> None:
    guess = infer_story_topic(
        title="সরকার নতুন কর ঘোষণা",
        section="অর্থনীতি",
        tags=("politics",),
        feed_url=None,
    )
    assert guess.topic_id == "economy"


def test_headline_budget_with_sarkar_is_economy_when_no_section() -> None:
    guess = infer_story_topic(
        title="সরকার বাজেট ঘোষণা করেছে",
        section=None,
        tags=(),
        feed_url=None,
    )
    assert guess.topic_id == "economy"


def test_headline_keywords_skipped_when_unmatched_section_exists() -> None:
    guess = infer_story_topic(
        title="সরকার বাজেট ঘোষণা করেছে",
        section="জাতীয়",
        tags=(),
        feed_url=None,
    )
    assert guess.topic_id == "news"


def test_economy_policy_story_has_no_government_stance() -> None:
    outlet = _source()
    assert (
        resolve_article_perspective(
            outlet,
            "সরকারের সাফল্য, বাজেটে নতুন কর",
            None,
            topic_id="economy",
        )
        == "neutral"
    )


def test_economy_cluster_is_not_upgraded_to_politics() -> None:
    cluster = SimpleNamespace(topic_id="economy", category="Economy", category_bn="অর্থনীতি")
    apply_topic_to_cluster(cluster, TopicGuess("politics", "Politics", "রাজনীতি"))
    assert cluster.topic_id == "economy"


def test_topic_haystack_from_daily_star_crime_url() -> None:
    url = (
        "https://www.thedailystar.net/news/crime-justice/news/"
        "violence-gopalganj-madaripur-road-blockades-4366586"
    )
    haystack = topic_haystack_from_article_url(url)
    assert "crime" in haystack and "justice" in haystack


def test_infer_story_topic_politics_from_article_url_path() -> None:
    guess = infer_story_topic(
        title="Desk reshuffle in capital",
        section=None,
        tags=(),
        feed_url=None,
        article_url="https://www.prothomalo.com/politics/election/article/123",
    )
    assert guess.topic_id == "politics"


def test_infer_story_topic_crime_from_daily_star_url() -> None:
    guess = infer_story_topic(
        title="Road blockades leave passengers in a bind",
        section=None,
        tags=(),
        feed_url=None,
        article_url=(
            "https://www.thedailystar.net/news/crime-justice/news/"
            "violence-gopalganj-madaripur-4366586"
        ),
    )
    assert guess.topic_id == "crime"


def test_cluster_politics_upgrade_refreshes_article_perspectives() -> None:
    outlet = _source()

    class Article:
        def __init__(self) -> None:
            self.title = "সরকারের বিরুদ্ধে বিক্ষোভ হয়েছে রাজধানীতে"
            self.excerpt = None
            self.source = outlet
            self.perspective = "neutral"

    cluster = SimpleNamespace(
        topic_id="news",
        category="News",
        category_bn="সংবাদ",
        articles=[Article()],
    )
    assert apply_topic_to_cluster(cluster, TopicGuess("politics", "Politics", "রাজনীতি")) is True
    maybe_refresh_perspectives_after_topic_change(cluster, previous_topic_id="news")
    assert cluster.articles[0].perspective == "opposition"
    refresh_cluster_article_perspectives(cluster)
    assert cluster.articles[0].perspective == "opposition"


def test_share_manipulation_through_rumour_is_not_unverified_claim() -> None:
    headline = "গুজব ছড়িয়ে শেয়ার কারসাজি"
    assert is_unverified_claim_text(headline) is False
    assessment = assess_rumor_coverage(headline, None)
    assert assessment.is_rumor is False


def test_spreading_rumour_that_something_happened_is_unverified() -> None:
    assert is_unverified_claim_text("গুজব ছড়াচ্ছে যে কিছু ঘটেছে") is True


def test_celebrity_gunjon_is_unverified_claim() -> None:
    assert is_unverified_claim_text("নায়কের বিয়ে নিয়ে গুঞ্জন") is True


def test_quoted_film_title_is_not_unverified_or_sensational() -> None:
    assert is_unverified_claim_text("নতুন ছবি ‘গুজব’ মুক্তি পেয়েছে") is False
    assert is_sensational_headline_text('New film titled "Shocking" hits cinemas') is False
    assert is_sensational_headline_text("New film titled Shocking hits cinemas") is False


def test_shocking_fall_is_sensational_plain_market_crash_is_not() -> None:
    assert is_sensational_headline_text("Shocking fall in share prices") is True
    assert is_sensational_headline_text("Market crashes as investors sell") is False
    assert is_sensational_headline_text("শেয়ার বাজার পতন") is False
