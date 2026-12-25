import {
  ArrowLeft,
  BookOpenCheck,
  Database,
  FileCheck2,
  Gauge,
  HardDrive,
  Send,
} from 'lucide-react'
import { Link } from 'react-router'
import { useLocale } from '../../i18n/locale-context.ts'
import type { MessageKey } from '../../i18n/messages.ts'

const SECTIONS: { icon: typeof Send; heading: MessageKey; body: MessageKey }[] = [
  { icon: Send, heading: 'privacy.h1', body: 'privacy.p1' },
  { icon: Database, heading: 'privacy.h2', body: 'privacy.p2' },
  { icon: Gauge, heading: 'privacy.h3', body: 'privacy.p3' },
  { icon: BookOpenCheck, heading: 'privacy.h4', body: 'privacy.p4' },
  { icon: FileCheck2, heading: 'privacy.h5', body: 'privacy.p5' },
  { icon: HardDrive, heading: 'privacy.h6', body: 'privacy.p6' },
]

export function PrivacyPage() {
  const { t } = useLocale()

  return (
    <div className="mx-auto max-w-3xl space-y-7">
      <header className="space-y-3">
        <h1
          tabIndex={-1}
          className="text-3xl font-bold tracking-tight text-ink-950 focus:outline-none sm:text-4xl"
        >
          {t('privacy.title')}
        </h1>
        <p className="text-base leading-relaxed text-ink-700">{t('privacy.shortBody')}</p>
      </header>

      <div className="overflow-hidden rounded-3xl border border-ink-900/10 bg-white shadow-[0_1px_2px_rgba(11,22,38,0.04),0_16px_40px_-28px_rgba(11,22,38,0.28)]">
        {SECTIONS.map((section) => {
          const Icon = section.icon
          return (
            <section
              key={section.body}
              className="grid gap-3 p-5 sm:grid-cols-[auto_1fr] sm:gap-5 sm:p-7 [&+&]:border-t [&+&]:border-ink-900/10"
            >
              <span className="grid size-10 place-items-center rounded-xl bg-ink-50 text-ink-800">
                <Icon aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-ink-950">{t(section.heading)}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-800">{t(section.body)}</p>
              </div>
            </section>
          )
        })}
      </div>

      <Link
        to="/"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg text-sm font-semibold text-ink-900 underline decoration-saffron-500 decoration-2 underline-offset-4 hover:text-saffron-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        {t('common.backHome')}
      </Link>
    </div>
  )
}
