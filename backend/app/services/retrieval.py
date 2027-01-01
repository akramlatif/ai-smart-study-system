"""Query-time BM25 over the current study session, without an external index."""
from collections import Counter
from math import log1p
import re

from app.schemas.session import Interaction, Passage


_STOP = set("a an and are as at be by can could did do does explain for from how i in is it me my notes of on or please tell that the this to was were what when where which who why with you".split())


def tokens(text: str) -> list[str]:
    return re.findall(r"\w+", text.casefold())


def retrieve(interactions: list[Interaction], question: str) -> list[Passage]:
    terms = set(tokens(question)) - _STOP
    if not terms:
        return []

    chunks = []
    frequency = Counter()
    total = word_count = 0
    for turn in interactions:
        if turn.role != "user" or not (turn.material or turn.input_type in {"pdf", "file", "url"}):
            continue
        for start in range(0, len(turn.content), 750):
            text = turn.content[start:start + 900]
            words = tokens(text)
            counts = Counter(w for w in words if w in terms)
            total += 1
            word_count += len(words)
            if counts:
                frequency.update(counts.keys())
                chunks.append((turn, start, len(words), counts))
            if start + 900 >= len(turn.content):
                break

    if not chunks:
        return []
    average = word_count / total

    def score(chunk):
        _, _, length, counts = chunk
        norm = 1.2 * (0.25 + 0.75 * length / average)
        return sum(log1p((total - frequency[w] + 0.5) / (frequency[w] + 0.5))
                   * n * 2.2 / (n + norm) for w, n in counts.items())

    selected = []
    seen = set()
    for turn, start, _, _ in sorted(chunks, key=score, reverse=True):
        text = turn.content[start:start + 900]
        if text in seen:
            continue
        seen.add(text)
        selected.append(Passage(source=turn.index, start=start, text=text))
        if len(selected) == 3:
            break
    return selected
