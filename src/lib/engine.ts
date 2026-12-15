import { type Contribution, DE_ESCALATORS, EMPTY_ROAST, type Group, TECH, type TechItem, type Verdict } from './data'
import { TIERS, type Tier } from './theme'

// ── §9a — Rule scoring engine (pure, deterministic, client-side) ────────────
function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function band(score: number): 1 | 2 | 3 | 4 | 5 {
  if (score <= 15) return 1
  if (score <= 35) return 2
  if (score <= 60) return 3
  if (score <= 84) return 4
  return 5
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Word-ish boundary match so "iac" never fires inside "maniac". Synonyms never
// change, so compile each item's regexes once at module load (this runs on
// every keystroke via the live-count memo) rather than per call.
function compileMatchers(match: string[]): RegExp[] {
  return match.map((syn) => new RegExp(`(^|[^a-z0-9])${escapeRegExp(syn.toLowerCase())}([^a-z0-9]|$)`, 'i'))
}

export function anyMatch(lower: string, matchers: RegExp[]): boolean {
  return matchers.some((re) => re.test(lower))
}

// Precompiled, module-scope derivations — none of this depends on runtime state.
export const TECH_RE = TECH.map((item) => ({
  item,
  matchers: compileMatchers(item.match),
}))
export const DE_RE = DE_ESCALATORS.map((item) => ({
  item,
  matchers: compileMatchers(item.match),
}))
export const TECH_BY_GROUP = TECH.reduce(
  (acc, t) => {
    const items = acc[t.group] ?? []
    items.push(t)
    acc[t.group] = items
    return acc
  },
  {} as Record<Group, TechItem[]>,
)

export function scoreStack(selectedTech: Set<string>, selectedDe: Set<string>, text: string): Verdict {
  const lower = text.toLowerCase()
  const hasText = lower.trim().length > 0

  const breakdown: Contribution[] = []
  const positives: Contribution[] = []
  let total = 0
  let usedFreetext = false

  for (const { item, matchers } of TECH_RE) {
    const viaChip = selectedTech.has(item.id)
    const viaText = !viaChip && hasText && anyMatch(lower, matchers)
    if (viaChip || viaText) {
      total += item.points
      const c = { label: item.label, points: item.points, note: item.note }
      breakdown.push(c)
      positives.push(c)
      if (viaText) usedFreetext = true
    }
  }

  for (const { item, matchers } of DE_RE) {
    const viaChip = selectedDe.has(item.id)
    const viaText = !viaChip && hasText && anyMatch(lower, matchers)
    if (viaChip || viaText) {
      total += item.points
      breakdown.push({ label: item.label, points: item.points })
      if (viaText) usedFreetext = true
    }
  }

  const score = Math.max(0, Math.min(100, total))

  // No over-engineering signal at all → lowest tier with the "suspicious" line.
  if (positives.length === 0) {
    return {
      score,
      rawTotal: total,
      tier: 1,
      roast: EMPTY_ROAST,
      breakdown,
      chipCount: selectedTech.size,
      usedFreetext,
    }
  }

  const tier = band(score)
  // Heaviest positive contributor → {top} interpolation flavor.
  const top = positives.reduce((a, b) => (b.points > a.points ? b : a)).label

  return {
    score,
    rawTotal: total,
    tier,
    roast: pick(TIERS[tier - 1].roasts).replace(/\{top\}/g, top),
    breakdown,
    chipCount: selectedTech.size,
    usedFreetext,
  }
}

export function intentUrl(base: 'x' | 'threads', text: string): string {
  const encoded = encodeURIComponent(text.trim())
  return base === 'x'
    ? `https://x.com/intent/post?text=${encoded}`
    : `https://www.threads.net/intent/post?text=${encoded}`
}

const BAR_CELLS = 24

// ASCII progress/score gauge — shared by the thinking bar and the verdict gauge.
export function gauge(pct: number): string {
  const filled = Math.round((pct / 100) * BAR_CELLS)
  return '█'.repeat(filled) + '░'.repeat(BAR_CELLS - filled)
}

// Signed points label for the receipt: +25 / -10.
export function signed(points: number): string {
  return points > 0 ? `+${points}` : `${points}`
}

// Dotted-leader line for the copy-as-ASCII report: "label ......... value".
function leader(label: string, value: string, width = 32): string {
  const dots = Math.max(3, width - label.length - value.length)
  return `${label} ${'.'.repeat(dots)} ${value}`
}

// Plain-text verdict report — devs paste this into Slack/Discord and it renders
// as a monospace code block. The most native share format we have.
export function buildReport(verdict: Verdict, meta: Tier, url: string): string {
  const lines: string[] = [
    '$ over-engineered --stack',
    `SCORE: ${verdict.score}/100  [${meta.status}] ${meta.headline}`,
    `[${gauge(verdict.score)}]`,
    '',
    `# ${verdict.roast}`,
  ]
  if (verdict.breakdown.length > 0) {
    lines.push('', 'stack:')
    for (const c of verdict.breakdown) {
      lines.push(`  ${leader(c.label, signed(c.points))}`)
    }
    lines.push(`  ${'─'.repeat(32)}`)
    const clamp = verdict.rawTotal !== verdict.score ? `  (clamped from ${verdict.rawTotal})` : ''
    lines.push(`  ${leader('TOTAL', `${verdict.score}/100`)}${clamp}`)
  }
  lines.push('', 'what you actually need:')
  for (const n of meta.needs) lines.push(`  - ${n}`)
  lines.push('', url)
  return lines.join('\n')
}
