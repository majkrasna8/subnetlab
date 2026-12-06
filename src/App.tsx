// App.tsx: the top-level component. It draws the header with the two tabs
// and decides which page to show.
//
// We don't use a router library. With only two pages, one piece of state
// ("which tab is active?") is enough and easier to follow.
import { useState, type ReactNode } from 'react'
import { t } from './i18n/t'
import { CalculatorPage } from './pages/CalculatorPage'
import { PracticePage } from './pages/PracticePage'

// A union type: `page` can only ever be one of these two strings.
// TypeScript reports an error if we mistype one, e.g. 'calculater'.
type Page = 'practice' | 'calculator'

export default function App() {
  // useState returns [current value, function to change it].
  // Calling setPage makes React re-render App with the new value.
  const [page, setPage] = useState<Page>('practice')

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center gap-6 px-4 py-3">
          <h1 className="text-xl font-bold">{t('app.title')}</h1>
          <nav className="flex gap-2">
            <TabButton active={page === 'practice'} onClick={() => setPage('practice')}>
              {t('nav.practice')}
            </TabButton>
            <TabButton active={page === 'calculator'} onClick={() => setPage('calculator')}>
              {t('nav.calculator')}
            </TabButton>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        {/* Both pages stay mounted and the inactive one is only hidden.
            That way your current task isn't lost when you peek at the Calculator. */}
        <div hidden={page !== 'practice'}>
          <PracticePage />
        </div>
        <div hidden={page !== 'calculator'}>
          <CalculatorPage />
        </div>
      </main>
    </div>
  )
}

// A small reusable button for the tabs. `children` is whatever is written
// between <TabButton> and </TabButton>.
function TabButton(props: { active: boolean; onClick: () => void; children: ReactNode }) {
  const base = 'rounded-md px-3 py-1.5 text-sm font-medium'
  const look = props.active ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
  return (
    <button
      type="button"
      className={`${base} ${look}`}
      aria-pressed={props.active} // tells screen readers which tab is selected
      onClick={props.onClick}
    >
      {props.children}
    </button>
  )
}
