import { useState } from 'react'
import api from '../api/client'

type Turn = { review?: string, reviewQuote?: string, question: string, feedback: string, quote: string, answer: string, notes: string }
const input = 'block w-full rounded-xl border p-3 mt-1 dark:bg-slate-800 dark:border-slate-600'
const action = 'rounded-xl bg-primary-600 text-white px-4 py-3 font-semibold disabled:opacity-50'

export function Studio() {
  const [mode, setMode] = useState('Project viva')
  const [language, setLanguage] = useState('English')
  const [material, setMaterial] = useState('')
  const [turns, setTurns] = useState<Turn[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const current = turns[turns.length - 1]

  const finished = !!current?.review

  function edit(field: 'answer' | 'notes', value: string) {
    setTurns(rows => rows.map((row, i) => i === rows.length - 1 ? { ...row, [field]: value } : row))
  }

  async function ask(finish = false) {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      const { data } = await api.post('/studio', {
        material, mode, language, finish, question: current?.question || '', response: current?.answer || '',
      })
      setTurns(rows => {
        const reviewed = rows.map((row, i) => i === rows.length - 1
          ? { ...row, review: data.feedback, reviewQuote: data.quote } : row)
        return finish ? reviewed : [...reviewed, {
          ...data, feedback: current ? '' : data.feedback, quote: current ? '' : data.quote,
          answer: '', notes: '',
        }]
      })
    } catch {
      setError('The practice request failed. Your draft is still here. Please retry.')
    } finally {
      setBusy(false)
    }
  }

  function download() {
    const report = turns.map((t, i) => [
      'Round ' + (i + 1), t.feedback, t.quote, t.question, t.answer, t.review, t.reviewQuote, t.notes && 'Panel notes', t.notes,
    ].filter(Boolean).join('\n')).join('\n\n')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([mode + '\n' + report], { type: 'text/plain;charset=utf-8' }))
    link.download = 'practice-record.txt'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }

  return (
    <section className="mx-auto p-5 max-w-3xl dark:text-slate-100 space-y-5">
      <header className="bg-slate-900 text-white rounded-2xl p-6">
        <p className="text-teal-300 text-xs font-semibold uppercase tracking-widest">Practice studio</p>
        <h1 className="text-3xl font-bold my-2">Viva & exam practice</h1>
        <p>Explain one decision, defend it under a new constraint and get a follow-up question.</p>
      </header>
      <fieldset disabled={busy || !!current} className="grid gap-4 sm:grid-cols-2">
        <label>Exercise<select className={input} value={mode} onChange={e => setMode(e.target.value)}>
          <option>Project viva</option><option>Faculty panel</option><option>Past paper</option>
        </select></label>
        <label>Language<select className={input} value={language} onChange={e => setLanguage(e.target.value)}>
          <option>English</option><option>Urdu</option><option>Roman Urdu</option>
        </select></label>
        <label className="sm:col-span-2">{mode === 'Past paper' ? 'Past questions and mark allocations' : 'Project excerpt, roles and assessment criteria'}
          <textarea className={input} dir="auto" rows={current ? 2 : 7} value={material} maxLength={12000}
            onChange={e => setMaterial(e.target.value)} placeholder="Paste at least 40 characters of approved material" />
        </label>
      </fieldset>
      <p className="text-sm">Material and practice answers go to the configured AI provider. Omit personal information and confidential work. Feedback is for practice only.</p>
      {turns.map((turn, i) => <article key={i} className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm p-5 space-y-3">
        <strong>Round {i + 1}</strong>
        <p dir="auto">{turn.feedback}</p>
        {turn.quote && <blockquote dir="auto" className="border-l-4 border-teal-500 pl-3 italic">{turn.quote}</blockquote>}
        <h2 dir="auto" className="font-bold text-lg">{turn.question}</h2>
        <textarea className={input} aria-label="Practice response" dir="auto" rows={3} maxLength={3000}
          disabled={busy || finished || current !== turn} placeholder="Explain your reasoning" value={turn.answer}
          onChange={e => edit('answer', e.target.value)} />
        {mode === 'Faculty panel' && <label>Examiner notes · kept in this tab
          <textarea className={input} value={turn.notes} disabled={busy || current !== turn}
            onChange={e => edit('notes', e.target.value)} /></label>}
        {turn.review && <section aria-label="Answer feedback" className="border-l-4 border-teal-500 pl-3">
          <strong>{finished && current === turn ? 'Final feedback' : 'Answer feedback'}</strong>
          <p dir="auto">{turn.review}</p>
          {turn.reviewQuote && <blockquote dir="auto" className="italic">{turn.reviewQuote}</blockquote>}
        </section>}
      </article>)}
      {error && <p role="alert">{error}</p>}
      <div className="flex flex-wrap items-center gap-5">
        {!finished && <button className={action} disabled={busy || material.trim().length < 40 || (!!current && !current.answer.trim())}
          onClick={() => ask()}>{busy ? 'Preparing…' : current ? 'Get feedback and follow-up' : 'Start practice'}</button>}
        {current && !finished && <button className={action} disabled={busy || !current.answer.trim()}
          onClick={() => ask(true)}>Finish and get feedback</button>}
        {current && <>
          <button onClick={download}>Download record</button>
          <button disabled={busy} onClick={() => { setTurns([]); setError('') }}>Reset rounds</button>
        </>}
      </div>
    </section>
  )
}
