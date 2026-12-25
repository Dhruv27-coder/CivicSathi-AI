import { Globe, Landmark } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { DATA_LAST_VERIFIED, TRANSLATIONS_REVIEWED } from '../../shared/data-meta.ts'
import { LOCALES, type Locale } from '../../shared/types.ts'
import { useLocale } from '../i18n/locale-context.ts'
import { LOCALE_LABELS, type MessageKey } from '../i18n/messages.ts'

const ROUTE_TITLE_KEYS: Record<string, MessageKey> = {
  '/': 'route.report',
  '/result': 'route.result',
  '/privacy': 'route.privacy',
  '/history': 'route.history',
}

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'inline-flex min-h-11 items-center border-b-2 px-2.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600',
    isActive
      ? 'border-saffron-600 font-semibold text-ink-950'
      : 'border-transparent font-medium text-ink-700 hover:border-ink-900/25 hover:text-ink-950',
  ].join(' ')

export function Layout() {
  const { locale, setLocale, t } = useLocale()
  const location = useLocation()
  const previousPath = useRef(location.pathname)

  const titleKey = ROUTE_TITLE_KEYS[location.pathname] ?? 'route.notFound'

  useEffect(() => {
    document.title = `${t(titleKey)} — ${t('app.name')}`
  }, [t, titleKey])

  // Move focus to the page heading and scroll to top on client-side navigation,
  // but never on the first load.
  useEffect(() => {
    if (previousPath.current === location.pathname) return
    previousPath.current = location.pathname
    window.scrollTo(0, 0)
    const heading = document.querySelector<HTMLElement>('#main h1')
    heading?.focus({ preventScroll: true })
  }, [location.pathname])

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink-950">
      <a
        href="#main"
        className="no-print sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink-950 focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-500"
      >
        {t('nav.skipToContent')}
      </a>

      <header className="no-print sticky top-0 z-30 border-b border-ink-900/10 bg-paper">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <NavLink
            to="/"
            className="inline-flex min-h-11 items-center gap-2.5 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-ink-950 text-saffron-400 shadow-sm">
              <Landmark aria-hidden="true" className="size-5" />
            </span>
            <span className="text-lg font-bold tracking-tight text-ink-950">{t('app.name')}</span>
          </NavLink>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <nav aria-label={t('nav.primary')} className="flex flex-wrap items-center gap-1">
              <NavLink to="/" end className={navLinkClass}>
                {t('nav.newReport')}
              </NavLink>
              <NavLink to="/history" className={navLinkClass}>
                {t('nav.history')}
              </NavLink>
              <NavLink to="/privacy" className={navLinkClass}>
                {t('nav.privacy')}
              </NavLink>
            </nav>

            <label className="ml-1 flex items-center gap-1.5 rounded-lg border border-ink-900/15 bg-white px-2 text-ink-700 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-saffron-600">
              <Globe aria-hidden="true" className="size-4 shrink-0" />
              <span className="sr-only">{t('form.language')}</span>
              <select
                value={locale}
                onChange={(event) => setLocale(event.target.value as Locale)}
                lang={locale}
                className="min-h-11 cursor-pointer bg-transparent py-1.5 pr-0.5 text-sm font-semibold text-ink-900 focus:outline-none"
              >
                {LOCALES.map((option) => (
                  <option key={option} value={option} lang={option}>
                    {LOCALE_LABELS[option]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      </header>

      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 focus:outline-none sm:px-6 sm:py-10"
      >
        <Outlet />
      </main>

      <footer className="no-print border-t border-ink-900/10 bg-ink-950 text-paper">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-start md:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="grid size-9 place-items-center rounded-lg bg-white/10 text-saffron-400">
              <Landmark aria-hidden="true" className="size-4" />
            </span>
            <div>
              <p className="text-sm font-bold">{t('app.name')}</p>
              <p className="mt-0.5 text-xs text-paper/70">{t('footer.disclaimer')}</p>
            </div>
          </div>
          <div className="space-y-1 text-xs text-paper/70 md:max-w-sm md:text-right">
            <p>
              {t('footer.dataNote')}: <time dateTime={DATA_LAST_VERIFIED}>{DATA_LAST_VERIFIED}</time>
            </p>
            {!TRANSLATIONS_REVIEWED && <p>{t('footer.translationNote')}</p>}
          </div>
        </div>
      </footer>
    </div>
  )
}
