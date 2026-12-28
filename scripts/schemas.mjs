import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

import Ajv2020 from 'ajv/dist/2020.js'
import addFormats from 'ajv-formats'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const SCHEMAS = join(ROOT, 'schemas')
export const BASE_ID = 'https://contracts.wasend.io/'
export const PRODUCERS = ['wasend-api', 'wasend-webhook', 'wasend-fe', 'wasend-gateway', 'wasend-chatapp', 'wasend-telemetry', 'wasend-go']

export const loadSchemas = () =>
  readdirSync(SCHEMAS, { recursive: true })
    .filter((file) => file.endsWith('.json'))
    .sort()
    .map((file) => {
      const path = join(SCHEMAS, file)
      const [domain, base] = relative(SCHEMAS, path).replace(/\.json$/, '').split('/')
      const schema = JSON.parse(readFileSync(path, 'utf8'))

      return { path, domain, base, name: schema.title, schema }
    })

export const createAjv = (options = {}) => {
  const ajv = new Ajv2020({ strict: true, allowUnionTypes: true, discriminator: true, allErrors: false, ...options })
  addFormats(ajv, ['date-time', 'uri'])
  ajv.addKeyword({ keyword: 'x-producer', schemaType: ['string', 'array'] })
  ajv.addKeyword({ keyword: 'x-passthrough', schemaType: 'string' })
  ajv.addKeyword({ keyword: 'x-drift', schemaType: 'string' })

  return ajv
}

export const createLoadedAjv = (options = {}) => {
  const schemas = loadSchemas()
  const ajv = createAjv(options)
  for (const { schema } of schemas) ajv.addSchema(schema)

  return { ajv, schemas }
}
