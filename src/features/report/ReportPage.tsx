import {
  AlertCircle,
  ArrowRight,
  Building2,
  FileText,
  MapPin,
  ShieldCheck,
} from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { getCategoryLabel, isCategoryKey } from '../../../shared/departments.ts'
import type { CategoryKey, CityKey } from '../../../shared/types.ts'
import { CATEGORY_KEYS } from '../../../shared/types.ts'
import { MAX_DESCRIPTION, MIN_DESCRIPTION } from '../../../shared/validate-request.ts'
import { Alert, Button, Field } from '../../components/ui.tsx'
import { useLocale } from '../../i18n/locale-context.ts'
import type { MessageKey } from '../../i18n/messages.ts'
import { analyzeIssue, isFallbackEligible } from '../../lib/api.ts'
import { formatDuration, formatMessage, formatNumber } from '../../lib/format.ts'
import { isCityKey } from '../../lib/guards.ts'
import { CATEGORY_ICONS } from './category-icons.tsx'
import {
  beginValidation,
  expireAttemptError,
  NO_ATTEMPT_ERROR,
  remainingRateLimitSeconds,
  requestFailureState,
  type AttemptErrorState,
  type FieldError,
} from './form-state.ts'
import { buildManualOutcome } from './manual-template.ts'
import {
  createId,
  loadInput,
  resultRouteState,
  saveInput,
  saveResult,
  STORAGE_VERSION,
  type StoredAiOutcome,
} from './result-storage.ts'

const RADIO_CARD =
  'flex min-h-12 items-center gap-2.5 rounded-xl border px-3.5 py-3 text-sm font-medium transition-colors peer-checked:border-ink-900 peer-checked:bg-ink-900 peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-saffron-600'

const RADIO_OPTION =
  'relative block cursor-pointer text-ink-800 has-[:focus-visible]:outline-none'

