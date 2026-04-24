'use client'

import { useParams } from 'next/navigation'
import AgentWorkspace from './workspace'

export default function AgentWorkspacePage() {
  const params = useParams()
  const appId = params.appId as string

  return (
    <div className="h-full">
      <AgentWorkspace appId={appId} />
    </div>
  )
}
