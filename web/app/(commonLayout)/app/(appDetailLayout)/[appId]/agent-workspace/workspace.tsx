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
    <div className="flex h-full bg-gray-50">
      <div className="w-80 border-r border-gray-200 bg-white">
        <div className="flex h-14 items-center border-b border-gray-200 px-4">
          <h1 className="text-lg font-semibold text-gray-900">
            对话工作台
          </h1>
        </div>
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
            <div className="flex h-full items-center justify-center text-gray-400">
              <div className="text-center">
                <div className="mb-2 text-4xl">💬</div>
                <div>选择一个会话开始</div>
              </div>
            </div>
            )}
      </div>
    </div>
  )
}
