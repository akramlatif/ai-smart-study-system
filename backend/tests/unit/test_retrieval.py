from datetime import datetime, timezone

from app.schemas.session import Interaction
from app.services.retrieval import retrieve


def note(text, index=1, **kwargs):
    return Interaction(index=index, role="user", input_type="text", content=text,
                       timestamp=datetime.now(timezone.utc), material=True, **kwargs)


def test_ranks_rare_term_and_preserves_offsets():
    notes = [note("cells " * 1200), note("cells " * 1000 + "mitosis", 2)]
    hits = retrieve(notes, "Explain mitosis in cells")
    assert hits[0].source == 2 and "mitosis" in hits[0].text
    assert len(hits) <= 3 and len({hit.text for hit in hits}) == len(hits)
    for hit in hits:
        assert hit.text == notes[hit.source - 1].content[hit.start:hit.start + 900]


def test_ignores_chat_history_and_unmatched_questions():
    turn = note("photosynthesis")
    assert not retrieve([turn], "What is gravity?")
    assert not retrieve([turn], "what is it?")
    turn.material = False
    assert not retrieve([turn], "photosynthesis")
    turn.input_type = "pdf"
    assert retrieve([turn], "photosynthesis")
    turn.role = "assistant"
    assert not retrieve([turn], "photosynthesis")


def test_boundary_and_unicode():
    term = "\u0645\u0634\u0642"
    assert term in retrieve([note("x " * 449 + term)], term)[0].text


def test_pdf_pages_keep_blank_pages_and_local_offsets():
    pages = ["first", "", "other " * 160 + "queue"]
    hit, = retrieve([note(chr(10).join(pages), page_lengths=list(map(len, pages)))], "queue")
    assert hit.page == 3 and hit.start == 750
    assert hit.text == pages[2][750:]
