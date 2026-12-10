export type * from './types/inbox.js'
import type { ActivityNewEvent, ActivityNewFrame, Activity, ConversationPage, ConversationPinnedEvent, ConversationPinnedFrame, ConversationReadEvent, ConversationReadFrame, ConversationUpdatedEvent, ConversationUpdatedFrame, Conversation, DeliveryFailure, Handoff, InboxEvent, MessageDirection, MessageNewFrame, MessageSentEvent, MessageStatusFrame, MessageStatus, MessageType, Message, PairClaim, PairOpen, PairRequest, PushRevokeEvent, Referral, ResumeResetFrame, ResumeSyncedFrame, SendMessageResult, SessionTokens, SocketFrame, TimelineItem, TimelinePage, WindowPatch, ConversationWindow } from './types/inbox.js'

export interface ContractIssue {
  instancePath: string
  schemaPath: string
  keyword: string
  params: Record<string, unknown>
  message?: string
}

export interface ValidateFunction<T> {
  (value: unknown): value is T
  errors?: ContractIssue[] | null
}

export declare class ContractError extends Error {
  readonly contract: string
  readonly path: string
  readonly errors: readonly ContractIssue[]
  constructor(contract: string, errors: readonly ContractIssue[])
}

export declare const validateActivityNewEvent: ValidateFunction<ActivityNewEvent>
export declare const validateActivityNewFrame: ValidateFunction<ActivityNewFrame>
export declare const validateActivity: ValidateFunction<Activity>
export declare const validateConversationPage: ValidateFunction<ConversationPage>
export declare const validateConversationPinnedEvent: ValidateFunction<ConversationPinnedEvent>
export declare const validateConversationPinnedFrame: ValidateFunction<ConversationPinnedFrame>
export declare const validateConversationReadEvent: ValidateFunction<ConversationReadEvent>
export declare const validateConversationReadFrame: ValidateFunction<ConversationReadFrame>
export declare const validateConversationUpdatedEvent: ValidateFunction<ConversationUpdatedEvent>
export declare const validateConversationUpdatedFrame: ValidateFunction<ConversationUpdatedFrame>
export declare const validateConversation: ValidateFunction<Conversation>
export declare const validateDeliveryFailure: ValidateFunction<DeliveryFailure>
export declare const validateHandoff: ValidateFunction<Handoff>
export declare const validateInboxEvent: ValidateFunction<InboxEvent>
export declare const validateMessageDirection: ValidateFunction<MessageDirection>
export declare const validateMessageNewFrame: ValidateFunction<MessageNewFrame>
export declare const validateMessageSentEvent: ValidateFunction<MessageSentEvent>
export declare const validateMessageStatusFrame: ValidateFunction<MessageStatusFrame>
export declare const validateMessageStatus: ValidateFunction<MessageStatus>
export declare const validateMessageType: ValidateFunction<MessageType>
export declare const validateMessage: ValidateFunction<Message>
export declare const validatePairClaim: ValidateFunction<PairClaim>
export declare const validatePairOpen: ValidateFunction<PairOpen>
export declare const validatePairRequest: ValidateFunction<PairRequest>
export declare const validatePushRevokeEvent: ValidateFunction<PushRevokeEvent>
export declare const validateReferral: ValidateFunction<Referral>
export declare const validateResumeResetFrame: ValidateFunction<ResumeResetFrame>
export declare const validateResumeSyncedFrame: ValidateFunction<ResumeSyncedFrame>
export declare const validateSendMessageResult: ValidateFunction<SendMessageResult>
export declare const validateSessionTokens: ValidateFunction<SessionTokens>
export declare const validateSocketFrame: ValidateFunction<SocketFrame>
export declare const validateTimelineItem: ValidateFunction<TimelineItem>
export declare const validateTimelinePage: ValidateFunction<TimelinePage>
export declare const validateWindowPatch: ValidateFunction<WindowPatch>
export declare const validateConversationWindow: ValidateFunction<ConversationWindow>

export declare function parseActivityNewEvent(value: unknown): ActivityNewEvent
export declare function parseActivityNewFrame(value: unknown): ActivityNewFrame
export declare function parseActivity(value: unknown): Activity
export declare function parseConversationPage(value: unknown): ConversationPage
export declare function parseConversationPinnedEvent(value: unknown): ConversationPinnedEvent
export declare function parseConversationPinnedFrame(value: unknown): ConversationPinnedFrame
export declare function parseConversationReadEvent(value: unknown): ConversationReadEvent
export declare function parseConversationReadFrame(value: unknown): ConversationReadFrame
export declare function parseConversationUpdatedEvent(value: unknown): ConversationUpdatedEvent
export declare function parseConversationUpdatedFrame(value: unknown): ConversationUpdatedFrame
export declare function parseConversation(value: unknown): Conversation
export declare function parseDeliveryFailure(value: unknown): DeliveryFailure
export declare function parseHandoff(value: unknown): Handoff
export declare function parseInboxEvent(value: unknown): InboxEvent
export declare function parseMessageDirection(value: unknown): MessageDirection
export declare function parseMessageNewFrame(value: unknown): MessageNewFrame
export declare function parseMessageSentEvent(value: unknown): MessageSentEvent
export declare function parseMessageStatusFrame(value: unknown): MessageStatusFrame
export declare function parseMessageStatus(value: unknown): MessageStatus
export declare function parseMessageType(value: unknown): MessageType
export declare function parseMessage(value: unknown): Message
export declare function parsePairClaim(value: unknown): PairClaim
export declare function parsePairOpen(value: unknown): PairOpen
export declare function parsePairRequest(value: unknown): PairRequest
export declare function parsePushRevokeEvent(value: unknown): PushRevokeEvent
export declare function parseReferral(value: unknown): Referral
export declare function parseResumeResetFrame(value: unknown): ResumeResetFrame
export declare function parseResumeSyncedFrame(value: unknown): ResumeSyncedFrame
export declare function parseSendMessageResult(value: unknown): SendMessageResult
export declare function parseSessionTokens(value: unknown): SessionTokens
export declare function parseSocketFrame(value: unknown): SocketFrame
export declare function parseTimelineItem(value: unknown): TimelineItem
export declare function parseTimelinePage(value: unknown): TimelinePage
export declare function parseWindowPatch(value: unknown): WindowPatch
export declare function parseConversationWindow(value: unknown): ConversationWindow

export interface InvalidPageItem {
  index: number
  error: ContractError
}

export declare function parseConversationPageItems(value: unknown): Omit<ConversationPage, 'items'> & { items: Conversation[]; invalid: InvalidPageItem[] }
export declare function parseTimelinePageItems(value: unknown): Omit<TimelinePage, 'items'> & { items: TimelineItem[]; invalid: InvalidPageItem[] }
