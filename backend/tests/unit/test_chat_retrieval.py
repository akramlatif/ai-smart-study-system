import json
from datetime import datetime, timezone
from unittest.mock import AsyncMock

import pytest
from fastapi import HTTPException

from app.routers import analysis
from app.schemas.session import Interaction, StudySession


async def test_chat_uses_bounded_session_evidence(monkeypatch):
    now = datetime.now(timezone.utc)
    note = Interaction(index=1, role="user", content="intro " * 5000 + "FIFO queue",
                       input_type="pdf", timestamp=now)
    session = StudySession(id="s", user_id="owner", created_at=now, last_active=now,
                           interactions=[note])
    append = AsyncMock()
    generate = AsyncMock(return_value={"message": "FIFO [1]"})
    monkeypatch.setattr(analysis.session_manager, "get_session", AsyncMock(return_value=session))
    monkeypatch.setattr(analysis.session_manager, "append_interaction", append)
    monkeypatch.setattr(analysis, "generate_json", generate)
    body = {"message": "What is a FIFO queue?"}
    with pytest.raises(HTTPException) as exc:
        await analysis.chat("s", body, "other", None, None)
    assert exc.value.status_code == 404
    generate.assert_not_awaited()
    result = await analysis.chat("s", body, "owner", None, None)
    prompt = json.loads(generate.await_args.args[1])
    assert prompt["history"] == []
    assert prompt["passages"] == [{"number": 1, "text": result["sources"][0].text}]
    assert "FIFO queue" in prompt["passages"][0]["text"]
    assert len(generate.await_args.args[1]) < 1500
    assert append.await_args.args[1].sources == result["sources"]

    result = await analysis.chat("s", {"message": "Explain photosynthesis"}, "owner", None, None)
    assert result["sources"] == []
