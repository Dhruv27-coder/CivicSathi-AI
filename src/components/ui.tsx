import { AlertCircle, CheckCircle2, Info, Loader2 } from 'lucide-react'
import type { ComponentPropsWithoutRef, ReactNode, Ref } from 'react'

// ---------------------------------------------------------------------------
// Button
// ---------------------------------------------------------------------------

type ButtonVariant = 'primary' | 'secondary' | 'danger'

export interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: ButtonVariant
  loading?: boolean
  fullWidthOnMobile?: boolean
  ref?: Ref<HTMLButtonElement>
}

const BUTTON_BASE =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-ink-900/10 disabled:text-ink-700 disabled:shadow-none'

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-ink-900 text-white shadow-sm hover:bg-ink-800 active:bg-ink-950',
  secondary:
    'border border-ink-900/20 bg-white text-ink-900 shadow-sm hover:border-ink-900/40 hover:bg-ink-50',
  danger:
    'border border-red-300 bg-white text-red-800 shadow-sm hover:border-red-400 hover:bg-red-50',
}

export function Button({
  variant = 'primary',
  loading = false,
  fullWidthOnMobile = false,
  className = '',
  children,
  type = 'button',
  disabled,
  ref,
  ...rest
}: ButtonProps) {
  const classes = [
    BUTTON_BASE,
    BUTTON_VARIANTS[variant],
    fullWidthOnMobile ? 'w-full sm:w-auto' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button ref={ref} type={type} disabled={disabled || loading} className={classes} {...rest}>
      {loading && <Loader2 aria-hidden="true" className="size-4 motion-safe:animate-spin" />}
      {children}
    </button>
  )
}

// ---------------------------------------------------------------------------
// Card
// ---------------------------------------------------------------------------

export interface CardProps extends ComponentPropsWithoutRef<'section'> {
  children: ReactNode
}

export function Card({ className = '', children, ...rest }: CardProps) {
  return (
    <section
      className={[
        'rounded-2xl border border-ink-900/10 bg-white p-5 shadow-[0_1px_2px_rgba(11,22,38,0.04),0_16px_40px_-28px_rgba(11,22,38,0.28)] sm:p-6',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      {children}
    </section>
  )
}

// ---------------------------------------------------------------------------
// Alert
// ---------------------------------------------------------------------------

type AlertVariant = 'error' | 'info' | 'success'

const ALERT_STYLES: Record<AlertVariant, { box: string; title: string; icon: typeof AlertCircle }> = {
  error: {
    box: 'border-red-300 bg-red-50 text-red-900',
    title: 'text-red-950',
    icon: AlertCircle,
  },
  info: {
    box: 'border-ink-700/25 bg-ink-50 text-ink-900',
    title: 'text-ink-950',
    icon: Info,
  },
  success: {
    box: 'border-verify-700/30 bg-verify-50 text-verify-900',
    title: 'text-verify-900',
    icon: CheckCircle2,
  },
}

export interface AlertProps {
  variant?: AlertVariant
  title?: string
  id?: string
  tabIndex?: number
  className?: string
  children: ReactNode
}

export function Alert({
  variant = 'error',
  title,
  id,
  tabIndex,
  className = '',
  children,
}: AlertProps) {
  const style = ALERT_STYLES[variant]
  const Icon = style.icon
  return (
    <div
      id={id}
      tabIndex={tabIndex}
      role={variant === 'error' ? 'alert' : undefined}
      className={[
        'flex items-start gap-3 rounded-xl border p-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-saffron-600',
        style.box,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 space-y-1.5">
        {title && <p className={`font-semibold ${style.title}`}>{title}</p>}
        <div className="space-y-1.5 leading-relaxed">{children}</div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Field
// ---------------------------------------------------------------------------

export interface FieldRenderProps {
  describedBy: string | undefined
  invalid: boolean
}

export interface FieldProps {
  id: string
  label: string
  hint?: string
  error?: string | null
  counter?: string
  children: (props: FieldRenderProps) => ReactNode
}

/** Shared label + hint + counter + error wiring for form controls. */
export function Field({ id, label, hint, error, counter, children }: FieldProps) {
  const hintId = hint ? `${id}-hint` : null
  const counterId = counter ? `${id}-count` : null
  const errorId = error ? `${id}-error` : null
  const describedBy = [hintId, counterId, errorId].filter(Boolean).join(' ') || undefined

  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-ink-950">
        {label}
      </label>
      {hint && (
        <p id={hintId ?? undefined} className="text-[13px] leading-relaxed text-ink-700">
          {hint}
        </p>
      )}
      {children({ describedBy, invalid: Boolean(error) })}
      <div className="flex flex-wrap items-start justify-between gap-2">
        {error ? (
          <p id={errorId ?? undefined} role="alert" className="text-xs font-semibold text-red-700">
            {error}
          </p>
        ) : (
          <span />
        )}
        {counter && (
          <p id={counterId ?? undefined} className="text-xs font-medium tabular-nums text-ink-600">
            {counter}
          </p>
        )}
      </div>
    </div>
  )
}
