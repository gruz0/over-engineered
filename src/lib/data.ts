// Content for the Over-Engineered? scoring tool: the weights, presets, labels, the
// `man` easter egg and the analysis log. The weights are the joke.

export type Group = 'infra' | 'architecture' | 'data' | 'languages' | 'frontend' | 'buzzwords'

export interface TechItem {
  id: string
  label: string
  points: number
  match: string[]
  note: string
  group: Group
}

export interface DeEscalator {
  id: string
  label: string
  points: number // negative
  match: string[]
}

export interface Contribution {
  label: string
  points: number
  note?: string
}

export interface Verdict {
  score: number
  rawTotal: number
  tier: 1 | 2 | 3 | 4 | 5
  roast: string
  breakdown: Contribution[]
  chipCount: number
  usedFreetext: boolean
}

export interface Preset {
  id: string
  tech: string[]
  de?: string[]
}

// One-click "instant funny result" stacks — kills the blank-slate friction.
export const PRESETS: Preset[] = [
  {
    id: 'todo-app-on-k8s',
    tech: ['kubernetes', 'microservices', 'kafka', 'observability', 'terraform'],
  },
  {
    id: 'seed-stage-unicorn',
    tech: ['microservices', 'multi-cloud', 'graphql', 'kafka', 'ai-bolted', 'vector-db'],
  },
  {
    id: 'hello-world-enterprise',
    tech: ['enterprise-sso', 'microservices', 'hexagonal', 'cqrs', 'event-sourcing'],
  },
  {
    id: 'the-grown-up',
    tech: [],
    de: ['just-postgres', 'one-server', 'git-push', 'has-users'],
  },
]

