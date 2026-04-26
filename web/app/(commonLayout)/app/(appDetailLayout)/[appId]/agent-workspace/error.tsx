'use client'

import { useEffect } from 'react'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Agent Workspace Error:', error)
  }, [error])

  return (
    <div className="flex h-full items-center justify-center bg-background-body">
      <div className="rounded-xl border border-divider-subtle bg-background-default p-8 text-center shadow-lg">
        <div className="mb-4 text-5xl">⚠️</div>
        <h2 className="mb-3 system-xl-semibold text-text-primary">出错了</h2>
        <p className="mb-6 system-sm-regular text-text-secondary">{error.message}</p>
        <button
          onClick={reset}
          className="rounded-lg bg-util-colors-blue-brand-blue-brand-600 px-6 py-2.5 system-sm-medium text-white transition-colors hover:bg-util-colors-blue-brand-blue-brand-700"
        >
          重试
        </button>
      </div>
    </div>
  )
}
