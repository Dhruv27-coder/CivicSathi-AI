import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import type { ComplaintDraft } from '../../../shared/types.ts'
import { useLocale } from '../../i18n/locale-context.ts'
import { LOCALE_LABELS } from '../../i18n/messages.ts'
import { formatDisplayDate } from '../../lib/format.ts'
import { isHttpUrl } from '../../lib/guards.ts'
import { printDateFor } from './print-date.ts'
import { PROVENANCE_MESSAGE_KEYS, provenanceKind } from './report-format.ts'
import { getOutcomeRouting, type StoredOutcome } from './result-storage.ts'

interface PrintSheetProps {
  outcome: StoredOutcome
  complaint: ComplaintDraft
  editedByUser: boolean
}

/**
 * Print-only sheet. Hidden on screen, shown in print. Always renders full,
 * untruncated text from the current edited draft.
 */
export function PrintSheet({ outcome, complaint, editedByUser }: PrintSheetProps) {
  const { locale, t } = useLocale()
  const [printedOn, setPrintedOn] = useState(() => new Date())

  useEffect(() => {
    const handleBeforePrint = () => {
      // Synchronous update so the printed DOM reflects the print-start date,
      // even if the page stayed open past midnight.
      flushSync(() => setPrintedOn(new Date()))
    }
    window.addEventListener('beforeprint', handleBeforePrint)
    return () => window.removeEventListener('beforeprint', handleBeforePrint)
  }, [])

  const printedDate = printDateFor(printedOn, locale)
  const contentLocale = outcome.input.locale
  const routing = getOutcomeRouting(outcome)
  const provenance = provenanceKind(outcome.kind, editedByUser)
  const provenanceLabel = t(PROVENANCE_MESSAGE_KEYS[provenance])
  const isAi = outcome.kind === 'ai'
  const portalUrl =
    routing.filingChannel.url && isHttpUrl(routing.filingChannel.url)
      ? routing.filingChannel.url
      : null

  return (
    <section className="print-only print-sheet space-y-5 text-black" aria-label={t('print.sheetTitle')}>
      <div className="print-avoid-break space-y-2 border-b border-black pb-3">
        <p className="text-sm font-semibold">{t('print.sheetTitle')}</p>
        <p lang={contentLocale} className="break-words text-xl font-bold leading-snug">
          {complaint.title}
        </p>
        <p className="text-base font-bold">
          {isAi ? t('result.bannerTitle') : t('result.manualBannerTitle')}
        </p>
        <p className="text-sm">
          {t('print.provenance')}: {provenanceLabel}
        </p>
      </div>

      <dl className="print-avoid-break grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
        <dt className="font-semibold">{t('print.preparedOn')}</dt>
        <dd>
          <time dateTime={printedDate.dateTime}>{printedDate.label}</time>
        </dd>
        <dt className="font-semibold">{t('print.language')}</dt>
        <dd lang={contentLocale}>{LOCALE_LABELS[contentLocale]}</dd>
      </dl>

      <section className="print-avoid-break space-y-2">
        <h2 className="border-b border-black pb-1 text-base font-bold">{t('result.complaintTitle')}</h2>
        <p lang={contentLocale} className="break-words text-sm leading-relaxed">
          {complaint.body}
        </p>
        <p className="break-words border-t border-black pt-2 text-sm leading-relaxed">
          <span className="font-bold">{t('result.requestedAction')}: </span>
          <span lang={contentLocale}>{complaint.requestedAction}</span>
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="border-b border-black pb-1 text-base font-bold">{t('result.routingTitle')}</h2>

        {routing.isGenericFallback && (
          <p className="border border-black p-2 text-xs leading-relaxed">
            {t('result.genericNote')}
          </p>
        )}

        <dl className="space-y-1 text-sm">
          <div>
            <dt className="font-bold">{t('result.department')}</dt>
            <dd lang={contentLocale} className="break-words">
              {routing.departmentName}
            </dd>
          </div>
          <div>
            <dt className="font-bold">{t('result.office')}</dt>
            <dd lang={contentLocale} className="break-words">
              {routing.officeHint}
            </dd>
          </div>
        </dl>

        <div className="print-avoid-break">
          <h3 className="text-sm font-bold">{t('result.nextTitle')}</h3>
          <ol lang={contentLocale} className="mt-1 list-decimal space-y-1 pl-5 text-sm leading-relaxed">
            {routing.reportingSteps.map((step) => (
              <li key={step} className="break-words">
                {step}
              </li>
            ))}
          </ol>
        </div>

        <div className="print-avoid-break">
          <h3 className="text-sm font-bold">{t('result.checklistTitle')}</h3>
          <ul lang={contentLocale} className="mt-1 list-disc space-y-1 pl-5 text-sm leading-relaxed">
            {routing.checklist.map((item) => (
              <li key={item} className="break-words">
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="print-avoid-break space-y-1 text-sm">
          <h3 className="font-bold">{t('result.channel')}</h3>
          <p lang={contentLocale} className="break-words font-semibold">
            {routing.filingChannel.name}
          </p>
          <p lang={contentLocale} className="break-words leading-relaxed">
            {routing.filingChannel.note}
          </p>
          {portalUrl && <p className="break-all text-xs">{portalUrl}</p>}
        </div>

        <div className="print-avoid-break text-sm">
          <h3 className="font-bold">{t('result.escalation')}</h3>
          <p lang={contentLocale} className="break-words leading-relaxed">
            {routing.escalation}
          </p>
        </div>

        <div className="print-avoid-break space-y-1 text-xs">
          <h3 className="text-sm font-bold">{t('result.sources')}</h3>
          <ul lang="en" className="space-y-0.5 pl-4">
            {routing.sourceRefs.map((source) => (
              <li key={source.url} className="break-words">
                {source.label} — {source.url}
              </li>
            ))}
          </ul>
          <p>
            {t('result.lastVerified')}:{' '}
            <time dateTime={routing.lastVerified}>
              {formatDisplayDate(routing.lastVerified, locale)}
            </time>
          </p>
        </div>
      </section>

      <div className="print-avoid-break space-y-1 border-t border-black pt-3 text-sm">
        <p className="font-bold">
          {isAi ? t('result.bannerTitle') : t('result.manualBannerTitle')}
        </p>
        <p>{t('print.footer')}</p>
      </div>
    </section>
  )
}
