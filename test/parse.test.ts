import { describe, expect, it } from 'vitest'

import {
  ContractError,
  parseConversation,
  parseConversationPageItems,
  parseMessage,
  parsePairClaim,
  parseResumeSyncedFrame,
  parseSessionTokens,
  parseSocketFrame,
  parseTimelinePage,
  parseTimelinePageItems
} from '../dist/index.js'

const conversation = {
  id: '0198f3a0-0000-7000-8000-0000000000c1',
  phone_number_id: '100200300400500',
  customer: { id: null, name: null, phone: '84900000001', bsuid: null, shopify_customer_id: null },
  last_message: null,
  referral: null,
  unread_count: 0,
  pinned_at: null,
  blocked_at: null,
  window: { csw: null, fep: null },
  last_event_at: '2026-01-15T10:00:00.000000Z'
}

const message = {
  id: '0198f3a0-0000-7000-8000-000000000001',
  kind: 'message',
  direction: 'inbound',
  type: 'text',
  payload: { text: { body: 'Hi' } },
  metadata: null,
  status: 'delivered',
  clicks: [],
  failure: null,
  idempotency_key: null,
  wamid: 'wamid.IN1',
  reply_to_wamid: null,
  context: null,
  batch_id: null,
  origin: null,
  sender: { type: 'customer', id: null, phone: '84900000001', bsuid: null },
  occurred_at: null,
  created_at: '2026-01-15T10:00:00.000000Z',
  referral: null
}

const activity = {
  id: 'act_1',
  kind: 'activity',
  type: 'order_paid',
  occurred_at: null,
  reference_id: null,
  total: null,
  item_count: null,
  status: null
}

const thrown = (run: () => unknown): ContractError => {
  try {
    run()
  } catch (error) {
    if (error instanceof ContractError) return error
    throw error
  }
  throw new Error('expected a ContractError')
}

describe('parse', () => {
  it('returns the value it accepted', () => {
    expect(parseConversation(conversation)).toBe(conversation)
  })

  it('throws a ContractError carrying the path of the first broken value', () => {
    const error = thrown(() => parseConversation({ ...conversation, customer: { ...conversation.customer, phone: '' } }))

    expect(error.contract).toBe('Conversation')
    expect(error.path).toBe('/customer/phone')
    expect(error.errors.length).toBeGreaterThan(0)
  })

  it('points into the payload of the variant the message type selects', () => {
    const error = thrown(() => parseMessage({ ...message, payload: { text: {} } }))

    expect(error.path).toBe('/payload/text')
  })

  it('reports the root for a value of the wrong type', () => {
    expect(thrown(() => parseResumeSyncedFrame(null)).path).toBe('/')
  })

  it('accepts what the chat app producer sends for sessions and pairing', () => {
    const tokens = { access_token: 'a', refresh_token: 'r', expires_in: 3600 }

    expect(parseSessionTokens(tokens)).toBe(tokens)
    expect(parsePairClaim({ status: 'approved', ...tokens }).status).toBe('approved')
    expect(parsePairClaim({ status: 'expired' }).status).toBe('expired')
    expect(thrown(() => parsePairClaim({ status: 'approved', access_token: 'a' })).contract).toBe('PairClaim')
  })

  it('rejects a socket frame that carries the phone number id', () => {
    const frame = { type: 'conversation.read', seq: 1, occurred_at: '2026-01-15T10:00:00Z', conversation_id: 'c-1', phone_number_id: '1' }

    expect(thrown(() => parseSocketFrame(frame)).contract).toBe('SocketFrame')
  })
})

describe('pages parsed per item', () => {
  const page = { next_cursor: 'c1', has_more: true }

  it('keeps the valid items and reports each invalid one with its index', () => {
    const parsed = parseConversationPageItems({ ...page, items: [conversation, { id: 'broken' }, conversation] })

    expect(parsed.items).toEqual([conversation, conversation])
    expect(parsed.invalid.map(({ index }) => index)).toEqual([1])
    expect(parsed.invalid[0].error.contract).toBe('Conversation')
    expect(parsed.next_cursor).toBe('c1')
  })

  it('reads a timeline of messages and activities, skipping an item of an unknown kind', () => {
    const parsed = parseTimelinePageItems({ ...page, since: null, items: [message, { id: 'n-1', kind: 'note' }, activity] })

    expect(parsed.items.map(({ kind }) => kind)).toEqual(['message', 'activity'])
    expect(parsed.invalid.map(({ index }) => index)).toEqual([1])
  })

  it('still throws when the page itself is broken', () => {
    expect(thrown(() => parseConversationPageItems({ items: [], has_more: 'no', next_cursor: null })).path).toBe('/has_more')
    expect(thrown(() => parseTimelinePageItems({ ...page, items: 'none', since: null })).path).toBe('/items')
  })

  it('keeps the whole-page contract strict', () => {
    expect(thrown(() => parseTimelinePage({ ...page, since: null, items: [{ id: 'n-1', kind: 'note' }] })).contract).toBe(
      'TimelinePage'
    )
  })
})
