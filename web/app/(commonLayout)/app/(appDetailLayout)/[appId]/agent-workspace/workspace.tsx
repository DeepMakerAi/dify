'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import ConversationList from './conversation-list'
import ChatPanel from './chat-panel'
import type { ChatConversationsResponse } from '@/models/log'
import { get } from '@/service/base'

type Props = {
  appId: string
}

export default function AgentWorkspace({ appId }: Props) {
  const [selectedConversationId, setSelectedConversationId] = useState<string>('')

  const { data: conversationsData, refetch: refetchConversations } = useQuery({
    queryKey: ['conversations', appId],
    queryFn: () => get<ChatConversationsResponse>(`/apps/${appId}/chat-conversations?limit=100`),
  })

  const conversations = conversationsData?.data || []

  useEffect(() => {
    if (conversations.length > 0 && !selectedConversationId)
      setSelectedConversationId(conversations[0].id)
  }, [conversations, selectedConversationId])

  return (
    <div className="flex h-full flex-col px-6 pt-3">
      <div className="flex h-0 grow gap-4">
        <div className="w-80 shrink-0">
          <ConversationList
            conversations={conversations}
            selectedId={selectedConversationId}
            onSelect={setSelectedConversationId}
          />
        </div>
        <div className="flex-1">
          {selectedConversationId
            ? (
              <ChatPanel
                appId={appId}
                conversationId={selectedConversationId}
                onMessageSent={() => refetchConversations()}
              />
              )
            : (
              <div className="flex h-full items-center justify-center">
                <div className="text-center">
                  <div className="mb-4 text-6xl">💬</div>
                  <div className="system-xl-semibold text-text-secondary">选择一个会话开始</div>
                  <div className="mt-2 system-sm-regular text-text-tertiary">从左侧列表中选择一个会话查看详情</div>
                </div>
              </div>
              )}
        </div>
      </div>
    </div>
  )
}
