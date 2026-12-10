import { describe, expect, it } from 'vitest'

import { BASE_ID, createAjv, loadSchemas, PRODUCERS } from '../scripts/schemas.mjs'

type Node = Record<string, unknown>

const schemas = loadSchemas()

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

describe('schemas', () => {
  it('compile in strict mode', () => {
    const ajv = createAjv()
    for (const { schema } of schemas) ajv.addSchema(schema)

    for (const { schema } of schemas) expect(() => ajv.getSchema(schema.$id), schema.$id).not.toThrow()
  })

  it('have an $id that matches their path', () => {
    for (const { domain, base, schema } of schemas) expect(schema.$id).toBe(`${BASE_ID}${domain}/${base}.json`)
  })

  it('name a producer outside common', () => {
    for (const { domain, schema } of schemas.filter(({ domain }) => domain !== 'common'))
      expect(PRODUCERS, `${domain}/${schema.$id}`).toContain(schema['x-producer'])
  })

  it('give a reason for every nullable value', () => {
    for (const { schema } of schemas)
      walk(schema, (node, path) => {
        if (isNullable(node)) expect(node.description, `${schema.$id}${path}`).toBeTruthy()
      })
  })

  it('close every object that lists properties', () => {
    const envelope = 'https://contracts.wasend.io/inbox/message.json#/$defs/envelope'

    for (const { schema } of schemas)
      walk(schema, (node, path, lenient) => {
        const at = `${schema.$id}${path}`
        if (!node.properties || lenient || at === envelope) return

        expect(node.additionalProperties === false || node.unevaluatedProperties === false, at).toBe(true)
      })
  })
})