// ── §8a — Tech → points map (the weights are the joke) ──────────────────────
export const TECH: TechItem[] = [
  // Infra & Ops
  {
    id: 'kubernetes',
    label: 'Kubernetes',
    points: 25,
    match: ['k8s', 'kubernetes', 'kube', 'helm'],
    note: 'For your todo app. The pods are lonely.',
    group: 'infra',
  },
  {
    id: 'service-mesh',
    label: 'Service Mesh',
    points: 22,
    match: ['istio', 'linkerd', 'service mesh', 'envoy'],
    note: "Sidecars for traffic you don't have.",
    group: 'infra',
  },
  {
    id: 'multi-cloud',
    label: 'Multi-cloud',
    points: 30,
    match: ['multi-cloud', 'multicloud', 'aws and gcp', 'hybrid cloud'],
    note: 'Two clouds. Zero users. Bold.',
    group: 'infra',
  },
  {
    id: 'terraform',
    label: 'Terraform / IaC',
    points: 10,
    match: ['terraform', 'pulumi', 'infrastructure as code', 'iac'],
    note: '300 lines of HCL to run one container.',
    group: 'infra',
  },
  {
    id: 'autoscaling',
    label: 'Auto-scaling',
    points: 12,
    match: ['autoscaling', 'auto-scaling', 'hpa', 'scale to zero'],
    note: 'Scaling to meet your one cron job.',
    group: 'infra',
  },
  {
    id: 'kafka',
    label: 'Kafka',
    points: 20,
    match: ['kafka', 'event bus', 'message queue', 'rabbitmq', 'pulsar'],
    note: 'A distributed log for 4 events a day.',
    group: 'infra',
  },
  {
    id: 'self-hosted',
    label: 'Self-hosted everything',
    points: 8,
    match: ['self-host', 'self hosted', 'on-prem', 'bare metal'],
    note: 'You are now also a sysadmin. Congrats?',
    group: 'infra',
  },
  {
    id: 'platform-team',
    label: 'Internal platform',
    points: 15,
    match: ['internal platform', 'platform team', 'paved road'],
    note: 'A platform team. You are the whole company.',
    group: 'infra',
  },
  {
    id: 'observability',
    label: 'Full observability stack',
    points: 10,
    match: ['prometheus', 'grafana', 'opentelemetry', 'datadog', 'jaeger', 'tracing'],
    note: 'Dashboards nobody opens, for traffic nobody sends.',
    group: 'infra',
  },
  {
    id: 'edge',
    label: 'Edge functions everywhere',
    points: 8,
    match: ['edge', 'edge functions', 'edge compute', 'cloudflare workers everywhere'],
    note: 'Sub-50ms latency to disappoint users faster.',
    group: 'infra',
  },

  // Architecture
  {
    id: 'microservices',
    label: 'Microservices',
    points: 20,
    match: ['microservice', 'micro-service', 'microservices'],
    note: 'Nine services. Two of them are health checks.',
    group: 'architecture',
  },
  {
    id: 'event-sourcing',
    label: 'Event sourcing',
    points: 22,
    match: ['event sourcing', 'event-sourced'],
    note: 'You can replay the bug from any point in history.',
    group: 'architecture',
  },
  {
    id: 'cqrs',
    label: 'CQRS',
    points: 15,
    match: ['cqrs', 'command query'],
    note: 'Two models so neither is right.',
    group: 'architecture',
  },
  {
    id: 'hexagonal',
    label: 'Hexagonal / Clean / DDD',
    points: 12,
    match: ['hexagonal', 'clean architecture', 'onion architecture', 'ports and adapters', 'ddd'],
    note: 'Six layers of abstraction over a SELECT.',
    group: 'architecture',
  },
  {
    id: 'saga',
    label: 'Saga / distributed txns',
    points: 18,
    match: ['saga', 'distributed transaction', 'two-phase commit', '2pc'],
    note: 'Distributed consistency for a form submit.',
    group: 'architecture',
  },
  {
    id: 'graphql',
    label: 'GraphQL (for small CRUD)',
    points: 12,
    match: ['graphql', 'apollo', 'relay'],
    note: 'A query language to avoid writing three endpoints.',
    group: 'architecture',
  },
  {
    id: 'grpc',
    label: 'gRPC between 2 services',
    points: 10,
    match: ['grpc', 'protobuf'],
    note: 'Protobufs to talk to yourself.',
    group: 'architecture',
  },
  {
    id: 'bazel',
    label: 'Monorepo + Bazel',
    points: 12,
    match: ['bazel', 'monorepo with bazel', 'nx', 'turborepo at scale'],
    note: 'A build system PhD for 4 packages.',
    group: 'architecture',
  },
  {
    id: 'feature-flags',
    label: 'Feature-flag platform',
    points: 8,
    match: ['launchdarkly', 'feature flags platform', 'unleash'],
    note: "Flags for features you'll never A/B.",
    group: 'architecture',
  },
  {
    id: 'plugin',
    label: 'Plugin architecture',
    points: 10,
    match: ['plugin system', 'plugin architecture', 'extensibility framework'],
    note: 'Extensible! For the zero third parties writing plugins.',
    group: 'architecture',
  },

  // Data
  {
    id: 'sharding',
    label: 'Sharded database',
    points: 20,
    match: ['sharding', 'sharded', 'citus', 'vitess'],
    note: 'Sharding 12 rows across 3 nodes.',
    group: 'data',
  },
  {
    id: 'polyglot-persistence',
    label: 'Polyglot persistence',
    points: 15,
    match: ['polyglot persistence', 'postgres and mongo and redis and', 'multiple databases'],
    note: 'One DB per feeling.',
    group: 'data',
  },
  {
    id: 'data-lake',
    label: 'Data lake / warehouse',
    points: 18,
    match: ['data lake', 'snowflake', 'databricks', 'bigquery', 'lakehouse'],
    note: 'A lake for a puddle of data.',
    group: 'data',
  },
  {
    id: 'vector-db',
    label: 'Vector DB (no real RAG)',
    points: 12,
    match: ['vector db', 'pinecone', 'weaviate', 'qdrant', 'milvus'],
    note: 'Embeddings in search of a problem.',
    group: 'data',
  },
  {
    id: 'custom-orm',
    label: 'Custom ORM / query layer',
    points: 10,
    match: ['custom orm', 'query builder', 'hand-rolled orm'],
    note: 'You rewrote Prisma. Worse.',
    group: 'data',
  },
  {
    id: 'caching',
    label: 'Caching layers (3+)',
    points: 10,
    match: ['multi-layer cache', 'cdn and redis and in-memory', 'cache invalidation'],
    note: 'Three caches, all stale.',
    group: 'data',
  },
  {
    id: 'streaming',
    label: 'Streaming pipeline',
    points: 18,
    match: ['flink', 'spark streaming', 'beam', 'stream processing'],
    note: 'Real-time analytics for non-real-time vibes.',
    group: 'data',
  },

  // Languages / Rewrites
  {
    id: 'rust-rewrite',
    label: 'Rust rewrite (premature)',
    points: 15,
    match: ['rust rewrite', 'rewrite in rust', 'rewriting in rust'],
    note: 'Fearless concurrency. Zero concurrency.',
    group: 'languages',
  },
  {
    id: 'polyglot-langs',
    label: 'Services in 4+ languages',
    points: 15,
    match: ['polyglot', 'multiple languages', 'go and rust and python and node'],
    note: 'A language per service, a headache per deploy.',
    group: 'languages',
  },
  {
    id: 'hand-rolled-framework',
    label: 'Hand-rolled framework',
    points: 18,
    match: ['own framework', 'custom framework', 'built our own framework'],
    note: 'You invented Rails. In 2026.',
    group: 'languages',
  },
  {
    id: 'wasm',
    label: 'WASM where JS was fine',
    points: 10,
    match: ['wasm', 'webassembly'],
    note: 'WASM to render a settings page.',
    group: 'languages',
  },
  {
    id: 'macros',
    label: 'Compile-time everything',
    points: 8,
    match: ['macro-heavy', 'metaprogramming', 'compile-time codegen'],
    note: 'Code that writes code that nobody reads.',
    group: 'languages',
  },

  // Frontend
  {
    id: 'micro-frontends',
    label: 'Micro-frontends',
    points: 20,
    match: ['micro-frontend', 'micro frontends', 'module federation'],
    note: "Five teams' worth of frontend. You're one person.",
    group: 'frontend',
  },
  {
    id: 'design-system',
    label: 'Design system from scratch',
    points: 12,
    match: ['design system from scratch', 'own component library', 'built our own ui kit'],
    note: 'Reinventing buttons, artisanally.',
    group: 'frontend',
  },
  {
    id: 'rendering-matrix',
    label: 'SSR + ISR + edge + streaming',
    points: 10,
    match: ['ssr and isr and', 'full rendering matrix', 'streaming ssr'],
    note: 'Every rendering mode, just in case.',
    group: 'frontend',
  },
  {
    id: 'state-stack',
    label: 'State libraries (3+)',
    points: 8,
    match: ['redux and zustand and jotai', 'multiple state libraries'],
    note: 'Four ways to store a boolean.',
    group: 'frontend',
  },
  {
    id: 'all-platforms',
    label: 'Native + web + desktop day one',
    points: 12,
    match: ['react native and electron and web', 'all platforms day one'],
    note: 'Everywhere at once, nowhere well.',
    group: 'frontend',
  },

  // Buzzwords / Process
  {
    id: 'ai-bolted',
    label: '"We use AI" (bolted on)',
    points: 10,
    match: ['we use ai', 'ai-powered', 'llm everywhere', 'ai-first'],
    note: 'AI sprinkled on a CRUD app like seasoning.',
    group: 'buzzwords',
  },
  {
    id: 'blockchain',
    label: 'Blockchain (no reason)',
    points: 25,
    match: ['blockchain', 'web3', 'on-chain', 'smart contract'],
    note: 'Immutable ledger for your grocery list.',
    group: 'buzzwords',
  },
  {
    id: 'realtime-collab',
    label: 'Real-time collaboration',
    points: 12,
    match: ['crdt', 'real-time collab', 'operational transform', 'yjs'],
    note: 'Multiplayer for your single user.',
    group: 'buzzwords',
  },
  {
    id: 'enterprise-sso',
    label: 'Enterprise SSO / RBAC',
    points: 10,
    match: ['saml', 'enterprise sso', 'rbac', 'fine-grained permissions'],
    note: 'Role-based access for you and your cat.',
    group: 'buzzwords',
  },
  {
    id: 'i18n',
    label: 'i18n, day one',
    points: 6,
    match: ['i18n', 'internationalization', '40 languages'],
    note: '40 locales, 0 users, all of them in one city.',
    group: 'buzzwords',
  },
  {
    id: 'landing-microservice',
    label: 'Microservice for the landing page',
    points: 12,
    match: ['landing page service', 'marketing microservice'],
    note: 'A service to serve one static page.',
    group: 'buzzwords',
  },
]

