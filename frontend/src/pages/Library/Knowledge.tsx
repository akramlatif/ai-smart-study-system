import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { FileText, Trash2 } from 'lucide-react'
import api from '../../api/client'
import type { Passage } from '../../types'

type Material = { id: string, title: string, chunks: number, indexed: number }
type Question = { question: string, choices: string[], correct: number, explanation: string, source: number }
type Result = {
  mode: string, focus: string, sources: Passage[], message?: string, plan?: string,
  questions?: Question[], weak?: { topic: string, total: number, correct: number }[]
}
const modes = { search: 'Search', ask: 'Ask AI', quiz: 'Quick quiz', exam: 'Exam prep' }
type Mode = keyof typeof modes
const primary = 'rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50'
const panel = 'rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-700 dark:bg-slate-900'

function Practice({ result }: { result: Result }) {
  const [answers, setAnswers] = useState<number[]>([])
  const questions = result.questions || []
  const i = answers.length
  const q = questions[i]
  const score = questions.filter((item, n) => item.correct === answers[n]).length
  return <div className="space-y-3">
    {result.weak?.map(w => <p key={w.topic} className="text-sm">Recent practice in {w.topic} &middot; {w.correct}/{w.total} correct</p>)}
    {q ? <>
      <p className="text-sm text-indigo-600 dark:text-indigo-300">Question {i + 1} of {questions.length}</p>
      <h3 className="font-semibold">{q.question}</h3>
      {q.choices.map((choice, n) => <button key={n} className="block w-full rounded-xl border p-3 text-left hover:border-indigo-500 dark:border-slate-700"
        onClick={() => setAnswers([...answers, n])}>{choice}</button>)}
    </> : <>
      <h3 className="text-xl font-bold">Score {score} / {questions.length}</h3>
      {result.plan && <p className="whitespace-pre-wrap">{result.plan}</p>}
      {questions.map((item, n) => <div key={n} className="border-l-2 border-indigo-400 pl-3 text-sm">
        <strong>{answers[n] === item.correct ? 'Correct' : 'Review'} &middot; {item.question}</strong>
        <p>Your answer was {item.choices[answers[n]]}. Correct answer is {item.choices[item.correct]}.</p>
        <p>{item.explanation} <a className="text-indigo-600 dark:text-indigo-300" href={'#passage-' + item.source}>[{item.source}]</a></p>
      </div>)}
      <button className={primary} onClick={() => setAnswers([])}>Try again</button>
    </>}
  </div>
}

