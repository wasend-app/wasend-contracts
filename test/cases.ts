import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import {
  validateConversation,
  validateInboxEvent,
  validateMessage,
  validateSocketFrame,
  validateWindowPatch
} from '../dist/index.js'

type Json = Record<string, unknown>
type Validate = (value: unknown) => boolean

interface WireCase {
  name: string
  expect: 'valid' | 'invalid'
  wire?: Json
  drop?: string[]
  event?: Json
  socket_event?: Json
  patch?: Json
}

export interface CaseOutcome {
  source: string
  file: string
  group: string
  name: string
  expect: 'valid' | 'invalid'
  actual: 'valid' | 'invalid'
}

const FIXTURES = join(import.meta.dirname, 'fixtures')

const merged = (defaults: Json, item: WireCase): Json => {
  const wire: Json = { ...defaults, ...item.wire }
  for (const key of item.drop ?? []) delete wire[key]

  return wire
}

const outcome = (validate: Validate, value: unknown): 'valid' | 'invalid' => (validate(value) ? 'valid' : 'invalid')

const GROUPS: Record<string, { group: string; validate: Validate; value: (item: WireCase, file: Json) => unknown }[]> = {
  messages: [
    { group: 'cases', validate: validateMessage, value: (item, file) => merged((file.defaults as Json).wire as Json, item) }
  ],
  conversations: [
    {
      group: 'cases',
      validate: validateConversation,
      value: (item, file) => merged((file.defaults as Json).wire as Json, item)
    },
    { group: 'events', validate: validateInboxEvent, value: (item) => item.event },
    { group: 'socket_events', validate: validateSocketFrame, value: (item) => item.socket_event },
    { group: 'window_patches', validate: validateWindowPatch, value: (item) => item.patch }
  ]
}

export const caseOutcomes = (): CaseOutcome[] =>
  readdirSync(FIXTURES).flatMap((source) =>
    readdirSync(join(FIXTURES, source)).flatMap((fileName) => {
      const file = fileName.replace('.cases.json', '')
      const json = JSON.parse(readFileSync(join(FIXTURES, source, fileName), 'utf8')) as Json

      return (GROUPS[file] ?? []).flatMap(({ group, validate, value }) =>
        (json[group] as WireCase[]).map((item) => ({
          source,
          file,
          group,
          name: item.name,
          expect: item.expect,
          actual: outcome(validate, value(item, json))
        }))
      )
    })
  )

export const driftRows = (markdown: string): Omit<CaseOutcome, 'actual'>[] => {
  const section = markdown.split('## Case deviations')[1]?.split('\n## ')[0] ?? ''

  return section
    .split('\n')
    .filter((line) => line.startsWith('| ') && !line.startsWith('| source') && !line.startsWith('| ---'))
    .map((line) => line.split('|').map((cell) => cell.trim()))
    .map(([, source, file, group, name, expect]) => ({
      source,
      file,
      group,
      name,
      expect: expect as 'valid' | 'invalid'
    }))
}
