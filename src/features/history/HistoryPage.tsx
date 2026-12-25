import { CalendarDays, FileText, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ProvenanceTag } from '../../components/ProvenanceTag.tsx'
import { Alert, Button } from '../../components/ui.tsx'
import { useLocale } from '../../i18n/locale-context.ts'
import { formatDisplayDate, formatMessage, formatNumber } from '../../lib/format.ts'
import { CATEGORY_ICONS } from '../report/category-icons.tsx'
import { provenanceKind } from '../report/report-format.ts'
import {
  getOutcomeComplaint,
  getOutcomeRouting,
  resultRouteState,
  saveResult,
} from '../report/result-storage.ts'
import {
  clearHistory,
  deleteHistoryItem,
  loadHistory,
  type HistoryItem,
  type HistoryLoadError,
} from './history-storage.ts'

type StatusMessage = { kind: 'info' | 'error'; text: string } | null

export function HistoryPage() {
  const { locale, t } = useLocale()
  const navigate = useNavigate()

  const [initial] = useState(() => loadHistory())
  const [items, setItems] = useState<HistoryItem[]>(initial.items)
  const [loadError] = useState<HistoryLoadError | null>(initial.error)
  const [status, setStatus] = useState<StatusMessage>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)

  const titleRef = useRef<HTMLHeadingElement>(null)
  const emptyHeadingRef = useRef<HTMLHeadingElement>(null)
  const confirmDeleteRef = useRef<HTMLButtonElement>(null)
  const confirmClearRef = useRef<HTMLButtonElement>(null)
  const clearButtonRef = useRef<HTMLButtonElement>(null)
  const openButtonRefs = useRef(new Map<string, HTMLButtonElement>())
  const deleteButtonRefs = useRef(new Map<string, HTMLButtonElement>())

  useEffect(() => {
    if (confirmDeleteId) confirmDeleteRef.current?.focus()
  }, [confirmDeleteId])

  useEffect(() => {
    if (confirmClear) confirmClearRef.current?.focus()
  }, [confirmClear])

  function handleOpen(item: HistoryItem, options: { print?: boolean } = {}) {
    const saved = saveResult(item.outcome)
    navigate('/result', {
      state: resultRouteState(item.outcome, saved, { print: options.print === true }),
    })
  }

  function handleCancelDelete(id: string) {
    setConfirmDeleteId(null)
    window.setTimeout(() => deleteButtonRefs.current.get(id)?.focus(), 0)
  }

  function handleDelete(id: string) {
    const index = items.findIndex((item) => item.id === id)
    const result = deleteHistoryItem(id)
    if (!result.ok) {
      setStatus({ kind: 'error', text: t('history.actionFailed') })
      setConfirmDeleteId(null)
      return
    }
    setItems(result.items)
    setConfirmDeleteId(null)
    setStatus({ kind: 'info', text: t('history.deleted') })
    const nextItem = result.items[index] ?? result.items[index - 1]
    window.setTimeout(() => {
      if (nextItem) openButtonRefs.current.get(nextItem.id)?.focus()
      else emptyHeadingRef.current?.focus()
    }, 0)
  }

  function handleCancelClear() {
    setConfirmClear(false)
    window.setTimeout(() => clearButtonRef.current?.focus(), 0)
  }

  function handleClear() {
    const result = clearHistory()
    if (!result.ok) {
      setStatus({ kind: 'error', text: t('history.actionFailed') })
      setConfirmClear(false)
      return
    }
    setItems([])
    setConfirmClear(false)
    setStatus({ kind: 'info', text: t('history.cleared') })
    window.setTimeout(() => {
      if (emptyHeadingRef.current) emptyHeadingRef.current.focus()
      else titleRef.current?.focus()
    }, 0)
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1
            ref={titleRef}
            tabIndex={-1}
            className="text-3xl font-bold tracking-tight text-ink-950 focus:outline-none sm:text-4xl"
          >
            {t('history.title')}
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-ink-700 sm:text-base">
            {t('history.intro')}
          </p>
        </div>
        {loadError !== 'unavailable' && items.length > 0 && !confirmClear && (
          <Button
            ref={clearButtonRef}
            variant="danger"
            onClick={() => setConfirmClear(true)}
            className="self-start sm:self-auto"
          >
            {t('history.clearAll')}
          </Button>
        )}
      </header>

      {loadError === 'unavailable' && (
        <Alert variant="error" title={t('history.title')}>
          <p>{t('history.storageUnavailable')}</p>
        </Alert>
      )}

      {loadError === 'corrupt' && (
        <Alert variant="info">
          <p>{t('history.storageCorrupt')}</p>
        </Alert>
      )}

      {confirmClear && (
        <div className="space-y-3 rounded-2xl border border-red-300 bg-red-50 p-4 sm:p-5">
          <p className="text-sm font-semibold text-red-950">
            {formatMessage(t('history.confirmClear'), {
              count: formatNumber(items.length, locale),
            })}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button ref={confirmClearRef} variant="danger" onClick={handleClear}>
              {t('history.confirmClearYes')}
            </Button>
            <Button variant="secondary" onClick={handleCancelClear}>
              {t('history.cancel')}
            </Button>
          </div>
        </div>
      )}

      <p
        role="status"
        aria-live="polite"
        className={[
          'min-h-5 text-sm font-semibold',
          status?.kind === 'error' ? 'text-red-700' : 'text-verify-800',
        ].join(' ')}
      >
        {status?.text ?? ''}
      </p>

      {loadError !== 'unavailable' && items.length === 0 && (
        <div className="rounded-3xl border border-dashed border-ink-900/20 bg-white/70 px-6 py-14 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-ink-50 text-ink-700">
            <FileText aria-hidden="true" className="size-7" />
          </span>
          <h2
            ref={emptyHeadingRef}
            tabIndex={-1}
            className="mt-5 text-xl font-bold text-ink-950 focus:outline-none"
          >
            {t('history.emptyTitle')}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-700">
            {t('history.emptyBody')}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-ink-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600"
          >
            <Plus aria-hidden="true" className="size-4" />
            {t('nav.newReport')}
          </Link>
        </div>
      )}

      {items.length > 0 && (
        <ul className={items.length > 1 ? 'grid gap-4 lg:grid-cols-2' : 'grid gap-4'}>
          {items.map((item) => {
            const itemLocale = item.outcome.input.locale
            const itemComplaint = getOutcomeComplaint(item.outcome)
            const itemRouting = getOutcomeRouting(item.outcome)
            const title = itemComplaint.title
            const provenance = provenanceKind(item.outcome.kind, item.outcome.editedByUser)
            const isConfirming = confirmDeleteId === item.id
            const Icon = CATEGORY_ICONS[itemRouting.categoryKey]

            return (
              <li
                key={item.id}
                className="flex flex-col rounded-2xl border border-ink-900/10 bg-white p-5 shadow-[0_1px_2px_rgba(11,22,38,0.04),0_16px_40px_-28px_rgba(11,22,38,0.28)]"
              >
                <div className="flex items-start gap-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-ink-50 text-ink-800">
                    <Icon aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1 space-y-2">
                    <h2
                      lang={itemLocale}
                      className="break-words text-base font-bold leading-snug text-ink-950"
                    >
                      {title}
                    </h2>
                    <p className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-700">
                      <CalendarDays aria-hidden="true" className="size-3.5" />
                      {t('history.savedLabel')}:{' '}
                      <time dateTime={item.savedAt} className="font-medium tabular-nums text-ink-800">
                        {formatDisplayDate(item.savedAt, locale)}
                      </time>
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <ProvenanceTag variant={provenance} />
                      <span
                        lang={itemLocale}
                        className="break-words text-xs text-ink-700"
                      >
                        {itemRouting.categoryLabel} · {itemRouting.departmentName}
                      </span>
                    </div>
                  </div>
                </div>

                {isConfirming ? (
                  <div className="mt-4 space-y-3 rounded-xl border border-red-300 bg-red-50 p-3.5">
                    <p className="text-sm font-semibold text-red-950">
                      {t('history.confirmDelete')}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        ref={confirmDeleteRef}
                        variant="danger"
                        onClick={() => handleDelete(item.id)}
                        aria-label={formatMessage(t('history.deleteLabel'), { title })}
                      >
                        {t('history.delete')}
                      </Button>
                      <Button variant="secondary" onClick={() => handleCancelDelete(item.id)}>
                        {t('history.cancel')}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 flex flex-wrap gap-2 border-t border-ink-900/10 pt-4">
                    <Button
                      ref={(node) => {
                        if (node) openButtonRefs.current.set(item.id, node)
                        else openButtonRefs.current.delete(item.id)
                      }}
                      variant="secondary"
                      onClick={() => handleOpen(item)}
                      aria-label={formatMessage(t('history.openLabel'), { title })}
                    >
                      {t('history.open')}
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={() => handleOpen(item, { print: true })}
                      aria-label={formatMessage(t('history.reexportLabel'), { title })}
                    >
                      {t('history.reexport')}
                    </Button>
                    <Button
                      ref={(node) => {
                        if (node) deleteButtonRefs.current.set(item.id, node)
                        else deleteButtonRefs.current.delete(item.id)
                      }}
                      variant="danger"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={formatMessage(t('history.deleteLabel'), { title })}
                      className="ml-auto"
                    >
                      {t('history.delete')}
                    </Button>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
