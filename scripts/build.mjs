import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import standaloneCode from 'ajv/dist/standalone/index.js'
import { build } from 'esbuild'
import { compile } from 'json-schema-to-typescript'

import { createLoadedAjv, ROOT, SCHEMAS } from './schemas.mjs'

const DIST = join(ROOT, 'dist')
const VALIDATORS = join(DIST, 'validators')
const TYPES = join(DIST, 'types')
const STAGING = join(DIST, '.standalone')

rmSync(DIST, { recursive: true, force: true })
for (const dir of [VALIDATORS, TYPES, STAGING]) mkdirSync(dir, { recursive: true })

const { ajv, schemas } = createLoadedAjv({ code: { source: true, esm: true, lines: false }, inlineRefs: false })
const contracts = schemas.filter(({ domain }) => domain !== 'common')

const domainsOf = (list) => [...new Set(list.map(({ domain }) => domain))]

const pages = contracts
  .filter(({ schema }) => schema.properties?.items?.type === 'array')
  .map(({ name, domain, schema }) => {
    const itemBase = schema.properties.items.items.$ref.replace(/\.json$/, '')
    const item = contracts.find((contract) => contract.domain === domain && contract.base === itemBase)

    return {
      name,
      domain,
      item: item.name,
      shell: { ...schema, $id: schema.$id.replace(/\.json$/, '.shell.json'), properties: { ...schema.properties, items: { type: 'array' } } }
    }
  })
for (const { shell } of pages) ajv.addSchema(shell)

for (const domain of domainsOf(contracts)) {
  const members = contracts.filter((contract) => contract.domain === domain)
  const domainPages = pages.filter((page) => page.domain === domain)
  const staged = join(STAGING, `${domain}.mjs`)
  writeFileSync(
    staged,
    standaloneCode(
      ajv,
      Object.fromEntries([
        ...members.map(({ name, schema }) => [`validate${name}`, schema.$id]),
        ...domainPages.map(({ name, shell }) => [`validate${name}Shell`, shell.$id])
      ])
    )
  )

  await build({
    entryPoints: [staged],
    outfile: join(VALIDATORS, `${domain}.js`),
    bundle: true,
    format: 'esm',
    platform: 'neutral',
    target: 'es2020',
    minify: true,
    legalComments: 'none',
    logLevel: 'error'
  })

  writeFileSync(
    join(VALIDATORS, `${domain}.d.ts`),
    [
      `import type { ${members.map(({ name }) => name).join(', ')} } from '../types/${domain}.js'`,
      `import type { ValidateFunction } from '../index.js'`,
      ...members.map(({ name }) => `export declare const validate${name}: ValidateFunction<${name}>`),
      ...domainPages.map(
        ({ name }) =>
          `export declare const validate${name}Shell: ValidateFunction<Omit<${name}, 'items'> & { items: unknown[] }>`
      ),
      ''
    ].join('\n')
  )
}

rmSync(STAGING, { recursive: true, force: true })

const domains = domainsOf(contracts)

const TYPE_SOURCES = join(DIST, '.type-sources')

const withVariantPropertiesInAllOf = (node) => {
  if (Array.isArray(node)) return node.map(withVariantPropertiesInAllOf)
  if (node === null || typeof node !== 'object') return node

  const copy = Object.fromEntries(Object.entries(node).map(([key, child]) => [key, withVariantPropertiesInAllOf(child)]))
  if (!copy.oneOf) return copy

  return {
    ...copy,
    oneOf: copy.oneOf.map(({ allOf, properties, required, type, title, ...rest }) =>
      allOf && properties ? { ...rest, title, allOf: [...allOf, { type, required, properties }] } : { allOf, properties, required, type, title, ...rest }
    )
  }
}

for (const { domain, base, schema } of schemas) {
  mkdirSync(join(TYPE_SOURCES, domain), { recursive: true })
  writeFileSync(join(TYPE_SOURCES, domain, `${base}.json`), JSON.stringify(withVariantPropertiesInAllOf(schema)))
}

for (const domain of domains) {
  const members = contracts.filter((contract) => contract.domain === domain)
  const root = {
    title: `${domain[0].toUpperCase()}${domain.slice(1)}Contract`,
    anyOf: members.map(({ base }) => ({ $ref: `./${domain}/${base}.json` }))
  }
  const types = await compile(root, root.title, {
    cwd: TYPE_SOURCES,
    bannerComment: '',
    additionalProperties: false,
    declareExternallyReferenced: true,
    enableConstEnums: false,
    strictIndexSignatures: true,
    format: true,
    style: { semi: false, singleQuote: true, printWidth: 120 }
  })
  writeFileSync(join(TYPES, `${domain}.d.ts`), types)
}

rmSync(TYPE_SOURCES, { recursive: true, force: true })

