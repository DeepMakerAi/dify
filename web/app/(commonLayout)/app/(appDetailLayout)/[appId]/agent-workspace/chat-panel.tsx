'use client'

import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { RiSendPlaneFill } from '@remixicon/react'
import { fetchChatMessages } from '@/service/log'
import { sendHumanReply } from './api'
import type { ChatMessage } from '@/models/log'
import dayjs from 'dayjs'
import relativeTime from 'dayjs/plugin/relativeTime'
import 'dayjs/locale/zh-cn'

dayjs.extend(relativeTime)
dayjs.locale('zh-cn')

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
            <div className="flex h-full items-center justify-center text-gray-400">
              <div className="text-center">
                <div className="mb-2 text-2xl">💭</div>
                <div className="text-sm">暂无消息</div>
              </div>
            </div>
            )
          : (
              messages.map(message => (
                <MessageBubble
                  key={message.id}
                  message={message}
                />
              ))
            )}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t border-gray-200 bg-white p-4">
        <div className="flex items-end gap-2">
          <textarea
            value={replyText}
            onChange={e => setReplyText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入回复内容... (Enter 发送，Shift+Enter 换行)"
            className="flex-1 resize-none rounded-lg border border-gray-300 p-3 focus:border-blue-500 focus:outline-none"
            rows={3}
            disabled={isSending}
          />
          <button
            onClick={handleSendReply}
            disabled={!replyText.trim() || isSending}
            className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-500 text-white transition-colors hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <RiSendPlaneFill className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-2 text-xs text-gray-400">
          提示：您的回复将作为客服消息发送给用户
        </div>
      </div>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isHuman = !!message.feedbacks?.some(f => f.from_source === 'admin')

  return (
    <div className="mb-4">
      {message.query && (
        <div className="mb-2 flex justify-start">
          <div className="max-w-[70%]">
            <div className="mb-1 text-xs text-gray-500">客户</div>
            <div className="rounded-lg bg-gray-100 p-3 text-gray-900">
              {message.query}
            </div>
          </div>
        </div>
      )}

      {message.answer && (
        <div className="flex justify-end">
          <div className="max-w-[70%]">
            <div className="mb-1 text-right text-xs text-gray-500">
              {isHuman ? '我（人工）' : '我（AI）'}
            </div>
            <div
              className={`rounded-lg p-3 text-white ${
                isHuman ? 'bg-green-500' : 'bg-blue-500'
              }`}
            >
              {message.answer}
            </div>
            <div className="mt-1 text-right text-xs text-gray-400">
              {dayjs(message.created_at * 1000).fromNow()}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
