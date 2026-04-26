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
  const [textareaHeight, setTextareaHeight] = useState(120) // 默认高度
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const resizeRef = useRef<HTMLDivElement>(null)
  const isDraggingRef = useRef(false)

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

  // 处理拖动调整高度
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return
      
      const container = resizeRef.current?.parentElement
      if (!container) return
      
      const containerRect = container.getBoundingClientRect()
      const newHeight = containerRect.bottom - e.clientY
      
      // 限制高度范围：最小 80px，最大 400px
      const clampedHeight = Math.max(80, Math.min(400, newHeight))
      setTextareaHeight(clampedHeight)
    }

    const handleMouseUp = () => {
      isDraggingRef.current = false
      document.body.style.cursor = ''
      document.body.style.userSelect = ''
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [])

  const handleMouseDown = () => {
    isDraggingRef.current = true
    document.body.style.cursor = 'ns-resize'
    document.body.style.userSelect = 'none'
  }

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
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0
          ? (
            <div className="flex h-full items-center justify-center">
              <div className="text-center">
                <div className="mb-3 text-5xl opacity-40">💭</div>
                <div className="system-lg-medium text-text-tertiary">暂无消息</div>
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

      <div className="border-t border-divider-subtle bg-background-default">
        {/* 拖动调整大小的手柄 */}
        <div
          ref={resizeRef}
          onMouseDown={handleMouseDown}
          className="group flex h-2 cursor-ns-resize items-center justify-center transition-colors hover:bg-background-default-hover"
        >
          <div className="h-1 w-12 rounded-full bg-divider-subtle transition-colors group-hover:bg-divider-regular" />
        </div>
        
        <div className="flex items-end gap-2 px-4 pb-3">
          <textarea
            ref={textareaRef}
            value={replyText}
            onChange={e => setReplyText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="输入回复内容，按 Enter 发送，Shift + Enter 换行"
            style={{ height: `${textareaHeight}px` }}
            className="flex-1 resize-none rounded-lg border-0 bg-background-section-burn px-3 py-2.5 system-sm-regular text-text-primary placeholder:text-text-quaternary focus:outline-none focus:ring-1 focus:ring-util-colors-blue-brand-blue-brand-600 disabled:opacity-50"
            disabled={isSending}
          />
          <button
            onClick={handleSendReply}
            disabled={isSending}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-util-colors-blue-brand-blue-brand-600 text-white transition-all hover:bg-util-colors-blue-brand-blue-brand-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-50"
            title="发送 (Enter)"
          >
            <RiSendPlaneFill className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  // 判断是否为人工回复：from_source === 'console' 表示来自控制台的人工回复
  const isHuman = message.from_source === 'console'
  const messageTime = dayjs(message.created_at * 1000).format('HH:mm')

  return (
    <div className="mb-4">
      {message.query && (
        <div className="mb-3 flex items-start gap-2">
          {/* 客户头像 */}
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-util-colors-blue-light-blue-light-500 text-white">
            <span className="system-xs-semibold">客</span>
          </div>
          <div className="flex-1">
            <div className="mb-1 system-xs-regular text-text-quaternary">{messageTime}</div>
            <div className="inline-block max-w-[calc(100%-2rem)] rounded-xl rounded-tl-md bg-background-section-burn px-3 py-2">
              <p className="system-sm-regular text-text-secondary whitespace-pre-wrap break-words">{message.query}</p>
            </div>
          </div>
        </div>
      )}

      {message.answer && (
        <div className="mb-3 flex items-start justify-end gap-2">
          <div className="flex-1 text-right">
            <div className="mb-1 flex items-center justify-end gap-2 system-xs-regular text-text-quaternary">
              <span>{messageTime}</span>
              {/* 人工/AI 标记 */}
              <span className={`rounded px-1.5 py-0.5 system-xs-medium ${
                isHuman 
                  ? 'bg-util-colors-green-green-100 text-util-colors-green-green-700' 
                  : 'bg-util-colors-blue-light-blue-light-100 text-util-colors-blue-light-blue-light-700'
              }`}>
                {isHuman ? '人工' : 'AI'}
              </span>
            </div>
            <div className="inline-block max-w-[calc(100%-2rem)] rounded-xl rounded-tr-md bg-util-colors-blue-brand-blue-brand-600 px-3 py-2">
              <p className="system-sm-regular text-white whitespace-pre-wrap break-words text-left">{message.answer}</p>
            </div>
          </div>
          {/* 统一的回复头像 */}
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-util-colors-blue-brand-blue-brand-600 text-white">
            <span className="system-xs-semibold">回</span>
          </div>
        </div>
      )}
    </div>
  )
}
