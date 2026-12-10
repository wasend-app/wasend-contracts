import { mkdirSync, rmSync, writeFileSync } from 'node:fs'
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

for (const domain of domainsOf(contracts)) {
  const members = contracts.filter((contract) => contract.domain === domain)
  const staged = join(STAGING, `${domain}.mjs`)
  writeFileSync(
    staged,
    standaloneCode(ajv, Object.fromEntries(members.map(({ name, schema }) => [`validate${name}`, schema.$id])))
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
      ''
    ].join('\n')
  )
}

rmSync(STAGING, { recursive: true, force: true })

const domains = domainsOf(contracts)

for (const domain of domains) {
  const members = contracts.filter((contract) => contract.domain === domain)
  const root = {
    title: `${domain[0].toUpperCase()}${domain.slice(1)}Contract`,
    anyOf: members.map(({ base }) => ({ $ref: `./${domain}/${base}.json` }))
  }
  const types = await compile(root, root.title, {
    cwd: SCHEMAS,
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
  ...domains.map(
    (domain) =>
      `import { ${contracts
        .filter((contract) => contract.domain === domain)
        .map(({ name }) => `validate${name}`)
        .join(', ')} } from './validators/${domain}.js'`
  ),
  ``,
  `export {`,
  ...contracts.map(({ name }) => `  validate${name},`),
  `}`,
  ``,
  ...contracts.map(({ name }) => `export const parse${name} = parser('${name}', validate${name})`),
  ``
].join('\n')

const declarations = [
  ...domains.map((domain) => `export type * from './types/${domain}.js'`),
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
  ``
].join('\n')

writeFileSync(join(DIST, 'index.js'), index)
writeFileSync(join(DIST, 'index.d.ts'), declarations)
