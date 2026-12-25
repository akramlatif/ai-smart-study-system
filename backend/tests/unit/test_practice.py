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


@pytest.mark.asyncio
async def test_retry_replays_first_grade(monkeypatch):
    from uuid import uuid4
    question = SimpleNamespace(correct_answer="4", options=None, topic_id=None,
                               difficulty="easy", id="q", explanation="Two plus two.")
    monkeypatch.setattr(quiz, "owned_question", AsyncMock(return_value=question))
    grade = AsyncMock(return_value=(True, "4"))
    monkeypatch.setattr(quiz, "grade", grade)
    create = AsyncMock()
    monkeypatch.setattr(quiz.AttemptRepository, "create", create)
    db = AsyncMock()
    db.get.side_effect = [None, SimpleNamespace(is_correct=True), None]
    body = quiz.QuizAnswerRequest(answer="4", submission_id=uuid4())
    first = await quiz.submit_answer("s", "q", body, "u", db)
    assert await quiz.submit_answer("s", "q", body, "u", db) == first
    grade.assert_awaited_once()
    create.assert_awaited_once()
    assert db.get.await_args.args[1] == create.await_args.kwargs["attempt_id"]
    body.submission_id = uuid4()
    await quiz.submit_answer("s", "q", body, "u", db)
    assert create.await_count == 2
    assert len({c.kwargs["attempt_id"] for c in create.await_args_list}) == 2


@pytest.mark.asyncio
async def test_finish_reviews_last_answer_without_another_round(monkeypatch):
    from app.routers import studio
    from fastapi import HTTPException
    model = AsyncMock(return_value={"question": "Extra?", "feedback": "Explain costs."})
    monkeypatch.setattr(studio, "generate_json", model)
    task = studio.Exercise(mode="Project viva", language="English", material="Notes " * 10,
                           finish=True, question="Why?")
    with pytest.raises(HTTPException):
        await studio.studio(task, "u")
    model.assert_not_awaited()
    task.response = "It saves time."
    result = await studio.studio(task, "u")
    assert result["question"] == ""
    assert result["feedback"] == "Explain costs."
