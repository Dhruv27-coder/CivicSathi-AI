import { ExternalLink, Landmark, ListChecks, MoveUpRight } from 'lucide-react'
import type { Locale, Routing } from '../../../shared/types.ts'
import { ProvenanceTag } from '../../components/ProvenanceTag.tsx'
import { useLocale } from '../../i18n/locale-context.ts'
import { formatDisplayDate } from '../../lib/format.ts'
import { isHttpUrl } from '../../lib/guards.ts'

interface RoutingCardProps {
  routing: Routing
  contentLocale: Locale
}

/** Curated routing block. Same verified data for AI and manual results. */
export function RoutingCard({ routing, contentLocale }: RoutingCardProps) {
  const { locale, t } = useLocale()
  const portalUrl = routing.filingChannel.url && isHttpUrl(routing.filingChannel.url)
    ? routing.filingChannel.url
    : null

  return (
    <section
      aria-labelledby="routing-heading"
      className="space-y-6 rounded-2xl border border-verify-700/20 bg-white p-5 shadow-[0_1px_2px_rgba(11,22,38,0.04),0_16px_40px_-28px_rgba(11,22,38,0.28)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-verify-50 text-verify-800">
            <Landmark aria-hidden="true" className="size-5" />
          </span>
          <h2 id="routing-heading" className="text-lg font-bold text-ink-950">
            {t('result.routingTitle')}
          </h2>
        </div>
        <ProvenanceTag variant="verified" />
      </div>

      {routing.isGenericFallback && (
        <p className="rounded-xl border border-verify-700/20 bg-verify-50 p-4 text-[13px] leading-relaxed text-verify-900">
          {t('result.genericNote')}
        </p>
      )}

      <dl className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-ink-900/10 bg-paper/70 p-4">
          <dt className="text-xs font-semibold text-ink-600">{t('result.department')}</dt>
          <dd lang={contentLocale} className="mt-1 break-words text-base font-bold text-ink-950">
            {routing.departmentName}
          </dd>
        </div>
        <div className="rounded-xl border border-ink-900/10 bg-paper/70 p-4">
          <dt className="text-xs font-semibold text-ink-600">{t('result.office')}</dt>
          <dd lang={contentLocale} className="mt-1 break-words text-sm leading-relaxed text-ink-800">
            {routing.officeHint}
          </dd>
        </div>
      </dl>

      <div>
        <h3 className="text-base font-bold text-ink-950">{t('result.nextTitle')}</h3>
        <ol lang={contentLocale} className="mt-3 space-y-3 text-sm leading-relaxed text-ink-800">
          {routing.reportingSteps.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span
                aria-hidden="true"
                className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border border-verify-700/20 bg-verify-50 text-xs font-bold tabular-nums text-verify-800"
              >
                {index + 1}
              </span>
              <span className="break-words">{step}</span>
            </li>
          ))}
        </ol>
      </div>

      <div className="rounded-xl border border-ink-900/10 bg-paper/70 p-4 sm:p-5">
        <h3 className="flex items-center gap-2 text-sm font-bold text-ink-950">
          <ListChecks aria-hidden="true" className="size-4 text-verify-700" />
          {t('result.checklistTitle')}
        </h3>
        <ul
          lang={contentLocale}
          className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-800 marker:text-saffron-600"
        >
          {routing.checklist.map((item) => (
            <li key={item} className="break-words">
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-xl border border-verify-700/20 p-4 sm:p-5">
        <h3 className="text-xs font-semibold text-ink-600">{t('result.channel')}</h3>
        <div lang={contentLocale} className="mt-1.5 space-y-1">
          <p className="break-words text-sm font-bold text-ink-950">{routing.filingChannel.name}</p>
          <p className="break-words text-sm leading-relaxed text-ink-800">
            {routing.filingChannel.note}
          </p>
        </div>
        {portalUrl && (
          <a
            href={portalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl bg-verify-800 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-verify-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600"
          >
            {t('result.openPortal')}
            <ExternalLink aria-hidden="true" className="size-4" />
            <span className="sr-only"> ({t('common.opensInNewTab')})</span>
          </a>
        )}
      </div>

      <div className="flex gap-3">
        <MoveUpRight aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-600" />
        <div className="text-sm">
          <h3 className="text-xs font-semibold text-ink-600">{t('result.escalation')}</h3>
          <p lang={contentLocale} className="mt-1 break-words leading-relaxed text-ink-800">
            {routing.escalation}
          </p>
        </div>
      </div>

      <div className="border-t border-ink-900/10 pt-4 text-xs text-ink-700">
        <p className="font-semibold text-ink-800">{t('result.sources')}</p>
        <ul lang="en" className="mt-2 space-y-1">
          {routing.sourceRefs.map((source) => (
            <li key={source.url} className="break-words">
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-6 items-center rounded text-ink-800 underline decoration-saffron-500/70 underline-offset-4 hover:text-saffron-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600"
              >
                {source.label}
                <span lang={locale} className="sr-only"> ({t('common.opensInNewTab')})</span>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-2">
          {t('result.lastVerified')}:{' '}
          <time dateTime={routing.lastVerified} className="font-medium tabular-nums text-ink-800">
            {formatDisplayDate(routing.lastVerified, locale)}
          </time>
        </p>
      </div>
    </section>
  )
}
