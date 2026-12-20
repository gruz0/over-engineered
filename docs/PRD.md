# Over-Engineered? — Product Requirements Document

> The product spec for Over-Engineered?. The code is split into `src/lib/data.ts` (weights, presets and content), `src/lib/engine.ts` (scoring and the plain-text report), `src/lib/theme.ts` (palette and verdict tiers) and `src/components/over-engineered.tsx` (the UI). Where this document and the code disagree, the code wins.

---

## 1. TL;DR / One-liner

**Over-Engineered?** — pick the tech in your stack (or describe it), and a deadpan algorithm tells you whether you're shipping a side project or cosplaying as Google. Returns an over-engineering **score (0–100)**, a **verdict tier**, a **one-line roast**, an **itemized receipt** of how the score was reached, and a **"what you actually need"** reality-check list. Tick a box, get judged, screenshot it, share it.

It is a rule-based toy: no AI, no backend. It doubles as a soft funnel to Alex's "don't over-build — build for how you actually work" services.

---

## 2. Why build this

**The problem.** Engineers and founders routinely reach for infrastructure built for problems they do not have. The todo app on Kubernetes. The two-user MVP split into nine microservices. The Rust rewrite of a script that runs once a week. Resume-Driven Development is a real, beloved, self-aware joke in the developer community — and nobody has built the dumb little mirror that reflects it back.

**The insight.** The comedy isn't random; it's in the _gap_ between the tech's purpose and the project's actual scale. That gap is encodable as a curated points map. The funniest, sharpest version of this app is **not** an LLM riffing — it's a hand-tuned lookup table where the weights themselves are the joke (`Kubernetes +25 "For your todo app"`). Deterministic also means instant, free, and identically funny every time, which is exactly what a screenshot-driven toy wants.

**Why it spreads in dev circles.** Developers love (a) self-deprecation, (b) hot takes about other people's stacks, and (c) anything that produces a shareable verdict card. This hits all three. It's the kind of thing that gets quote-tweeted with "called out 😭" and posted in team Slacks. Dev-Twitter, Hacker News, r/programming, and Lobsters are all primed for it.

**Timing.** "Just use Postgres", "you are not Google", "boring technology", and the anti-microservices backlash are all strong cultural currents. The app is a punchline everyone already agrees with — which is the easiest kind of thing to share.

---

## 3. Who it's for

**Primary — the self-aware developer.** Mid/senior engineers and indie hackers who know they over-build and find it funny. They'll run it on their own side project first, laugh, screenshot, and post.

**Secondary — the founder / tech lead.** Non-ICs who've _felt_ the pain of an over-architected MVP and want a funny way to say "we don't need this." This persona is the one most likely to click the services CTA.

**Tertiary — the team-Slack sharer.** Someone who pastes a coworker's (anonymized) stack to gently roast architecture decisions in standup. "Copy ascii" exists for them.

**The screenshot persona.** Picture the result on the timeline: a terminal window reading **`84/100 [WARN] YOU ARE COSPLAYING AS GOOGLE`** with a roast line and a deadpan "what you actually need: one server, one database, one repo." That image _is_ the product. Every design decision serves making that screenshot land.

---

## 4. Core mechanic

```
TICK tech boxes ──────┐
LOAD a preset         ├──▶  SCORE (0–100)  ──▶  VERDICT TIER  ──▶  ROAST line
DESCRIBE it in prose ─┘                                         ├─▶  "WHAT YOU ACTUALLY NEED" list
                                                                └─▶  itemized receipt (scoring.log)
```

1. **Input.** The user ticks tech items from a grouped checklist (primary input; fast, funny, zero typing), loads a preset, and/or types a free-text stack description (secondary; catches the long tail). All feed the same scorer.
2. **Score.** Each ticked item and each matched free-text keyword adds its "over-engineering points." De-escalators (signs of restraint) subtract. The sum is clamped to 0–100.
3. **Verdict tier.** The score maps to one of five named tiers (§8c), each with its own color, log-level status, headline, and pool of roast lines.
4. **Roast.** A randomly-picked one-liner from the tier's pool, sometimes personalized with the heaviest-weighted item ("Kubernetes. For this.").
5. **Reality check.** A "what you actually need" list — the deadpan, genuinely-reasonable alternative stack for the tier.
6. **Receipt.** Every contributing item with its points, then the total (and a note if it was clamped).
7. **Share.** Copy as ASCII, share-to-X/Threads intents, edit the stack, and a soft services CTA in the footer.