// ── §8b — De-escalators (signs of sanity) ───────────────────────────────────
export const DE_ESCALATORS: DeEscalator[] = [
  {
    id: 'just-postgres',
    label: "It's just Postgres + a cron",
    points: -20,
    match: ['just postgres', 'postgres and a cron', 'monolith', 'boring stack', "it's a monolith"],
  },
  {
    id: 'one-server',
    label: 'One server / one VPS',
    points: -15,
    match: ['one server', 'single vps', '$5 droplet', 'single box', 'one box'],
  },
  {
    id: 'sqlite',
    label: 'SQLite',
    points: -12,
    match: ['sqlite', 'litestream'],
  },
  {
    id: 'rails-monolith',
    label: 'Rails / Django / Laravel monolith',
    points: -15,
    match: ['rails monolith', 'django', 'laravel', 'majestic monolith'],
  },
  {
    id: 'server-html',
    label: 'Server-rendered HTML, no SPA',
    points: -10,
    match: ['no spa', 'server-rendered', 'htmx', 'plain html'],
  },
  {
    id: 'git-push',
    label: 'I deploy with git push',
    points: -10,
    match: ['git push to deploy', 'heroku', 'render', 'fly.io', 'railway', 'single command deploy'],
  },
  {
    id: 'has-users',
    label: 'I have actual users / revenue',
    points: -18,
    match: ['paying customers', 'real users', 'profitable', 'revenue'],
  },
]

