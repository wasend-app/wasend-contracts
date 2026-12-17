import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import * as contracts from '../dist/index.js'
import { loadSchemas } from '../scripts/schemas.mjs'

type Cases = Record<string, unknown>
type Validate = (value: unknown) => boolean

const EXAMPLES = join(import.meta.dirname, '..', 'examples')

const inboxSchemas = loadSchemas().filter(({ domain }) => domain === 'inbox')
const exampledSchemas = loadSchemas().filter(({ domain }) => domain !== 'common')

const casesOf = (domain: string, base: string, kind: 'valid' | 'invalid'): Cases => {
  const path = join(EXAMPLES, domain, `${base}.${kind}.json`)

  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Cases) : {}
}

const validatorOf = (name: string): Validate => (contracts as unknown as Record<string, Validate>)[`validate${name}`]

const valuesOf = (base: string): Record<string, unknown>[] => Object.values(casesOf('inbox', base, 'valid')) as Record<string, unknown>[]

const constOf = (base: string): string => {
  const schema = inboxSchemas.find((item) => item.base === base)?.schema as { properties: { type: { const: string } } }

  return schema.properties.type.const
}

describe('examples', () => {
  for (const { domain, base, name } of exampledSchemas) {
    describe(`${domain}/${base}`, () => {
      const validate = validatorOf(name)
      const valid = Object.entries(casesOf(domain, base, 'valid'))
      const invalid = Object.entries(casesOf(domain, base, 'invalid'))

      it('has valid and invalid examples', () => {
        expect(valid.length, `${base}.valid.json`).toBeGreaterThan(0)
        expect(invalid.length, `${base}.invalid.json`).toBeGreaterThan(0)
      })

      it.each(valid)('accepts %s', (_name, value) => {
        const accepted = validate(value)

        expect(accepted, JSON.stringify((validate as unknown as { errors: unknown }).errors)).toBe(true)
      })

      it.each(invalid)('rejects %s', (_name, value) => {
        expect(validate(value)).toBe(false)
      })
    })
  }

  it('cover every message type, including unsupported', () => {
    const types = new Set(valuesOf('message').map((message) => message.type))
    const wanted = (inboxSchemas.find(({ base }) => base === 'message-type')?.schema as { enum: string[] }).enum

    expect([...types].sort()).toEqual([...wanted].sort())
  })

  it('cover every activity type', () => {
    const types = new Set(valuesOf('activity').map((activity) => activity.type))
    const wanted = (inboxSchemas.find(({ base }) => base === 'activity')?.schema as { properties: { type: { enum: string[] } } })
      .properties.type.enum

    expect([...types].sort()).toEqual([...wanted].sort())
  })

  it('cover every catalog state, each in exactly one catalog variant', () => {
    const catalogSchemas = loadSchemas().filter(({ domain }) => domain === 'catalog')
    const variants = (catalogSchemas.find(({ base }) => base === 'catalog')?.schema as {
      oneOf: { properties: { state: { const?: string; enum?: string[] } } }[]
    }).oneOf
    const declared = variants.flatMap(({ properties }) => properties.state.enum ?? [properties.state.const])
    const listed = (catalogSchemas.find(({ base }) => base === 'catalog-state')?.schema as { enum: string[] }).enum
    const shown = (Object.values(casesOf('catalog', 'catalog', 'valid')) as { state: string }[]).map(({ state }) => state)

    expect([...declared].sort()).toEqual([...listed].sort())
    expect([...new Set(shown)].sort()).toEqual([...listed].sort())
  })

  it('cover every socket frame and inbox event type', () => {
    const typesIn = (base: string) => new Set(valuesOf(base).map((value) => value.type))
    const wanted = (union: string) =>
      (inboxSchemas.find(({ base }) => base === union)?.schema as { oneOf: { $ref: string }[] }).oneOf.map(({ $ref }) =>
        constOf($ref.replace(/\.json$/, ''))
      )

    expect([...typesIn('socket-frame')].sort()).toEqual(wanted('socket-frame').sort())
    expect([...typesIn('inbox-event')].sort()).toEqual(wanted('inbox-event').sort())
  })

  it('cover every message origin, sender type and failure', () => {
    const messages = valuesOf('message') as unknown as {
      origin: { type: string; widget?: string } | null
      sender: { type: string | null }
      failure: unknown
      clicks: { button: number | null; at: string }[]
    }[]

    expect(new Set(messages.map(({ origin }) => origin?.type ?? null))).toEqual(
      new Set([null, 'broadcast', 'workflow', 'shopify_flow', 'inbox', 'ctwa', 'widget'])
    )
    expect(new Set(messages.map(({ sender }) => sender.type))).toEqual(new Set(['customer', 'merchant', 'system', 'ai', null]))
    expect(messages.some(({ failure }) => failure !== null)).toBe(true)
    expect(messages.some(({ clicks }) => clicks.length > 0)).toBe(true)
  })
})
