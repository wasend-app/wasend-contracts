import type { InboxEvent, Message, SocketFrame, TimelineItem } from '../dist/index.js'

export const textBody = (message: Message): string | null => (message.type === 'text' ? message.payload.text.body : null)

export const unsupportedPayload = (message: Message): null =>
  message.type === 'unsupported' ? message.payload : null

export const frameConversation = (frame: SocketFrame): string | null =>
  frame.type === 'resume.reset' || frame.type === 'resume.synced' ? null : frame.conversation_id

export const eventConversation = (event: InboxEvent): string | null =>
  event.type === 'push.revoke' ? null : event.conversation_id

export const itemMessage = (item: TimelineItem): Message | null => (item.kind === 'message' ? item : null)
