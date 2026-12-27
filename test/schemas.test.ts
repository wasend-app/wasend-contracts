import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { BASE_ID, createAjv, loadSchemas, PRODUCERS } from '../scripts/schemas.mjs'

type Node = Record<string, unknown>

const schemas = loadSchemas()
const contracts = schemas.filter(({ domain }) => domain !== 'common')

const isNullable = (node: Node) =>
  (Array.isArray(node.type) && node.type.includes('null')) ||
  (Array.isArray(node.anyOf) && (node.anyOf as Node[]).some((branch) => branch.type === 'null'))

const walk = (node: unknown, visit: (node: Node, path: string, lenient: boolean) => void, path = '#', lenient = false) => {
  if (Array.isArray(node)) return node.forEach((item, index) => walk(item, visit, `${path}/${index}`, lenient))
  if (node === null || typeof node !== 'object') return

  const current = node as Node
  visit(current, path, lenient)

  for (const [key, child] of Object.entries(current)) {
    const composedUnderUnevaluated = current.unevaluatedProperties === false && ['allOf', 'oneOf'].includes(key)
    const conditional = ['if', 'then', 'else'].includes(key)
    walk(child, visit, `${path}/${key}`, composedUnderUnevaluated || conditional || (lenient && key !== 'properties'))
  }
}

const refsOf = (node: Node, root: Node): string[] => {
  const direct = typeof node.$ref === 'string' ? [node.$ref] : []
  const branches = Array.isArray(node.anyOf) ? (node.anyOf as Node[]).flatMap((branch) => refsOf(branch, root)) : []

  return [...direct, ...branches].flatMap((ref) => {
    if (!ref.startsWith('#/')) return [ref]

    const target = ref
      .slice(2)
      .split('/')
      .reduce<unknown>((current, key) => (current as Node)[key], root) as Node

    return refsOf(target, root)
  })
}

const propertiesWhere = (matches: (key: string) => boolean) =>
  contracts.flatMap(({ schema }) => {
    const found: { at: string; node: Node; root: Node }[] = []
    walk(schema, (node, path) => {
      for (const [key, property] of Object.entries((node.properties ?? {}) as Record<string, Node>))
        if (matches(key) && !property['x-drift']) found.push({ at: `${schema.$id}${path}/properties/${key}`, node: property, root: schema })
    })

    return found
  })

const ID = 'common/id.json'
const NUMERIC_ID = 'common/id.json#/$defs/numeric'
const TIMESTAMP = 'common/timestamp.json'
const isIdKey = (key: string) => /(^id$|_id$|wamid$|^bsuid$)/.test(key)
const isTimeKey = (key: string) => /_at$/.test(key)

const RESUME_FRAMES = ['resume-synced-frame', 'resume-reset-frame']

const envelopeDefinition = (base: string): 'event' | 'frame' | 'journalFrame' => {
  if (base.endsWith('-event')) return 'event'
  if (RESUME_FRAMES.includes(base)) return 'frame'

  return 'journalFrame'
}

