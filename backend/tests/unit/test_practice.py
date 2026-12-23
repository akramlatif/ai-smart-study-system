from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from app.routers import quiz
from app.routers.analysis import evidence
from app.schemas.quiz import PracticeQuestion


@pytest.mark.asyncio
async def test_choices_use_label_and_hide_keys():
    q = SimpleNamespace(id="123", question_text="Colour?", question_type="multiple_choice",
                        difficulty="easy", saved_for_review=False, correct_answer="Red",
                        options='[{"label":"A","text":"Red","is_correct":true}]')
    assert await quiz.grade(q, "A") == (True, "A")
    public = PracticeQuestion.from_question(q).model_dump()
    assert "correct_answer" not in public
    assert public["options"] == [{"label": "A", "text": "Red"}]


@pytest.mark.asyncio
async def test_paraphrase(monkeypatch):
    q = SimpleNamespace(question_type="short_answer", question_text="Meaning?",
                        correct_answer="speed", options=None)
    monkeypatch.setattr(quiz, "generate_json", AsyncMock(return_value={"correct": True}))
    assert await quiz.grade(q, "rate of travel") == (True, "speed")


def test_excerpts_preserve_pdf_page():
    assert evidence("recursive calls", ["intro", "recursive calls"]) == ["Page 2 · recursive calls"]


def test_office_slide_order():
    import io
    import zipfile
    from app.services.content_extractor import office_text
    data = io.BytesIO()
    with zipfile.ZipFile(data, "w") as book:
        for n in (10, 2):
            book.writestr(f"ppt/slides/slide{n}.xml", f'<p xmlns="urn:slides"><t>Topic {n}</t></p>')
    text = office_text(data.getvalue(), True)
    assert text.index("Topic 2") < text.index("Topic 10")


@pytest.mark.asyncio
async def test_studio_filters_invented_quotes(monkeypatch):
    from app.routers import studio
    monkeypatch.setattr(studio, "generate_json", AsyncMock(return_value={
        "feedback": "Explain the rule", "question": "What if both book?", "quote": "invented",
    }))
    task = studio.Exercise(mode="Project viva", language="English",
                           material="Our system prevents simultaneous reservations of lab benches.")
    assert (await studio.studio(task, "user"))["quote"] == ""
