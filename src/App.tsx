// App.tsx: the top-level component. It provides the language to everything
// inside it, draws the header with the tabs and the language switch, and
// decides which page to show.
//
// We don't use a router library. With only two pages, one piece of state
// ("which tab is active?") is enough and easier to follow.
import { useState, type ReactNode } from 'react'
import { useI18n } from './i18n/context'
import { I18nProvider } from './i18n/I18nProvider'
import { LANGUAGES, LANGUAGE_NAMES } from './i18n/translate'
import { CalculatorPage } from './pages/CalculatorPage'
import { PracticePage } from './pages/PracticePage'

// A union type: `page` can only ever be one of these two strings.
// TypeScript reports an error if we mistype one, e.g. 'calculater'.
type Page = 'practice' | 'calculator'

export default function App() {
  // The provider must be ABOVE every component that calls useI18n(),
  // so App only wraps; the real content is in AppShell.
  return (
    <I18nProvider>
      <AppShell />
    </I18nProvider>
  )
}

function AppShell() {
  const { t } = useI18n()
  // useState returns [current value, function to change it].
  // Calling setPage makes React re-render with the new value.
  const [page, setPage] = useState<Page>('practice')

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <h1 className="text-xl font-bold">{t('app.title')}</h1>
          <nav className="flex gap-2">
            <TabButton active={page === 'practice'} onClick={() => setPage('practice')}>
              {t('nav.practice')}
            </TabButton>
            <TabButton active={page === 'calculator'} onClick={() => setPage('calculator')}>
              {t('nav.calculator')}
            </TabButton>
          </nav>
          <LanguageSwitch />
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

/** "SL | EN" buttons. Each button's accessible name is the language's own name. */
function LanguageSwitch() {
  const { lang, setLang, t } = useI18n()
  return (
    <div role="group" aria-label={t('lang.label')} className="ml-auto flex overflow-hidden rounded-md border border-slate-300">
      {LANGUAGES.map((code) => (
        <button
          key={code}
          type="button"
          aria-pressed={lang === code}
          aria-label={LANGUAGE_NAMES[code]}
          // lang on the button: a screen reader reads "Slovenščina" with Slovenian pronunciation
          lang={code}
          onClick={() => setLang(code)}
          className={`px-2.5 py-1 text-xs font-semibold uppercase ${
            lang === code ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
          }`}
        >
          {code}
        </button>
      ))}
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
