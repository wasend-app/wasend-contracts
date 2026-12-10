import { describe, expect, it } from 'vitest'

import {
  ContractError,
  parseConversation,
  parseMessage,
  parsePairClaim,
  parseResumeSyncedFrame,
  parseSessionTokens,
  parseSocketFrame
} from '../dist/index.js'

const conversation = {
  id: '0198f3a0-0000-7000-8000-0000000000c1',
  phone_number_id: '100200300',
  customer: {
    id: null,
    name: null,
    display_name: '+84900000001',
    phone: '84900000001',
    display_phone_number: '+84900000001',
    bsuid: null,
    shopify_customer_id: null
  },
  last_message: null,
  referral: null,
  unread_count: 0,
  pinned_at: null,
  blocked_at: null,
  window: { csw: null, fep: null },
  last_event_at: '2026-01-15T10:00:00.000000Z'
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
    const error = thrown(() =>
      parseMessage({
        id: 'm-1',
        kind: 'message',
        direction: 'inbound',
        type: 'text',
        content: null,
        payload: { text: {} },
        metadata: null,
        status: 'delivered',
        last_error_message: null,
        failure: null,
        idempotency_key: null,
        wamid: null,
        reply_to_wamid: null,
        batch_id: null,
        origin: null,
        sender: { type: 'customer', id: null, phone: '84900000001', bsuid: null },
        occurred_at: null,
        created_at: '2026-01-15T10:00:00.000000Z',
        referral: null
      })
    )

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
    const frame = { type: 'conversation.read', conversation_id: 'c-1', phone_number_id: '1', seq: 1 }

    expect(thrown(() => parseSocketFrame(frame)).contract).toBe('SocketFrame')
  })
})
