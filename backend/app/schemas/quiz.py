from typing import Literal
from uuid import UUID
from pydantic import BaseModel, Field


class AnswerOption(BaseModel):
    label: Literal["A", "B", "C", "D"]
    text: str
    is_correct: bool


class QuizQuestion(BaseModel):
    id: str
    question_type: Literal["multiple_choice", "short_answer", "true_false", "fill_blank"]
    difficulty: Literal["easy", "medium", "hard"]
    question_text: str
    options: list[AnswerOption] | None = None  # MCQ only
    correct_answer: str
    explanation: str | None = None
    hint: str | None = None
    saved_for_review: bool = False

    model_config = {"from_attributes": True}


class QuizFilter(BaseModel):
    difficulty: Literal["easy", "medium", "hard"] | None = None
    question_type: Literal["multiple_choice", "short_answer", "true_false", "fill_blank"] | None = None


class QuizAnswerRequest(BaseModel):
    submission_id: UUID | None = None
    answer: str = Field(min_length=1, max_length=2500)


class QuizAnswerResponse(BaseModel):
    is_correct: bool
    correct_answer: str
    explanation: str | None = None


class PublicOption(BaseModel):
    label: str
    text: str


class PracticeQuestion(BaseModel):
    id: str
    question_type: str
    difficulty: str
    question_text: str
    options: list[PublicOption] | None = None
    saved_for_review: bool = False

    @classmethod
    def from_question(cls, question):
        import json
        options = question.options
        if isinstance(options, str):
            options = json.loads(options)
        return cls(
            id=question.id, question_type=question.question_type,
            difficulty=question.difficulty, question_text=question.question_text,
            saved_for_review=question.saved_for_review,
            options=[PublicOption.model_validate(o, from_attributes=True) for o in options] if options else None,
        )
