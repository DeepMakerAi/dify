'use client'

import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { RiSendPlaneFill } from '@remixicon/react'
import { fetchChatMessages } from '@/service/log'
import { sendHumanReply } from './api'
import type { ChatMessage } from '@/models/log'
import dayjs from 'dayjs'

type Props = {
  appId: string
  conversationId: string
  onMessageSent?: () => void
}

export default function ChatPanel({ appId, conversationId, onMessageSent }: Props) {
  const [replyText, setReplyText] = useState('')
  const [isSending, setIsSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const { data: messagesData, refetch: refetchMessages } = useQuery({
    queryKey: ['chat-messages', appId, conversationId],
    queryFn: () => fetchChatMessages({ 
      url: `/apps/${appId}/chat-messages`, 
      params: { conversation_id: conversationId, limit: 100 } 
    }),
    enabled: !!conversationId,
  })

  const messages = messagesData?.data || []

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSendReply = async () => {
    if (!replyText.trim() || isSending)
      return

    setIsSending(true)
    try {
      await sendHumanReply(appId, {
        conversation_id: conversationId,
        answer: replyText.trim(),
      })

      setReplyText('')
      refetchMessages()
      onMessageSent?.()
    }
    catch (error) {
      console.error('Failed to send reply:', error)
      alert('发送失败，请重试')
    }
    finally {
      setIsSending(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendReply()
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto p-4">
        {messages.length === 0
          ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <div className="mb-3 text-5xl">💭</div>
                <div className="system-lg-medium text-text-secondary">暂无消息</div>
              </div>
            </div>
            )
          : (
              messages.map(message => (
                <MessageBubble key={message.id} message={message} />
              ))
            )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-divider-subtle p-4">
        <div className="flex items-end gap-2">
          <textarea
            value={replyText}
            onChange={e => setReplyText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入回复... (Enter 发送)"
            className="flex-1 resize-none rounded-lg border border-divider-regular p-3 system-sm-regular focus:border-util-colors-blue-brand-blue-brand-600 focus:outline-none"
            rows={3}
            disabled={isSending}
          />
          <button
            onClick={handleSendReply}
            disabled={!replyText.trim() || isSending}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-util-colors-blue-brand-blue-brand-600 text-white hover:bg-util-colors-blue-brand-blue-brand-700 disabled:opacity-50"
          >
            <RiSendPlaneFill className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isHuman = !!message.feedbacks?.some(f => f.from_source === 'admin')
  const messageTime = dayjs(message.created_at * 1000).format('HH:mm')

  return (
    <div className="mb-4">
      {message.query && (
        <div className="mb-2">
          <div className="system-xs-regular text-text-tertiary">{messageTime}</div>
          <div className="mt-1 rounded-lg bg-background-section-burn p-3">
            <p className="system-sm-regular text-text-secondary">{message.query}</p>
          </div>
        </div>
      )}

      {message.answer && (
        <div className="mb-2 text-right">
          <div className="system-xs-regular text-text-tertiary">{messageTime}</div>
          <div className={`mt-1 inline-block rounded-lg p-3 text-left ${
            isHuman ? 'bg-util-colors-green-green-600' : 'bg-util-colors-blue-brand-blue-brand-600'
          }`}>
            <p className="system-sm-regular text-white">{message.answer}</p>
          </div>
        </div>
      )}
    </div>
  )
}