export const EMPTY_ROAST =
  "I can't find anything alarming in here. Suspicious. Either you're sane or you're hiding the Kafka."

export const GROUP_LABELS: { key: Group; label: string }[] = [
  { key: 'infra', label: 'infra & ops' },
  { key: 'architecture', label: 'architecture' },
  { key: 'data', label: 'data' },
  { key: 'languages', label: 'languages & rewrites' },
  { key: 'frontend', label: 'frontend' },
  { key: 'buzzwords', label: 'buzzwords & process' },
]

// ── `man over-engineered` easter egg ────────────────────────────────────────
// Left, centre and right columns, so a narrow screen can wrap them.
export const MAN_HEADER = ['OVER-ENGINEERED(1)', 'General Commands Manual', 'OVER-ENGINEERED(1)']
export const MAN_FOOTER = ['Alex Kadyrov', '2026', 'OVER-ENGINEERED(1)']

export const MAN_SECTIONS: { heading: string; body: string[] }[] = [
  {
    heading: 'NAME',
    body: ['over-engineered? — determine whether your stack is a product or a monument to your résumé'],
  },
  {
    heading: 'SYNOPSIS',
    body: [
      'over-engineered [--stack] [CHIP...] [--describe "PROSE"]',
      'over-engineered --reroll   (no-op; the score is deterministic on purpose)',
    ],
  },
  {
    heading: 'DESCRIPTION',
    body: [
      'Scores a software stack from 0 to 100 on how over-built it is for its actual scale, assigns one of five verdict tiers, and issues exactly one roast. The weights are the joke. The roast is free. Nothing leaves your browser.',
    ],
  },
  {
    heading: 'OPTIONS',
    body: [
      '-k, --kubernetes    +25. For your todo app. The pods are lonely.',
      '    --blockchain    +25. Immutable ledger for your grocery list.',
      '    --just-postgres -20. The single most effective flag. Rarely used.',
      '    --we-use-ai     +10. Seasoning, not a meal.',
    ],
  },
  {
    heading: 'EXIT STATUS',
    body: ['0        reasonable adult', '1-84     billable', '85-100   NASA called'],
  },
  {
    heading: 'BUGS',
    body: [
      'The algorithm has never met your constraints and refuses to apologize. It has strong opinions about your microservices.',
    ],
  },
  {
    heading: 'AUTHOR',
    body: ['Written by an engineer who has over-engineered things and lived to right-size them.'],
  },
  {
    heading: 'SEE ALSO',
    body: ['postgres(1), a-walk-outside(1), talking-to-a-user(7), technical-due-diligence(7)'],
  },
]

// Faux analysis log — the analysis theater. More stages = more of a streaming
// "real terminal" feel as the lines scroll by.
export const STAGES = [
  'booting judgment engine',
  'counting your services',
  'pinging the monolith you abandoned',
  'checking if you are Google',
  'measuring blast radius of one typo',
  'diffing ambition against actual traffic',
  'consulting the graybeards',
  'estimating 3am pages per quarter',
  'looking for a single real user',
  'asking why there is a service mesh',
  'tallying résumé points',
  'rendering the verdict',
]
export const THINK_MS = 3200
export const MAX_CHARS = 600
