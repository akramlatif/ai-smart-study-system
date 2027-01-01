import api from '../../api/client'
import React, { useState } from 'react'
import { InputSourceHeader } from './InputSourceHeader'
import { TextInputArea } from './TextInputArea'
import { AnalyzeButton } from './AnalyzeButton'
import { KnowledgeBreakdown } from './KnowledgeBreakdown'
import { LearningModesPanel } from './LearningModesPanel'
import { TutorPanel } from './TutorPanel'
import { RevisionPanel } from './RevisionPanel'
import { ErrorMessage } from '../../components/ui/ErrorMessage'
import { useSessionStore } from '../../store/sessionStore'
import { useUIStore } from '../../store/uiStore'
import { useAuthStore } from '../../store/authStore'
import { analyzeText, analyzeFile } from '../../api/analysis'
import { createSession } from '../../api/sessions'

type ContentTab = 'breakdown' | 'learning' | 'tutor' | 'revision'

export function InputPanel() {
  const [text, setText] = useState('')
  const [save, setSave] = useState(false)
  const [notice, setNotice] = useState('')
  const [localError, setLocalError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<ContentTab>('breakdown')
  const { currentSession, setCurrentSession, addTopic, addExplanations, addQuizQuestions } =
    useSessionStore()
  const { isLoading, setLoading } = useUIStore()
  const { user } = useAuthStore()

  const ensureSession = async () => {
    if (currentSession) return currentSession
    const { session_id } = await createSession()
    const newSession = {
      id: session_id,
      user_id: user?.id ?? '',
      previous_id: null,
      topics: [],
      explanations: [],
      quiz_questions: [],
      interactions: [],
      created_at: new Date().toISOString(),
      last_active: new Date().toISOString(),
    }
    setCurrentSession(newSession)
    return newSession
  }

  const handleAnalyze = async () => {
    if (!text.trim()) {
      setLocalError('Please enter some text to analyze.')
      return
    }
    setLocalError(null)
    setLoading(true)
    try {
      const session = await ensureSession()
      const result = await analyzeText(session.id, text, save)
      if (result.response_type === 'clarification') {
        setNotice(result.message || 'Please provide more context.')
        return
      }
      setNotice(save ? 'Saved to Library.' : '')
      if (result.topic) addTopic(result.topic)
      if (result.explanations) addExplanations(result.explanations)
      if (result.quiz_questions) addQuizQuestions(result.quiz_questions)
    } catch (err: unknown) {
      // axios attaches response data; our interceptor already extracts `detail`
      const axiosErr = err as { response?: { data?: { detail?: string } }; message?: string }
      const msg =
        axiosErr?.response?.data?.detail ||
        axiosErr?.message ||
        'Analysis failed. Please try again.'
      setLocalError(typeof msg === 'string' ? msg : JSON.stringify(msg))
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = async (file: File) => {
    setNotice('')
    if (/\.(docx|pptx|jpg|jpeg|png|mp3|wav|m4a)$/i.test(file.name)) {
      if (text && !window.confirm('Replace your current notes with the imported text?')) return
      if (!/\.(docx|pptx)$/i.test(file.name) &&
        !window.confirm('Transcription sends this file to OpenAI and may incur charges. Only continue with permission from everyone recorded.')) return
      const data = new FormData()
      data.append('file', file)
      setLoading(true)
      setLocalError(null)
      try {
        const result = await api.post('/studio/import', data, { headers: { 'Content-Type': 'multipart/form-data' } })
        setText(result.data.text)
        setNotice(result.data.truncated ? 'First 10,000 characters only. Check the excerpt before analysis.' : 'Check the imported text, then choose Analyze.')
      } catch (err) {
        setLocalError(err instanceof Error ? err.message : 'Import failed.')
      } finally {
        setLoading(false)
      }
      return
    }
    setLocalError(null)
    setLoading(true)
    try {
      const session = await ensureSession()
      const result = await analyzeFile(session.id, file, save)
      if (result.response_type === 'clarification') {
        setNotice(result.message || 'Please provide more context.')
        return
      }
      setNotice(save ? 'Saved to Library.' : '')
      if (result.topic) addTopic(result.topic)
      if (result.explanations) addExplanations(result.explanations)
      if (result.quiz_questions) addQuizQuestions(result.quiz_questions)
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { detail?: string } }; message?: string }
      const msg =
        axiosErr?.response?.data?.detail ||
        axiosErr?.message ||
        'File analysis failed. Please try again.'
      setLocalError(typeof msg === 'string' ? msg : JSON.stringify(msg))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col h-full p-6 overflow-y-auto bg-white dark:bg-slate-950 transition-colors">
      <label className="mb-3 flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200">
        <input type="checkbox" disabled={isLoading} checked={save} onChange={e => setSave(e.target.checked)}/>
        Save to Library &middot; Keep extracted text after this session
      </label>
      <InputSourceHeader
        onFileSelect={handleFileSelect}
      />
      <p className="text-xs mb-2 dark:text-slate-300">PDF, TXT, MD, DOCX, PPTX, JPG, PNG, MP3, WAV or M4A · up to 10 MB (5 MB text). Analysis sends material to AI providers.</p>
      {notice && <p role="status" className="text-sm text-teal-700">{notice}</p>}
      <TextInputArea value={text} onChange={setText} disabled={isLoading} />
      {localError && <ErrorMessage message={localError} onRetry={handleAnalyze} />}
      <AnalyzeButton onClick={handleAnalyze} loading={isLoading} />

      {/* Content tabs */}
      <div className="mt-6 border-b border-gray-200 dark:border-slate-800 transition-colors">
        <div className="flex flex-wrap gap-3">
          <button
            onClick={() => setActiveTab('breakdown')}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'breakdown'
                ? 'border-purple-600 text-purple-700 dark:border-primary-500 dark:text-primary-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-300'
            }`}
          >
            Knowledge Breakdown
          </button>
          <button
            onClick={() => setActiveTab('learning')}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'learning'
                ? 'border-purple-600 text-purple-700 dark:border-primary-500 dark:text-primary-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-300'
            }`}
          >
            Learning Modes
          </button>
          <button
            onClick={() => setActiveTab('tutor')}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'tutor'
                ? 'border-purple-600 text-purple-700 dark:border-primary-500 dark:text-primary-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-300'
            }`}
          >
            Interactive Tutor
          </button>
          <button
            onClick={() => setActiveTab('revision')}
            className={`pb-2 px-1 text-sm font-medium border-b-2 transition-colors ${
              activeTab === 'revision'
                ? 'border-purple-600 text-purple-700 dark:border-primary-500 dark:text-primary-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-300'
            }`}
          >
            Revision Hub
          </button>
        </div>
      </div>

      {/* Active tab content */}
      <div className="mt-6 flex-1 min-h-0">
        {activeTab === 'breakdown' && <KnowledgeBreakdown />}
        {activeTab === 'learning' && <LearningModesPanel />}
        {activeTab === 'tutor' && <TutorPanel />}
        {activeTab === 'revision' && <RevisionPanel />}
      </div>
    </div>
  )
}
