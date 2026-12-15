import {
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  type SyntheticEvent,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { trackEvent } from '../analytics'
import {
  DE_ESCALATORS,
  GROUP_LABELS,
  MAN_FOOTER,
  MAN_HEADER,
  MAN_SECTIONS,
  MAX_CHARS,
  PRESETS,
  type Preset,
  STAGES,
  THINK_MS,
  type Verdict,
} from '../lib/data'
import {
  anyMatch,
  buildReport,
  DE_RE,
  gauge,
  intentUrl,
  scoreStack,
  signed,
  TECH_BY_GROUP,
  TECH_RE,
} from '../lib/engine'
import { APP_URL, SERVICE_URL } from '../lib/site'
import { AMBER, BG, DIM, FAINT, GREEN, MONO, PANEL, TIERS } from '../lib/theme'

// Curried Set toggle shared by the tech and de-escalator handlers.
const toggleIn = (setter: Dispatch<SetStateAction<Set<string>>>) => (id: string) =>
  setter((prev) => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

type View = 'form' | 'thinking' | 'result' | 'man'

export function OverEngineered() {
  const [selectedTech, setSelectedTech] = useState<Set<string>>(new Set())
  const [selectedDe, setSelectedDe] = useState<Set<string>>(new Set())
  const [text, setText] = useState('')
  const [view, setView] = useState<View>('form')
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [progress, setProgress] = useState(0)
  const [analysisId, setAnalysisId] = useState(0) // remounts <Typewriter> per run
  const [copied, setCopied] = useState(false)
  const [cmd, setCmd] = useState('') // easter-egg shell input
  const [cmdMsg, setCmdMsg] = useState('') // last shell response/error

  const canSubmit = selectedTech.size > 0 || selectedDe.size > 0 || text.trim().length > 0
  const tierMeta = verdict ? TIERS[verdict.tier - 1] : null

  // Live free-text signal counts (excluding what's already toggled).
  const { textBuzz, textSane } = useMemo(() => {
    const lower = text.toLowerCase()
    if (!lower.trim()) return { textBuzz: 0, textSane: 0 }
    return {
      textBuzz: TECH_RE.filter(({ item, matchers }) => !selectedTech.has(item.id) && anyMatch(lower, matchers)).length,
      textSane: DE_RE.filter(({ item, matchers }) => !selectedDe.has(item.id) && anyMatch(lower, matchers)).length,
    }
  }, [text, selectedTech, selectedDe])

  // Drive the fake analysis progress bar, then reveal the verdict.
  useEffect(() => {
    if (view !== 'thinking') return
    const tick = 40
    let elapsed = 0
    const id = setInterval(() => {
      elapsed += tick
      setProgress(Math.min(100, (elapsed / THINK_MS) * 100))
      if (elapsed >= THINK_MS) {
        clearInterval(id)
        const v = scoreStack(selectedTech, selectedDe, text)
        setVerdict(v)
        setView('result')
        trackEvent('stack_judged')
      }
    }, tick)
    return () => clearInterval(id)
  }, [view, selectedTech, selectedDe, text])

  // Quit the man page with q / Esc, like a real pager. (setState lives in an
  // event callback, not the effect body, so the lint rule is satisfied.)
  useEffect(() => {
    if (view !== 'man') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'q' || e.key === 'Escape') setView('form')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view])

  const toggleTech = toggleIn(setSelectedTech)
  const toggleDe = toggleIn(setSelectedDe)

  // Shared "reset and run the analysis theater" transition. Bumping analysisId
  // remounts <Typewriter> so the roast always types fresh — no stale-tail flash.
  const startThinking = () => {
    setProgress(0)
    setVerdict(null)
    setAnalysisId((n) => n + 1)
    setView('thinking')
  }

  const run = () => {
    if (!canSubmit) return
    startThinking()
  }

  // Fill the selection from a preset and judge it immediately (a preset always
  // has contents, so it intentionally bypasses the canSubmit guard).
  const loadPreset = (preset: Preset) => {
    setSelectedTech(new Set(preset.tech))
    setSelectedDe(new Set(preset.de ?? []))
    setText('')
    startThinking()
  }

  // Copy the verdict as a monospace report for pasting into Slack/Discord.
  const copyReport = async () => {
    if (!verdict || !tierMeta) return
    try {
      await navigator.clipboard.writeText(buildReport(verdict, tierMeta, APP_URL))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked — no-op */
    }
    trackEvent('result_shared')
  }

  const editStack = () => {
    setVerdict(null)
    setView('form')
    trackEvent('stack_edited')
  }

  // The easter-egg shell. `man over-engineered` opens the man page; the rest are
  // deadpan responses for the curious.
  const runCommand = (e: SyntheticEvent) => {
    e.preventDefault()
    const c = cmd.trim().toLowerCase().replace(/\s+/g, ' ')
    setCmd('')
    if (!c) return
    if (c === 'man over-engineered' || c === 'man over-engineered?' || c === 'man oe' || c === 'man') {
      setCmdMsg('')
      setView('man')
      return
    }
    if (c === 'help' || c === '--help' || c === '-h') {
      setCmdMsg('commands: man over-engineered · whoami · clear')
      return
    }
    if (c === 'whoami') {
      setCmdMsg('an engineer who is definitely not over-engineering this')
      return
    }
    if (c === 'clear') {
      setCmdMsg('')
      setSelectedTech(new Set())
      setSelectedDe(new Set())
      setText('')
      return
    }
    if (c.startsWith('sudo')) {
      setCmdMsg('nice try. you are not in the sudoers file. this incident will be reported.')
      return
    }
    if (c.startsWith('rm')) {
      setCmdMsg("i'm not deleting anything for you. you've done enough.")
      return
    }
    setCmdMsg(`command not found: ${c} — try: man over-engineered`)
  }

  const shareText =
    verdict && tierMeta
      ? `The algorithm says my stack is ${verdict.score}/100 — ${tierMeta.headline}. "${verdict.roast}" 👉 ${APP_URL}`
      : ''

  const onShare = (network: 'x' | 'threads') => {
    trackEvent('result_shared')
    window.open(intentUrl(network, shareText), '_blank', 'noopener,noreferrer')
  }

  const stageIndex = Math.min(STAGES.length - 1, Math.floor((progress / 100) * STAGES.length))

  return (
    <div
      className="oe-root relative min-h-screen px-3 py-8 sm:px-4 sm:py-12"
      style={{ backgroundColor: BG, color: GREEN, fontFamily: MONO }}
    >
      {/* CRT scanline wash + vignette — purely cosmetic, non-interactive */}
      <div className="oe-scanlines pointer-events-none absolute inset-0 z-0" />

      <div className="relative z-10 mx-auto max-w-3xl">
        {/* Terminal window */}
        <div className="overflow-hidden border" style={{ borderColor: FAINT, backgroundColor: PANEL }}>
          {/* Title bar */}
          <div
            className="flex items-center gap-2 border-b px-3 py-2 text-xs"
            style={{ borderColor: FAINT, color: DIM }}
          >
            <span className="flex gap-1.5">
              {['#ff5f56', '#ffbd2e', '#27c93f'].map((c) => (
                <span key={c} className="inline-block h-3 w-3 rounded-full" style={{ backgroundColor: c }} />
              ))}
            </span>
            <span className="ml-2 truncate">~/stacks/your-side-project — over-engineered — zsh</span>
          </div>

          {/* Terminal body */}
          <div className="px-4 py-5 text-sm leading-relaxed sm:px-6 sm:py-6">
            {/* Brand / banner — kept on every view so screenshots are on-brand */}
            <h1 className="text-2xl font-bold tracking-tight sm:text-4xl" style={{ color: GREEN }}>
              <span style={{ color: DIM }}>$</span> over-engineered
              <span style={{ color: AMBER }}>?</span>
            </h1>
            <div className="mt-2 mb-5 text-xs sm:text-sm" style={{ color: DIM }}>
              {'// pick the tech in your stack. the algorithm decides if'}
              <br />
              {"// you're building a product or a monument to your résumé."}
            </div>

            {/* ── FORM ─────────────────────────────────────────────── */}
            {view === 'form' && (
              <div className="space-y-6">
                {/* Presets — one-click instant verdicts */}
                <div>
                  <div className="mb-2 text-xs tracking-widest uppercase" style={{ color: DIM }}>
                    # load a preset
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => loadPreset(p)}
                        className="oe-cmd border px-3 py-1.5 text-xs font-bold tracking-wide transition"
                        style={{ borderColor: FAINT, color: DIM }}
                      >
                        <span style={{ opacity: 0.7 }}>$ load </span>
                        {p.id}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="text-xs" style={{ color: DIM }}>
                  <span style={{ color: GREEN }}>{selectedTech.size + selectedDe.size}</span> selected
                </div>

                {GROUP_LABELS.map(({ key, label }) => (
                  <fieldset key={key}>
                    <legend className="mb-2 text-xs tracking-widest uppercase" style={{ color: DIM }}>
                      {`# ${label}`}
                    </legend>
                    <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                      {TECH_BY_GROUP[key].map((t) => (
                        <Toggle
                          key={t.id}
                          checked={selectedTech.has(t.id)}
                          label={t.label}
                          note={t.note}
                          badge={`+${t.points}`}
                          badgeColor={AMBER}
                          onToggle={() => toggleTech(t.id)}
                        />
                      ))}
                    </div>
                  </fieldset>
                ))}

                {/* De-escalators */}
                <fieldset>
                  <legend className="mb-2 text-xs tracking-widest uppercase" style={{ color: DIM }}>
                    # signs of restraint (subtract points)
                  </legend>
                  <div className="grid grid-cols-1 gap-x-4 gap-y-1 sm:grid-cols-2">
                    {DE_ESCALATORS.map((d) => (
                      <Toggle
                        key={d.id}
                        checked={selectedDe.has(d.id)}
                        label={d.label}
                        badge={`${d.points}`}
                        badgeColor={GREEN}
                        onToggle={() => toggleDe(d.id)}
                      />
                    ))}
                  </div>
                </fieldset>

                {/* Free-text */}
                <div>
                  <label
                    htmlFor="stack-text"
                    className="mb-2 block text-xs tracking-widest uppercase"
                    style={{ color: DIM }}
                  >
                    # …or describe it in your own words
                  </label>
                  <div className="flex border" style={{ borderColor: FAINT, backgroundColor: BG }}>
                    <span className="px-3 py-3 text-sm select-none" style={{ color: AMBER }}>
                      &gt;
                    </span>
                    <textarea
                      id="stack-text"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      rows={3}
                      maxLength={MAX_CHARS}
                      spellCheck={false}
                      placeholder="we run nine microservices on k8s with kafka, event sourcing, a vector db..."
                      className="w-full resize-none bg-transparent py-3 pr-3 text-sm outline-none placeholder:opacity-40"
                      style={{ color: GREEN, fontFamily: MONO }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: DIM }}>
                    <span>
                      {text.length}/{MAX_CHARS} chars
                    </span>
                    {textBuzz > 0 && (
                      <span style={{ color: AMBER }}>
                        {textBuzz} buzzword{textBuzz === 1 ? '' : 's'} detected
                      </span>
                    )}
                    {textSane > 0 && (
                      <span style={{ color: GREEN }}>
                        {textSane} sign{textSane === 1 ? '' : 's'} of restraint
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={run}
                  disabled={!canSubmit}
                  className="oe-btn w-full border px-5 py-3 text-left text-sm font-bold tracking-wide transition disabled:cursor-not-allowed disabled:opacity-30"
                  style={{ borderColor: GREEN, color: GREEN }}
                >
                  <span style={{ color: DIM }}>$</span> ./analyze --stack
                  <span className="oe-cursor">▋</span>
                </button>

                {/* Easter-egg shell */}
                <form onSubmit={runCommand} className="pt-1">
                  <div className="flex border" style={{ borderColor: FAINT, backgroundColor: BG }}>
                    <span className="px-3 py-2 text-sm select-none" style={{ color: GREEN }}>
                      $
                    </span>
                    <input
                      value={cmd}
                      onChange={(e) => setCmd(e.target.value)}
                      spellCheck={false}
                      autoComplete="off"
                      placeholder="try: man over-engineered"
                      aria-label="terminal command"
                      className="w-full bg-transparent py-2 pr-3 text-sm outline-none placeholder:opacity-40"
                      style={{ color: GREEN, fontFamily: MONO }}
                    />
                  </div>
                  {cmdMsg && (
                    <div className="mt-1 text-xs" style={{ color: DIM }}>
                      {cmdMsg}
                    </div>
                  )}
                </form>
              </div>
            )}

            {/* ── MAN PAGE (easter egg) ────────────────────────────── */}
            {view === 'man' && (
              <div className="text-sm">
                <Prompt>man over-engineered</Prompt>
                <div className="mt-3 overflow-x-auto">
                  <div className="text-xs whitespace-pre" style={{ color: DIM }}>
                    {MAN_HEADER}
                  </div>
                  <div className="mt-4 space-y-4">
                    {MAN_SECTIONS.map((s) => (
                      <div key={s.heading}>
                        <div className="font-bold tracking-widest uppercase" style={{ color: GREEN }}>
                          {s.heading}
                        </div>
                        <div className="mt-1 space-y-0.5 pl-4">
                          {s.body.map((l) => (
                            <div key={l} className="whitespace-pre-wrap" style={{ color: GREEN }}>
                              {l}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 text-xs whitespace-pre" style={{ color: DIM }}>
                    {MAN_FOOTER}
                  </div>
                </div>
                <div className="mt-5">
                  <CmdButton label=":q (back)" color={GREEN} onClick={() => setView('form')} />
                </div>
                <p className="mt-3 text-xs" style={{ color: DIM }}>
                  {'// press q or esc to quit'}
                </p>
              </div>
            )}

            {/* ── THINKING ─────────────────────────────────────────── */}
            {view === 'thinking' && (
              <div className="text-sm">
                <Prompt>./analyze --stack</Prompt>
                <div className="mt-2 space-y-1">
                  {STAGES.map((s, i) => {
                    if (i > stageIndex) return null
                    const done = i < stageIndex
                    return (
                      <div key={s}>
                        <span style={{ color: done ? GREEN : AMBER }}>{done ? '[✓]' : '[*]'}</span>{' '}
                        <span style={{ color: done ? DIM : GREEN }}>
                          {s}
                          {done ? '... done' : '...'}
                        </span>
                      </div>
                    )
                  })}
                </div>
                <div className="mt-4" style={{ color: GREEN }}>
                  [{gauge(progress)}] {Math.round(progress)}%
                </div>
                <div className="mt-1 text-xs" style={{ color: DIM }}>
                  stage {stageIndex + 1}/{STAGES.length}
                </div>
              </div>
            )}

            {/* ── RESULT ───────────────────────────────────────────── */}
            {view === 'result' && verdict && tierMeta && (
              <div className="text-sm">
                <Prompt>cat verdict.txt</Prompt>

                {/* Boxed report header */}
                <div
                  className="mt-3 border p-4"
                  style={{
                    borderColor: tierMeta.color,
                    borderWidth: verdict.tier === 5 ? 3 : 1,
                    boxShadow: `0 0 24px ${tierMeta.color}33`,
                  }}
                >
                  <div className="text-xs tracking-widest uppercase" style={{ color: DIM }}>
                    over-engineering score
                  </div>
                  <div className="mt-1 text-5xl font-bold sm:text-6xl" style={{ color: tierMeta.color }}>
                    {verdict.score}
                    <span className="text-2xl" style={{ color: DIM }}>
                      /100
                    </span>
                  </div>

                  {/* ASCII score gauge */}
                  <div className="mt-3 text-xs sm:text-sm" style={{ color: tierMeta.color }}>
                    [{gauge(verdict.score)}]
                  </div>

                  <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span
                      className="border px-2 py-0.5 text-xs font-bold tracking-widest uppercase"
                      style={{
                        color: tierMeta.color,
                        borderColor: tierMeta.color,
                      }}
                    >
                      {tierMeta.status}
                    </span>
                    <span
                      className="text-lg font-bold tracking-tight uppercase sm:text-2xl"
                      style={{ color: tierMeta.color }}
                    >
                      {tierMeta.headline}
                    </span>
                  </div>
                </div>

                {/* Roast — typed out like terminal output */}
                <p className="mt-4" style={{ color: GREEN }}>
                  <span style={{ color: DIM }}># </span>
                  <Typewriter key={analysisId} text={verdict.roast} />
                </p>

                {/* What you actually need */}
                <div className="mt-5">
                  <Prompt>cat what_you_actually_need.txt</Prompt>
                  <ul className="mt-2 space-y-1">
                    {tierMeta.needs.map((n) => (
                      <li key={n} style={{ color: GREEN }}>
                        <span style={{ color: AMBER }}>-</span> {n}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Itemized receipt — show the math */}
                {verdict.breakdown.length > 0 && (
                  <div className="mt-5">
                    <Prompt>cat scoring.log</Prompt>
                    <div className="mt-2 space-y-1">
                      {verdict.breakdown.map((c) => (
                        <LeaderRow
                          key={c.label}
                          label={c.label}
                          note={c.note}
                          value={signed(c.points)}
                          valueColor={c.points < 0 ? GREEN : AMBER}
                        />
                      ))}
                      <LeaderRow
                        label="total"
                        value={`${verdict.score}/100`}
                        labelColor={tierMeta.color}
                        valueColor={tierMeta.color}
                        emphasis
                      />
                      {verdict.rawTotal !== verdict.score && (
                        <div className="text-xs" style={{ color: DIM }}>
                          {`// clamped from ${verdict.rawTotal} — `}
                          {verdict.rawTotal > 100 ? 'we ran out of scale' : 'restraint floored it at zero'}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <CmdButton
                    label={copied ? 'copied ✓' : 'copy ascii'}
                    color={copied ? AMBER : GREEN}
                    onClick={copyReport}
                  />
                  <CmdButton label="share on x" color={GREEN} onClick={() => onShare('x')} />
                  <CmdButton label="share on threads" color={GREEN} onClick={() => onShare('threads')} />
                  <CmdButton label="./analyze --edit" color={DIM} onClick={editStack} />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer disclaimer + soft CTA — shown on thinking/result (the man
            page carries its own SEE ALSO, so skip it there) */}
        {(view === 'thinking' || view === 'result') && (
          <p className="mt-6 text-xs leading-relaxed" style={{ color: DIM, fontFamily: MONO }}>
            {'// this is for fun. the algorithm has never met your constraints. '}
            <br className="hidden sm:block" />
            {'// if your stack is genuinely a monument and you want the version '}
            <br className="hidden sm:block" />
            {'// that just ships: '}
            <a
              href={SERVICE_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackEvent('cta_clicked')}
              className="underline underline-offset-2 transition hover:opacity-70"
              style={{ color: GREEN }}
            >
              I do technical due diligence and right-sized builds.
            </a>
          </p>
        )}
      </div>

      <style>{`
        .oe-scanlines {
          background-image: repeating-linear-gradient(
            to bottom,
            rgba(0, 0, 0, 0) 0px,
            rgba(0, 0, 0, 0) 2px,
            rgba(0, 0, 0, 0.22) 3px,
            rgba(0, 0, 0, 0.22) 3px
          );
          background-size: 100% 4px;
        }
        .oe-btn:not(:disabled):hover {
          background-color: ${GREEN};
          color: ${BG} !important;
        }
        .oe-cmd:hover {
          background-color: ${GREEN};
          color: ${BG} !important;
          border-color: ${GREEN} !important;
        }
        .oe-cursor {
          margin-left: 2px;
          animation: oe-blink 1s steps(1) infinite;
        }
        @keyframes oe-blink {
          50% { opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .oe-cursor { animation: none; }
        }
      `}</style>
    </div>
  )
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

// Types `text` out one character at a time. Owns its own animation state, so
// remounting it (via a `key`) restarts the effect cleanly — the reset is
// structural, not a contract the callers have to remember. Reduced motion shows
// the full text immediately.
function Typewriter({ text }: { text: string }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (prefersReducedMotion()) {
      const t = setTimeout(() => setN(text.length), 0)
      return () => clearTimeout(t)
    }
    let i = 0
    const id = setInterval(() => {
      i += 1
      setN(i)
      if (i >= text.length) clearInterval(id)
    }, 18)
    return () => clearInterval(id)
  }, [text])
  return (
    <>
      {text.slice(0, n)}
      {n < text.length && <span className="oe-cursor">▋</span>}
    </>
  )
}

// A shell prompt line: green "$" + dimmed command text.
function Prompt({ children }: { children: ReactNode }) {
  return (
    <div style={{ color: DIM }}>
      <span style={{ color: GREEN }}>$</span> {children}
    </div>
  )
}

// A receipt row with a dotted leader: "label … # note ……… value". `emphasis`
// renders the bold, top-bordered TOTAL row.
function LeaderRow({
  label,
  value,
  valueColor,
  labelColor = GREEN,
  note,
  emphasis,
}: {
  label: string
  value: string
  valueColor: string
  labelColor?: string
  note?: string
  emphasis?: boolean
}) {
  return (
    <div
      className={`flex items-baseline gap-2${emphasis ? ' border-t pt-1' : ''}`}
      style={emphasis ? { borderColor: FAINT } : undefined}
    >
      <span className={emphasis ? 'font-bold tracking-widest uppercase' : undefined} style={{ color: labelColor }}>
        {label}
      </span>
      {note && (
        <span className="hidden truncate sm:inline" style={{ color: DIM }}>
          # {note}
        </span>
      )}
      <span className="flex-1 self-center border-b border-dotted" style={{ borderColor: FAINT }} />
      <span className={emphasis ? 'font-bold' : undefined} style={{ color: valueColor }}>
        {value}
      </span>
    </div>
  )
}

// A single TUI checkbox row: [ ] / [x] label, points badge, dimmed joke note.
function Toggle({
  checked,
  label,
  note,
  badge,
  badgeColor,
  onToggle,
}: {
  checked: boolean
  label: string
  note?: string
  badge: string
  badgeColor: string
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      title={note}
      className="group flex items-start gap-2 py-1 text-left text-sm transition hover:opacity-100"
      style={{ color: checked ? GREEN : DIM, fontFamily: MONO }}
    >
      <span style={{ color: checked ? GREEN : FAINT }}>[{checked ? 'x' : ' '}]</span>
      <span className="flex-1">
        <span style={{ color: checked ? GREEN : '#9bbf8c' }}>{label}</span>{' '}
        <span style={{ color: badgeColor, opacity: checked ? 1 : 0.6 }}>{badge}</span>
        {note && (
          <span className="hidden opacity-70 sm:inline" style={{ color: DIM }}>
            {' '}
            {note}
          </span>
        )}
      </span>
    </button>
  )
}

// A terminal-style action button: [ command ].
function CmdButton({ label, color, onClick }: { label: string; color: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="oe-cmd border px-4 py-2 text-left text-sm font-bold tracking-wide transition"
      style={{ borderColor: color, color }}
    >
      <span style={{ opacity: 0.6 }}>$ </span>
      {label}
    </button>
  )
}
