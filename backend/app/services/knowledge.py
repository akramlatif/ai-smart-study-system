"""Per-user library. Embeddings are requested only for explicitly indexed documents."""
from uuid import uuid4

import numpy as np
from fastapi import HTTPException
from sqlalchemy import select, update, bindparam
from starlette.concurrency import run_in_threadpool

from app.core.llm import openai_client
from app.models.knowledge import materials as m, passages as p
from app.schemas.session import Passage
from app.services.retrieval import rank, split_pages


async def save(db, owner, title, text, pages):
    key = str(uuid4())
    rows = []
    for i, (page, start, fragment) in enumerate(split_pages(text, list(map(len, pages)))):
        if i >= 500:
            raise HTTPException(422, "Split large documents into sections before saving.")
        rows.append(dict(material=key, ordinal=i, page=page, start=start, content=fragment))
    if not rows:
        raise HTTPException(422, "No readable material.")
    await db.execute(m.insert().values(id=key, owner=owner, title=title[:180]))
    await db.execute(p.insert(), rows)
    return key


async def embed(texts):
    result = await openai_client.with_options(max_retries=0, timeout=25).embeddings.create(
        input=texts, model="text-embedding-3-small", dimensions=512,
    )
    vectors = [item.embedding for item in sorted(result.data, key=lambda item: item.index)]
    if len(vectors) != len(texts) or any(len(v) != 512 or not np.isfinite(v).all() for v in vectors):
        raise ValueError("Invalid embedding response")
    return vectors


def scoped(owner, keys):
    return select(p.c.material, p.c.ordinal, p.c.content, p.c.page, p.c.start, m.c.title).select_from(
        p.join(m)
    ).where(m.c.owner == owner, m.c.id.in_(keys))


async def index(db, owner, key):
    rows = (await db.execute(scoped(owner, [key]).where(p.c.embedding.is_(None)))).all()
    if not rows:
        raise HTTPException(404, "No unindexed passages found.")
    values = []
    for start in range(0, len(rows), 32):
        batch = rows[start:start + 32]
        try:
            vectors = await embed([row.content for row in batch])
        except Exception as exc:
            raise HTTPException(503, "Embedding service unavailable. Keyword search remains available.") from exc
        values.extend(dict(pos=row.ordinal, vec=v) for row, v in zip(batch, vectors))
    await db.execute(update(p).where(p.c.material == key, p.c.ordinal == bindparam("pos"))
                     .values(embedding=bindparam("vec", type_=p.c.embedding.type)), values)


def nearest(rows, vector):
    if not rows:
        return []
    matrix = np.asarray([row.embedding for row in rows], dtype=np.float32)
    norms = np.linalg.norm(matrix, axis=1) * np.linalg.norm(vector)
    scores = matrix @ vector / np.maximum(norms, 1e-9)
    return [rows[i] for i in np.argsort(-scores)[:6] if scores[i] >= 0.25]


async def search(db, owner, keys, query):
    stmt = scoped(owner, keys)
    rows = (await db.execute(stmt.add_columns(p.c.embedding.is_not(None).label("ready"))
                             .order_by(p.c.material, p.c.ordinal))).all()
    if {r.material for r in rows} != set(keys):
        raise HTTPException(404, "Material not found.")

    def passage(row):
        return Passage(source=keys.index(row.material) + 1, title=row.title, text=row.content,
                       page=row.page, start=row.start)

    lexical = await run_in_threadpool(rank, map(passage, rows), query, 6)
    mode = "keyword"
    semantic = []
    if any(r.ready for r in rows):
        try:
            vector, = await embed([query])
        except Exception:
            return lexical, "keyword-fallback"
        indexed = stmt.where(p.c.embedding.is_not(None))
        if db.get_bind().dialect.name == "postgresql":
            distance = p.c.embedding.cosine_distance(vector)
            matches = (await db.execute(indexed.where(distance <= 0.75).order_by(distance).limit(6))).all()
        else:
            local = (await db.execute(indexed.add_columns(p.c.embedding))).all()
            matches = await run_in_threadpool(nearest, local, vector)
        semantic = list(map(passage, matches))
        mode = "hybrid"

    # Reciprocal rank fusion makes the two independent rankings comparable.
    scores, hits = {}, {}
    for ranking in (lexical, semantic):
        for i, hit in enumerate(ranking):
            scores[hit.text] = scores.get(hit.text, 0) + 1 / (60 + i)
            hits.setdefault(hit.text, hit)
    return [hits[t] for t in sorted(scores, key=scores.get, reverse=True)[:6]], mode
