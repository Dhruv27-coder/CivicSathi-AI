import { BadgeCheck, FileText, Pencil, Sparkles } from 'lucide-react'
import { useLocale } from '../i18n/locale-context.ts'
import type { ProvenanceKind } from '../features/report/report-format.ts'
import { PROVENANCE_MESSAGE_KEYS } from '../features/report/report-format.ts'

/**
 * Visible provenance marker. Always text + icon, never colour alone.
 * AI content stays amber; manual templates are neutral slate, never amber or
 * emerald. The verified routing lookup keeps its own teal tag.
 */
export function ProvenanceTag({ variant }: { variant: ProvenanceKind | 'verified' }) {
  const { t } = useLocale()

  if (variant === 'verified') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-verify-700/25 bg-verify-50 px-2.5 py-1 text-xs font-semibold text-verify-900">
        <BadgeCheck aria-hidden="true" className="size-3.5" />
        {t('result.verifiedTag')}
      </span>
    )
  }

  const label = t(PROVENANCE_MESSAGE_KEYS[variant])

  if (variant === 'manual') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-800">
        <FileText aria-hidden="true" className="size-3.5" />
        {label}
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-950">
      {variant === 'ai-edited' ? (
        <Pencil aria-hidden="true" className="size-3.5" />
      ) : (
        <Sparkles aria-hidden="true" className="size-3.5" />
      )}
      {label}
    </span>
  )
}
