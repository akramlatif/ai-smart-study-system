import uuid
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_user_id
from app.repositories.progress import ProgressRepository
from app.schemas.progress import UserMetrics

router = APIRouter(tags=["progress"])

@router.get("/progress/metrics", response_model=UserMetrics)
async def get_metrics(
    user_id: str = Depends(get_current_user_id),
    db: AsyncSession = Depends(get_db),
):
    """Get aggregated learning metrics for the current user."""
    progress_repo = ProgressRepository(db)
    metrics = await progress_repo.get_user_metrics(user_id)
    return UserMetrics(**metrics)


@router.get("/progress/topics")
async def topic_evidence(user_id: str = Depends(get_current_user_id), db: AsyncSession = Depends(get_db)):
    """Most recent response per question, grouped across sessions by topic name."""
    from sqlalchemy import select, func, case
    from app.models.attempt import QuestionAttempt as A
    from app.models.topic import Topic

    latest = select(
        A.topic_id, A.is_correct,
        func.row_number().over(
            partition_by=A.quiz_question_id, order_by=(A.answered_at.desc(), A.id.desc())
        ).label("rank")
    ).where(A.user_id == user_id, A.quiz_question_id.is_not(None)).subquery()
    query = select(
        Topic.name.label("topic"), func.count().label("total"),
        func.sum(case((latest.c.is_correct.is_(True), 1), else_=0)).label("correct")
    ).join(latest, latest.c.topic_id == Topic.id).where(latest.c.rank == 1).group_by(Topic.name)
    return [dict(row) for row in (await db.execute(query)).mappings()]