**Analysis theater:** a ~3.2s fake `./analyze --stack` log before the verdict — 12 stages streaming in (`counting your services`, `checking if you are Google`, `consulting the graybeards`, `looking for a single real user`, …) above an ASCII progress bar.

---

## 5. Feature spec

**Shipped:**

- Grouped tech checklist (43 items in six groups) plus a "signs of restraint" group of de-escalators. Each row is a checkbox with its points badge and joke note; on narrow screens the note sits under the label.
- **Presets** — one-click stacks that load and judge immediately: `todo-app-on-k8s`, `seed-stage-unicorn`, `hello-world-enterprise`, and `the-grown-up` (the sane contrast, de-escalators only). A preset (or `clear`) that replaces your own ticks or text leaves a `restore previous stack` button on the form.
- Free-text textarea (600-char limit) with a character counter and live "n buzzwords detected" / "n signs of restraint" counts, matched against the same map.
- `./analyze --stack` button, disabled until something is ticked or typed.
- ~3.2s, 12-stage streaming analysis log.
- Verdict view: score, ASCII gauge, status badge + tier headline, typewriter roast, "what you actually need" list, and the itemized receipt.
- **Itemized receipt** (`$ cat scoring.log`) — per-item points and joke notes, a `TOTAL` row, and a clamp easter egg ("we ran out of scale" / "restraint floored it at zero").
- **Copy ascii** — a plain-text monospace report for pasting into Slack/Discord.
- Share-to-X / share-to-Threads intents, `./analyze --edit`, and the footer disclaimer + services CTA.
- **Typewriter roast reveal** — types the roast out char-by-char; shows it at once under reduced motion.
- **Easter-egg shell** under the form: `man over-engineered` opens a deadpan man page (quit with `q`/`Esc` or the `:q` button); `help`, `whoami`, `clear`, `sudo …` and `rm …` get deadpan replies.
- Static OG image (`public/og-image.png`, 1200×630), captured from the running app with `bun run capture:og`.

**Out of scope:**

- Accounts, persistence, leaderboards (see §13).
- Real static analysis of a repo / `package.json` parsing.
- Anything that roasts a _person_ rather than a _stack_.

---

## 6. UX & states

Single client component, `view` state machine: `form` → `thinking` → `result`, plus `man` for the easter egg.

**Chrome (every view):** a fake terminal window (traffic-light dots, title `~/stacks/your-side-project — over-engineered — zsh`) with the `$ over-engineered?` heading and a dimmed comment subtitle: "// pick the tech in your stack. the algorithm decides if // you're building a product or a monument to your résumé." The heading stays on every view so screenshots are on-brand.

**`form` (landing):**

- `# load a preset` row of `$ load <preset>` buttons.
- "n selected" count.
- One `# group` fieldset per tech group (infra & ops, architecture, data, languages & rewrites, frontend, buzzwords & process), each a two-column (one on mobile) list of `[ ]` / `[x]` rows.
- `# signs of restraint (subtract points)` fieldset with the de-escalators.
- `# …or describe it in your own words` textarea with a `>` prompt, char counter and live match counts.
- `$ ./analyze --stack` button with a blinking cursor; 30% opacity when disabled.
- The easter-egg shell input (`try: man over-engineered`).
- Footer disclaimer hidden on the landing page; it appears from the thinking screen onward.

**`thinking`:** `$ ./analyze --stack`, the stage log (`[✓] … done` for finished stages, `[*] …` for the current one), `[█████░░░] n%`, and `stage n/12`.

**`result`:** `$ cat verdict.txt` → a boxed header in the tier color (thicker border for tier 5) with the score, gauge, status badge and headline; the typed roast as a `#` comment; `$ cat what_you_actually_need.txt`; `$ cat scoring.log`; then the action buttons (copy ascii, share on x, share on threads, `./analyze --edit`). Footer disclaimer + services CTA visible.

**Edit:** returns to `form` with all ticks and text preserved.

**Empty/guard states:** the analyze button is disabled with nothing ticked or typed. If nothing over-engineered was found (no tech items ticked or matched — e.g. gibberish text, or only de-escalators), the verdict is tier 1 with: "I can't find anything alarming in here. Suspicious. Either you're sane or you're hiding the Kafka."

