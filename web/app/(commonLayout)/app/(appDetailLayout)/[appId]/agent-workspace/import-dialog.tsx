'use client'

import { useState } from 'react'
import { RiUploadCloud2Line } from '@remixicon/react'
import { toast } from '@langgenius/dify-ui/toast'
import { Button } from '@langgenius/dify-ui/button'
import {
  Dialog,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@langgenius/dify-ui/dialog'
import { post } from '@/service/base'

type Props = {
  appId: string
  onSuccess: () => void
}

export default function ImportDialog({ appId, onSuccess }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const [jsonText, setJsonText] = useState('')
  const [isImporting, setIsImporting] = useState(false)

  const handleImport = async () => {
    if (!jsonText.trim()) {
      toast.error('请输入 JSON 数据')
      return
    }

    try {
      const data = JSON.parse(jsonText)
      setIsImporting(true)

      const result = await post<{
        success: number
        failed: number
        messages_created: number
        messages_skipped: number
        errors: Array<{ index: number; conversation_id?: string; error: string }>
      }>(`/apps/${appId}/conversations/import`, {
        body: data,
      })

      if (result.success > 0) {
        toast.success(`导入成功！成功 ${result.success} 个会话，创建 ${result.messages_created} 条消息，跳过 ${result.messages_skipped} 条消息`)
        setIsOpen(false)
        setJsonText('')
        onSuccess()
      }
      else {
        toast.error(`导入失败：${result.errors[0]?.error || '未知错误'}`)
      }
    }
    catch (e: any) {
      toast.error(e.message || '导入失败，请检查 JSON 格式')
    }
    finally {
      setIsImporting(false)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <RiUploadCloud2Line className="mr-1 h-4 w-4" />
          导入会话
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-3xl">
        <DialogCloseButton />
        <div className="mb-4">
          <DialogTitle className="mb-2 text-xl font-semibold">导入会话</DialogTitle>
          <DialogDescription className="text-sm text-text-tertiary">
            粘贴 JSON 数据（格式参考下方示例）
          </DialogDescription>
        </div>
        <div className="mb-4">
          <textarea
            value={jsonText}
            onChange={e => setJsonText(e.target.value)}
            placeholder={`{
  "conversations": [
    {
      "conversation_id": "conv-001",
      "user": "user-123",
      "name": "会话名称",
      "inputs": {},
      "messages": [
        {
          "message_id": "msg-001",
          "query": "客户问题",
          "answer": "AI回复",
          "from_source": "api",
          "created_at": "2024-01-01T10:00:00Z"
        }
      ]
    }
  ]
}`}
            className="h-96 w-full rounded-lg border border-gray-200 p-3 font-mono text-sm"
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            onClick={() => setIsOpen(false)}
            disabled={isImporting}
          >
            取消
          </Button>
          <Button
            variant="primary"
            onClick={handleImport}
            disabled={isImporting}
          >
            {isImporting ? '导入中...' : '开始导入'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
