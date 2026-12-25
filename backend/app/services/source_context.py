"""Select bounded, non-contiguous excerpts from long study sources."""
import re


def source_context(text: str, focus: str = "") -> str:
    """Keep short sources intact. Sample across the source and prioritize topic matches."""
    if len(text) <= 3000:
        return text
    width = 700
    starts = list(range(0, len(text) - width, 600)) + [len(text) - width]
    terms = set(re.findall(r"\w+", focus.casefold()))
    terms.difference_update({"the", "and", "for", "of", "in", "to", "a", "an"})
    picks = []

    def select(pos):
        if len(picks) < 4 and all(abs(pos - prev) >= 500 for prev in picks):
            picks.append(pos)

    if terms:
        def score(pos):
            words = set(re.findall(r"\w+", text[pos:pos + width].casefold()))
            return len(words & terms)

        ranked = sorted(((score(pos), pos) for pos in starts), key=lambda pair: -pair[0])
        for hits, pos in ranked:
            if not hits or len(picks) == 2:
                break
            select(pos)

    for pos in (0, starts[-1], starts[-1] // 3, 2 * starts[-1] // 3, *starts):
        select(pos)
        if len(picks) == 4:
            break
    return "\n\n[… excerpt break …]\n\n".join(text[i:i + width] for i in sorted(picks))