**Responsive:** verify at 390px — the checklist drops to one column, action buttons stack full-width, the score and headline scale down, joke notes move under their labels, the man page header and footer wrap, no horizontal page overflow.

---

## 7. Visual identity — terminal / TUI

A **terminal / hacker TUI**, chosen for the dev audience: phosphor green on near-black, full monospace, CRT scanlines, a fake shell window, and log-level `OK`/`WARN`/`CRIT` colors doubling as the verdict-tier colors. The palette and tiers live in `src/lib/theme.ts`.

```
BG      #070a07   canvas
PANEL   #0c110c   terminal window
GREEN   #4af626   primary phosphor / OK
DIM     #5f8f50   comments, secondary text
FAINT   #33502c   borders, inactive
AMBER   #ffb000   WARN / points added
RED     #ff4136   CRIT
```

- **Type:** a system monospace stack everywhere; lowercase shell-style labels, uppercase only for tier headlines, group labels and the status badge.
- **Inputs are shell idioms:** checkboxes are `[ ]` / `[x]` rows, buttons are `$ command` boxes, sections are `$ cat file.txt` prompts, notes are `//` and `#` comments.
- **ASCII gauge:** a 24-cell `█░` bar, shared by the thinking progress and the verdict score.
- **Effects:** scanline wash, blinking block cursor, typewriter roast; all motion respects `prefers-reduced-motion`.

**Tier color mapping** (verdict box border, score, badge and headline):

- Tier 1 Reasonable Adult → GREEN, `OK`.
- Tier 2 Mild RDD → GREEN, `OK`.
- Tier 3 Résumé-Driven → AMBER, `WARN`.
- Tier 4 Cosplaying as Google → AMBER, `WARN`.
- Tier 5 NASA Called → RED, `CRIT`, with a thicker border for "alarm" emphasis.

---

## 8. Content / copy bank (THE core asset)

> All weights are intentionally absurd; the note is the joke and appears on the checklist row and in the receipt. Free-text matching uses the `match` synonyms (case-insensitive, word-ish boundaries). Points are summed, de-escalators subtracted, then clamped 0–100.

### 8a. Tech → points map

Format: `Label — points — match synonyms — note`

**Infra & Ops**

- Kubernetes — **+25** — `k8s, kubernetes, kube, helm` — "For your todo app. The pods are lonely."
- Service Mesh — **+22** — `istio, linkerd, service mesh, envoy` — "Sidecars for traffic you don't have."
- Multi-cloud — **+30** — `multi-cloud, multicloud, aws and gcp, hybrid cloud` — "Two clouds. Zero users. Bold."
- Terraform / IaC — **+10** — `terraform, pulumi, infrastructure as code, iac` — "300 lines of HCL to run one container."
- Auto-scaling — **+12** — `autoscaling, auto-scaling, hpa, scale to zero` — "Scaling to meet your one cron job."
- Kafka — **+20** — `kafka, event bus, message queue, rabbitmq, pulsar` — "A distributed log for 4 events a day."
- Self-hosted everything — **+8** — `self-host, self hosted, on-prem, bare metal` — "You are now also a sysadmin. Congrats?"
- Internal platform — **+15** — `internal platform, platform team, paved road` — "A platform team. You are the whole company."
- Full observability stack — **+10** — `prometheus, grafana, opentelemetry, datadog, jaeger, tracing` — "Dashboards nobody opens, for traffic nobody sends."
- Edge functions everywhere — **+8** — `edge, edge functions, edge compute, cloudflare workers everywhere` — "Sub-50ms latency to disappoint users faster."

**Architecture**

- Microservices — **+20** — `microservice, micro-service, microservices` — "Nine services. Two of them are health checks."
- Event sourcing — **+22** — `event sourcing, event-sourced` — "You can replay the bug from any point in history."
- CQRS — **+15** — `cqrs, command query` — "Two models so neither is right."
- Hexagonal / Clean / DDD — **+12** — `hexagonal, clean architecture, onion architecture, ports and adapters, ddd` — "Six layers of abstraction over a SELECT."
- Saga / distributed txns — **+18** — `saga, distributed transaction, two-phase commit, 2pc` — "Distributed consistency for a form submit."
- GraphQL (for small CRUD) — **+12** — `graphql, apollo, relay` — "A query language to avoid writing three endpoints."
- gRPC between 2 services — **+10** — `grpc, protobuf` — "Protobufs to talk to yourself."
- Monorepo + Bazel — **+12** — `bazel, monorepo with bazel, nx, turborepo at scale` — "A build system PhD for 4 packages."
- Feature-flag platform — **+8** — `launchdarkly, feature flags platform, unleash` — "Flags for features you'll never A/B."
- Plugin architecture — **+10** — `plugin system, plugin architecture, extensibility framework` — "Extensible! For the zero third parties writing plugins."

