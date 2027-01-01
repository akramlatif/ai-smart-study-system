import React from 'react'
import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Library, Settings, Compass, HelpCircle, Clock, Mic } from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/workspace', label: 'Workspace', icon: Compass },
  { to: '/studio', label: 'Viva & exams', icon: Mic },
  { to: '/quiz', label: 'Quizzes', icon: HelpCircle },
  { to: '/review', label: 'Review', icon: Clock },
  { to: '/library', label: 'Library', icon: Library },
  { to: '/settings', label: 'Settings', icon: Settings },
]

export function NavMenu() {
  return (
    <nav className="grid grid-cols-4 md:flex md:flex-col gap-1 px-2 md:px-3">
      {navItems.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            clsx(
              'flex items-center justify-center md:justify-start gap-3 px-1 md:px-3 py-2.5 rounded-lg text-xs md:text-sm font-medium transition-colors',
              isActive
                ? 'bg-primary-600 text-white'
                : 'text-gray-600 dark:text-slate-400 hover:bg-gray-100 dark:hover:bg-slate-800 hover:text-gray-900 dark:hover:text-slate-200'
            )
          }
        >
          <Icon className="hidden md:block h-4 w-4 flex-shrink-0" />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
