import {
  AlertTriangle,
  ArrowLeft,
  Check,
  FileText,
  Info,
  Printer,
  RotateCcw,
  Save,
  ShieldAlert,
  Sparkles,
} from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import type { ComplaintDraft, Severity } from '../../../shared/types.ts'
import { CopyButton } from '../../components/CopyButton.tsx'
import { ProvenanceTag } from '../../components/ProvenanceTag.tsx'
import { Alert, Button } from '../../components/ui.tsx'
import { useLocale } from '../../i18n/locale-context.ts'
import { LOCALE_LABELS } from '../../i18n/messages.ts'
import { formatMessage } from '../../lib/format.ts'
import { DraftEditor } from './DraftEditor.tsx'
import { historySaveState, savedHistorySignature } from './history-save-status.ts'
import { PrintSheet } from './PrintSheet.tsx'
import { RoutingCard } from './RoutingCard.tsx'
import { buildComplaintText, provenanceKind } from './report-format.ts'
import {
  clearInput,
  clearResult,
  getOutcomeComplaint,
  getOutcomeRouting,
  resolveResultState,
  routeRequestsPrint,
  saveInput,
  saveResult,
  withOutcomeComplaint,
  type StoredOutcome,
} from './result-storage.ts'
import { loadHistory, saveOutcomeToHistory } from '../history/history-storage.ts'

const SEVERITY_STYLES: Record<Severity, string> = {
  low: 'border-slate-300 bg-slate-100 text-slate-800',
  medium: 'border-amber-300 bg-amber-100 text-amber-950',
  high: 'border-red-300 bg-red-100 text-red-950',
}

const CARD_SHADOW =
  'shadow-[0_1px_2px_rgba(11,22,38,0.04),0_16px_40px_-28px_rgba(11,22,38,0.28)]'

