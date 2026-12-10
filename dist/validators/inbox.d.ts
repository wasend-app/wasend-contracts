import type { ActivityNewEvent, ActivityNewFrame, Activity, ConversationPage, ConversationPinnedEvent, ConversationPinnedFrame, ConversationReadEvent, ConversationReadFrame, ConversationUpdatedEvent, ConversationUpdatedFrame, Conversation, DeliveryFailure, Handoff, InboxEvent, MessageDirection, MessageNewFrame, MessageSentEvent, MessageStatusFrame, MessageStatus, MessageType, Message, PairClaim, PairOpen, PairRequest, PushRevokeEvent, Referral, ResumeResetFrame, ResumeSyncedFrame, SendMessageResult, SessionTokens, SocketFrame, TimelineItem, TimelinePage, WindowPatch, ConversationWindow } from '../types/inbox.js'
import type { ValidateFunction } from '../index.js'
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
export declare const validateConversationPageShell: ValidateFunction<Omit<ConversationPage, 'items'> & { items: unknown[] }>
export declare const validateTimelinePageShell: ValidateFunction<Omit<TimelinePage, 'items'> & { items: unknown[] }>
