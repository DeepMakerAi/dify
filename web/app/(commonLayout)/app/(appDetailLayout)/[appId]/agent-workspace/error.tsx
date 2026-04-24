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
    <div className="flex h-full items-center justify-center">
      <div className="text-center">
        <h2 className="mb-4 text-xl font-semibold text-gray-900">出错了</h2>
        <p className="mb-4 text-gray-600">{error.message}</p>
        <button
          onClick={reset}
          className="rounded-lg bg-blue-500 px-4 py-2 text-white hover:bg-blue-600"
        >
          重试
        </button>
      </div>
    </div>
  )
}
