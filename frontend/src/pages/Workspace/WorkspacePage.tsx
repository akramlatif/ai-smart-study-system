import React from 'react'
import { InputPanel } from './InputPanel'
import { ChatPanel } from './ChatPanel'

export function WorkspacePage() {
  return (
    <div className="flex h-full flex-col lg:flex-row overflow-y-auto">
      <div className="min-h-[36rem] lg:min-h-0 lg:flex-[65] overflow-hidden">
        <InputPanel />
      </div>
      <div className="min-h-[25rem] lg:min-h-0 lg:flex-[35] overflow-hidden">
        <ChatPanel />
      </div>
    </div>
  )
}