export function ResultPage() {
  const { locale, t } = useLocale()
  const navigate = useNavigate()
  const location = useLocation()
  const printHintId = useId()
  const retryHintId = useId()
  const printRequestedRef = useRef(routeRequestsPrint(location.state))

  const [initial] = useState(() => resolveResultState(location.state))

  const [outcome, setOutcome] = useState<StoredOutcome | null>(initial.outcome)
  const [draft, setDraft] = useState<ComplaintDraft | null>(() =>
    initial.outcome ? getOutcomeComplaint(initial.outcome) : null,
  )
  const [editedByUser, setEditedByUser] = useState(initial.outcome?.editedByUser ?? false)
  const [persistWarning, setPersistWarning] = useState<
    'result.persistWarning' | 'result.openFormFailed' | null
  >(initial.persistenceFailed ? 'result.persistWarning' : null)
  const [savedSignature, setSavedSignature] = useState<string | null>(() => {
    const first = initial.outcome
    if (!first) return null
    return savedHistorySignature(loadHistory().items, first)
  })
  const [historyStatus, setHistoryStatus] = useState<{
    kind: 'success' | 'error'
    text: string
  } | null>(null)

  useEffect(() => {
    if (!printRequestedRef.current) return
    printRequestedRef.current = false
    window.print()
    navigate(location.pathname, { replace: true, state: null })
  }, [location.pathname, navigate])

  if (!outcome || !draft) return <Navigate to="/" replace />

  const contentLocale = outcome.input.locale
  const routing = getOutcomeRouting(outcome)
  const isAi = outcome.kind === 'ai'
  const provenance = provenanceKind(outcome.kind, editedByUser)
  const copyText = buildComplaintText(draft)
  const saveState = historySaveState(savedSignature, copyText)
  const isSaved = saveState === 'saved'
  const languageMismatch = locale !== contentLocale

  function handleDraftChange(next: ComplaintDraft) {
    if (!outcome) return
    const updated = withOutcomeComplaint(outcome, next, true)
    setOutcome(updated)
    setDraft(next)
    setEditedByUser(true)
    setHistoryStatus(null)
    const saved = saveResult(updated)
    setPersistWarning(saved ? null : 'result.persistWarning')
  }

  function handleSaveHistory() {
    if (!outcome) return
    const result = saveOutcomeToHistory(outcome)
    if (result.ok) {
      setSavedSignature(copyText)
      setHistoryStatus({ kind: 'success', text: t('result.savedStatus') })
    } else {
      setHistoryStatus({ kind: 'error', text: t('result.saveFailed') })
    }
  }

  function handleEdit() {
    if (!outcome) return
    const saved = saveInput({
      description: outcome.input.description,
      cityKey: outcome.input.cityKey,
      categoryKey: outcome.input.categoryKey,
    })
    if (!saved) {
      setPersistWarning('result.openFormFailed')
      return
    }
    navigate('/')
  }

  function handleTryAiAgain() {
    if (!outcome) return
    const saved = saveInput({
      description: outcome.input.description,
      cityKey: outcome.input.cityKey,
      categoryKey: outcome.input.categoryKey,
    })
    if (!saved) {
      setPersistWarning('result.openFormFailed')
      return
    }
    navigate('/')
  }

  function handleStartOver() {
    clearResult()
    clearInput()
    navigate('/', { replace: true })
  }

  function handlePrint() {
    window.print()
  }

  const saveLabel = isSaved
    ? t('result.savedHistory')
    : saveState === 'unsaved-changes'
      ? t('result.updateHistory')
      : t('result.saveHistory')
  const historyStatusText =
    historyStatus?.kind === 'error'
      ? historyStatus.text
      : saveState === 'unsaved-changes'
        ? t('result.unsavedChanges')
        : (historyStatus?.text ?? '')

  return (
    <>
      <article className="no-print mx-auto max-w-4xl space-y-6">
        {/* Masthead */}
        <header
          className={`overflow-hidden rounded-3xl border border-ink-900/10 bg-white ${CARD_SHADOW}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-ink-900/10 bg-ink-950 px-5 py-3.5 sm:px-8">
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-paper">
              <FileText aria-hidden="true" className="size-4 text-saffron-400" />
              {t('route.result')}
            </span>
            <ProvenanceTag variant={provenance} />
          </div>
          <div className="space-y-2 px-5 py-6 sm:px-8">
            <h1
              tabIndex={-1}
              className="text-2xl font-bold leading-tight tracking-tight text-ink-950 focus:outline-none sm:text-3xl"
            >
              {isAi ? t('result.bannerTitle') : t('result.manualBannerTitle')}
            </h1>
            <p className="max-w-3xl text-sm leading-relaxed text-ink-700 sm:text-base">
              {isAi ? t('result.bannerBody') : t('result.manualBannerBody')}
            </p>
          </div>
        </header>

        {persistWarning && (
          <Alert variant="error">
            <p>{t(persistWarning)}</p>
          </Alert>
        )}

        {languageMismatch && (
          <Alert variant="info">
            <p>
              {formatMessage(t('result.languageNote'), {
                language: LOCALE_LABELS[contentLocale],
              })}
            </p>
          </Alert>
        )}

        {!isAi && (
          <Alert variant="info">
            <p>{t('result.manualNote')}</p>
          </Alert>
        )}

        {outcome.kind === 'ai' && outcome.data.analysis.safetyRisk && (
          <section
            aria-labelledby="safety-heading"
            className="space-y-3 rounded-2xl border border-red-300 bg-red-50 p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-red-100 text-red-800">
                  <ShieldAlert aria-hidden="true" className="size-5" />
                </span>
                <h2 id="safety-heading" className="text-lg font-bold text-red-950">
                  {t('result.safetyTitle')}
                </h2>
              </div>
              <ProvenanceTag variant="ai" />
            </div>
            <p lang={contentLocale} className="break-words text-base font-semibold text-red-950">
              {outcome.data.analysis.safetyRisk}
            </p>
            <p className="text-sm leading-relaxed text-red-950/90">{t('result.safetyBody')}</p>
          </section>
        )}

        {outcome.kind === 'ai' && (
          <section
            aria-labelledby="analysis-heading"
            className={`space-y-4 rounded-2xl border border-amber-300/70 bg-white p-5 sm:p-6 ${CARD_SHADOW}`}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-800">
                  <Sparkles aria-hidden="true" className="size-5" />
                </span>
                <h2 id="analysis-heading" className="text-lg font-bold text-ink-950">
                  {t('result.analysisTitle')}
                </h2>
              </div>
              <ProvenanceTag variant="ai" />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${SEVERITY_STYLES[outcome.data.analysis.severity]}`}
              >
                <AlertTriangle aria-hidden="true" className="size-3.5" />
                {t('result.severity')}: {t(`severity.${outcome.data.analysis.severity}`)}
              </span>
              <span
                lang={contentLocale}
                className="inline-flex items-center rounded-full border border-ink-900/10 bg-ink-50 px-2.5 py-1 text-ink-800"
              >
                {routing.categoryLabel}
              </span>
            </div>

            <div className="rounded-xl border border-amber-200/70 bg-amber-50/50 p-4">
              <h3 className="text-xs font-semibold text-ink-600">{t('result.summary')}</h3>
              <p
                lang={contentLocale}
                className="mt-1.5 break-words text-sm leading-relaxed text-ink-900"
              >
                {outcome.data.analysis.issueSummary}
              </p>
            </div>

            {outcome.data.analysis.missingInformation.length > 0 && (
              <div className="rounded-xl border border-ink-900/10 bg-paper/70 p-4">
                <h3 className="flex items-center gap-2 text-sm font-bold text-ink-950">
                  <Info aria-hidden="true" className="size-4 text-ink-600" />
                  {t('result.missingTitle')}
                </h3>
                <ul
                  lang={contentLocale}
                  className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-ink-800 marker:text-saffron-600"
                >
                  {outcome.data.analysis.missingInformation.map((item) => (
                    <li key={item} className="break-words">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        )}

        <section
          aria-labelledby="draft-heading"
          className={`space-y-5 rounded-2xl border border-ink-900/10 bg-white p-5 sm:p-6 ${CARD_SHADOW}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span
                className={
                  isAi
                    ? 'grid size-10 place-items-center rounded-xl bg-amber-100 text-amber-800'
                    : 'grid size-10 place-items-center rounded-xl bg-slate-100 text-slate-700'
                }
              >
                <FileText aria-hidden="true" className="size-5" />
              </span>
              <h2 id="draft-heading" className="text-lg font-bold text-ink-950">
                {t('result.complaintTitle')}
              </h2>
            </div>
            <ProvenanceTag variant={provenance} />
          </div>

          <details className="group rounded-xl border border-ink-900/10 bg-paper/60 px-4 py-3 text-xs text-ink-700">
            <summary className="cursor-pointer rounded font-semibold text-ink-800 hover:text-ink-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600">
              {t('result.original')}
            </summary>
            <p
              lang={contentLocale}
              className="mt-2.5 whitespace-pre-line break-words text-sm leading-relaxed text-ink-800"
            >
              {outcome.input.description}
            </p>
          </details>

          <DraftEditor complaint={draft} contentLocale={contentLocale} onChange={handleDraftChange} />

          <div className="space-y-3 rounded-2xl border border-ink-900/10 bg-paper/70 p-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <CopyButton text={copyText} />
              <Button variant="secondary" onClick={handlePrint} aria-describedby={printHintId}>
                <Printer aria-hidden="true" className="size-4" />
                {t('result.print')}
              </Button>
              <Button variant="secondary" onClick={handleSaveHistory} disabled={isSaved}>
                {isSaved ? (
                  <Check aria-hidden="true" className="size-4 text-verify-700" />
                ) : (
                  <Save aria-hidden="true" className="size-4" />
                )}
                {saveLabel}
              </Button>
            </div>

            <p id={printHintId} className="text-xs leading-relaxed text-ink-600">
              {t('result.printHint')}
            </p>

            <p
              role="status"
              aria-live="polite"
              className={[
                'min-h-4 text-xs font-semibold',
                historyStatus?.kind === 'error'
                  ? 'text-red-700'
                  : saveState === 'unsaved-changes'
                    ? 'text-amber-800'
                    : 'text-verify-800',
              ].join(' ')}
            >
              {historyStatusText}
            </p>
          </div>
        </section>

        <RoutingCard routing={routing} contentLocale={contentLocale} />

        <div className={`space-y-4 rounded-2xl border border-ink-900/10 bg-white p-5 sm:p-6 ${CARD_SHADOW}`}>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button variant="secondary" onClick={handleEdit}>
              <ArrowLeft aria-hidden="true" className="size-4" />
              {t('result.edit')}
            </Button>
            {!isAi && (
              <Button variant="secondary" onClick={handleTryAiAgain} aria-describedby={retryHintId}>
                <Sparkles aria-hidden="true" className="size-4" />
                {t('result.tryAiAgain')}
              </Button>
            )}
            <Button variant="secondary" onClick={handleStartOver}>
              <RotateCcw aria-hidden="true" className="size-4" />
              {t('result.startOver')}
            </Button>
          </div>
          {!isAi && (
            <p id={retryHintId} className="text-xs leading-relaxed text-ink-600">
              {t('result.tryAiAgainHint')}
            </p>
          )}
          <p className="text-xs leading-relaxed text-ink-600">{t('result.disclaimer')}</p>
        </div>
      </article>

      <PrintSheet outcome={outcome} complaint={draft} editedByUser={editedByUser} />
    </>
  )
}
