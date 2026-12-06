// NotFoundPage.tsx: shown for any address the app doesn't know, e.g. /practise.
// Without it the page would just be empty, which looks like the app is broken.
import { Link } from 'react-router'
import { useI18n } from '../i18n/context'

export function NotFoundPage() {
  const { t } = useI18n()
  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 text-center">
      <h2 className="text-lg font-semibold">{t('notFound.title')}</h2>
      <p className="mt-2 text-slate-600">{t('notFound.text')}</p>
      <Link
        to="/practice"
        className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
      >
        {t('notFound.back')}
      </Link>
    </section>
  )
}