describe('schemas', () => {
  it('points every x-drift at a row of its domain drift doc', () => {
    const orphans: string[] = []
    for (const { domain, base, schema } of schemas)
      walk(schema, (node, path) => {
        const drift = node['x-drift']
        if (typeof drift !== 'string') return
        const doc = join(import.meta.dirname, '..', 'docs', `${domain}-drift.md`)
        const rows = existsSync(doc) ? readFileSync(doc, 'utf8') : ''
        if (!new RegExp(`^\\|\\s*${drift}\\s*\\|`, 'm').test(rows)) orphans.push(`${domain}/${base}${path}: ${drift}`)
      })
    expect(orphans).toEqual([])
  })

  it('compile in strict mode', () => {
    const ajv = createAjv()
    for (const { schema } of schemas) ajv.addSchema(schema)

    for (const { schema } of schemas) expect(() => ajv.getSchema(schema.$id), schema.$id).not.toThrow()
  })

  it('have an $id that matches their path', () => {
    for (const { domain, base, schema } of schemas) expect(schema.$id).toBe(`${BASE_ID}${domain}/${base}.json`)
  })

  it('name a producer outside common', () => {
    for (const { schema } of contracts) {
      const producers = [schema['x-producer']].flat()
      expect(producers.length, schema.$id).toBeGreaterThan(0)
      expect(new Set(producers).size, schema.$id).toBe(producers.length)
      for (const producer of producers) expect(PRODUCERS, schema.$id).toContain(producer)
    }
  })

  it('give a reason for every nullable value', () => {
    for (const { schema } of schemas)
      walk(schema, (node, path) => {
        if (isNullable(node)) expect(node.description, `${schema.$id}${path}`).toBeTruthy()
      })
  })

  it('close every object that lists properties', () => {
    const composable = [
      'https://contracts.wasend.io/inbox/message.json#/$defs/envelope',
      'https://contracts.wasend.io/catalog/catalog.json#/$defs/fields',
      'https://contracts.wasend.io/common/envelope.json#/$defs/event',
      'https://contracts.wasend.io/common/envelope.json#/$defs/frame',
      'https://contracts.wasend.io/common/envelope.json#/$defs/journalFrame/allOf/1',
      'https://contracts.wasend.io/template/template.json#/$defs/fields',
      'https://contracts.wasend.io/template/library-template.json#/$defs/fields',
      'https://contracts.wasend.io/condition/condition-group.json#/$defs/ruleFields',
      'https://contracts.wasend.io/broadcast/broadcast-list-item.json#/$defs/record',
      'https://contracts.wasend.io/broadcast/broadcast-list-item.json#/$defs/stats'
    ]

    for (const { schema } of schemas)
      walk(schema, (node, path, lenient) => {
        const at = `${schema.$id}${path}`
        if (!node.properties || lenient || node['x-passthrough'] === 'meta' || composable.includes(at)) return

        expect(node.additionalProperties === false || node.unevaluatedProperties === false, at).toBe(true)
      })
  })

  it('give every id field the shape of common/id.json', () => {
    const ids = propertiesWhere(isIdKey)
    expect(ids.length).toBeGreaterThan(30)

    for (const { at, node, root } of ids) {
      const refs = refsOf(node, root)
      expect(
        refs.length > 0 && refs.every((ref) => ref.endsWith(ID) || ref.endsWith(NUMERIC_ID)),
        `${at} must reference ${ID}`
      ).toBe(true)
    }
  })

  it('give every external numeric id the digit-string shape', () => {
    const external = ['shop_id', 'phone_number_id', 'shopify_customer_id', 'reference_id', 'ad_id', 'ad_account_id']

    for (const { at, node, root } of propertiesWhere((key) => external.includes(key)))
      expect(
        refsOf(node, root).every((ref) => ref.endsWith(NUMERIC_ID)),
        `${at} must reference ${NUMERIC_ID}`
      ).toBe(true)
  })

  it('give every point in time the shape of common/timestamp.json', () => {
    const times = propertiesWhere(isTimeKey)
    expect(times.length).toBeGreaterThan(10)

    for (const { at, node, root } of times) {
      const refs = refsOf(node, root)
      expect(refs.length > 0 && refs.every((ref) => ref.endsWith(TIMESTAMP)), `${at} must reference ${TIMESTAMP}`).toBe(true)
    }
  })

  it('build every event and frame from the shared envelope, journal frames from the one that says how they were delivered', () => {
    const parts = contracts.filter(({ domain, base }) => domain === 'inbox' && /-(event|frame)$/.test(base) && !['inbox-event', 'socket-frame'].includes(base))
    expect(parts.length).toBe(14)

    for (const { base, schema } of parts) {
      const definition = envelopeDefinition(base)
      const properties = schema.properties as Record<string, Node>

      expect(schema.allOf, base).toEqual([{ $ref: `../common/envelope.json#/$defs/${definition}` }])
      expect(schema.unevaluatedProperties, base).toBe(false)
      expect(typeof properties.type.const, base).toBe('string')
      expect(schema.required, base).toContain('type')
      expect(Object.keys(properties), base).not.toContain('kind')
    }
  })

  it('discriminate every event and frame union by type', () => {
    for (const base of ['inbox-event', 'socket-frame'])
      expect(contracts.find((contract) => contract.base === base)?.schema.discriminator).toEqual({ propertyName: 'type' })
  })

  it('keep payload out of the message envelope and inside every variant', () => {
    const message = schemas.find(({ base }) => base === 'message')?.schema as Node
    const envelope = (message.$defs as Record<string, Node>).envelope
    const variants = message.oneOf as Node[]

    expect(envelope.required as string[]).not.toContain('payload')
    expect(Object.keys(envelope.properties as Node)).not.toContain('payload')
    for (const variant of variants) expect(variant.required, JSON.stringify(variant.title)).toContain('payload')
  })

  it('list as message types exactly the variants of message.json', () => {
    const message = schemas.find(({ base }) => base === 'message')?.schema as Node
    const variants = (message.oneOf as { properties: { type: { const: string } } }[]).map(({ properties }) => properties.type.const)
    const listed = (schemas.find(({ base }) => base === 'message-type')?.schema as { enum: string[] }).enum

    expect([...variants].sort()).toEqual([...listed].sort())
  })

  it('spell every enum value in lowercase', () => {
    const shouting: string[] = []
    for (const { domain, base, schema } of schemas)
      walk(schema, (node, path, lenient) => {
        if (lenient || node['x-drift'] || !Array.isArray(node.enum)) return
        for (const value of node.enum as unknown[])
          if (typeof value === 'string' && value !== value.toLowerCase()) shouting.push(`${domain}/${base}${path}: ${value}`)
      })
    expect(shouting).toEqual([])
  })

  it('keep derived presentation fields off the wire', () => {
    const banned = ['display_name', 'display_phone_number', 'content', 'last_error_message', 'reference', 'performance_url', 'link', 'kind']
    const unionsByKind = ['message', 'activity', 'catalog-collection', 'inbox-catalog-content']

    for (const { domain, base, schema } of contracts)
      walk(schema, (node, path) => {
        for (const key of Object.keys((node.properties ?? {}) as Node)) {
          if (key === 'kind' && unionsByKind.includes(base)) continue
          if (key === 'link' && domain === 'interactive') continue
          if (((node.properties as Record<string, Node>)[key] as Node)['x-drift']) continue
          expect(banned, `${base}${path}/${key}`).not.toContain(key)
        }
      })
  })

  it('name every queue event after its type', () => {
    const misnamed = contracts
      .filter(({ domain, schema }) => domain === 'queue' && typeof (schema.properties as Record<string, Node> | undefined)?.type?.const === 'string')
      .flatMap(({ base, name, schema }) => {
        const type = ((schema.properties as Record<string, Node>).type as Node).const as string
        const words = type.split(/[._]/)
        const title = words.map(word => word[0].toUpperCase() + word.slice(1)).join('') + 'Event'
        const file = words.join('-') + '-event'

        return name === title && base === file ? [] : [`${base}: ${name} should be ${file} / ${title}`]
      })

    expect(misnamed).toEqual([])
  })

  it('start every workflow condition field with a trigger entity', () => {
    const definitions = (schemas.find(({ base }) => base === 'workflow-definition')?.schema as { $defs: Record<string, Node> }).$defs
    const prefixes = /^\^\(([^)]+)\)/.exec(definitions.condition_field.pattern as string)?.[1].split('|')

    expect(prefixes).toEqual(definitions.entity.enum)
  })
})
