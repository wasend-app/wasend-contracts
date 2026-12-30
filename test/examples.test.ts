import { existsSync, globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import * as contracts from '../dist/index.js'
import { loadSchemas } from '../scripts/schemas.mjs'

type Cases = Record<string, unknown>
type Validate = (value: unknown) => boolean

const EXAMPLES = join(import.meta.dirname, '..', 'examples')

const inboxSchemas = loadSchemas().filter(({ domain }) => domain === 'inbox')
const exampledSchemas = loadSchemas().filter(({ domain }) => domain !== 'common')
const queueSchemas = exampledSchemas.filter(({ domain }) => domain === 'queue')
const workflowSchemas = exampledSchemas.filter(({ domain }) => domain === 'workflow')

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

  it('belong to a schema that still exists', () => {
    const schemas = new Set(exampledSchemas.map(({ domain, base }) => `${domain}/${base}`))
    const orphans = globSync('*/*.json', { cwd: EXAMPLES }).filter((path) => !schemas.has(path.replace(/\.(in)?valid\.json$/, '')))

    expect(orphans).toEqual([])
  })

  it('cover every message type, including unsupported', () => {
    const types = new Set(valuesOf('message').map((message) => message.type))
    const wanted = (inboxSchemas.find(({ base }) => base === 'message-type')?.schema as { enum: string[] }).enum

    expect([...types].sort()).toEqual([...wanted].sort())
  })

  it('cover every queue kind in its schema, the union and the envelope', () => {
    const union = queueSchemas.find(({ base }) => base === 'domain-event')?.schema as {
      discriminator: { propertyName: string }
      oneOf: { $ref: string }[]
    }
    const variants = queueSchemas.filter(({ base }) => base.endsWith('-event') && base !== 'domain-event')
    const kinds = variants.map(({ schema }) => schema.properties.type.const as string)
    const eventKinds = (values: Cases) => Object.values(values).map((value) => (value as { type: string }).type)
    const envelopeKinds = (values: Cases) => Object.values(values).map((value) => (value as { event?: { type: string } }).event?.type)

    expect(union.discriminator).toEqual({ propertyName: 'type' })
    expect(union.oneOf.map(({ $ref }) => $ref).sort()).toEqual(variants.map(({ base }) => `${base}.json`).sort())
    expect(new Set(kinds).size).toBe(28)
    for (const { base, schema } of variants) {
      expect(new Set(eventKinds(casesOf('queue', base, 'valid')))).toEqual(new Set([schema.properties.type.const]))
    }
    for (const kind of ['valid', 'invalid'] as const) {
      expect(eventKinds(casesOf('queue', 'domain-event', kind))).toEqual(expect.arrayContaining(kinds))
      expect(envelopeKinds(casesOf('queue', 'domain-event-payload', kind))).toEqual(expect.arrayContaining(kinds))
    }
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

  it('cover every workflow template readiness state', () => {
    const readiness = workflowSchemas.find(({ base }) => base === 'workflow-template-readiness')?.schema as { enum: string[] }
    const shown = Object.values(casesOf('workflow', 'workflow-template-readiness', 'valid'))

    expect([...new Set(shown)].sort()).toEqual([...readiness.enum].sort())
  })

  it.each(['workflow-violation', 'workflow-refusal'])('cover every code in %s', (base) => {
    const schema = workflowSchemas.find((contract) => contract.base === base)?.schema as {
      oneOf: { properties: { code: { const?: string; enum?: string[] } } }[]
    }
    const declared = schema.oneOf.flatMap(({ properties }) => properties.code.enum ?? [properties.code.const])
    const shown = (Object.values(casesOf('workflow', base, 'valid')) as { code: string }[]).map(({ code }) => code)

    expect([...new Set(shown)].sort()).toEqual(declared.sort())
  })

  it('validates the workflow list shell and reports invalid rows individually', () => {
    const list = contracts.parseWorkflowList(casesOf('workflow', 'workflow-list', 'valid').unfiltered)
    const invalid = { ...list.data.items[0], template_readiness: 'unknown' }
    const page = contracts.parseWorkflowListPageItems({ ...list.data, items: [list.data.items[0], invalid] })

    expect(page.items).toEqual(list.data.items)
    expect(page.invalid.map(({ index, error }) => [index, error.path])).toEqual([[1, '/template_readiness']])
  })

  it('cover every condition operator family and node type', () => {
    interface Node {
      type: string
      operator?: string
      rules?: Node[]
    }
    const variants = (exampledSchemas.find(({ base }) => base === 'condition-group')?.schema as {
      $defs: { rule: { oneOf: { title: string; properties: { operator: { enum: string[] } } }[] } }
    }).$defs.rule.oneOf
    const nodesOf = (node: Node): Node[] => [node, ...(node.rules ?? []).flatMap(nodesOf)]
    const nodes = (Object.values(casesOf('condition', 'condition-group', 'valid')) as Node[]).flatMap(nodesOf)
    const operators = nodes.filter(({ type }) => type === 'rule').map(({ operator }) => operator)
    const uncovered = variants.filter(({ properties }) => !properties.operator.enum.some((operator) => operators.includes(operator)))

    expect(uncovered.map(({ title }) => title)).toEqual([])
    expect(new Set(nodes.map(({ type }) => type))).toEqual(new Set(['group', 'rule', 'segment_condition']))
  })

  it('cover every slot type a template binding stores', () => {
    const bindings = Object.values(casesOf('template', 'template-binding', 'valid')) as { slots: Record<string, { type: string }> }[]
    const types = bindings.flatMap(({ slots }) => Object.values(slots).map(({ type }) => type))

    expect([...new Set(types)].sort()).toEqual(['integration', 'media', 'products', 'quick_reply', 'text'])
  })

  it('cover every broadcast status and every step of the update', () => {
    const statuses = (exampledSchemas.find(({ base }) => base === 'broadcast-status')?.schema as { enum: string[] }).enum
    const steps = (Object.values(casesOf('broadcast', 'broadcast-update', 'valid')) as { step: number }[]).map(({ step }) => step)

    expect(Object.values(casesOf('broadcast', 'broadcast-status', 'valid')).sort()).toEqual([...statuses].sort())
    expect([...new Set(steps)].sort()).toEqual([1, 2, 3, 4])
  })

  it('reports a broken broadcast row alone and keeps the rest of the page', () => {
    const page = contracts.parseBroadcastPage(casesOf('broadcast', 'broadcast-page', 'valid').unfiltered)
    const [first] = page.items
    const parsed = contracts.parseBroadcastPageItems({ ...page, items: [first, { ...first, tags: null }] })

    expect(parsed.items).toEqual([first])
    expect(parsed.invalid.map(({ index, error }) => [index, error.path])).toEqual([[1, '/tags']])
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
      new Set([null, 'broadcast', 'product_alert', 'workflow', 'shopify_flow', 'inbox', 'ctwa', 'widget'])
    )
    expect(new Set(messages.map(({ sender }) => sender.type))).toEqual(new Set(['customer', 'merchant', 'system', 'ai', null]))
    expect(messages.some(({ failure }) => failure !== null)).toBe(true)
    expect(messages.some(({ clicks }) => clicks.length > 0)).toBe(true)
  })
})
