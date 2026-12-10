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

const pageParser = (contract, validateShell, itemContract, validateItem) => (value) => {
  if (!validateShell(value)) throw new ContractError(contract, validateShell.errors ?? [])
  const items = []
  const invalid = []
  value.items.forEach((item, index) => {
    if (validateItem(item)) items.push(item)
    else invalid.push({ index, error: new ContractError(itemContract, [...(validateItem.errors ?? [])]) })
  })
  return { ...value, items, invalid }
}

import { validateActivityNewEvent, validateActivityNewFrame, validateActivity, validateConversationPage, validateConversationPinnedEvent, validateConversationPinnedFrame, validateConversationReadEvent, validateConversationReadFrame, validateConversationUpdatedEvent, validateConversationUpdatedFrame, validateConversation, validateDeliveryFailure, validateHandoff, validateInboxEvent, validateMessageDirection, validateMessageNewFrame, validateMessageSentEvent, validateMessageStatusFrame, validateMessageStatus, validateMessageType, validateMessage, validatePairClaim, validatePairOpen, validatePairRequest, validatePushRevokeEvent, validateReferral, validateResumeResetFrame, validateResumeSyncedFrame, validateSendMessageResult, validateSessionTokens, validateSocketFrame, validateTimelineItem, validateTimelinePage, validateWindowPatch, validateConversationWindow, validateConversationPageShell, validateTimelinePageShell } from './validators/inbox.js'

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
  validateTimelineItem,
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
export const parseTimelineItem = parser('TimelineItem', validateTimelineItem)
export const parseTimelinePage = parser('TimelinePage', validateTimelinePage)
export const parseWindowPatch = parser('WindowPatch', validateWindowPatch)
export const parseConversationWindow = parser('ConversationWindow', validateConversationWindow)
export const parseConversationPageItems = pageParser('ConversationPage', validateConversationPageShell, 'Conversation', validateConversation)
export const parseTimelinePageItems = pageParser('TimelinePage', validateTimelinePageShell, 'TimelineItem', validateTimelineItem)