**Data**

- Sharded database — **+20** — `sharding, sharded, citus, vitess` — "Sharding 12 rows across 3 nodes."
- Polyglot persistence — **+15** — `polyglot persistence, postgres and mongo and redis and, multiple databases` — "One DB per feeling."
- Data lake / warehouse — **+18** — `data lake, snowflake, databricks, bigquery, lakehouse` — "A lake for a puddle of data."
- Vector DB (no real RAG) — **+12** — `vector db, pinecone, weaviate, qdrant, milvus` — "Embeddings in search of a problem."
- Custom ORM / query layer — **+10** — `custom orm, query builder, hand-rolled orm` — "You rewrote Prisma. Worse."
- Caching layers (3+) — **+10** — `multi-layer cache, cdn and redis and in-memory, cache invalidation` — "Three caches, all stale."
- Streaming pipeline — **+18** — `flink, spark streaming, beam, stream processing` — "Real-time analytics for non-real-time vibes."

**Languages & Rewrites**

- Rust rewrite (premature) — **+15** — `rust rewrite, rewrite in rust, rewriting in rust` — "Fearless concurrency. Zero concurrency."
- Services in 4+ languages — **+15** — `polyglot, multiple languages, go and rust and python and node` — "A language per service, a headache per deploy."
- Hand-rolled framework — **+18** — `own framework, custom framework, built our own framework` — "You invented Rails. In 2026."
- WASM where JS was fine — **+10** — `wasm, webassembly` — "WASM to render a settings page."
- Compile-time everything — **+8** — `macro-heavy, metaprogramming, compile-time codegen` — "Code that writes code that nobody reads."

**Frontend**

- Micro-frontends — **+20** — `micro-frontend, micro frontends, module federation` — "Five teams' worth of frontend. You're one person."
- Design system from scratch — **+12** — `design system from scratch, own component library, built our own ui kit` — "Reinventing buttons, artisanally."
- SSR + ISR + edge + streaming — **+10** — `ssr and isr and, full rendering matrix, streaming ssr` — "Every rendering mode, just in case."
- State libraries (3+) — **+8** — `redux and zustand and jotai, multiple state libraries` — "Four ways to store a boolean."
- Native + web + desktop day one — **+12** — `react native and electron and web, all platforms day one` — "Everywhere at once, nowhere well."

**Buzzwords & Process**

- "We use AI" (bolted on) — **+10** — `we use ai, ai-powered, llm everywhere, ai-first` — "AI sprinkled on a CRUD app like seasoning."
- Blockchain (no reason) — **+25** — `blockchain, web3, on-chain, smart contract` — "Immutable ledger for your grocery list."
- Real-time collaboration — **+12** — `crdt, real-time collab, operational transform, yjs` — "Multiplayer for your single user."
- Enterprise SSO / RBAC — **+10** — `saml, enterprise sso, rbac, fine-grained permissions` — "Role-based access for you and your cat."
- i18n, day one — **+6** — `i18n, internationalization, 40 languages` — "40 locales, 0 users, all of them in one city."
- Microservice for the landing page — **+12** — `landing page service, marketing microservice` — "A service to serve one static page."

### 8b. De-escalators (signs of sanity — subtract)

Offered as a "signs of restraint" checklist group and detected in free text:

