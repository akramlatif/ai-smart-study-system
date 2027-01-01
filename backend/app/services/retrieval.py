"""Query-time BM25 over the current study session, without an external index."""
from collections import Counter
from math import log1p
import re

from app.schemas.session import Interaction, Passage


_STOP = set("a an and are as at be by can could did do does explain for from how i in is it me my notes of on or please tell that the this to was were what when where which who why with you".split())


def tokens(text: str) -> list[str]:
    return re.findall(r"\w+", text.casefold())


def split_pages(text: str, lengths: list[int]):
    """PDF text is joined with one newline. Offsets are relative to each page."""
    cursor = 0
    for number, size in enumerate(lengths or [len(text)], 1):
        page = text[cursor:cursor + size]
        cursor += size + 1
        for start in range(0, size, 750):
            fragment = page[start:start + 900]
            if fragment.strip():
                yield number if lengths else None, start, fragment
            if start + 900 >= size:
                break


def retrieve(interactions: list[Interaction], question: str) -> list[Passage]:
    candidates = (
        Passage(source=turn.index, page=page, start=start, text=text)
        for turn in interactions
        if turn.role == "user" and (turn.material or turn.input_type in {"pdf", "file", "url"})
        for page, start, text in split_pages(turn.content, turn.page_lengths)
    )
    return rank(candidates, question)


def rank(candidates, question: str, limit: int = 3) -> list[Passage]:
    terms = set(tokens(question)) - _STOP
    if not terms:
        return []

    chunks = []
    frequency = Counter()
    total = word_count = 0
    for hit in candidates:
        words = tokens(hit.text)
        counts = Counter(w for w in words if w in terms)
        total += 1
        word_count += len(words)
        if counts:
            frequency.update(counts.keys())
            chunks.append((hit, len(words), counts))
    if not chunks:
        return []
    average = word_count / total

    def score(chunk):
        _, length, counts = chunk
        norm = 1.2 * (0.25 + 0.75 * length / average)
        return sum(log1p((total - frequency[w] + 0.5) / (frequency[w] + 0.5))
                   * n * 2.2 / (n + norm) for w, n in counts.items())

    selected = []
    seen = set()
    for hit, _, _ in sorted(chunks, key=score, reverse=True):
        text = hit.text
        if text in seen:
            continue
        seen.add(text)
        selected.append(hit)
        if len(selected) == limit:
            break
    return selected
