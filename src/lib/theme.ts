// Shared terminal palette + verdict tiers for Over-Engineered?. Plain data module:
// edit a tier headline or color here and the whole UI updates.

// ── Terminal / hacker palette ──────────────────────────────────────────────
// Phosphor green on near-black, log-level colors (OK/WARN/CRIT) doubling as tier colors.
export const MONO =
  'ui-monospace, SFMono-Regular, Menlo, Monaco, "Cascadia Code", "Roboto Mono", Consolas, "Liberation Mono", monospace'
export const BG = '#070a07'
export const PANEL = '#0c110c'
export const GREEN = '#4af626' // primary phosphor
export const DIM = '#5f8f50' // dimmed green — comments / secondary text
export const LABEL = '#9bbf8c' // unchecked tool names
export const FAINT = '#33502c' // borders / inactive
export const AMBER = '#ffb000' // WARN
const RED = '#ff4136' // CRIT

// ── §8c — Score bands → verdict tiers (single source of truth) ──────────────
export interface Tier {
  tier: 1 | 2 | 3 | 4 | 5
  headline: string
  status: string
  color: string
  roasts: string[]
  needs: string[]
}

export const TIERS: Tier[] = [
  {
    tier: 1,
    headline: 'REASONABLE ADULT',
    status: 'OK',
    color: GREEN,
    roasts: [
      "Boring. Effective. The algorithm is mildly disappointed it can't roast you.",
      'You picked the tools the problem needed. Who hurt you into being this sensible?',
      "This will ship, run, and not page you at 3am. Gross. Where's the drama?",
    ],
    needs: ["Nothing. Carry on. Maybe delete one Redis you're not using."],
  },
  {
    tier: 2,
    headline: 'MILD RÉSUMÉ-DRIVEN DEVELOPMENT',
    status: 'OK',
    color: GREEN,
    roasts: [
      "A little spice. {top} is doing some résumé work, but you'll survive.",
      "Mostly sane, with one tool that's clearly there for the changelog.",
      "You're 90% pragmatic and 10% 'it'll look good in the architecture diagram.'",
    ],
    needs: [
      'A monolith you can read in one sitting',
      "One database (Postgres is fine, it's always fine)",
      'The one fancy tool you actually like — keep it, drop the rest',
    ],
  },
  {
    tier: 3,
    headline: 'RÉSUMÉ-DRIVEN DEVELOPMENT',
    status: 'WARN',
    color: AMBER,
    roasts: [
      'Be honest: half of this is for the blog post, not the users.',
      "{top} for THIS? The interview answer writes itself; the product doesn't.",
      'You have built a beautiful machine for problems you do not yet have.',
    ],
    needs: [
      'A single deployable app',
      'Postgres + a background job',
      'A Procfile and a managed host (git push to deploy)',
      'Delete the second language',
    ],
  },
  {
    tier: 4,
    headline: 'YOU ARE COSPLAYING AS GOOGLE',
    status: 'WARN',
    color: AMBER,
    roasts: [
      'Two users and a service mesh. The mesh is for the loneliness.',
      '{top}. For this. Somewhere a senior staff engineer feels a disturbance.',
      'You have out-architected your traffic by four orders of magnitude. Respect. Concern.',
    ],
    needs: [
      'One server. One database. One repo.',
      'A cron instead of Kafka',
      'A SELECT instead of a saga',
      'Users, ideally, before sharding',
    ],
  },
  {
    tier: 5,
    headline: "NASA CALLED. THEY'RE CONCERNED.",
    status: 'CRIT',
    color: RED,
    roasts: [
      "This isn't a stack, it's a cry for help with great observability.",
      'You could run a small nation-state on this. You have… checks notes… a waitlist.',
      'Mission Control wants their architecture back. {top} was the final straw.',
    ],
    needs: [
      'A walk outside',
      'Postgres and a $5 droplet',
      "One programming language, chosen at random — it'll be fine",
      'To talk to a user before talking to a service mesh',
      "Someone who'll build the boring version that ships",
    ],
  },
]
