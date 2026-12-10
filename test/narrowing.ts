import type { Message, SocketFrame } from '../dist/index.js'

export const textBody = (message: Message): string | null => (message.type === 'text' ? message.payload.text.body : null)

export const frameConversation = (frame: SocketFrame): string | null =>
  frame.type === 'message.new' ? frame.message.id : frame.type === 'resume.reset' || frame.type === 'resume.synced' ? null : (frame.conversation_id ?? null)
