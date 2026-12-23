import { useEffect, useState } from 'react'
import { reviewApi } from '../../api/review'
import api from '../../api/client'
import { Practice, type PracticeItem } from '../Quiz/QuizPage'

export function ReviewPage({ saved = false }: { saved?: boolean }) {
  const [items, setItems] = useState<PracticeItem[]>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    const load = saved
      ? api.get<PracticeItem[]>('/saved-questions').then(r => r.data)
      : reviewApi.getReviewQueue().then(rows => rows.flatMap(row => row.question
        ? [{ question: row.question, session_id: row.session_id }] : []))
    load.then(data => { if (active) setItems(data) }).catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [saved])
  if (failed) return <p role="alert">Could not load questions. Refresh to retry.</p>
  if (!items) return <p role="status">Loading questions…</p>
  return <Practice items={items} title={saved ? 'Saved questions' : 'Due for review'} />
}