export function Knowledge() {
  const [params] = useSearchParams()
  const [items, setItems] = useState<Material[]>()
  const [selected, setSelected] = useState<string[]>([])
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'exam' ? 'exam' : 'search')
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<Result>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.get<Material[]>('/knowledge').then(({ data }) => {
      setItems(data)
      setSelected(data.slice(0, 1).map(item => item.id))
    }).catch(() => setError('Could not load saved materials. Refresh to retry.'))
  }, [])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    setResult(undefined)
    try { await action() } catch (e: any) {
      const detail = e.response?.data?.detail
      setError(typeof detail === 'string' ? detail : 'Request failed. Please try again.')
    } finally { setBusy(false) }
  }

  function manage(item: Material, remove: boolean) {
    if (!window.confirm(remove ? 'Delete this saved text and its embeddings from your library?' :
      'Send this text to OpenAI for embeddings? Indexing and subsequent semantic searches can incur charges.')) return
    run(async () => {
      const path = '/knowledge/' + item.id
      if (remove) {
        await api.delete(path)
        setSelected(selected.filter(id => id !== item.id))
        setItems(items?.filter(row => row.id !== item.id))
      } else {
        await api.post(path + '/index')
        setItems(items?.map(row => row.id === item.id ? { ...row, indexed: row.chunks } : row))
      }
    })
  }

  return <section className="space-y-4 text-slate-900 dark:text-slate-100">
    <div className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Study materials</h2>
        <Link to="/workspace" className="text-sm font-semibold text-indigo-600 dark:text-indigo-300">+ Add in Workspace</Link>
      </div>
      {!items && !error && <p role="status">Loading materials...</p>}
      {items?.length === 0 && <p className="mt-3 text-sm">Choose Save to Library in Workspace before analyzing notes or uploading a PDF.</p>}
      {!!items?.length && <fieldset disabled={busy} className="mt-3 space-y-3">
        <legend className="text-sm text-slate-500 dark:text-slate-400">Select up to 10 documents &middot; {selected.length} selected</legend>
        <div className="max-h-64 overflow-auto">
          {items.map(item => <div key={item.id} className="flex flex-wrap items-center gap-3 border-b py-3 dark:border-slate-700">
            <label className="flex min-w-0 flex-1 items-center gap-2 text-sm">
              <input type="checkbox" checked={selected.includes(item.id)}
                disabled={selected.length >= 10 && !selected.includes(item.id)}
                onChange={e => {
                  setResult(undefined)
                  setSelected(e.target.checked ? [...selected, item.id] : selected.filter(id => id !== item.id))
                }}/>
              <FileText size={18} className="shrink-0 text-indigo-500"/>
              <span className="break-words min-w-0">{item.title}</span>
            </label>
            {item.indexed === item.chunks ? <span className="text-xs text-teal-600">Semantic ready</span> :
              <button onClick={() => manage(item, false)} className="text-xs font-semibold text-indigo-600 dark:text-indigo-300">Enable semantic</button>}
            <button aria-label={'Delete ' + item.title} onClick={() => manage(item, true)} className="p-1 text-slate-500 hover:text-red-600"><Trash2 size={16}/></button>
          </div>)}
        </div>
        <div className="flex flex-wrap gap-1">
          {(Object.keys(modes) as Mode[]).map(key => <button key={key} aria-pressed={key === mode}
            className={'rounded-xl px-3 py-2 text-sm ' + (key === mode ? 'bg-indigo-100 font-semibold text-indigo-800' : '')}
            onClick={() => { setMode(key); setResult(undefined); setError('') }}>{modes[key]}</button>)}
        </div>
        <form className="flex flex-wrap gap-2" onSubmit={e => {
          e.preventDefault()
          run(async () => setResult((await api.post<Result>('/knowledge/study', { ids: selected, query, mode })).data))
        }}>
          <input aria-label="Study topic" className="min-w-0 flex-1 rounded-xl border bg-transparent p-3 text-sm dark:border-slate-600"
            value={query} maxLength={500} onChange={e => setQuery(e.target.value)}
            placeholder={mode === 'exam' ? 'Topic or leave blank for weakest topic' : 'Enter a topic or question'}/>
          <button className={primary} disabled={!selected.length || (mode !== 'exam' && !query.trim())}>
            {busy ? 'Working...' : modes[mode]}
          </button>
        </form>
        <p className="text-xs text-slate-500 dark:text-slate-400">Semantic queries go to OpenAI. AI study tools send matching excerpts to the AI provider. Practice scores here last until you leave.</p>
      </fieldset>}
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
    </div>
    {result && <div className={panel + ' space-y-4 break-words'}>
      <p className="text-sm font-semibold">{result.focus} &middot; {result.mode === 'keyword-fallback' ? 'Embeddings unavailable, using keywords' : result.mode}</p>
      {!result.sources.length && <p>No matching passages. Try a term from the selected materials.</p>}
      {result.message && <p className="whitespace-pre-wrap">{result.message}</p>}
      {result.questions && <Practice result={result}/>}
      {result.sources.map((hit, i) => <div key={i} id={'passage-' + (i + 1)} className="rounded-xl bg-slate-50 p-4 text-sm dark:bg-slate-800">
        <strong className="text-indigo-600 dark:text-indigo-300">[{i + 1}] {hit.title}{hit.page && ' / Page ' + hit.page} &middot; Character {hit.start + 1}</strong>
        <blockquote dir="auto" className="mt-2 whitespace-pre-wrap">{hit.text}</blockquote>
      </div>)}
    </div>}
  </section>
}
