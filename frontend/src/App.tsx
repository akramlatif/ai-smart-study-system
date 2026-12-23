
import React, { useEffect } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Layout } from './components/layout/Layout'
import { DashboardPage } from './pages/Dashboard/DashboardPage'

import { QuizPage } from './pages/Quiz/QuizPage'
import { ReviewPage } from './pages/Review/ReviewPage'
import { LibraryPage } from './pages/Library/LibraryPage'
import { LoginPage } from './pages/Auth/LoginPage'
import { RegisterPage } from './pages/Auth/RegisterPage'
import { SettingsPage } from './pages/Settings/SettingsPage'
import { useAuthStore } from './store/authStore'
import { useUIStore } from './store/uiStore'

const Studio = React.lazy(() => import('./pages/Studio').then(m => ({ default: m.Studio })))

const WorkspacePage = React.lazy(() => import('./pages/Workspace/WorkspacePage').then(m => ({ default: m.WorkspacePage })))

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function App() {
  const { isAuthenticated } = useAuthStore()
  const { theme } = useUIStore()

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark')
    } else {
      document.documentElement.classList.remove('dark')
    }
  }, [theme])

  return (
    <BrowserRouter>
      <React.Suspense fallback={<p role="status">Loading…</p>}><Routes>
        <Route
          path="/"
          element={
            isAuthenticated ? <Navigate to="/dashboard" replace /> : <Navigate to="/login" replace />
          }
        />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/workspace" element={<WorkspacePage />} />
          <Route path="/studio" element={<Studio />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/review" element={<ReviewPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Routes></React.Suspense>
    </BrowserRouter>
  )
}

export default App