- It's just Postgres + a cron — **−20** — `just postgres, postgres and a cron, monolith, boring stack, it's a monolith`
- One server / one VPS — **−15** — `one server, single vps, $5 droplet, single box, one box`
- SQLite — **−12** — `sqlite, litestream`
- Rails / Django / Laravel monolith — **−15** — `rails monolith, django, laravel, majestic monolith`
- Server-rendered HTML, no SPA — **−10** — `no spa, server-rendered, htmx, plain html`
- I deploy with git push — **−10** — `git push to deploy, heroku, render, fly.io, railway, single command deploy`
- I have actual users / revenue — **−18** — `paying customers, real users, profitable, revenue` — (earned the complexity)

The final score is clamped to **[0, 100]**. De-escalators can rescue a borderline score but a genuinely insane stack should still land high.

### 8c. Score bands → verdict tiers

|  Score | Tier | Headline                        | Status | Color |
| -----: | ---- | ------------------------------- | ------ | ----- |
|   0–15 | 1    | REASONABLE ADULT                | OK     | GREEN |
|  16–35 | 2    | MILD RÉSUMÉ-DRIVEN DEVELOPMENT  | OK     | GREEN |
|  36–60 | 3    | RÉSUMÉ-DRIVEN DEVELOPMENT       | WARN   | AMBER |
|  61–84 | 4    | YOU ARE COSPLAYING AS GOOGLE    | WARN   | AMBER |
| 85–100 | 5    | NASA CALLED. THEY'RE CONCERNED. | CRIT   | RED   |

**Roast line pools** (pick one at random; `{top}` = heaviest contributing item's label):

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
- "You have built a beautiful machine for problems you do not yet have."

_Tier 4 — Cosplaying as Google_

- "Two users and a service mesh. The mesh is for the loneliness."
- "{top}. For this. Somewhere a senior staff engineer feels a disturbance."
- "You have out-architected your traffic by four orders of magnitude. Respect. Concern."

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
- A Procfile and a managed host (git push to deploy)
- Delete the second language

_Tier 4:_

- One server. One database. One repo.
- A cron instead of Kafka
- A SELECT instead of a saga
- Users, ideally, before sharding

_Tier 5:_

- A walk outside
- Postgres and a $5 droplet
- One programming language, chosen at random — it'll be fine
- To talk to a user before talking to a service mesh
- Someone who'll build the boring version that ships

---

## 9. The engine

Pure, deterministic, client-side. No network.

```ts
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
  points: number // negative
  match: string[]
}
interface Verdict {
  score: number
  rawTotal: number // before clamping, for the receipt's clamp note
  tier: 1 | 2 | 3 | 4 | 5
  roast: string
  breakdown: Contribution[] // receipt rows: label, points, note
  chipCount: number
  usedFreetext: boolean
}

// 1. for each TechItem, then each DeEscalator: count it ONCE if ticked, or if any synonym
//    matches the free text (ticked items are not also counted via text)
// 2. score = clamp(sum, 0, 100)
// 3. no tech item counted → tier 1 with the "suspicious" empty roast
// 4. otherwise tier = band(score); top = the highest-points tech item (ties → first in map order)
// 5. roast = random pick from the tier's pool, with {top} interpolated
```

Matching details:

- Case-insensitive. Each synonym becomes a regex like `/(^|[^a-z0-9])k8s([^a-z0-9]|$)/i`, so "iac" never fires inside "maniac". The regexes are compiled once at module load, since the live match counts re-run on every keystroke.
- Dedupe: an item counted via its checkbox is not also counted via free text.
- `{top}` is flavor only; a roast never depends on it.
- The score is deterministic; only the roast within a tier is random.

`src/lib/engine.test.ts` covers the weights, the scoring rules, clamping, free-text matching and the plain-text report.

---

## 10. Shareability & distribution

**The shareable verdict card** is the on-page result itself — designed to be screenshotted, with the `$ over-engineered?` heading above it for context.

**Copy ascii** puts a plain-text report on the clipboard — the most dev-native share format:

```
$ over-engineered --stack
SCORE: 84/100  [WARN] YOU ARE COSPLAYING AS GOOGLE
[████████████████████░░░░]

# {roast}

stack:
  {label} ........ +25
  ...
  ────────────────────────────────
  TOTAL ........ 84/100  (clamped from …, only when clamped)

what you actually need:
  - …

https://gruz0.github.io/over-engineered/
```

**Share intents** — X (`https://x.com/intent/post?text=…`) and Threads (`https://www.threads.net/intent/post?text=…`), opened in a new tab, pre-filled with:

> The algorithm says my stack is {score}/100 — {HEADLINE}. "{roast}" 👉 https://gruz0.github.io/over-engineered/

Nothing is posted for the user; the platform's own compose window opens.

