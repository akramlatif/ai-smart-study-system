import { Link } from 'react-router-dom'
import { ArrowUpRight, CalendarDays } from 'lucide-react'
import { useAuthStore } from '../../store/authStore'

function BookArt() {
  return <svg aria-hidden="true" viewBox="0 0 340 220" className="absolute right-0 top-0 hidden h-full w-[38%] sm:block">
    <defs>
      <linearGradient id="paper"><stop stopColor="#fff"/><stop offset="1" stopColor="#bfc3ff"/></linearGradient>
      <linearGradient id="cover" x2="0.9" y2="1"><stop stopColor="#ac91ff"/><stop offset="1" stopColor="#5742d9"/></linearGradient>
    </defs>
    <circle cx="172" cy="112" r="96" fill="#ffffff" opacity=".07"/>
    <ellipse cx="171" cy="112" rx="159" ry="65" transform="rotate(-22 171 112)" stroke="white" strokeOpacity=".27" fill="none"/>
    <g transform="rotate(-9 172 112)">
      <path fill="#30227c" d="M64 85L174 105 282 85V166L174 194 64 166Z"/>
      <path fill="url(#cover)" d="M64 79L174 99 282 79V159L174 187 64 159Z"/>
      <path fill="#c4c6ff" d="M74 68Q130 61 174 93Q211 64 272 68V153Q221 150 174 179Q129 149 74 153Z"/>
      <path fill="url(#paper)" d="M80 54Q132 52 174 90V173Q132 137 80 142Z"/>
      <path fill="url(#paper)" d="M268 54Q216 52 174 90V173Q216 137 268 142Z"/>
      {[0, 12, 24, 36].map(y => <path key={y} d="M95 77Q129 78 158 99M191 99Q222 78 253 77"
        transform={`translate(0 ${y})`} fill="none" stroke="#9a9fde" strokeWidth="3" strokeLinecap="round"/>)}
      <path d="M219 61L237 56V102L228 97 219 108Z" fill="#ff9c72"/>
    </g>
    {[[48,64,1],[153,36,.7],[282,156,.8],[294,39,.55],[85,184,.5]].map(([x,y,s]) =>
      <path key={x} transform={`translate(${x} ${y}) scale(${s})`} fill="#ffdf8d" d="M0 -15 Q2 -2 13 0 Q2 2 0 15 Q-2 2 -13 0 Q-2 -2 0 -15"/>)}
  </svg>
}

export function WelcomeBanner() {
  const name = useAuthStore(s => s.user?.name?.split(' ')[0]) || 'Student'
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  return <section className="relative mb-5 overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-800 to-violet-500 p-6 text-white sm:p-8">
    <BookArt/>
    <div className="relative sm:w-3/5">
      <p className="flex items-center gap-2 text-sm text-indigo-100"><CalendarDays size={16}/>{date}</p>
      <h1 className="mt-3 break-words text-3xl font-bold tracking-tight lg:text-4xl">Welcome back, {name}</h1>
      <p className="mt-2 text-sm text-indigo-100">Turn your saved notes into a personalized practice exam.</p>
      <Link to="/library?mode=exam" className="mt-5 inline-flex items-center gap-3 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-900 hover:bg-indigo-50">
        Prepare for an exam <ArrowUpRight size={17}/>
      </Link>
    </div>
  </section>
}