export function ReportPage() {
  const { locale, t } = useLocale()
  const navigate = useNavigate()
  const baseId = useId()
  const descriptionId = `${baseId}-description`
  const cityId = `${baseId}-city`
  const categoryId = `${baseId}-category`
  const categoryHintId = `${baseId}-category-hint`
  const consentId = `${baseId}-consent`
  const consentTextId = `${baseId}-consent-text`
  const errorId = `${baseId}-error`
  const loadingId = `${baseId}-loading`
  const fieldErrorId = `${baseId}-description-error`

  const [restored] = useState(() => loadInput())
  const [description, setDescription] = useState(restored?.description ?? '')
  const [cityKey, setCityKey] = useState<CityKey>(restored?.cityKey ?? 'other')
  const [categoryKey, setCategoryKey] = useState<CategoryKey>(restored?.categoryKey ?? 'other')
  const [consent, setConsent] = useState(false)
  const [draftPersistFailed, setDraftPersistFailed] = useState(false)

  const [submitting, setSubmitting] = useState(false)
  const [attempt, setAttempt] = useState<AttemptErrorState>(NO_ATTEMPT_ERROR)
  const [nowTick, setNowTick] = useState(() => Date.now())
  const [failureCount, setFailureCount] = useState(0)
  const [fieldError, setFieldError] = useState<FieldError>(null)

  const submittingRef = useRef(false)
  const descriptionRef = useRef<HTMLTextAreaElement>(null)
  const consentRef = useRef<HTMLInputElement>(null)
  const errorRef = useRef<HTMLDivElement>(null)

  const trimmedLength = description.trim().length
  const errorCode = attempt.errorCode
  const rateLimitUntil = attempt.rateLimit.rateLimitUntil

  useEffect(() => {
    if (rateLimitUntil === null) return
    const timer = setInterval(() => {
      const now = Date.now()
      setNowTick(now)
      setAttempt((current) => expireAttemptError(current, now))
    }, 1000)
    return () => clearInterval(timer)
  }, [rateLimitUntil])

  useEffect(() => {
    if (failureCount === 0) return
    if (errorCode && errorCode !== 'CONSENT_REQUIRED') errorRef.current?.focus()
  }, [failureCount, errorCode])

  const rateLimitRemaining = remainingRateLimitSeconds(attempt.rateLimit, nowTick)
  const isRateLimited = rateLimitRemaining > 0

  function persistDraft(next: { description?: string; cityKey?: CityKey; categoryKey?: CategoryKey }) {
    const saved = saveInput({
      description: next.description ?? description,
      cityKey: next.cityKey ?? cityKey,
      categoryKey: next.categoryKey ?? categoryKey,
    })
    setDraftPersistFailed(!saved)
  }

  function handleDescriptionChange(value: string) {
    setDescription(value)
    setFieldError(null)
    persistDraft({ description: value })
  }

  function handleCityChange(value: string) {
    const next: CityKey = isCityKey(value) ? value : 'other'
    setCityKey(next)
    persistDraft({ cityKey: next })
  }

  function handleCategoryChange(value: string) {
    const next: CategoryKey = isCategoryKey(value) ? value : 'other'
    setCategoryKey(next)
    persistDraft({ categoryKey: next })
  }

  function handleValidationFailure(field: FieldError) {
    setFieldError(field)
    descriptionRef.current?.focus()
  }

  async function runAnalysis() {
    if (submittingRef.current) return

    const validation = beginValidation(attempt, description)
    if (validation.trimmed === null) {
      setAttempt(validation.state)
      handleValidationFailure(validation.fieldError)
      return
    }
    setFieldError(null)
    const trimmed = validation.trimmed

    if (!consent) {
      setAttempt(requestFailureState('CONSENT_REQUIRED', undefined, Date.now()))
      setFailureCount((count) => count + 1)
      consentRef.current?.focus()
      return
    }

    // Never start a request while the server rate-limit window is still active.
    if (remainingRateLimitSeconds(attempt.rateLimit, Date.now()) > 0) return

    setAttempt(NO_ATTEMPT_ERROR)
    submittingRef.current = true
    setSubmitting(true)

    const submitted = { description: trimmed, locale, cityKey, categoryKey }
    let result: Awaited<ReturnType<typeof analyzeIssue>>
    try {
      result = await analyzeIssue({ description: trimmed, locale, cityKey })
    } catch {
      result = { ok: false, code: 'UNKNOWN' }
    } finally {
      submittingRef.current = false
      setSubmitting(false)
    }

    if (!result.ok) {
      const now = Date.now()
      setAttempt(requestFailureState(result.code, result.retryAfterSeconds, now))
      if (result.code === 'RATE_LIMITED') setNowTick(now)
      setFailureCount((count) => count + 1)
      return
    }

    const outcome: StoredAiOutcome = {
      version: STORAGE_VERSION,
      kind: 'ai',
      id: createId(),
      input: submitted,
      data: result.data,
      editedByUser: false,
      createdAt: new Date().toISOString(),
    }
    const inputSaved = saveInput({
      description: submitted.description,
      cityKey: submitted.cityKey,
      categoryKey: submitted.categoryKey,
    })
    const outcomeSaved = saveResult(outcome)
    navigate('/result', { state: resultRouteState(outcome, inputSaved && outcomeSaved) })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void runAnalysis()
  }

  function handleUseTemplate() {
    const validation = beginValidation(attempt, description)
    if (validation.trimmed === null) {
      setAttempt(validation.state)
      handleValidationFailure(validation.fieldError)
      return
    }
    setFieldError(null)
    const trimmed = validation.trimmed
    const outcome = buildManualOutcome({ description: trimmed, locale, cityKey, categoryKey })
    const inputSaved = saveInput({ description: trimmed, cityKey, categoryKey })
    const outcomeSaved = saveResult(outcome)
    navigate('/result', { state: resultRouteState(outcome, inputSaved && outcomeSaved) })
  }

  const descriptionError =
    fieldError === 'min'
      ? formatMessage(t('form.minError'), { min: formatNumber(MIN_DESCRIPTION, locale) })
      : fieldError === 'max'
        ? formatMessage(t('form.maxError'), { max: formatNumber(MAX_DESCRIPTION, locale) })
        : null

  const descriptionHint = `${t('form.descriptionHint')} ${formatMessage(t('form.lengthHint'), {
    min: formatNumber(MIN_DESCRIPTION, locale),
    max: formatNumber(MAX_DESCRIPTION, locale),
  })}`

  const fallbackEligible = errorCode !== null && isFallbackEligible(errorCode)

  const errorMessage = errorCode
    ? errorCode === 'RATE_LIMITED'
      ? rateLimitRemaining > 0
        ? formatMessage(t('errors.RATE_LIMITED_WAIT'), {
            wait: formatDuration(rateLimitRemaining, locale),
          })
        : t('errors.RATE_LIMITED')
      : t(`errors.${errorCode}` as MessageKey)
    : null

  const consentDescribedBy =
    [consentTextId, errorCode === 'CONSENT_REQUIRED' ? errorId : null].filter(Boolean).join(' ') ||
    undefined

  const steps = [t('steps.one'), t('steps.two'), t('steps.three')]

  return (
    <div className="space-y-7">
      {/* Hero */}
      <section className="ledger-lines relative overflow-hidden rounded-[1.75rem] bg-ink-950 px-6 py-9 text-paper sm:px-10 sm:py-12 lg:px-12">
        <div className="grid gap-9 lg:grid-cols-[1.15fr_0.85fr] lg:items-end lg:gap-12">
          <div className="space-y-4">
            <h1
              tabIndex={-1}
              className="max-w-2xl text-balance text-[2.1rem] font-bold leading-[1.12] tracking-tight text-white focus:outline-none sm:text-5xl sm:leading-[1.08]"
            >
              {t('home.title')}
            </h1>
            <p className="max-w-xl text-base leading-relaxed text-paper/85 sm:text-lg">
              {t('home.subtitle')}
            </p>
            <p className="inline-flex items-start gap-2 rounded-xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5 text-sm leading-relaxed text-paper/85">
              <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-saffron-400" />
              <span>{t('home.intro')}</span>
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.06] p-5 sm:p-6">
            <h2 className="text-sm font-semibold text-paper/70">{t('steps.title')}</h2>
            <ol className="mt-4 space-y-4">
              {steps.map((step, index) => (
                <li key={step} className="flex gap-3.5">
                  <span
                    aria-hidden="true"
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-saffron-600 text-xs font-bold text-white"
                  >
                    {index + 1}
                  </span>
                  <span className="text-sm leading-relaxed text-paper/90">{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Report form */}
      <form
        onSubmit={handleSubmit}
        aria-busy={submitting}
        className="rounded-3xl border border-ink-900/10 bg-white p-5 shadow-[0_2px_4px_rgba(11,22,38,0.03),0_30px_70px_-40px_rgba(11,22,38,0.45)] sm:p-8"
        noValidate
      >
        <div className="flex items-center gap-3 border-b border-ink-900/10 pb-5">
          <span className="grid size-10 place-items-center rounded-xl bg-ink-50 text-ink-800">
            <FileText aria-hidden="true" className="size-5" />
          </span>
          <h2 className="text-lg font-bold text-ink-950">{t('route.report')}</h2>
        </div>

        <div className="mt-6 space-y-6">
          <Field
            id={descriptionId}
            label={t('form.description')}
            hint={descriptionHint}
            error={descriptionError}
            counter={formatMessage(t('form.charCount'), {
              used: formatNumber(trimmedLength, locale),
              max: formatNumber(MAX_DESCRIPTION, locale),
            })}
          >
            {({ describedBy, invalid }) => (
              <textarea
                ref={descriptionRef}
                id={descriptionId}
                value={description}
                onChange={(event) => handleDescriptionChange(event.target.value)}
                placeholder={t('form.descriptionPlaceholder')}
                rows={7}
                maxLength={MAX_DESCRIPTION}
                aria-invalid={invalid}
                aria-describedby={
                  [describedBy, fieldError ? fieldErrorId : null].filter(Boolean).join(' ') ||
                  undefined
                }
                className={[
                  'min-h-44 w-full resize-y rounded-xl border bg-white px-3.5 py-3 text-base leading-relaxed text-ink-950 placeholder:text-ink-500 focus-visible:border-ink-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron-500',
                  invalid ? 'border-red-500' : 'border-ink-900/20',
                ].join(' ')}
              />
            )}
          </Field>

          <div className="grid gap-6 sm:grid-cols-2">
            <fieldset>
              <legend className="text-sm font-semibold text-ink-950">{t('form.city')}</legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label className={RADIO_OPTION}>
                  <input
                    type="radio"
                    name={cityId}
                    value="nashik"
                    checked={cityKey === 'nashik'}
                    onChange={(event) => handleCityChange(event.target.value)}
                    className="peer sr-only"
                  />
                  <span className={`${RADIO_CARD} border-ink-900/15 bg-white hover:border-ink-900/35`}>
                    <MapPin aria-hidden="true" className="size-4 shrink-0 opacity-75" />
                    {t('form.cityNashik')}
                  </span>
                </label>
                <label className={RADIO_OPTION}>
                  <input
                    type="radio"
                    name={cityId}
                    value="other"
                    checked={cityKey === 'other'}
                    onChange={(event) => handleCityChange(event.target.value)}
                    className="peer sr-only"
                  />
                  <span className={`${RADIO_CARD} border-ink-900/15 bg-white hover:border-ink-900/35`}>
                    <Building2 aria-hidden="true" className="size-4 shrink-0 opacity-75" />
                    {t('form.cityOther')}
                  </span>
                </label>
              </div>
            </fieldset>

            <fieldset aria-describedby={categoryHintId}>
              <legend className="text-sm font-semibold text-ink-950">{t('form.category')}</legend>
              <p id={categoryHintId} className="mt-1 text-[13px] leading-relaxed text-ink-700">
                {t('form.categoryHint')}
              </p>
              <div className="mt-2 grid gap-2 min-[440px]:grid-cols-2 sm:grid-cols-1 lg:grid-cols-2">
                {CATEGORY_KEYS.map((key) => {
                  const Icon = CATEGORY_ICONS[key]
                  return (
                    <label key={key} className={RADIO_OPTION}>
                      <input
                        type="radio"
                        name={categoryId}
                        value={key}
                        checked={categoryKey === key}
                        onChange={(event) => handleCategoryChange(event.target.value)}
                        aria-describedby={categoryHintId}
                        className="peer sr-only"
                      />
                      <span
                        className={`${RADIO_CARD} border-ink-900/15 bg-white pr-8 hover:border-ink-900/35`}
                      >
                        <Icon aria-hidden="true" className="size-4 shrink-0 opacity-75" />
                        <span lang={locale}>{getCategoryLabel(key, locale)}</span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute right-3.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full bg-ink-900/10 peer-checked:bg-saffron-400"
                      />
                    </label>
                  )
                })}
              </div>
            </fieldset>
          </div>

          <div className="rounded-2xl border border-ink-900/10 bg-paper/70 p-4">
            <div className="flex items-start gap-3">
              <input
                ref={consentRef}
                id={consentId}
                type="checkbox"
                checked={consent}
                onChange={(event) => setConsent(event.target.checked)}
                aria-invalid={errorCode === 'CONSENT_REQUIRED'}
                aria-describedby={consentDescribedBy}
                className={[
                  'mt-0.5 size-5 shrink-0 cursor-pointer rounded border-2 accent-ink-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600',
                  errorCode === 'CONSENT_REQUIRED' ? 'border-red-600' : 'border-ink-600',
                ].join(' ')}
              />
              <div className="space-y-1">
                <label
                  id={consentTextId}
                  htmlFor={consentId}
                  className="block cursor-pointer text-[13px] leading-relaxed text-ink-800"
                >
                  {t('form.consent')}
                </label>
                <Link
                  to="/privacy"
                  className="inline-flex min-h-6 items-center rounded text-xs font-semibold text-ink-900 underline decoration-saffron-500 decoration-2 underline-offset-4 hover:text-saffron-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600"
                >
                  {t('form.consentLink')}
                </Link>
              </div>
            </div>
          </div>

          {draftPersistFailed && (
            <Alert variant="error">
              <p>{t('form.draftNotSaved')}</p>
            </Alert>
          )}

          {errorMessage && (
            <div
              ref={errorRef}
              id={errorId}
              role="alert"
              tabIndex={-1}
              className="flex items-start gap-3 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600"
            >
              <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
              <div className="min-w-0 flex-1 space-y-2">
                <div>
                  <p className="font-semibold text-red-950">{t('form.errorTitle')}</p>
                  <p>{errorMessage}</p>
                </div>
                {isRateLimited && (
                  <p className="text-xs font-medium">
                    {formatMessage(t('form.waitNotice'), {
                      wait: formatDuration(rateLimitRemaining, locale),
                    })}
                  </p>
                )}
                {fallbackEligible && (
                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="secondary"
                        onClick={() => void runAnalysis()}
                        disabled={isRateLimited || submitting}
                      >
                        {t('form.tryAgain')}
                      </Button>
                      <Button variant="secondary" onClick={handleUseTemplate} disabled={submitting}>
                        {t('form.useTemplate')}
                      </Button>
                    </div>
                    <p className="text-xs leading-relaxed">{t('form.fallbackNote')}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-4 border-t border-ink-900/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <Button
              type="submit"
              loading={submitting}
              disabled={isRateLimited}
              fullWidthOnMobile
              aria-describedby={submitting ? loadingId : undefined}
              className="min-h-12 px-5 text-base"
            >
              {!submitting && <ArrowRight aria-hidden="true" className="size-4" />}
              {submitting ? t('form.submitting') : t('form.submit')}
            </Button>
            <Link
              to="/privacy"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-lg text-xs font-semibold text-ink-700 underline decoration-saffron-500 decoration-2 underline-offset-4 hover:text-ink-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600"
            >
              <ShieldCheck aria-hidden="true" className="size-3.5 text-verify-700" />
              {t('privacy.shortTitle')}
            </Link>
          </div>

          <p
            id={loadingId}
            role="status"
            aria-live="polite"
            className="min-h-5 text-sm font-medium text-ink-700"
          >
            {submitting ? t('form.loading') : ''}
          </p>
        </div>
      </form>

      {/* Privacy snapshot */}
      <section className="flex flex-col gap-4 rounded-2xl border border-verify-700/20 bg-verify-50 p-5 sm:flex-row sm:items-start sm:p-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-verify-800 shadow-sm">
          <ShieldCheck aria-hidden="true" className="size-5" />
        </span>
        <div className="space-y-1.5">
          <h2 className="text-sm font-bold text-verify-900">{t('privacy.shortTitle')}</h2>
          <p className="max-w-3xl text-sm leading-relaxed text-verify-900/90">
            {t('privacy.shortBody')}
          </p>
          <Link
            to="/privacy"
            className="inline-flex min-h-6 items-center rounded text-sm font-semibold text-verify-900 underline decoration-verify-700/50 underline-offset-4 hover:text-verify-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600"
          >
            {t('nav.privacy')}
          </Link>
        </div>
      </section>
    </div>
  )
}
