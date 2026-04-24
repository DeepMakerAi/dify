import { post } from '@/service/base'

export interface HumanReplyRequest {
  conversation_id: string
  answer: string
  query?: string
  parent_message_id?: string
}

export interface HumanReplyResponse {
  result: string
  message_id: string
  conversation_id: string
  answer: string
  created_at: string
}

export const sendHumanReply = (appId: string, data: HumanReplyRequest) => {
  return post<HumanReplyResponse>(`/apps/${appId}/human-reply`, {
    body: data,
  })
}
