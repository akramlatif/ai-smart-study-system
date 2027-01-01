import React, { useEffect, useState } from 'react'
import { WelcomeBanner } from './WelcomeBanner'
import { QuickActionCards } from './QuickActionCards'
import { StudyPlan } from './StudyPlan'
import { RecentNodesPanel } from './RecentNodesPanel'
import { SynthesisSuggestionsPanel } from './SynthesisSuggestionsPanel'
import { ProgressOverviewCards } from './ProgressOverviewCards'
import { getUserMetrics, type UserMetrics } from '../../api/progress'

export function DashboardPage() {
  const [metrics, setMetrics] = useState<UserMetrics | null>(null)

  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getUserMetrics()
      .then(setMetrics)
      .catch(() => setFailed(true))
  }, [])

  return (
    <div className="p-4 sm:p-7 max-w-6xl mx-auto text-slate-900 dark:text-white dark:bg-slate-950 transition-colors">
      <WelcomeBanner />
      {failed ? <p role="alert" className="mb-5">Progress unavailable. Refresh to retry.</p> :
        <ProgressOverviewCards metrics={metrics} />}
      <QuickActionCards />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <StudyPlan />
        </div>
        <div className="col-span-1">
          <RecentNodesPanel />
          <SynthesisSuggestionsPanel />
        </div>
      </div>
    </div>
  )
}