const index = [
  `export class ContractError extends Error {`,
  `  constructor(contract, errors) {`,
  `    const first = errors[0]`,
  `    const path = first?.instancePath || '/'`,
  `    super(\`\${contract} at \${path}: \${first?.message ?? 'is invalid'}\`)`,
  `    this.name = 'ContractError'`,
  `    this.contract = contract`,
  `    this.path = path`,
  `    this.errors = errors`,
  `  }`,
  `}`,
  ``,
  `const parser = (contract, validate) => (value) => {`,
  `  if (validate(value)) return value`,
  `  throw new ContractError(contract, validate.errors ?? [])`,
  `}`,
  ``,
  `const pageParser = (contract, validateShell, itemContract, validateItem) => (value) => {`,
  `  if (!validateShell(value)) throw new ContractError(contract, validateShell.errors ?? [])`,
  `  const items = []`,
  `  const invalid = []`,
  `  value.items.forEach((item, index) => {`,
  `    if (validateItem(item)) items.push(item)`,
  `    else invalid.push({ index, error: new ContractError(itemContract, [...(validateItem.errors ?? [])]) })`,
  `  })`,
  `  return { ...value, items, invalid }`,
  `}`,
  ``,
  ...domains.map(
    (domain) =>
      `import { ${[
        ...contracts.filter((contract) => contract.domain === domain).map(({ name }) => `validate${name}`),
        ...pages.filter((page) => page.domain === domain).map(({ name }) => `validate${name}Shell`)
      ].join(', ')} } from './validators/${domain}.js'`
  ),
  ``,
  `export {`,
  ...contracts.map(({ name }) => `  validate${name},`),
  `}`,
  ``,
  ...contracts.map(({ name }) => `export const parse${name} = parser('${name}', validate${name})`),
  ...pages.map(
    ({ name, item }) =>
      `export const parse${name}Items = pageParser('${name}', validate${name}Shell, '${item}', validate${item})`
  ),
  ``
].join('\n')

const titlesIn = (node) =>
  node && typeof node === 'object'
    ? [...(typeof node.title === 'string' ? [node.title] : []), ...Object.values(node).flatMap(titlesIn)]
    : []
const commonTypes = new Set(schemas.filter(({ domain }) => domain === 'common').flatMap(({ schema }) => titlesIn(schema)))
const isCommon = (name) => commonTypes.has(name.replace(/\d+$/, ''))
const titleDomains = new Map()
for (const { domain, schema } of schemas)
  for (const title of titlesIn(schema)) titleDomains.set(title, new Set([...(titleDomains.get(title) ?? []), domain]))
const isShared = (name) => isCommon(name) || titleDomains.get(name)?.size === 1
const exported = new Set()

const declarations = [
  ...domains.map((domain) => {
    const names = [...readFileSync(join(TYPES, `${domain}.d.ts`), 'utf8').matchAll(/^export (?:interface|type) (\w+)/gm)].map(
      ([, name]) => name
    )
    const clashes = names.filter((name) => exported.has(name) && !isShared(name))
    if (clashes.length > 0) throw new Error(`${domain} redeclares types of another domain: ${clashes.join(', ')}`)
    const fresh = names.filter((name) => !exported.has(name))
    for (const name of fresh) exported.add(name)

    return `export type { ${fresh.join(', ')} } from './types/${domain}.js'`
  }),
  ...domains.map(
    (domain) =>
      `import type { ${contracts
        .filter((contract) => contract.domain === domain)
        .map(({ name }) => name)
        .join(', ')} } from './types/${domain}.js'`
  ),
  ``,
  `export interface ContractIssue {`,
  `  instancePath: string`,
  `  schemaPath: string`,
  `  keyword: string`,
  `  params: Record<string, unknown>`,
  `  message?: string`,
  `}`,
  ``,
  `export interface ValidateFunction<T> {`,
  `  (value: unknown): value is T`,
  `  errors?: ContractIssue[] | null`,
  `}`,
  ``,
  `export declare class ContractError extends Error {`,
  `  readonly contract: string`,
  `  readonly path: string`,
  `  readonly errors: readonly ContractIssue[]`,
  `  constructor(contract: string, errors: readonly ContractIssue[])`,
  `}`,
  ``,
  ...contracts.map(({ name }) => `export declare const validate${name}: ValidateFunction<${name}>`),
  ``,
  ...contracts.map(({ name }) => `export declare function parse${name}(value: unknown): ${name}`),
  ``,
  `export interface InvalidPageItem {`,
  `  index: number`,
  `  error: ContractError`,
  `}`,
  ``,
  ...pages.map(
    ({ name, item }) =>
      `export declare function parse${name}Items(value: unknown): Omit<${name}, 'items'> & { items: ${item}[]; invalid: InvalidPageItem[] }`
  ),
  ``
].join('\n')

writeFileSync(join(DIST, 'index.js'), index)
writeFileSync(join(DIST, 'index.d.ts'), declarations)
