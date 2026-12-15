> Historical spec, written when this app lived inside alexkadyrov.com (Next.js, `/experiments/over-engineered`). The app now lives in this repo as a Vite app, so file paths, registration steps, the OG image route and the analytics event names below are out of date; the product description and the scoring rules still hold. The code is split into `src/lib/data.ts` (weights and content), `src/lib/engine.ts` (scoring), `src/lib/theme.ts` (palette and verdict tiers) and `src/components/over-engineered.tsx` (the UI).

# Over-Engineered? — Product Requirements Document

> Build-ready PRD. Feed this whole file to Claude Code to implement the app end-to-end. It assumes the repo conventions of `alexkadyrov.com` (Next.js 16 App Router, Tailwind v4, TypeScript, lucide-react) and the "Acid Lime Brutalism" house style established by the `post-or-no` experiment.

---

## 0. Implementation status (as built — 2026-06-23)

**Status:** Built and live at `/experiments/over-engineered`. The MVP rule engine (§9a) shipped in full, plus several extras beyond the original MVP scope. Sections below are the original PRD; this section records where the shipped app differs from it.

**⚠️ Key divergence — visual identity.** The app does **not** use the §7/§11 "Acid Lime Brutalism" house style. It was deliberately built as a **terminal / hacker TUI** (phosphor green on near-black, full monospace, CRT scanlines, a fake shell window, log-level `OK`/`WARN`/`CRIT` colors doubling as the verdict-tier colors). This was a product decision for the dev audience. Treat §7, §11's palette, and the brutalist chip spec as **superseded** for this app. The real palette + verdict tiers live in `src/app/experiments/over-engineered/theme.ts` (single source of truth, shared by the client component and the OG image).

**Files:** `page.tsx`, `content.tsx`, `theme.ts`, `opengraph-image.tsx` (bespoke terminal OG card). Registered in `experiments.ts`, `llms.txt/route.ts`, and analytics `events.ts` (`over_engineered_judge` / `_share` / `_edit` / `_cta_click`).

**Engine:** §9a shipped as specified — deterministic, client-side, word-boundary regex matching (precompiled at module scope), chip/free-text dedupe, clamp 0–100, `{top}` interpolation, empty-stack guard. CTA points to `technical-due-diligence`.

**Shipped beyond the MVP spec:**

