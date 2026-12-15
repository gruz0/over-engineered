import { describe, expect, it } from 'vitest'
import { DE_ESCALATORS, EMPTY_ROAST, PRESETS, TECH } from './data'
import { buildReport, gauge, scoreStack } from './engine'
import { TIERS } from './theme'

const none = new Set<string>()

function stack(...ids: string[]) {
  return new Set(ids)
}

describe('scoring weights', () => {
  it('keeps unique ids and sane signs', () => {
    const ids = [...TECH, ...DE_ESCALATORS].map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(TECH.every((item) => item.points > 0)).toBe(true)
    expect(DE_ESCALATORS.every((item) => item.points < 0)).toBe(true)
  })

  it('has a verdict tier for each of the five bands', () => {
    expect(TIERS.map((tier) => tier.tier)).toEqual([1, 2, 3, 4, 5])
  })
})

describe('scoreStack', () => {
  it('returns the suspicious empty verdict when nothing is picked', () => {
    const verdict = scoreStack(none, none, '')
    expect(verdict.score).toBe(0)
    expect(verdict.tier).toBe(1)
    expect(verdict.roast).toBe(EMPTY_ROAST)
    expect(verdict.breakdown).toEqual([])
  })

  it('adds the points of the chips that are selected', () => {
    const verdict = scoreStack(stack('kubernetes', 'kafka'), none, '')
    expect(verdict.rawTotal).toBe(45)
    expect(verdict.score).toBe(45)
    expect(verdict.tier).toBe(3)
    expect(verdict.chipCount).toBe(2)
    expect(verdict.usedFreetext).toBe(false)
  })

  it('subtracts signs of restraint and floors the score at zero', () => {
    const verdict = scoreStack(stack('terraform'), stack('just-postgres', 'one-server'), '')
    expect(verdict.rawTotal).toBeLessThan(0)
    expect(verdict.score).toBe(0)
  })

  it('clamps the score at 100 and keeps the raw total', () => {
    const verdict = scoreStack(new Set(TECH.map((item) => item.id)), none, '')
    expect(verdict.score).toBe(100)
    expect(verdict.rawTotal).toBeGreaterThan(100)
    expect(verdict.tier).toBe(5)
  })

  it('picks up free text on word boundaries only', () => {
    expect(scoreStack(none, none, 'we run k8s and kafka').score).toBe(45)
    expect(scoreStack(none, none, 'a maniac with a hammer').breakdown).toEqual([])
  })

  it('does not count a chip twice when free text mentions it too', () => {
    const verdict = scoreStack(stack('kubernetes'), none, 'kubernetes everywhere')
    expect(verdict.score).toBe(25)
    expect(verdict.usedFreetext).toBe(false)
  })

  it('draws the roast from the tier and fills in the heaviest contributor', () => {
    const verdict = scoreStack(stack('kubernetes', 'microservices', 'kafka', 'observability', 'terraform'), none, '')
    const roasts = TIERS[verdict.tier - 1].roasts.map((roast) => roast.replace(/\{top\}/g, 'Kubernetes'))
    expect(roasts).toContain(verdict.roast)
    expect(verdict.roast).not.toContain('{top}')
  })

  it.each(PRESETS)('judges the $id preset without throwing', (preset) => {
    const verdict = scoreStack(new Set(preset.tech), new Set(preset.de ?? []), '')
    expect(verdict.score).toBeGreaterThanOrEqual(0)
    expect(verdict.score).toBeLessThanOrEqual(100)
  })
})

describe('report', () => {
  it('draws the gauge at a fixed width', () => {
    expect(gauge(0)).toBe('░'.repeat(24))
    expect(gauge(100)).toBe('█'.repeat(24))
    expect(gauge(50)).toHaveLength(24)
  })

  it('builds a plain-text report with the score, the receipt and the link', () => {
    const verdict = scoreStack(stack('kubernetes'), none, '')
    const report = buildReport(verdict, TIERS[verdict.tier - 1], 'https://example.test/')
    expect(report).toContain('SCORE: 25/100')
    expect(report).toContain('Kubernetes')
    expect(report).toContain('what you actually need:')
    expect(report.endsWith('https://example.test/')).toBe(true)
  })
})
