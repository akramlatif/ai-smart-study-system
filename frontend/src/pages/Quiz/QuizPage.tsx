import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSessionStore } from '../../store/sessionStore'
import { submitAnswer } from '../../api/quiz'
import type { QuizQuestion } from '../../types'
import { QuestionDisplay } from './QuestionDisplay'
import { AnswerOptionList } from './AnswerOptionList'
import { SaveForReviewButton } from './SaveForReviewButton'
import { AnswerExplanationCallout } from './AnswerExplanationCallout'

export type PracticeItem = { session_id: string, question: QuizQuestion }

function PracticeCard({ item, onNext, last }: {
  item: PracticeItem, onNext: (correct: boolean) => void, last: boolean
}) {
  const { question, session_id } = item
  const [answer, setAnswer] = useState('')
  const [result, setResult] = useState<Awaited<ReturnType<typeof submitAnswer>>>()
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const submission = useRef<{ answer: string, submission_id: string } | null>(null)

  async function check(value: string) {
    if (lock.current || !value.trim() || result) return
    lock.current = true
    setBusy(true)
    setError('')
    setAnswer(value)
    try {
      const answer = value.trim()
      if (submission.current?.answer !== answer) {
        const bytes = crypto.getRandomValues(new Uint8Array(16))
        const submission_id = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
        submission.current = { answer, submission_id }
      }
      setResult(await submitAnswer(session_id, question.id, submission.current))
    } catch {
      setError('Could not confirm your answer. Please retry.')
    } finally {
      setBusy(false)
      lock.current = false
    }
  }

  return (
    <div className="space-y-5">
      <QuestionDisplay question={question} />
      {question.options?.length ? (
        <AnswerOptionList
          options={question.options.map(o => ({ ...o, is_correct: o.label === result?.correct_answer }))}
          selectedLabel={answer} revealed={!!result} onSelect={check}
        />
      ) : (
        <form onSubmit={e => { e.preventDefault(); check(answer) }} className="flex flex-wrap gap-3">
          <input className="flex-1 rounded-xl border p-3 dark:bg-slate-800" aria-label="Your answer"
            value={answer} disabled={busy || !!result} maxLength={2500}
            onChange={e => setAnswer(e.target.value)} placeholder="Your answer" />
          {!result && <button className="rounded-xl bg-primary-600 px-4 py-2 text-white"
            disabled={!answer.trim() || busy}>Check</button>}
        </form>
      )}
      {busy && <p role="status">Checking your response…</p>}
      {error && <p role="alert" className="text-red-600">{error}</p>}
      {result && <>
        <p role="status" className="font-semibold">{result.is_correct ? 'Correct' : 'Review this answer'} · {result.correct_answer}</p>
        {result.explanation && <AnswerExplanationCallout explanation={result.explanation} />}
      </>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SaveForReviewButton questionId={question.id} isSaved={question.saved_for_review} />
        {result && <button className="rounded-xl bg-primary-600 px-4 py-2 text-white"
          onClick={() => onNext(result.is_correct)}>{last ? 'Finish' : 'Next question'}</button>}
      </div>
    </div>
  )
}

export function Practice({ items, title }: { items: PracticeItem[], title: string }) {
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const current = items[index]
  return (
    <section className="mx-auto max-w-2xl p-5 dark:text-slate-100">
      <h2 className="text-2xl font-bold mb-4">{title}</h2>
      {!items.length ? <p>No questions here yet. <Link className="underline" to="/workspace">Study a topic</Link></p>
        : current ? <>
          <p className="mb-4">Question {index + 1} of {items.length}</p>
          <PracticeCard key={current.question.id} item={current} last={index === items.length - 1}
            onNext={correct => { setScore(score + Number(correct)); setIndex(index + 1) }} />
        </> : <>
          <p className="text-xl mb-4">Complete · {score} of {items.length} correct</p>
          <Link className="underline" to="/dashboard">View progress</Link>
        </>}
    </section>
  )
}

export function QuizPage() {
  const { currentSession, quizQuestions } = useSessionStore()
  return <Practice title="Quiz" key={currentSession?.id}
    items={currentSession ? quizQuestions.map(question => ({ session_id: currentSession.id, question })) : []} />
}