**OG image:** a static 1200×630 `public/og-image.png` of the terminal window showing a score and verdict, captured from the running app with `bun run capture:og`.

**Launch channels:** Hacker News ("Show HN: Over-Engineered? — is your stack cosplaying as Google"), r/programming, r/webdev, Lobsters, dev-Twitter/X, Threads, relevant Discords/Slacks. The verdict screenshot is the post.

---

## 11. Business tie-in / soft CTA

This app is the purest possible embodiment of Alex's pitch: **stop over-building, build for how you actually work.** The CTA points to **Technical Due Diligence** (`https://alexkadyrov.com/services/technical-due-diligence`) for the "an outsider audits your over-built stack" angle.

Footer CTA (green link, opens a new tab), shown on the thinking and result screens:

> // this is for fun. the algorithm has never met your constraints. // if your stack is genuinely a monument and you want the version // that just ships: [I do technical due diligence and right-sized builds.](https://alexkadyrov.com/services/technical-due-diligence)

The man page's `SEE ALSO` carries the same joke (`technical-due-diligence(7)`). Keep the "this is for fun" disclaimer so nobody takes the score as real advice.

---

## 12. Analytics (Umami)

Cookie-free Umami, loaded only in production builds on `gruz0.github.io`. Events are fixed names with **no properties**: the stack, the free text, the score, the tier and the roast never leave the browser.

- `stack_judged` — a verdict was shown (form or preset).
- `result_shared` — copy ascii, share on X, or share on Threads.
- `stack_edited` — `./analyze --edit` back to the form.
- `cta_clicked` — the services link in the footer (the conversion signal).

Watch: judged→shared rate (virality) and judged→CTA rate (funnel). Tier distribution can't be measured, since events carry no properties.

---

## 13. Risks, edge cases, safety, legal

- **Roast the stack, never the dev.** Every roast line must target architecture choices, not the person's skill, intelligence, or worth. No "you're an idiot" energy — it's "your _stack_ is hilarious." This is the single most important content rule.
- **No real advice.** Keep the "this is for fun / has never met your constraints" disclaimer prominent so nobody cites the score in an actual architecture review. Some over-engineering is justified (scale, compliance, real users) — the de-escalators and disclaimer acknowledge this.
- **Determinism vs. randomness:** roast-line randomness is fine, but the _score_ must be deterministic for a given input so screenshots are reproducible and trustworthy as a joke.
- **Mobile overflow:** the checklist, long tier headlines and the man page are the likely break points — test at 390px.
- **Privacy:** fully client-side. No backend, no accounts, nothing stored on the device, and free text is never sent anywhere; analytics events carry no data (§12).

---

## 14. Future ideas (not built)

All client-side unless noted; the terminal aesthetic is the differentiator for each. Ranked roughly by fun-per-effort:

1. **"Justify my stack" defense generator** — a result-screen `$ ./justify` button that flips the roast into the absurd-but-plausible interview/blog defense for your worst pick ("Here's why we needed Kafka for 4 events…"). Rule-based (one defense line per item), zero AI. **Strongest remaining comedy hook.**
2. **Shareable URL state (`?s=…`)** — encode the ticked items + free text in the URL so a link reproduces the exact verdict (the score is deterministic, so it's trustworthy). Foundation for compare mode.
3. **Stack-vs-stack compare** — two stacks (yours vs a coworker's), side-by-side scores, "who's cosplaying harder." Builds on #2.
4. **Reverse mode — "Under-Engineered?"** — for the people running prod on a single SQLite file and vibes; same engine, inverted jokes (a `--reverse` flag).
5. **More terminal easter eggs** — `--verbose` prints extra deadpan reasoning; `sudo make me profitable`; a Konami code; ASCII-art skull for tier 5.
6. **Downloadable PNG verdict card** — a clean share image instead of a screenshot.
7. **Legendary verdicts** — rare special lines for extreme scores (≥95). Tier 5 exists, but has no rare one-offs.
8. **"Roll again"** — re-pick the roast line for the same score. Low value; skip unless cheap.
9. **`package.json` / `docker-compose.yml` drop** — parse a real manifest and score it (still for fun).
10. **LLM fallback** — a small model judges exotic free text the keyword table can't catch. Needs a backend, which this app doesn't have.
11. **Leaderboard** — opt-in "today's most over-engineered stack," a daily-return mechanic. **Needs a backend** (highest effort).
