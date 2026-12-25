import { ArrowLeft, Compass } from 'lucide-react'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { Layout } from './components/Layout.tsx'
import { HistoryPage } from './features/history/HistoryPage.tsx'
import { PrivacyPage } from './features/report/PrivacyPage.tsx'
import { ReportPage } from './features/report/ReportPage.tsx'
import { ResultPage } from './features/report/ResultPage.tsx'
import { LocaleProvider } from './i18n/LocaleContext.tsx'
import { useLocale } from './i18n/locale-context.ts'

function NotFound() {
  const { t } = useLocale()
  return (
    <div className="mx-auto max-w-md rounded-3xl border border-ink-900/10 bg-white px-6 py-12 text-center shadow-sm">
      <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-ink-50 text-ink-700">
        <Compass aria-hidden="true" className="size-7" />
      </span>
      <h1
        tabIndex={-1}
        className="mt-5 text-2xl font-bold tracking-tight text-ink-950 focus:outline-none"
      >
        {t('common.notFound')}
      </h1>
      <Link
        to="/"
        className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-ink-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('common.backHome')}
      </Link>
    </div>
  )
}

function App() {
  return (
    <LocaleProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<ReportPage />} />
            <Route path="result" element={<ResultPage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </LocaleProvider>
  )
}

export default App
