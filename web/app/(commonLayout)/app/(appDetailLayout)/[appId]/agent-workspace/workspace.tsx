'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import ConversationList from './conversation-list'
import ChatPanel from './chat-panel'
import ImportDialog from './import-dialog'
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
    if (conversations.length > 0 && !selectedConversationId && conversations[0])
      setSelectedConversationId(conversations[0].id)
  }, [conversations, selectedConversationId])

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-center justify-end">
        <ImportDialog appId={appId} onSuccess={() => refetchConversations()} />
      </div>
      <div className="flex h-0 grow gap-3">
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
                  <div className="mb-3 text-6xl opacity-40">💬</div>
                  <div className="system-lg-semibold text-text-tertiary">选择一个会话开始</div>
                  <div className="mt-2 system-sm-regular text-text-quaternary">从左侧列表中选择一个会话查看详情</div>
                </div>
              </div>
              )}
        </div>
      </div>
    </div>
  )
}
