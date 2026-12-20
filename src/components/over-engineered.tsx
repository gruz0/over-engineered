import {
  type Dispatch,
  type ReactNode,
  type SetStateAction,
  type SyntheticEvent,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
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
import { AMBER, BG, DIM, FAINT, GREEN, LABEL, MONO, PANEL, TIERS } from '../lib/theme'

// Curried Set toggle shared by the tech and de-escalator handlers.
const toggleIn = (setter: Dispatch<SetStateAction<Set<string>>>) => (id: string) =>
  setter((prev) => {
    const next = new Set(prev)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  })

type View = 'form' | 'thinking' | 'result' | 'man'

interface Stack {
  tech: Set<string>
  de: Set<string>
  text: string
}

export function OverEngineered() {
  const [selectedTech, setSelectedTech] = useState<Set<string>>(new Set())
  const [selectedDe, setSelectedDe] = useState<Set<string>>(new Set())
  const [text, setText] = useState('')
  const [view, setView] = useState<View>('form')
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [progress, setProgress] = useState(0)
  const [analysisId, setAnalysisId] = useState(0) // remounts <Typewriter> per run
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [cmd, setCmd] = useState('') // easter-egg shell input
  const [cmdMsg, setCmdMsg] = useState('') // last shell response/error
  const [replaced, setReplaced] = useState<Stack | null>(null) // what a preset or `clear` overwrote
  const fromPreset = useRef(false) // the stack is an untouched preset, so there is nothing of the user's to keep

  // A view change removes the control that had focus, so focus has to be moved by hand.
  const viewRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const shellRef = useRef<HTMLInputElement>(null)
  const returnFocus = useRef<typeof headingRef | typeof shellRef | null>(null)
  useEffect(() => {
    if (view !== 'form') {
      // A new view starts at the top, wherever the form was scrolled to.
      window.scrollTo(0, 0)
      viewRef.current?.focus({ preventScroll: true })
      return
    }
    returnFocus.current?.current?.focus()
    returnFocus.current = null
  }, [view])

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

  const closeMan = useCallback(() => {
    returnFocus.current = shellRef
    setView('form')
  }, [])

  // Quit the man page with q / Esc, like a real pager. `q` only works while focus is on the page, so that a
  // single-letter shortcut never fires from elsewhere.
  useEffect(() => {
    if (view !== 'man') return
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.key === 'Escape' || (e.key === 'q' && viewRef.current?.contains(document.activeElement))) closeMan()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, closeMan])

  const toggleTech = (id: string) => {
    fromPreset.current = false
    toggleIn(setSelectedTech)(id)
  }
  const toggleDe = (id: string) => {
    fromPreset.current = false
    toggleIn(setSelectedDe)(id)
  }

  const applyStack = ({ tech, de, text }: Stack) => {
    setSelectedTech(tech)
    setSelectedDe(de)
    setText(text)
  }

  // Keep the user's own stack before something overwrites it.
  const keepStack = () => {
    if (canSubmit && !fromPreset.current) setReplaced({ tech: selectedTech, de: selectedDe, text })
  }

  // Swaps rather than discards, so restoring can be undone the same way.
  const restoreStack = () => {
    if (!replaced) return
    setReplaced(canSubmit ? { tech: selectedTech, de: selectedDe, text } : null)
    applyStack(replaced)
    fromPreset.current = false
    // With nothing to swap back the button goes away, so focus needs another home.
    if (!canSubmit) headingRef.current?.focus()
  }

  // Shared "reset and run the analysis theater" transition. Bumping analysisId
  // remounts <Typewriter> so the roast always types fresh — no stale-tail flash.
  const startThinking = () => {
    setProgress(0)
    setVerdict(null)
    setCopyState('idle')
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
    keepStack()
    applyStack({ tech: new Set(preset.tech), de: new Set(preset.de ?? []), text: '' })
    fromPreset.current = true
    startThinking()
  }

  // Copy the verdict as a monospace report for pasting into Slack/Discord.
  const copyReport = async () => {
    if (!verdict || !tierMeta) return
    try {
      await navigator.clipboard.writeText(buildReport(verdict, tierMeta, APP_URL))
      setCopyState('copied')
      setTimeout(() => setCopyState('idle'), 2000)
    } catch {
      setCopyState('failed') // shows the report to copy by hand
    }
    trackEvent('result_shared')
  }

  const editStack = () => {
    returnFocus.current = headingRef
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
      keepStack()
      applyStack({ tech: new Set(), de: new Set(), text: '' })
      fromPreset.current = false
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
      className="oe-root relative flex-1 px-3 py-8 sm:px-4 sm:py-12"
      style={{ backgroundColor: BG, color: GREEN, fontFamily: MONO }}
    >
      {/* CRT scanline wash + vignette — purely cosmetic, non-interactive */}
      <div className="oe-scanlines pointer-events-none absolute inset-0 z-0" />

      <div className="relative z-10 mx-auto max-w-3xl">
        {/* Terminal window */}
        <div className="overflow-hidden border" style={{ borderColor: FAINT, backgroundColor: PANEL }}>
          {/* Title bar */}
          <div
            aria-hidden="true"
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
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="text-2xl font-bold tracking-tight outline-none sm:text-4xl"
              style={{ color: GREEN }}
            >
              <span aria-hidden="true" style={{ color: DIM }}>
                ${' '}
              </span>
              over-engineered
              <span style={{ color: AMBER }}>?</span>
            </h1>
            <p className="mt-2 mb-5 text-xs text-pretty sm:text-sm" style={{ color: DIM }}>
              <span aria-hidden="true">{'// '}</span>
              pick the tech in your stack. the algorithm decides if{' '}
              <span className="sm:block">
                <span aria-hidden="true" className="hidden sm:inline">
                  {'// '}
                </span>
                you're building a product or a monument to your résumé.
              </span>
            </p>

            {/* ── FORM ─────────────────────────────────────────────── */}
            {view === 'form' && (
              <div className="space-y-6">
                {/* Presets — one-click instant verdicts */}
                <div>
                  <h2 className="mb-2 text-xs tracking-widest uppercase" style={{ color: DIM }}>
                    <span aria-hidden="true"># </span>load a preset
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => loadPreset(p)}
                        className="oe-cmd border px-3 py-1.5 text-xs font-bold tracking-wide transition"
                        style={{ borderColor: FAINT, color: DIM }}
                      >
                        <span aria-hidden="true" style={{ opacity: 0.6 }}>
                          ${' '}
                        </span>
                        load {p.id}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs" style={{ color: DIM }}>
                  <output>
                    <span style={{ color: GREEN }}>{selectedTech.size + selectedDe.size}</span> selected
                  </output>
                  {replaced && <CmdButton label="restore previous stack" color={DIM} onClick={restoreStack} />}
                </div>

                {GROUP_LABELS.map(({ key, label }) => (
                  <fieldset key={key}>
                    <legend className="mb-2 text-xs tracking-widest uppercase" style={{ color: DIM }}>
                      <span aria-hidden="true"># </span>
                      {label}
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
                    <span aria-hidden="true"># </span>signs of restraint (subtract points)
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
                    <span aria-hidden="true"># </span>…or describe it in your own words
                  </label>
                  <div className="flex border" style={{ borderColor: DIM, backgroundColor: BG }}>
                    <span
                      aria-hidden="true"
                      className="px-3 py-3 text-base select-none sm:text-sm"
                      style={{ color: AMBER }}
                    >
                      &gt;
                    </span>
                    <textarea
                      id="stack-text"
                      value={text}
                      onChange={(e) => {
                        fromPreset.current = false
                        setText(e.target.value)
                      }}
                      rows={3}
                      maxLength={MAX_CHARS}
                      spellCheck={false}
                      placeholder="we run nine microservices on k8s with kafka, event sourcing, a vector db..."
                      className="oe-field w-full min-w-0 resize-none bg-transparent py-3 pr-3 text-base sm:text-sm"
                      style={{ color: GREEN, fontFamily: MONO }}
                    />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs" style={{ color: DIM }}>
                    <span>
                      {text.length}/{MAX_CHARS} chars
                    </span>
                    <output className="flex flex-wrap gap-x-4 gap-y-1">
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
                    </output>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={run}
                  disabled={!canSubmit}
                  className="oe-btn w-full border px-5 py-3 text-left text-sm font-bold tracking-wide transition disabled:cursor-not-allowed disabled:opacity-30"
                  style={{ borderColor: GREEN, color: GREEN }}
                >
                  <span aria-hidden="true" style={{ color: DIM }}>
                    ${' '}
                  </span>
                  ./analyze --stack
                  <span aria-hidden="true" className="oe-cursor">
                    ▋
                  </span>
                </button>

                {/* Easter-egg shell */}
                <form onSubmit={runCommand} className="pt-1">
                  <div className="flex border" style={{ borderColor: DIM, backgroundColor: BG }}>
                    <span
                      aria-hidden="true"
                      className="px-3 py-2 text-base select-none sm:text-sm"
                      style={{ color: GREEN }}
                    >
                      $
                    </span>
                    <input
                      ref={shellRef}
                      value={cmd}
                      onChange={(e) => setCmd(e.target.value)}
                      spellCheck={false}
                      autoComplete="off"
                      placeholder="try: man over-engineered"
                      aria-label="terminal command"
                      className="oe-field w-full min-w-0 bg-transparent py-2 pr-3 text-base sm:text-sm"
                      style={{ color: GREEN, fontFamily: MONO }}
                    />
                  </div>
                  {/* Always mounted, so screen readers hear the reply when its text changes. */}
                  <output className="mt-1 block text-xs" style={{ color: DIM }}>
                    {cmdMsg}
                  </output>
                </form>
              </div>
            )}

            {/* ── MAN PAGE (easter egg) ────────────────────────────── */}
            {view === 'man' && (
              <section ref={viewRef} tabIndex={-1} aria-label="Manual page" className="text-sm outline-none">
                <Prompt>man over-engineered</Prompt>
                <div className="mt-3">
                  <ManColumns parts={MAN_HEADER} />
                  <div className="mt-4 space-y-4">
                    {MAN_SECTIONS.map((s) => (
                      <div key={s.heading}>
                        <h3 className="font-bold tracking-widest uppercase" style={{ color: GREEN }}>
                          {s.heading}
                        </h3>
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
                  <div className="mt-5">
                    <ManColumns parts={MAN_FOOTER} />
                  </div>
                </div>
                <div className="mt-5">
                  <CmdButton label=":q (back)" color={GREEN} onClick={closeMan} />
                </div>
                <p className="mt-3 text-xs" style={{ color: DIM }}>
                  <span aria-hidden="true">{'// '}</span>press q or esc to quit
                </p>
              </section>
            )}

            {/* ── THINKING ─────────────────────────────────────────── */}
            {view === 'thinking' && (
              <section ref={viewRef} tabIndex={-1} aria-label="Analyzing your stack" className="text-sm outline-none">
                <Prompt>./analyze --stack</Prompt>
                <div className="mt-2 space-y-1">
                  {STAGES.map((s, i) => {
                    if (i > stageIndex) return null
                    const done = i < stageIndex
                    return (
                      <div key={s}>
                        <span aria-hidden="true" style={{ color: done ? GREEN : AMBER }}>
                          {done ? '[✓]' : '[*]'}
                        </span>{' '}
                        <span style={{ color: done ? DIM : GREEN }}>
                          {s}
                          {done ? '... done' : '...'}
                        </span>
                      </div>
                    )
                  })}
                </div>
                <div className="mt-4" style={{ color: GREEN }}>
                  <span aria-hidden="true">[{gauge(progress)}] </span>
                  {Math.round(progress)}%
                </div>
                <div className="mt-1 text-xs" style={{ color: DIM }}>
                  stage {stageIndex + 1}/{STAGES.length}
                </div>
              </section>
            )}

            {/* ── RESULT ───────────────────────────────────────────── */}
            {view === 'result' && verdict && tierMeta && (
              <section
                ref={viewRef}
                tabIndex={-1}
                aria-label={`Verdict: ${verdict.score} out of 100. ${tierMeta.headline}`}
                className="text-sm outline-none"
              >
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
                  <div aria-hidden="true" className="mt-3 text-xs sm:text-sm" style={{ color: tierMeta.color }}>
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
                  <span aria-hidden="true" style={{ color: DIM }}>
                    #{' '}
                  </span>
                  <Typewriter key={analysisId} text={verdict.roast} />
                </p>

                {/* What you actually need */}
                <div className="mt-5">
                  <Prompt>cat what_you_actually_need.txt</Prompt>
                  <ul className="mt-2 space-y-1">
                    {tierMeta.needs.map((n) => (
                      <li key={n} style={{ color: GREEN }}>
                        <span aria-hidden="true" style={{ color: AMBER }}>
                          -{' '}
                        </span>
                        {n}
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
                          <span aria-hidden="true">{'// '}</span>
                          {`clamped from ${verdict.rawTotal} — `}
                          {verdict.rawTotal > 100 ? 'we ran out of scale' : 'restraint floored it at zero'}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                  <CmdButton
                    label={copyState === 'copied' ? 'copied ✓' : 'copy ascii'}
                    color={copyState === 'copied' ? AMBER : GREEN}
                    onClick={copyReport}
                  />
                  <CmdButton label="share on x" color={GREEN} onClick={() => onShare('x')} />
                  <CmdButton label="share on threads" color={GREEN} onClick={() => onShare('threads')} />
                  <CmdButton label="./analyze --edit" color={DIM} onClick={editStack} />
                </div>

                <output className="block text-xs" style={{ color: AMBER }}>
                  {copyState === 'copied' && <span className="sr-only">report copied to the clipboard</span>}
                  {copyState === 'failed' && (
                    <span className="mt-3 block">your browser blocked the clipboard. copy the report below.</span>
                  )}
                </output>
                {copyState === 'failed' && (
                  <textarea
                    readOnly
                    aria-label="verdict report"
                    rows={12}
                    value={buildReport(verdict, tierMeta, APP_URL)}
                    onFocus={(e) => e.currentTarget.select()}
                    className="mt-2 w-full border p-3 text-base sm:text-sm"
                    style={{ borderColor: DIM, backgroundColor: BG, color: GREEN, fontFamily: MONO }}
                  />
                )}
              </section>
            )}
          </div>
        </div>

        {/* Footer disclaimer + soft CTA — shown on thinking/result (the man
            page carries its own SEE ALSO, so skip it there) */}
        {(view === 'thinking' || view === 'result') && (
          <p className="mt-6 text-xs leading-relaxed" style={{ color: DIM, fontFamily: MONO }}>
            <span aria-hidden="true">{'// '}</span>
            this is for fun. the algorithm has never met your constraints.{' '}
            <span className="sm:block">
              <span aria-hidden="true" className="hidden sm:inline">
                {'// '}
              </span>
              if your stack is genuinely a monument and you want the version{' '}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              {'// '}
            </span>
            that just ships:{' '}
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
        @media (hover: hover) {
          .oe-btn:not(:disabled):hover {
            background-color: ${GREEN};
            color: ${BG} !important;
          }
          .oe-cmd:hover {
            background-color: ${GREEN};
            color: ${BG} !important;
            border-color: ${GREEN} !important;
          }
        }
        .oe-btn:not(:disabled):active {
          background-color: ${GREEN};
          color: ${BG} !important;
        }
        .oe-cmd:active {
          background-color: ${GREEN};
          color: ${BG} !important;
          border-color: ${GREEN} !important;
        }
        .oe-toggle:has(:focus-visible) {
          outline: 2px solid ${GREEN};
        }
        .oe-field::placeholder {
          color: ${DIM};
        }
        .oe-cursor {
          margin-left: 2px;
          /* Five one-second blinks: nothing keeps blinking past 5s. */
          animation: oe-blink 1s steps(1) 5;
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
  // The untyped rest is laid out but invisible, so the page below does not shift. Screen readers get it whole.
  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.slice(0, n)}
        {n < text.length && (
          <span className="relative">
            <span className="oe-cursor absolute">▋</span>
          </span>
        )}
        <span className="invisible">{text.slice(n)}</span>
      </span>
    </>
  )
}

// The three columns of a man page header or footer, wrapping when they do not fit.
function ManColumns({ parts }: { parts: string[] }) {
  const [left, centre, right] = parts
  return (
    <div className="flex flex-wrap justify-between gap-x-4 text-xs" style={{ color: DIM }}>
      <span>{left}</span>
      <span>{centre}</span>
      <span>{right}</span>
    </div>
  )
}

// A shell prompt line: green "$" + dimmed command text. It titles the section under it.
function Prompt({ children }: { children: ReactNode }) {
  return (
    <h2 style={{ color: DIM }}>
      <span aria-hidden="true" style={{ color: GREEN }}>
        ${' '}
      </span>
      {children}
    </h2>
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
      <span className="min-w-0">
        <span className={emphasis ? 'font-bold tracking-widest uppercase' : undefined} style={{ color: labelColor }}>
          {label}
        </span>
        {note && (
          <span className="block sm:inline" style={{ color: DIM }}>
            {' '}
            <span aria-hidden="true"># </span>
            {note}
          </span>
        )}
      </span>
      <span
        aria-hidden="true"
        className="mt-2.5 min-w-4 flex-1 self-start border-b border-dotted sm:mt-0 sm:self-center"
        style={{ borderColor: FAINT }}
      />
      <span className={emphasis ? 'font-bold' : undefined} style={{ color: valueColor }}>
        {value}
      </span>
    </div>
  )
}

// A single TUI checkbox row: [ ] / [x] label, points badge, dimmed joke note. A native checkbox carries the
// state; the brackets only draw it.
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
  const id = useId()
  return (
    <label className="oe-toggle relative flex cursor-pointer items-start gap-2 py-1 text-sm">
      <input
        type="checkbox"
        className="sr-only"
        checked={checked}
        onChange={onToggle}
        aria-labelledby={`${id}-label ${id}-badge`}
        aria-describedby={note ? `${id}-note` : undefined}
      />
      <span aria-hidden="true" className="whitespace-pre" style={{ color: checked ? GREEN : DIM }}>
        [{checked ? 'x' : ' '}]
      </span>
      <span className="flex-1">
        <span id={`${id}-label`} style={{ color: checked ? GREEN : LABEL }}>
          {label}
        </span>{' '}
        <span id={`${id}-badge`} style={{ color: badgeColor }}>
          {badge}
        </span>
        {note && (
          <span id={`${id}-note`} className="block sm:inline" style={{ color: DIM }}>
            {' '}
            {note}
          </span>
        )}
      </span>
    </label>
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
      <span aria-hidden="true" style={{ opacity: 0.6 }}>
        ${' '}
      </span>
      {label}
    </button>
  )
}
