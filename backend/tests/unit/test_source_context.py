from app.services.source_context import source_context


def test_short_material_is_preserved():
    text = "short notes\n" * 250
    assert source_context(text, "notes") == text
    assert source_context("") == ""


def test_late_subtopic_and_budget():
    text = "intro " * 1300 + "FIFO queue overflow" + " other" * 1500
    selected = source_context(text, "Queue overflow")
    assert "FIFO queue overflow" in selected
    assert len(selected) <= 3000
    assert "excerpt break" in selected


def test_no_match_covers_start_and_end():
    text = "Introduction" + " x" * 5000 + "Conclusion"
    assert source_context(text, "missing").startswith("Introduction")
    assert source_context(text).endswith("Conclusion")


def test_urdu_search():
    text = "x " * 3000 + "مشق" + " y" * 5000
    assert "مشق" in source_context(text, "مشق")
