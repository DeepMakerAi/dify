'use client'

import { useMemo, useState } from 'react'
import { RiArrowDownSLine, RiUser3Line } from '@remixicon/react'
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
          userName: userId === 'anonymous' ? '匿名租户' : `租户 ${userId.slice(0, 8)}`,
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
      <div className="flex h-full items-center justify-center rounded-xl border border-divider-subtle bg-background-default p-6">
        <div className="text-center">
          <div className="mb-3 text-5xl">💬</div>
          <div className="system-md-semibold text-text-secondary">暂无对话</div>
          <div className="mt-2 system-sm-regular text-text-tertiary">等待客户发起对话</div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-divider-subtle bg-background-default">
      <div className="flex-1 overflow-y-auto">
        {groupedConversations.map(group => (
          <div key={group.userId} className="border-b border-divider-subtle last:border-b-0">
            <div
              onClick={() => toggleGroup(group.userId)}
              className="sticky top-0 z-[1] flex cursor-pointer items-center justify-between bg-background-section-burn px-4 py-3 transition-colors hover:bg-state-base-hover"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-util-colors-blue-brand-blue-brand-100">
                  <RiUser3Line className="h-4 w-4 text-util-colors-blue-brand-blue-brand-600" />
                </div>
                <span className="system-sm-semibold text-text-secondary">{group.userName}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-background-default-subtle px-2 py-0.5 system-xs-medium text-text-tertiary">
                  {group.conversations.length}
                </span>
                <RiArrowDownSLine 
                  className={`h-4 w-4 text-text-tertiary transition-transform ${
                    collapsedGroups.has(group.userId) ? '-rotate-90' : ''
                  }`}
                />
              </div>
            </div>

            {!collapsedGroups.has(group.userId) && group.conversations.map(conversation => (
              <div
                key={conversation.id}
                onClick={() => onSelect(conversation.id)}
                className={`cursor-pointer border-t border-divider-subtle px-4 py-3 transition-colors hover:bg-state-base-hover ${
                  selectedId === conversation.id ? 'bg-state-base-active border-l-2 border-l-util-colors-blue-brand-blue-brand-600' : ''
                }`}
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <div className="system-sm-medium text-text-secondary line-clamp-1">
                    会话 {conversation.id.slice(0, 12)}
                  </div>
                  <span className="shrink-0 system-xs-regular text-text-quaternary">
                    {dayjs(conversation.updated_at * 1000).fromNow()}
                  </span>
                </div>
                {conversation.summary && (
                  <div className="mb-1 system-xs-regular text-text-tertiary line-clamp-2">
                    {conversation.summary}
                  </div>
                )}
                {conversation.message_count > 0 && (
                  <div className="system-xs-regular text-text-quaternary">
                    {conversation.message_count} 条消息
                  </div>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
