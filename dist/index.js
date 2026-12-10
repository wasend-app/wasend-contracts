export class ContractError extends Error {
  constructor(contract, errors) {
    const first = errors[0]
    const path = first?.instancePath || '/'
    super(`${contract} at ${path}: ${first?.message ?? 'is invalid'}`)
    this.name = 'ContractError'
    this.contract = contract
    this.path = path
    this.errors = errors
  }
}

const parser = (contract, validate) => (value) => {
  if (validate(value)) return value
  throw new ContractError(contract, validate.errors ?? [])
}

import { validateActivityNewEvent } from './validators/activity-new-event.js'
import { validateActivityNewFrame } from './validators/activity-new-frame.js'
import { validateActivity } from './validators/activity.js'
import { validateConversationPage } from './validators/conversation-page.js'
import { validateConversationPinnedEvent } from './validators/conversation-pinned-event.js'
import { validateConversationPinnedFrame } from './validators/conversation-pinned-frame.js'
import { validateConversationReadEvent } from './validators/conversation-read-event.js'
import { validateConversationReadFrame } from './validators/conversation-read-frame.js'
import { validateConversationUpdatedEvent } from './validators/conversation-updated-event.js'
import { validateConversationUpdatedFrame } from './validators/conversation-updated-frame.js'
import { validateConversation } from './validators/conversation.js'
import { validateDeliveryFailure } from './validators/delivery-failure.js'
import { validateHandoff } from './validators/handoff.js'
import { validateInboxEvent } from './validators/inbox-event.js'
import { validateMessageDirection } from './validators/message-direction.js'
import { validateMessageNewFrame } from './validators/message-new-frame.js'
import { validateMessageSentEvent } from './validators/message-sent-event.js'
import { validateMessageStatusFrame } from './validators/message-status-frame.js'
import { validateMessageStatus } from './validators/message-status.js'
import { validateMessageType } from './validators/message-type.js'
import { validateMessage } from './validators/message.js'
import { validatePairClaim } from './validators/pair-claim.js'
import { validatePairOpen } from './validators/pair-open.js'
import { validatePairRequest } from './validators/pair-request.js'
import { validatePushRevokeEvent } from './validators/push-revoke-event.js'
import { validateReferral } from './validators/referral.js'
import { validateResumeResetFrame } from './validators/resume-reset-frame.js'
import { validateResumeSyncedFrame } from './validators/resume-synced-frame.js'
import { validateSendMessageResult } from './validators/send-message-result.js'
import { validateSessionTokens } from './validators/session-tokens.js'
import { validateSocketFrame } from './validators/socket-frame.js'
import { validateTimelinePage } from './validators/timeline-page.js'
import { validateWindowPatch } from './validators/window-patch.js'
import { validateConversationWindow } from './validators/window.js'

export {
  validateActivityNewEvent,
  validateActivityNewFrame,
  validateActivity,
  validateConversationPage,
  validateConversationPinnedEvent,
  validateConversationPinnedFrame,
  validateConversationReadEvent,
  validateConversationReadFrame,
  validateConversationUpdatedEvent,
  validateConversationUpdatedFrame,
  validateConversation,
  validateDeliveryFailure,
  validateHandoff,
  validateInboxEvent,
  validateMessageDirection,
  validateMessageNewFrame,
  validateMessageSentEvent,
  validateMessageStatusFrame,
  validateMessageStatus,
  validateMessageType,
  validateMessage,
  validatePairClaim,
  validatePairOpen,
  validatePairRequest,
  validatePushRevokeEvent,
  validateReferral,
  validateResumeResetFrame,
  validateResumeSyncedFrame,
  validateSendMessageResult,
  validateSessionTokens,
  validateSocketFrame,
  validateTimelinePage,
  validateWindowPatch,
  validateConversationWindow,
}

export const parseActivityNewEvent = parser('ActivityNewEvent', validateActivityNewEvent)
export const parseActivityNewFrame = parser('ActivityNewFrame', validateActivityNewFrame)
export const parseActivity = parser('Activity', validateActivity)
export const parseConversationPage = parser('ConversationPage', validateConversationPage)
export const parseConversationPinnedEvent = parser('ConversationPinnedEvent', validateConversationPinnedEvent)
export const parseConversationPinnedFrame = parser('ConversationPinnedFrame', validateConversationPinnedFrame)
export const parseConversationReadEvent = parser('ConversationReadEvent', validateConversationReadEvent)
export const parseConversationReadFrame = parser('ConversationReadFrame', validateConversationReadFrame)
export const parseConversationUpdatedEvent = parser('ConversationUpdatedEvent', validateConversationUpdatedEvent)
export const parseConversationUpdatedFrame = parser('ConversationUpdatedFrame', validateConversationUpdatedFrame)
export const parseConversation = parser('Conversation', validateConversation)
export const parseDeliveryFailure = parser('DeliveryFailure', validateDeliveryFailure)
export const parseHandoff = parser('Handoff', validateHandoff)
export const parseInboxEvent = parser('InboxEvent', validateInboxEvent)
export const parseMessageDirection = parser('MessageDirection', validateMessageDirection)
export const parseMessageNewFrame = parser('MessageNewFrame', validateMessageNewFrame)
export const parseMessageSentEvent = parser('MessageSentEvent', validateMessageSentEvent)
export const parseMessageStatusFrame = parser('MessageStatusFrame', validateMessageStatusFrame)
export const parseMessageStatus = parser('MessageStatus', validateMessageStatus)
export const parseMessageType = parser('MessageType', validateMessageType)
export const parseMessage = parser('Message', validateMessage)
export const parsePairClaim = parser('PairClaim', validatePairClaim)
export const parsePairOpen = parser('PairOpen', validatePairOpen)
export const parsePairRequest = parser('PairRequest', validatePairRequest)
export const parsePushRevokeEvent = parser('PushRevokeEvent', validatePushRevokeEvent)
export const parseReferral = parser('Referral', validateReferral)
export const parseResumeResetFrame = parser('ResumeResetFrame', validateResumeResetFrame)
export const parseResumeSyncedFrame = parser('ResumeSyncedFrame', validateResumeSyncedFrame)
export const parseSendMessageResult = parser('SendMessageResult', validateSendMessageResult)
export const parseSessionTokens = parser('SessionTokens', validateSessionTokens)
export const parseSocketFrame = parser('SocketFrame', validateSocketFrame)
export const parseTimelinePage = parser('TimelinePage', validateTimelinePage)
export const parseWindowPatch = parser('WindowPatch', validateWindowPatch)
export const parseConversationWindow = parser('ConversationWindow', validateConversationWindow)
