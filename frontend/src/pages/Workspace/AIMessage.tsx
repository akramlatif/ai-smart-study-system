import React from 'react'
import { MarkdownRenderer } from '../../components/ui/MarkdownRenderer'

import type { Passage } from '../../types'

interface AIMessageProps {
  sources?: Passage[]
  content: string
}

export function AIMessage({ content, sources }: AIMessageProps) {
  return (
    <div className="flex justify-start mb-4">
      <div className="min-w-0 max-w-[85%] lg:max-w-md bg-gray-100 dark:bg-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 transition-colors">
        <MarkdownRenderer content={content} />
        {sources && (sources.length ? (
          <details className="mt-3 border-t border-gray-200 pt-3 text-sm dark:border-slate-700">
            <summary className="cursor-pointer font-medium text-indigo-700 dark:text-indigo-300">
              Retrieved passages ({sources.length})
            </summary>
            {sources.map(({ source, start, text, page, title }, i) => (
              <div key={i} className="mt-3 rounded-xl bg-white p-3 dark:bg-slate-900">
                <p className="mb-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                  [{i + 1}] {title || `Input ${source}`}{page && ` / Page ${page}`} &middot; Character {start + 1}
                </p>
                <blockquote dir="auto" className="max-h-48 overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere] text-gray-700 dark:text-slate-200">
                  {text}
                </blockquote>
              </div>
            ))}
          </details>
        ) : (
          <p className="mt-2 text-xs text-gray-600 dark:text-slate-300">
            No matching passage found in this session.
          </p>
        ))}
      </div>
    </div>
  )
}
