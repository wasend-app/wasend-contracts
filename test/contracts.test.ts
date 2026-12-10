import { readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import { caseOutcomes, driftRows } from './cases'

const drift = readFileSync(join(import.meta.dirname, '..', 'docs', 'inbox-drift.md'), 'utf8')
const key = ({ source, file, group, name }: { source: string; file: string; group: string; name: string }) =>
  `${source} | ${file} | ${group} | ${name}`

describe('existing cases.json examples', () => {
  const outcomes = caseOutcomes()

  it('cover every fixture', () => {
    expect(outcomes.length).toBeGreaterThan(250)
  })

  it('disagree with the schemas exactly where inbox-drift.md says', () => {
    const deviations = outcomes.filter(({ expect: wanted, actual }) => wanted !== actual).map(key).sort()

    expect(deviations).toEqual(driftRows(drift).map(key).sort())
  })

  it('list each deviation with the outcome the case expected', () => {
    const byKey = new Map(outcomes.map((outcome) => [key(outcome), outcome.expect]))

    for (const row of driftRows(drift)) expect(byKey.get(key(row)), key(row)).toBe(row.expect)
  })
})
