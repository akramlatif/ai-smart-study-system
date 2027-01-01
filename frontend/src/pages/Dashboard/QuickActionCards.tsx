import { ArrowUpRight, BookOpen, Library, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'

const actions = [
  { to: '/workspace', name: 'Study notes', detail: 'Analyze a file or paste text', Icon: BookOpen, tint: 'text-indigo-700 bg-indigo-100' },
  { to: '/library', name: 'Search library', detail: 'Find answers across documents', Icon: Library, tint: 'text-teal-700 bg-teal-100' },
  { to: '/quiz', name: 'Take a quiz', detail: 'Practice your current topic', Icon: Zap, tint: 'text-orange-700 bg-orange-100' },
]

export function QuickActionCards() {
  return <nav aria-label="Study shortcuts" className="mb-6 grid gap-3 lg:grid-cols-3">
    {actions.map(({ to, name, detail, Icon, tint }) =>
      <Link key={to} to={to} className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-indigo-400 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <span className={'rounded-xl p-2.5 ' + tint}><Icon size={20}/></span>
        <div><h2 className="text-sm font-bold">{name}</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{detail}</p></div>
        <ArrowUpRight className="ml-auto shrink-0 text-slate-400 group-hover:text-indigo-500" size={17}/>
      </Link>)}
  </nav>
}