- **Presets** — one-click "instant verdict" stacks: `todo-app-on-k8s`, `seed-stage-unicorn`, `hello-world-enterprise`, `the-grown-up` (the sane contrast).
- **Itemized receipt** (`$ cat scoring.log`) — per-item points + joke notes (desktop) + `TOTAL` + a clamp easter egg ("we ran out of scale" / "restraint floored it at zero").
- **Copy-as-ASCII** — `buildReport()` emits a monospace report for pasting into Slack/Discord (tracked as `_share { network: 'copy' }`). This is the most dev-native share format.
- **Typewriter roast reveal** — types the roast out char-by-char; reduced-motion aware.
- **12-stage streaming analysis log** (the PRD's §4 had ~3; expanded for the terminal feel).
- **`man over-engineered` easter egg** — a fake shell input on the form runs a deadpan man page; bonus commands `whoami` / `help` / `clear` / `sudo …` / `rm …`; quit with `q`/`Esc`.

**Not yet built (still backlog — see §16):** the optional LLM fallback (§9b), downloadable PNG card, "roll again", and rare "legendary" ≥95 verdicts (tier 5 exists, but no special rare lines). All §16 v2 ideas remain open.

---

## 1. TL;DR / One-liner

**Over-Engineered?** — pick the tech in your stack (or paste it), and a deadpan algorithm tells you whether you're shipping a side project or cosplaying as Google. Returns an over-engineering **score (0–100)**, a **verdict tier**, a **one-line roast**, and a **"what you actually need"** reality-check list. Tap a chip, get judged, screenshot it, share it.

It is a rule-based toy (no AI required to ship), in the same tiny-tools family as **Post or No** and **Ramen**, and it doubles as a soft funnel to Alex's "don't over-build — build for how you actually work" services.

---

## 2. Why build this

**The problem.** Engineers and founders routinely reach for infrastructure built for problems they do not have. The todo app on Kubernetes. The two-user MVP split into nine microservices. The Rust rewrite of a script that runs once a week. Resume-Driven Development is a real, beloved, self-aware joke in the developer community — and nobody has built the dumb little mirror that reflects it back.

**The insight.** The comedy isn't random; it's in the _gap_ between the tech's purpose and the project's actual scale. That gap is encodable as a curated points map. The funniest, sharpest version of this app is **not** an LLM riffing — it's a hand-tuned lookup table where the weights themselves are the joke (`Kubernetes +25 "for your todo app"`). Deterministic also means instant, free, and identically funny every time, which is exactly what a screenshot-driven toy wants.

**Why it spreads in dev circles.** Developers love (a) self-deprecation, (b) hot takes about other people's stacks, and (c) anything that produces a shareable verdict card. This hits all three. It's the kind of thing that gets quote-tweeted with "called out 😭" and posted in team Slacks. Dev-Twitter, Hacker News, r/programming, and Lobsters are all primed for it.

**Timing.** "Just use Postgres", "you are not Google", "boring technology", and the anti-microservices backlash are all peaking cultural currents. The app is a punchline everyone already agrees with — which is the easiest kind of thing to share.

---

## 3. Who it's for

**Primary — the self-aware developer.** Mid/senior engineers and indie hackers who know they over-build and find it funny. They'll run it on their own side project first, laugh, screenshot, and post.

**Secondary — the founder / tech lead.** Non-ICs who've _felt_ the pain of an over-architected MVP and want a funny way to say "we don't need this." This persona is the one most likely to click the services CTA.

**Tertiary — the team-Slack sharer.** Someone who pastes a coworker's (anonymized) stack to gently roast architecture decisions in standup.

**The screenshot persona.** Picture the result on the timeline: a bold lime-on-ink card reading **"YOU ARE COSPLAYING AS GOOGLE — 84/100"** with a roast line and a punchy "what you actually need: a $5 VPS and some sleep." That image _is_ the product. Every design decision serves making that screenshot land.

---

## 4. Core mechanic

```
SELECT tech chips  ───┐
   and / or           ├──▶  SCORE (0–100)  ──▶  VERDICT TIER  ──▶  ROAST line
PASTE free-text stack ┘                                         └─▶  "WHAT YOU ACTUALLY NEED" list
```

1. **Input.** The user selects from a grid of tappable tech **chips** (primary input; fast, funny, zero typing) and/or pastes a free-text stack description (secondary; catches the long tail). Both feed the same scorer.
2. **Score.** Each selected chip and each matched free-text keyword adds its "over-engineering points." De-escalators (signs of restraint) subtract. The sum is clamped to 0–100.
3. **Verdict tier.** The score maps to one of five named tiers (§8), each with its own color treatment, headline, and pool of roast lines.
4. **Roast.** A randomly-picked one-liner from the tier's pool, occasionally personalized with the heaviest-weighted item the user selected ("Kubernetes. For this.").
5. **Reality check.** A "what you actually need" list — the deadpan, genuinely-reasonable alternative stack for the tier.
6. **Share.** Verdict card screenshot + share-to-X/Threads intent, "Edit stack", and a soft services CTA in the footer.

Optional **theater**: a ~2.5s fake "running architecture review…" progress bar before the verdict (matches Post or No's analysis-theater pattern), with stage labels like `COUNTING YOUR SERVICES…`, `CHECKING IF YOU ARE GOOGLE…`, `CONSULTING THE GRAYBEARDS…`.

---

## 5. Feature spec

**MVP (ship this first — rule engine only, no backend):**

- Chip grid (40+ chips) with selected/unselected brutalist toggle states.
- Free-text textarea with `maxLength` (600 chars), live keyword matching against the same map.
- "JUDGE MY STACK" button (disabled until ≥1 chip or non-empty text).
- ~2.5s analysis-theater progress bar.
- Verdict view: tier headline + score, roast line, "what you actually need" list, the selected chips echoed back as a compact list.
- Share-to-X / share-to-Threads intents + "Edit stack" + soft services CTA.
- Bespoke brutalist OG image.
- Registered in experiments list, sitemap, llms.txt.

**v1.1 (nice-to-have):**

- Optional LLM mode (§9) for free-text that didn't match enough keywords ("describe it in your own words" → Haiku call).
- "Roll again" to re-pick the roast line for the same score (Post or No removed this; here it's lower-value — skip unless cheap).
- A few rare "legendary" verdicts for extreme scores (≥95): "NASA called. They're concerned."
- Downloadable verdict card image (reuse OG/Satori infra).

**Out of scope (v1):**

- Accounts, persistence, leaderboards (see v2).
- Real static analysis of a repo / `package.json` parsing.
- Anything that roasts a _person_ rather than a _stack_.

---

## 6. UX & states

Single client component, `view` state machine: `form` → `thinking` → `result`.

**`form` (landing):**

- Lime-on-ink H1 "OVER-ENGINEERED?" + lime underline bar.
- Subtitle (uppercase, muted): "Pick what's in your stack. The algorithm decides if you're building a product or a monument to your résumé."
- **Chip grid** (primary). Grouped loosely by category with small uppercase group labels (Infra, Data, Architecture, Frontend, Buzzwords) — or one flat wrap if simpler. Selected count shown: "7 SELECTED".
- **Free-text** (secondary, below a "…or describe it" label): paper textarea, live signal tags ("3 buzzwords detected").
- **JUDGE MY STACK** button (lime, amber hard-shadow, disabled state at 40% opacity when nothing selected).
- Footer disclaimer hidden on the landing page (matches Post or No: reveal it from the thinking screen onward).

**`thinking`:** paper card, ink progress track, lime fill, mono `STAGE n / 4` + `%`, rotating stage labels. ~2.5s.

**`result`:** the H1 stays (brand anchor for screenshots), subtitle hidden. Solid-color verdict block (color by tier), big uppercase tier headline + `score/100`, roast line (one flowing paragraph), a bordered "WHAT YOU ACTUALLY NEED" sub-card with a checklist, the echoed selected stack as small tags, then primary actions (Share to X / Threads) and secondary actions (Edit stack). Footer disclaimer + services CTA visible.

**Edit:** returns to `form` with all chips and text preserved.

**Empty/guard states:** button disabled with nothing selected; if free-text is gibberish with zero matches and no chips, the verdict defaults to the lowest tier with a line like "I can't find anything alarming in here. Suspicious. Either you're sane or you're hiding the Kafka."

**Responsive:** verify at 390px — chips wrap to a tight grid, buttons stack full-width, tier headline scales down (`text-4xl` mobile / `text-6xl` desktop), no horizontal overflow. (This is the exact class of bug Post or No hit — budget time for it.)

---

## 7. Visual identity — Acid Lime Brutalism (reuse the house style)

Reuse the established system for cross-tool cohesion. Do **not** invent a new palette.

```
INK    #0B0F0A   canvas
LIME   #C6FF3A   primary accent / POST-equivalent / low-score good
AMBER  #FF8A3D   warning / high-score bad / hard shadows on lime
PAPER  #F5F3EA   input + card surfaces
BLACK  #000      3px borders
```

- **Borders:** `rounded-none border-[3px] border-black` (fold `rounded-none` into the shared `BORDER` constant, as done in `post-or-no/content.tsx`).
- **Hard shadows:** `shadow-[6px_6px_0_0_<color>]`, no blur. White/paper surfaces cast lime; the lime CTA casts amber; elements on the verdict card cast black.
- **Press/lift:** `active:translate-x-[6px] active:translate-y-[6px] active:shadow-none` (PRESS) and `hover:-translate-x-[3px] hover:-translate-y-[3px] hover:shadow-[10px_10px_0_0_#000]` (HOVER_LIFT) — same constants as Post or No.
- **Type:** `font-black uppercase tracking-tighter` headlines; `font-mono` for the score and stage counters; no gradients, no glassmorphism, no `force-light` (hard-code all colors so labels inherit `text-white` on ink — Post or No hit a real bug here).

**Tier color mapping** (verdict block background):

- Tier 1 Reasonable Adult → LIME bg, black text (this is the "good" outcome).
- Tier 2 Mild RDD → LIME bg (slightly less celebratory copy).
- Tier 3 Resume-Driven → AMBER bg.
- Tier 4 Cosplaying as Google → AMBER bg.
- Tier 5 NASA Called → AMBER bg with a thicker `border-[5px]` and a bigger shadow for "alarm" emphasis.

### The chip component (specify precisely)

A toggle button, brutalist:

```
Unselected:  bg PAPER, text black, border-[3px] border-black, shadow-[4px_4px_0_0_#C6FF3A],
             px-3 py-2, text-sm font-black uppercase tracking-wide, rounded-none
Selected:    bg LIME,  text black, border-[3px] border-black, shadow-[4px_4px_0_0_#000],
             plus a small ✓ (lucide Check) before the label; slight translate to feel "pressed in"
Hover (either): HOVER_LIFT-lite (translate -2/-2, grow shadow to 6px)
```

Layout: `flex flex-wrap gap-3` inside each category group; group label is `text-xs font-black uppercase tracking-widest text-white/50` with a 2px lime divider. The whole grid sits directly on ink (no card), so chips read as floating brutalist blocks. Keep tap targets ≥40px high for mobile. lucide icons optional per chip (e.g. a tiny ship/server/database) but text-first is fine and cheaper.

---

## 8. Content / copy bank (THE core asset — get this right)

> All weights are intentionally absurd; the annotation is the joke and should appear as the chip's hover title and/or in the roast. Free-text matching uses the `match` synonyms (case-insensitive, word-ish boundaries). Points are summed, de-escalators subtracted, then clamped 0–100.

### 8a. Tech → points map

Format: `Chip label — points — match synonyms — joke annotation`

**Infra & Ops**

- Kubernetes — **+25** — `k8s, kubernetes, kube, helm` — "For your todo app. The pods are lonely."
- Service Mesh (Istio/Linkerd) — **+22** — `istio, linkerd, service mesh, envoy` — "Sidecars for traffic you don't have."
- Multi-cloud — **+30** — `multi-cloud, multicloud, aws and gcp, hybrid cloud` — "Two clouds. Zero users. Bold."
- Terraform / IaC for one box — **+10** — `terraform, pulumi, infrastructure as code, iac` — "300 lines of HCL to run one container."
- Auto-scaling — **+12** — `autoscaling, auto-scaling, hpa, scale to zero` — "Scaling to meet your one cron job."
- Kafka — **+20** — `kafka, event bus, message queue, rabbitmq, pulsar` — "A distributed log for 4 events a day."
- Self-hosted everything — **+8** — `self-host, self hosted, on-prem, bare metal` — "You are now also a sysadmin. Congrats?"
- Service per team-of-one — **+15** — `internal platform, platform team, paved road` — "A platform team. You are the whole company."
- Observability stack (full) — **+10** — `prometheus, grafana, opentelemetry, datadog, jaeger, tracing` — "Dashboards nobody opens, for traffic nobody sends."
- Edge functions everywhere — **+8** — `edge, edge functions, edge compute, cloudflare workers everywhere` — "Sub-50ms latency to disappoint users faster."

**Architecture**

- Microservices — **+20** — `microservice, micro-service, microservices` — "Nine services. Two of them are health checks."
- Event sourcing — **+22** — `event sourcing, event-sourced, cqrs` — "You can replay the bug from any point in history."
- CQRS — **+15** — `cqrs, command query` — "Two models so neither is right."
- Hexagonal / Clean / Onion — **+12** — `hexagonal, clean architecture, onion architecture, ports and adapters, DDD` — "Six layers of abstraction over a SELECT."
- Saga / distributed transactions — **+18** — `saga, distributed transaction, two-phase commit, 2pc` — "Distributed consistency for a form submit."
- GraphQL (for a small CRUD app) — **+12** — `graphql, apollo, relay` — "A query language to avoid writing three endpoints."
- gRPC between two services — **+10** — `grpc, protobuf` — "Protobufs to talk to yourself."
- Monorepo + Bazel — **+12** — `bazel, monorepo with bazel, nx, turborepo at scale` — "A build system PhD for 4 packages."
- Feature-flag platform — **+8** — `launchdarkly, feature flags platform, unleash` — "Flags for features you'll never A/B."
- Plugin architecture — **+10** — `plugin system, plugin architecture, extensibility framework` — "Extensible! For the zero third parties writing plugins."

**Data**

- Sharded database (no scale need) — **+20** — `sharding, sharded, citus, vitess` — "Sharding 12 rows across 3 nodes."
- Multiple databases (polyglot persistence) — **+15** — `polyglot persistence, postgres and mongo and redis and, multiple databases` — "One DB per feeling."
- Data lake / warehouse for an MVP — **+18** — `data lake, snowflake, databricks, bigquery, lakehouse` — "A lake for a puddle of data."
- Vector DB (no real RAG need) — **+12** — `vector db, pinecone, weaviate, qdrant, milvus` — "Embeddings in search of a problem."
- Custom ORM / query layer — **+10** — `custom orm, query builder, hand-rolled orm` — "You rewrote Prisma. Worse."
- Caching layers (3+) — **+10** — `multi-layer cache, cdn and redis and in-memory, cache invalidation` — "Three caches, all stale."
- Streaming pipeline (Flink/Spark) — **+18** — `flink, spark streaming, beam, stream processing` — "Real-time analytics for non-real-time vibes."

**Languages / Rewrites**

- Rust rewrite (premature) — **+15** — `rust rewrite, rewrite in rust, rewriting in rust` — "Fearless concurrency. Zero concurrency."
- Microservices in 4+ languages — **+15** — `polyglot, multiple languages, go and rust and python and node` — "A language per service, a headache per deploy."
- Hand-rolled framework — **+18** — `own framework, custom framework, built our own framework` — "You invented Rails. In 2026."
- WASM where JS was fine — **+10** — `wasm, webassembly` — "WASM to render a settings page."
- Compile-time everything / macros — **+8** — `macro-heavy, metaprogramming, compile-time codegen` — "Code that writes code that nobody reads."

**Frontend**

- Micro-frontends — **+20** — `micro-frontend, micro frontends, module federation` — "Five teams' worth of frontend. You're one person."
- Custom design system from scratch — **+12** — `design system from scratch, own component library, built our own UI kit` — "Reinventing buttons, artisanally."
- SSR + ISR + edge + streaming (all at once) — **+10** — `ssr and isr and, full rendering matrix, streaming ssr` — "Every rendering mode, just in case."
- State management library stack (3+) — **+8** — `redux and zustand and jotai, multiple state libraries` — "Four ways to store a boolean."
- Native + web + desktop day one — **+12** — `react native and electron and web, all platforms day one` — "Everywhere at once, nowhere well."

**Buzzwords / Process**

- "We use AI" (bolted on) — **+10** — `we use ai, ai-powered, llm everywhere, ai-first` — "AI sprinkled on a CRUD app like seasoning."
- Blockchain (no reason) — **+25** — `blockchain, web3, on-chain, smart contract` — "Immutable ledger for your grocery list."
- Real-time collaboration (nobody collaborates) — **+12** — `crdt, real-time collab, operational transform, yjs` — "Multiplayer for your single user."
- Enterprise SSO / RBAC for 2 users — **+10** — `saml, enterprise sso, rbac, fine-grained permissions` — "Role-based access for you and your cat."
- Internationalization, day one — **+6** — `i18n, internationalization, 40 languages` — "40 locales, 0 users, all of them in one city."
- Microservice for the landing page — **+12** — `landing page service, marketing microservice` — "A service to serve one static page."

### 8b. De-escalators (signs of sanity — subtract)

Detected from free-text and/or offered as a small set of "actually, I…" toggle chips (paper, lime border, no points-add styling):

- "It's just Postgres + a cron" — **−20** — `just postgres, postgres and a cron, monolith, boring stack, it's a monolith`
- "One server / one VPS" — **−15** — `one server, single vps, $5 droplet, single box, one box`
- "SQLite" — **−12** — `sqlite, litestream`
- "It's a Rails/Django/Laravel monolith" — **−15** — `rails monolith, django, laravel, majestic monolith`
- "Server-rendered HTML, no SPA" — **−10** — `no spa, server-rendered, htmx, plain html`
- "I deploy with `git push`" — **−10** — `git push to deploy, heroku, render, fly.io, railway, single command deploy`
- "I have actual users / revenue" — **−18** — `paying customers, real users, profitable, revenue` — (earned the complexity)

Note: clamp the final score to **[0, 100]**. De-escalators can rescue a borderline score but a genuinely insane stack should still land high.

### 8c. Score bands → verdict tiers

|  Score | Tier | Headline (uppercase)            | Block color   |
| -----: | ---- | ------------------------------- | ------------- |
|   0–15 | 1    | REASONABLE ADULT                | LIME          |
|  16–35 | 2    | MILD RÉSUMÉ-DRIVEN DEVELOPMENT  | LIME          |
|  36–60 | 3    | RÉSUMÉ-DRIVEN DEVELOPMENT       | AMBER         |
|  61–84 | 4    | YOU ARE COSPLAYING AS GOOGLE    | AMBER         |
| 85–100 | 5    | NASA CALLED. THEY'RE CONCERNED. | AMBER (thick) |

**Roast line pools** (pick one at random; `{top}` = heaviest selected item's label):

_Tier 1 — Reasonable Adult_

- "Boring. Effective. The algorithm is mildly disappointed it can't roast you."
- "You picked the tools the problem needed. Who hurt you into being this sensible?"
- "This will ship, run, and not page you at 3am. Gross. Where's the drama?"

_Tier 2 — Mild RDD_

- "A little spice. {top} is doing some résumé work, but you'll survive."
- "Mostly sane, with one tool that's clearly there for the changelog."
- "You're 90% pragmatic and 10% 'it'll look good in the architecture diagram.'"

_Tier 3 — Résumé-Driven Development_

- "Be honest: half of this is for the blog post, not the users."
- "{top} for THIS? The interview answer writes itself; the product doesn't."
- "You've built a beautiful machine for problems you do not yet have."

_Tier 4 — Cosplaying as Google_

- "Two users and a service mesh. The mesh is for the loneliness."
- "{top}. For this. Somewhere a senior staff engineer feels a disturbance."
- "You've out-architected your traffic by four orders of magnitude. Respect. Concern."

_Tier 5 — NASA Called_

- "This isn't a stack, it's a cry for help with great observability."
- "You could run a small nation-state on this. You have… checks notes… a waitlist."
- "Mission Control wants their architecture back. {top} was the final straw."

**"WHAT YOU ACTUALLY NEED" lists** (per tier; deadpan-real):

_Tier 1:_ "Nothing. Carry on. Maybe delete one Redis you're not using."

_Tier 2:_

- A monolith you can read in one sitting
- One database (Postgres is fine, it's always fine)
- The one fancy tool you actually like — keep it, drop the rest

_Tier 3:_

- A single deployable app
- Postgres + a background job
- A `Procfile` and a managed host (`git push` to deploy)
- Delete the second language

_Tier 4:_

- One server. One database. One repo.
- A cron instead of Kafka
- A SELECT instead of a saga
- Users, ideally, before sharding

_Tier 5:_

- A walk outside
- Postgres and a `$5` droplet
- One programming language, chosen at random — it'll be fine
- To talk to a user before talking to a service mesh
- (optionally) someone who'll build the boring version that ships → CTA

---

## 9. The engine

### 9a. Rule scoring (ships first; the whole MVP)

Pure, deterministic, client-side. No network.

```ts
// types
interface TechItem {
  id: string
  label: string
  points: number
  match: string[]
  note: string
  group: Group
}
interface DeEscalator {
  id: string
  label: string
  points: number
  match: string[]
} // points negative
interface Verdict {
  score: number
  tier: 1 | 2 | 3 | 4 | 5
  headline: string
  roast: string
  needs: string[]
  topItem?: string
}

// 1. chips: sum points of selected TechItems + selected de-escalators
// 2. free-text: lowercase the input; for each TechItem/DeEscalator, if ANY synonym in `match`
//    appears as a substring on a word-ish boundary (\b or surrounded by non-alphanumerics),
//    count it ONCE (dedupe against already-selected chips by id so you don't double-count).
// 3. total = clamp(sum, 0, 100)
// 4. tier = band(total); topItem = the highest-points contributor (for {top} interpolation)
// 5. roast = pickDeterministicOrRandom(tier.pool) with {top} interpolated
// 6. needs = tier.needs
```

Matching details:

- Case-insensitive. Build a regex per synonym like `/(^|[^a-z0-9])k8s([^a-z0-9]|$)/i` to avoid matching inside other words.
- Dedupe: a tech counted via chip is not also counted via free-text.
- `topItem` is the selected/matched item with the largest positive `points` (ties → first in map order). Used only for flavor; never required.
- `pick`: reuse the `pick<T>` helper pattern from `post-or-no/content.tsx`. Roast variety is fine to be random (`Math.random` in a client component is OK — the OG/Satori restriction does not apply here).

### 9b. Optional LLM mode (v1.1 — only for free-text that under-matches)

Trigger only when: free-text is non-trivial (> ~40 chars) AND keyword matches < 2 AND no chips selected — i.e., the user described an exotic stack in prose the table can't catch. Otherwise never call the model.

- **SDK:** official `@anthropic-ai/sdk` (TypeScript), called from a Next.js Route Handler (`src/app/api/over-engineered/route.ts`), server-side only.
- **Model:** `claude-haiku-5-5` — fast and cheap ($0.10 / $0.50 per 1M input/output tokens, checked 2026-12-14). This task is trivial classification + one-liner; Haiku is the right call, do not reach higher.
- **No thinking.** Don't set a thinking param. Keep `max_tokens` small (~400).
- **Structured output:** use `output_config.format` (JSON schema) so the response is parseable. Schema:
  ```json
  {
    "type": "object",
    "additionalProperties": false,
    "required": ["score", "roast", "needs"],
    "properties": {
      "score": { "type": "integer" },
      "roast": { "type": "string" },
      "needs": { "type": "array", "items": { "type": "string" } }
    }
  }
  ```
- **System prompt (draft):** "You are a deadpan staff engineer judging whether a software stack is over-engineered for its stated scale. Roast the _architecture choices_, never the person or their ability. Return a 0–100 over-engineering score (higher = more over-built), one savage-but-friendly one-line roast (≤140 chars), and a short 'what you actually need' list (≤4 items) of the genuinely-reasonable alternative. Be funny, specific, and never mean-spirited about the human."
- **Map score → tier** with the same `band()` used by the rule engine, so LLM and rule results render identically.
- **Rate limit:** per-IP token bucket (e.g. 10 req / 10 min) in the route handler (in-memory Map is fine for a toy; note it resets on cold start). Reject extra with 429 + a friendly client message.
- **Cache:** hash the normalized text → cache verdict (in-memory LRU, ~500 entries) to dedupe repeats and cap cost.
- **Cost envelope:** ~300 in + ~150 out tokens per call ≈ $0.0011 each. 10k LLM calls ≈ $11. Rule mode is $0 and handles the vast majority — keep LLM strictly opt-in/fallback.
- **Failure mode:** on any API error/timeout, silently fall back to the rule engine result (free-text matching still produces _something_). Never block the verdict on the network.

> Ship 9a. Treat 9b as a follow-up; the app must be fully funny and complete without it.

---

## 10. Tech architecture

**Slug:** `over-engineered`.

**File map (mirror `post-or-no`):**

```
src/app/experiments/over-engineered/
  page.tsx              # Metadata (title/description/OG/twitter/canonical via Settings.url) + PageProps<'/experiments/over-engineered'>; renders <OverEngineeredContent/>
  content.tsx           # 'use client'; all logic + the TECH map, DE_ESCALATORS, TIERS, scoring, chip + verdict UI
  opengraph-image.tsx   # next/og bespoke brutalist card (see §11)
src/app/api/over-engineered/route.ts   # v1.1 ONLY — optional LLM fallback (POST { text } → { score, roast, needs })
```

**Page conventions:** copy `post-or-no/page.tsx` structure exactly — `const title/description/url`, `metadata` object with `openGraph`, `twitter` (`creator: '@alexkadyrovcom'`), `alternates.canonical`. Export default `OverEngineeredPage(_props: PageProps<'/experiments/over-engineered'>)`.

**Registration steps:**

1. `src/app/experiments/experiments.ts` — add `{ title: 'Over-Engineered? — Is Your Stack Cosplaying As Google?', slug: 'over-engineered', screenshot: undefined, lastModified: '<ISO date>' }`. This auto-flows into `src/app/sitemap.ts` (no sitemap edit needed — it maps the `experiments` array).
2. `src/app/llms.txt/route.ts` — add to the `experimentDescriptions` map: `'over-engineered': "A deadpan rule-based tool: pick your stack's tech and it scores how over-engineered you are (0–100), with a verdict tier, a one-line roast, and a 'what you actually need' reality check. Resume-Driven Development, quantified."`
3. After implementing, regenerate route types (`npx next typegen`) so `PageProps<'/experiments/over-engineered'>` resolves; then `npm run test:types` + `npx eslint --max-warnings=0`.

**Env vars (v1.1 only):** `ANTHROPIC_API_KEY` (server-side, never `NEXT_PUBLIC_`). Guard the route so it 503s gracefully if the key is absent (rule mode still works client-side).

**Deps:** none new for MVP (lucide-react already present). v1.1 adds `@anthropic-ai/sdk`.

**Helpers to reuse:** `Settings` from `@/lib/settings`; OG `OG_SIZE`, `OG_CONTENT_TYPE` from `@/lib/og-image`. Do **not** use the shared `experimentOgImage` — build a bespoke card (next section).

---

## 11. Shareability & distribution

**Bespoke OG card** (`opengraph-image.tsx`, `next/og`, 1200×630), matching the page identity — not the shared experiment theme:

- Ink bg, big lime stacked headline "OVER- / ENGINEERED?", lime underline bar.
- A rotated AMBER verdict block (`transform: rotate(-5deg)`, `border: 5px solid #000`, `boxShadow: 16px 16px 0 #C6FF3A`) reading e.g. "84/100 — COSPLAYING AS GOOGLE" as the visual hook.
- Subtitle: "PICK YOUR STACK. THE ALGORITHM JUDGES." (one line, `whiteSpace: nowrap`).
- No footer/logo (Post or No dropped these for a cleaner poster). `emoji: 'twemoji'` if any emoji used.
- Note Satori uses the CSS `translate`/`box-shadow` it supports (verified working in `post-or-no/opengraph-image.tsx`).

**The shareable verdict card** is the on-page result block itself — designed to be screenshotted. Keep the brand H1 above it for context.

**Share intents** (reuse Post or No's `intentUrl` shape, X = `https://x.com/intent/post?text=…`, Threads = `https://www.threads.net/intent/post?text=…`), pre-filled with the verdict, e.g.:

> "The algorithm says my stack is {score}/100 — {TIER}. 'roast line' 👉 [app url]"
> Open in a new tab (`target="_blank" rel="noopener noreferrer"`).

**Launch channels:** Hacker News ("Show HN: Over-Engineered? — is your stack cosplaying as Google"), r/programming, r/webdev, Lobsters, dev-Twitter/X, Threads, relevant Discords/Slacks. The verdict screenshot is the post.

**Seed posts (Alex's accounts):**

- "Ran my own side project through it. 71/100. 'Two users and a service mesh — the mesh is for the loneliness.' I have been called out by software I wrote. 👉"
- "Built a dumb tool that scores how over-engineered your stack is. Postgres + a cron scores ~5. Kubernetes for a todo app scores ~80. You can guess which one ships. 👉"

---

## 12. Business tie-in / soft CTA

This app is the purest possible embodiment of Alex's pitch: **stop over-building, build for how you actually work.** Best-fit service page: **Technical Due Diligence** (`/services/technical-due-diligence`) for the "an outsider audits your over-built stack" angle, with **MVP Development** (`/services/mvp-development`) as the alternative for the founder persona.

Footer CTA line (lime link, opens new tab), shown from the thinking screen onward like Post or No:

> "This is for fun. The algorithm has never met your constraints. If your stack is genuinely a monument and you want the version that just ships — [I do technical due diligence and right-sized builds.](/services/technical-due-diligence)"

(Pick one link; `technical-due-diligence` recommended. Keep the disclaimer that it's a joke so nobody takes the score as real advice.)

---

## 13. Success metrics (GA4 events)

- `over_engineered_judge` — fired on verdict (params: `score`, `tier`, `chip_count`, `used_freetext`, `used_llm`).
- `over_engineered_share` — `{ network: 'x' | 'threads' }`.
- `over_engineered_edit` — returned to form.
- `over_engineered_cta_click` — services link clicked (the conversion signal).
- Watch: judge→share rate (virality), judge→CTA rate (funnel), tier distribution (is the curve fun or does everyone land in one tier — retune weights if so).

---

## 14. Risks, edge cases, safety, legal

- **Roast the stack, never the dev.** Every roast line and the LLM system prompt must target architecture choices, not the person's skill, intelligence, or worth. No "you're an idiot" energy — it's "your _stack_ is hilarious." This is the single most important content rule.
- **No real advice.** Keep the "this is for fun / has never met your constraints" disclaimer prominent so nobody cites the score in an actual architecture review. Some over-engineering is justified (scale, compliance, real users) — the de-escalators and disclaimer acknowledge this.
- **Free-text moderation (v1.1 LLM mode):** users may paste anything. The system prompt constrains output to stack-roasting; still, sanitize/escape rendered output, cap length, and rate-limit. Don't echo arbitrary user text into the OG image.
- **Determinism vs. randomness:** roast-line randomness is fine, but the _score_ must be deterministic for a given input so screenshots are reproducible and trustworthy as a joke.
- **Mobile overflow:** the chip grid + long tier headlines are the likely break point — test 390px (the Post or No lesson).
- **Legal:** follow the project's `Documentation/Apps/LEGAL.md` (informational/for-fun disclaimer, no data collection beyond anonymous analytics, no PII; this app stores nothing server-side in MVP). The LLM route (v1.1) processes pasted text transiently — don't log it; note this in the privacy stance.

---

## 15. Build checklist (ordered)

1. Scaffold `src/app/experiments/over-engineered/{page.tsx, content.tsx, opengraph-image.tsx}` from the `post-or-no` files as templates.
2. Port the brutalist constants (`INK/LIME/AMBER/PAPER`, `BORDER` with `rounded-none`, `SHADOW_*`, `PRESS`, `HOVER_LIFT`, `pick<T>`).
3. Encode the full §8 data: `TECH` array (40+ items with `points`/`match`/`note`/`group`), `DE_ESCALATORS`, `TIERS` (headline + roast pool + needs + color).
4. Build the scoring engine (§9a): chip sum + free-text keyword match (boundary regex, dedupe) + de-escalators → clamp → tier → roast (with `{top}`) → needs.
5. Build the chip grid component (selected/unselected states, groups, selected count) and the free-text textarea with live "n buzzwords detected" tags.
6. Build the `form → thinking → result` view machine + the ~2.5s analysis-theater progress bar (reuse Post or No's interval pattern; stage labels from §4).
7. Build the verdict block (tier-colored, score, roast, "what you actually need" sub-card, echoed stack tags) + primary (Share X/Threads) and secondary (Edit) actions + footer disclaimer & CTA.
8. Build the bespoke OG card (§11).
9. Register in `experiments.ts`; add the `llms.txt` description; `npx next typegen`.
10. `npm run test:types` && `npx eslint --max-warnings=0` until clean.
11. Run the app; verify desktop + 390px mobile (no overflow, chips wrap, headline scales, buttons stack); screenshot the verdict to sanity-check the screenshot moment.
12. (v1.1) Add `@anthropic-ai/sdk`, the `route.ts` LLM fallback, `ANTHROPIC_API_KEY`, rate-limit + cache + graceful fallback.

---

## 16. Future / v2 ideas

- **Stack-vs-stack compare:** paste two stacks (yours vs a coworker's) → side-by-side scores and a "who's cosplaying harder" verdict.
- **"Justify my stack" defense generator:** flip it — generate the absurd-but-plausible interview/blog justification for each over-engineered choice ("Here's why we needed Kafka for 4 events…"). Pure comedy, very shareable.
- **Score leaderboard:** opt-in submit your score (needs a tiny backend/KV) — "today's most over-engineered stack." Daily-return mechanic like Ramen's daily challenge.
- **Reverse mode — "Under-Engineered?":** for the people running prod on a single SQLite file and vibes. Different joke, same engine.
- **`package.json` / `docker-compose.yml` drop:** parse a real manifest and score it for real (still for fun).
- **Shareable downloadable card** via Satori (reuse OG infra) for cleaner shares than a screenshot.

### 16a. Proposed next (discussed, not yet built — ranked by fun-per-effort)

All client-side unless noted; the terminal aesthetic is the differentiator for each.

1. **"Justify my stack" defense generator** — a result-screen `$ ./justify` button that flips the roast into the absurd-but-plausible interview/blog defense for your worst pick ("Here's why we needed Kafka for 4 events…"). Rule-based (one defense line per chip), zero AI. **Strongest remaining comedy hook.**
2. **Shareable URL state (`?s=…`)** — encode the selected chips + free-text in the URL so a link reproduces the exact verdict (score is deterministic, so it's trustworthy). Foundation for compare mode; matches the site's existing `?s=` pattern.
3. **Stack-vs-stack compare** — paste/select two stacks, side-by-side scores, "who's cosplaying harder." Builds on #2.
4. **Reverse mode — "Under-Engineered?"** — for the SQLite-and-vibes crowd; same engine, inverted jokes (a `--reverse` flag).
5. **More terminal easter eggs** — `--verbose` prints extra deadpan reasoning; `sudo make me profitable`; a Konami code; ASCII-art skull for tier 5. Cheap delight, on-theme.
6. **Downloadable PNG verdict card** — reuse the Satori/OG infra for a clean share image vs a screenshot.
7. **LLM fallback (§9b)** — Haiku classifier for exotic free-text the keyword table can't catch. Strictly opt-in; rule mode handles the vast majority.
8. **Leaderboard** — "today's most over-engineered stack," daily-return mechanic like Ramen. **Needs a KV backend** (highest effort).
9. **Legendary verdicts** — rare special lines for extreme scores (≥95): "NASA called. They're concerned" tier exists, but no rare one-offs yet.

### 16b. Cleanup / tech-debt backlog (from `/simplify` reviews)

Cross-cutting refactors deferred because they touch files outside this experiment:

- **Extract a shared `useCopy()` hook** (`src/hooks/`) returning `{ copied, copy }`. The clipboard + `copied`-2s-reset pattern is byte-for-byte duplicated across `over-engineered`, `founder-fortune-cookie`, `games/ramen`, and `apps/reel-image-maker`.
- **Promote `prefersReducedMotion()` to a shared util.** Currently re-inlined in `over-engineered` (local helper), `ramen`, and the extracted Founder Fortune Cookie repo.
- **Shared `pick<T>` / `intentUrl`** (X/Threads share-intent builder) — duplicated by convention across experiments; no canonical home yet.
