'use client'

import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'
import type { ChatConversationGeneralDetail } from '@/models/log'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

type Props = {
  conversations: ChatConversationGeneralDetail[]
  selectedId: string
  onSelect: (id: string) => void
}

export default function ConversationList({ conversations, selectedId, onSelect }: Props) {
  return (
    <div className="h-[calc(100vh-3.5rem)] overflow-y-auto">
      {conversations.length === 0
        ? (
          <div className="flex h-full items-center justify-center text-gray-400">
            <div className="text-center">
              <div className="mb-2 text-2xl">📭</div>
              <div className="text-sm">暂无对话</div>
            </div>
          </div>
          )
        : (
            conversations.map(conversation => (
              <div
                key={conversation.id}
                onClick={() => onSelect(conversation.id)}
                className={`
                cursor-pointer border-b border-gray-100 p-4 transition-colors
                hover:bg-gray-50
                ${selectedId === conversation.id ? 'bg-blue-50 border-l-4 border-l-blue-500' : ''}
              `}
              >
                <div className="mb-1 flex items-center justify-between">
                  <div className="flex-1 truncate font-medium text-gray-900">
                    {conversation.summary || '未命名会话'}
                  </div>
                  {conversation.message_count > 0 && (
                    <div className="ml-2 rounded-full bg-gray-200 px-2 py-0.5 text-xs text-gray-600">
                      {conversation.message_count}
                    </div>
                  )}
                </div>
                {conversation.summary && (
                  <div className="mb-1 truncate text-sm text-gray-500">
                    {conversation.summary}
                  </div>
                )}
                <div className="text-xs text-gray-400">
                  {dayjs(conversation.updated_at * 1000).fromNow()}
                </div>
              </div>
            ))
          )}
    </div>
  )
}
