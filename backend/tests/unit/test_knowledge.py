from unittest.mock import AsyncMock

import pytest
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine
from sqlalchemy.dialects.postgresql import dialect
from sqlalchemy import select

from app.core.database import Base
from app.models.knowledge import passages
from app.routers import knowledge as api
from app.services import knowledge as kb


@pytest.fixture
async def db():
    engine = create_async_engine("sqlite+aiosqlite://")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSession(engine) as session:
        yield session
    await engine.dispose()


async def test_ownership_and_delete(db):
    key = await kb.save(db, "a", "Biology", "cells", [])
    await db.commit()
    assert (await api.library("a", db))[0]["indexed"] == 0
    assert not await api.library("b", db)
    for call in (api.remove(key, "b", db), kb.search(db, "b", [key], "cells"), kb.index(db, "b", key)):
        with pytest.raises(HTTPException) as error:
            await call
        assert error.value.status_code == 404
    await api.remove(key, "a", db)
    assert not (await db.execute(select(passages))).all()


async def test_hybrid_synonym_page_and_fallback(db, monkeypatch):
    key = await kb.save(db, "a", "Travel", "bicycle\nautomobile", ["bicycle", "automobile"])
    other = await kb.save(db, "a", "Another", "automobile queue", [])
    async def fake(texts):
        return [[1., 0.] + [0.] * 510 if t == "bicycle" else [0., 1.] + [0.] * 510 for t in texts]
    monkeypatch.setattr(kb, "embed", fake)
    await kb.index(db, "a", key)
    hits, mode = await kb.search(db, "a", [key, other], "car")
    assert mode == "hybrid" and len(hits) == 1 and hits[0].page == 2
    assert hits[0].title == "Travel"
    monkeypatch.setattr(kb, "embed", AsyncMock(side_effect=RuntimeError))
    hits, mode = await kb.search(db, "a", [key, other], "automobile")
    assert mode == "keyword-fallback" and len(hits) == 2


def test_postgres_vector_sql():
    expr = passages.c.embedding.cosine_distance([1.] * 512)
    assert "<=>" in str(select(expr).compile(dialect=dialect()))


async def test_exam_personalization_and_validation(db, monkeypatch):
    key = await kb.save(db, "a", "Data", "FIFO queue", [])
    weak = dict(topic="queue", total=3, correct=1)
    monkeypatch.setattr(api, "topic_evidence", AsyncMock(return_value=[weak]))
    questions = [dict(question=str(i), choices=list("abcd"), correct=1, explanation="FIFO", source=1)
                 for i in range(5)]
    mock = AsyncMock(return_value=dict(questions=questions, plan="Practice FIFO"))
    monkeypatch.setattr(api, "generate_json", mock)
    result = await api.study(api.Request(ids=[key], mode="exam"), "a", db)
    assert result["focus"] == "queue" and result["weak"] == [weak]
    assert "FIFO queue" in mock.await_args.args[1]
    mock.return_value = dict(questions=questions[:3])
    quiz = api.Request(ids=[key], mode="quiz", query="FIFO")
    assert len((await api.study(quiz, "a", db))["questions"]) == 3
    questions[0]["source"] = 2
    with pytest.raises(HTTPException) as exc:
        await api.study(quiz, "a", db)
    assert exc.value.status_code == 502
    mock.reset_mock()
    assert not (await api.study(api.Request(ids=[key], query="unrelated", mode="ask"), "a", db))["sources"]
    mock.assert_not_awaited()
