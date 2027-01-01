import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/client'
import { useAuthStore } from '../../store/authStore'

type Topic = { topic: string, correct: number, total: number }

export function StudyPlan() {
  const key = 'study-plan:' + useAuthStore(s => s.user?.id)
  const [topics, setTopics] = useState<Topic[]>()
  const [error, setError] = useState(false)
  const [exam, setExam] = useState(localStorage.getItem(key) || '')
  const [minutes, setMinutes] = useState(Number(localStorage.getItem(key + ':minutes')) || 30)
  useEffect(() => {
    api.get<Topic[]>('/progress/topics').then(({ data }) => {
      setTopics(data.sort((a, b) => a.correct / a.total - b.correct / b.total))
    }).catch(() => setError(true))
  }, [])

  const today = new Date()
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const days = exam ? Math.round((Date.parse(exam) - start) / 86400000) : 3
  return (
    <section className="border border-slate-100 dark:border-slate-800 shadow-sm mb-5 rounded-2xl bg-white dark:bg-slate-900 dark:text-white p-5 space-y-4">
      <h2 className="font-bold text-xl">Your study plan</h2>
      <p className="text-sm">Practice accuracy uses your latest answer to each distinct quiz question.</p>
      {error ? <p role="alert">Could not load results.</p> : !topics ? <p>Loading…</p>
        : !topics.length ? <Link className="underline" to="/quiz">Answer a quiz to start your plan</Link>
        : <>
          {topics.map(t => <div key={t.topic}>
            <div className="flex justify-between gap-2 text-sm">
              <strong>{t.topic}</strong><span>{t.correct} / {t.total} correct</span>
            </div>
            <progress aria-label={t.topic} className="h-2 w-full overflow-hidden rounded-full accent-indigo-600 [&::-webkit-progress-bar]:bg-slate-100 dark:[&::-webkit-progress-bar]:bg-slate-700 [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-indigo-500" value={t.correct} max={t.total} />
          </div>)}
          <div className="flex flex-wrap gap-4 text-sm">
            <label>Exam date<input type="date" value={exam} className="block border rounded-lg p-2 dark:bg-slate-800"
              onChange={e => { setExam(e.target.value); localStorage.setItem(key, e.target.value) }} /></label>
            <label>Minutes per day<select value={minutes} className="block border rounded-lg p-2 dark:bg-slate-800"
              onChange={e => { setMinutes(Number(e.target.value)); localStorage.setItem(key + ':minutes', e.target.value) }}>
              {[15, 30, 45, 60, 90].map(n => <option key={n}>{n}</option>)}
            </select></label>
          </div>
          {days <= 0 && <p>Choose a future exam date to see your schedule.</p>}
          {Array.from({ length: Math.min(7, Math.max(0, days)) }, (_, i) => {
            const topic = topics[i % topics.length]
            const date = new Date(start + i * 86400000).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' })
            const review = topic.correct / topic.total < 0.7 ? minutes * 2 / 3 : minutes / 3
            return <p key={date} className="text-sm border-t pt-2"><b>{date} · {topic.topic}</b><br />
              {review} min reviewing notes · {minutes - review} min recall practice</p>
          })}
          <Link className="inline-block underline" to="/review">Start due reviews</Link>
        </>}
    </section>
  )
}
