import type { BoundSlot, BroadcastUpdate, ConditionItem, InboxEvent, Message, SocketFrame, TimelineItem } from '../dist/index.js'

export const textBody = (message: Message): string | null => (message.type === 'text' ? message.payload.text.body : null)

export const unsupportedPayload = (message: Message): null =>
  message.type === 'unsupported' ? message.payload : null

export const frameConversation = (frame: SocketFrame): string | null =>
  frame.type === 'resume.reset' || frame.type === 'resume.synced' ? null : frame.conversation_id

export const eventConversation = (event: InboxEvent): string | null =>
  event.type === 'push.revoke' ? null : event.conversation_id

export const itemMessage = (item: TimelineItem): Message | null => (item.kind === 'message' ? item : null)

export const conditionLabel = (item: ConditionItem): string => {
  if (item.type === 'group') return item.operator
  if (item.type === 'segment_condition') return item.segment_name

  return item.labels.field
}

export const relativeAmount = (item: ConditionItem): number | null =>
  item.type === 'rule' && item.operator === 'older_than' ? item.value.amount : null

export const slotVariants = (slot: BoundSlot): string[] =>
  slot?.type === 'products' ? slot.sections.flatMap(({ variant_ids }) => variant_ids) : []

export const updateTemplate = (update: BroadcastUpdate): string | null => (update.step === 3 ? update.meta_template_id : null)
