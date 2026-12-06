// App.tsx: the top-level component. It provides the language to everything
// inside it, draws the header with the navigation and the language switch,
// and decides which page to show for the current URL.
//
// Routing: every page has its own address (/practice, /calculator), so you can
// bookmark a page, share a link, and use the browser's Back button.
// React Router reads the address bar and tells us which page matches.
// It does NOT reload the page: clicking a <Link> only changes the URL and
// re-renders, which is why this is called "client-side routing".
//
// The router itself (<BrowserRouter>) is added in main.tsx, not here.
// That way the tests can wrap App in a <MemoryRouter> instead, a router
// that keeps its "address bar" in memory and can start at any URL.
import { useEffect } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation, useMatch } from 'react-router'
import { useI18n } from './i18n/context'
import { I18nProvider } from './i18n/I18nProvider'
import type { MessageKey } from './i18n/en'
import { LANGUAGES, LANGUAGE_NAMES } from './i18n/translate'
import { CalculatorPage } from './pages/CalculatorPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { PracticePage } from './pages/PracticePage'

/** Each address and the text used for its link and browser-tab title. */
const PAGES: { path: string; label: MessageKey }[] = [
  { path: '/practice', label: 'nav.practice' },
  { path: '/calculator', label: 'nav.calculator' },
]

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
  // useMatch returns an object when the current URL matches the pattern, else null.
  const onPractice = useMatch('/practice') !== null
  const onCalculator = useMatch('/calculator') !== null

  useDocumentTitle()

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <h1 className="text-xl font-bold">
            <Link to="/">{t('app.title')}</Link>
          </h1>
          <nav className="flex gap-2">
            {PAGES.map((page) => (
              <NavItem key={page.path} to={page.path}>
                {t(page.label)}
              </NavItem>
            ))}
          </nav>
          <LanguageSwitch />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-8">
        {/* Practice and Calculator stay mounted and are only hidden when you
            are on another page. That way your current task (or the address
            you typed into the Calculator) isn't lost when you switch pages. */}
        <div hidden={!onPractice}>
          <PracticePage />
        </div>
        <div hidden={!onCalculator}>
          <CalculatorPage />
        </div>

        {/* Routes picks the FIRST <Route> whose path matches the URL. */}
        <Routes>
          {/* Until the landing page exists (step A4), "/" goes to Practice.
              `replace` swaps the history entry, so Back doesn't loop to "/". */}
          <Route path="/" element={<Navigate to="/practice" replace />} />
          {/* These two pages are drawn above, so their routes draw nothing.
              They still need a route here, or "*" below would match them. */}
          <Route path="/practice" element={null} />
          <Route path="/calculator" element={null} />
          {/* "*" matches any address that nothing above matched. */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
    </div>
  )
}

/**
 * Sets the browser tab's title, e.g. "Calculator · SubnetLab".
 * A good title helps you find the tab, and screen readers announce it.
 */
function useDocumentTitle() {
  const { t } = useI18n()
  const { pathname } = useLocation()
  const page = PAGES.find((p) => p.path === pathname)
  const title = page
    ? t('app.pageTitle', { page: t(page.label) })
    : pathname === '/'
      ? t('app.title') // only for the moment before the redirect to /practice
      : t('app.pageTitle', { page: t('notFound.title') })

  useEffect(() => {
    document.title = title
  }, [title])
}

/**
 * A link in the main navigation. NavLink is a <Link> that knows whether it
 * points to the current page: it then sets aria-current="page" (screen readers
 * say "current page") and passes isActive to className, which we use for the style.
 */
function NavItem({ to, children }: { to: string; children: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `rounded-md px-3 py-1.5 text-sm font-medium ${
          isActive ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
        }`
      }
    >
      {children}
    </NavLink>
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
