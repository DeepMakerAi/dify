'use client'

import { useMemo, useState } from 'react'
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

type GroupedConversations = {
  userId: string
  userName: string
  conversations: ChatConversationGeneralDetail[]
}

export default function ConversationList({ conversations, selectedId, onSelect }: Props) {
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set())

  const groupedConversations = useMemo(() => {
    const groups = new Map<string, GroupedConversations>()
    
    conversations.forEach((conversation) => {
      const userId = conversation.from_end_user_id || 'anonymous'
      
      if (!groups.has(userId)) {
        groups.set(userId, {
          userId,
          userName: userId === 'anonymous' ? '匿名用户' : `用户 ${userId.slice(0, 8)}`,
          conversations: [],
        })
      }
      
      groups.get(userId)!.conversations.push(conversation)
    })
    
    return Array.from(groups.values()).sort((a, b) => {
      const aLatest = Math.max(...a.conversations.map(c => c.updated_at))
      const bLatest = Math.max(...b.conversations.map(c => c.updated_at))
      return bLatest - aLatest
    })
  }, [conversations])

  const toggleGroup = (userId: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(userId))
        next.delete(userId)
      else
        next.add(userId)
      return next
    })
  }

  if (conversations.length === 0) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="mb-3 text-4xl">📭</div>
          <div className="system-md-medium text-text-secondary">暂无对话</div>
          <div className="mt-1 system-sm-regular text-text-tertiary">等待客户发起对话</div>
        </div>
      </div>
    )
  }

  return (
    <div className="h-full overflow-y-auto">
      {groupedConversations.map(group => (
        <div key={group.userId} className="mb-2">
          <div
            onClick={() => toggleGroup(group.userId)}
            className="sticky top-0 z-[1] flex cursor-pointer items-center justify-between border-b border-divider-subtle bg-background-section-burn px-3 py-2 hover:bg-state-base-hover"
          >
            <div className="flex items-center gap-2">
              <div className={`transition-transform ${collapsedGroups.has(group.userId) ? '-rotate-90' : ''}`}>▼</div>
              <span className="system-sm-semibold text-text-secondary">{group.userName}</span>
            </div>
            <span className="system-xs-medium text-text-tertiary">{group.conversations.length}</span>
          </div>

          {!collapsedGroups.has(group.userId) && group.conversations.map(conversation => (
            <div
              key={conversation.id}
              onClick={() => onSelect(conversation.id)}
              className={`cursor-pointer border-b border-divider-subtle p-3 hover:bg-state-base-hover ${
                selectedId === conversation.id ? 'bg-state-base-hover' : ''
              }`}
            >
              <div className="mb-1 system-sm-semibold text-text-secondary">
                {conversation.summary || '未命名会话'}
              </div>
              <div className="flex items-center justify-between">
                <span className="system-xs-regular text-text-tertiary">
                  {dayjs(conversation.updated_at * 1000).fromNow()}
                </span>
                {conversation.message_count > 0 && (
                  <span className="system-xs-medium text-text-tertiary">
                    {conversation.message_count} 条消息
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
