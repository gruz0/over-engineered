import { OverEngineered } from './components/over-engineered'
import { AUTHOR_URL, REPOSITORY_URL, SAY42_URL } from './lib/site'
import { BG, DIM, GREEN } from './lib/theme'

export default function App() {
  return (
    <div className="flex min-h-screen flex-col" style={{ backgroundColor: BG, color: GREEN }}>
      <main className="flex flex-1 flex-col">
        <OverEngineered />
      </main>

      <footer className="px-4 pb-8 text-center font-mono text-xs" style={{ color: DIM }}>
        <p>
          Built by{' '}
          <a
            href={AUTHOR_URL}
            className="underline underline-offset-2 transition hover:opacity-70"
            style={{ color: GREEN }}
          >
            Alexander Kadyrov
          </a>{' '}
          ·{' '}
          <a
            href={REPOSITORY_URL}
            className="underline underline-offset-2 transition hover:opacity-70"
            style={{ color: GREEN }}
          >
            Source on GitHub
          </a>
        </p>
        <p className="mt-2">
          Also by Alexander:{' '}
          <a
            href={SAY42_URL}
            className="underline underline-offset-2 transition hover:opacity-70"
            style={{ color: GREEN }}
          >
            Say42
          </a>
          , post on social media every day, even when your week gets busy.
        </p>
      </footer>
    </div>
  )
}
