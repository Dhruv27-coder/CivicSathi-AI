import { useId } from 'react'
import { LIMITS } from '../../../shared/analysis-schema.ts'
import type { ComplaintDraft, Locale } from '../../../shared/types.ts'
import { Field } from '../../components/ui.tsx'
import { useLocale } from '../../i18n/locale-context.ts'
import { formatMessage, formatNumber } from '../../lib/format.ts'

interface DraftEditorProps {
  complaint: ComplaintDraft
  contentLocale: Locale
  onChange: (next: ComplaintDraft) => void
}

/**
 * Editable complaint draft. There is no silent truncation: values are kept as
 * typed, line breaks are preserved, and over-limit fields show a clear error.
 */
export function DraftEditor({ complaint, contentLocale, onChange }: DraftEditorProps) {
  const { locale, t } = useLocale()
  const baseId = useId()

  const fields = [
    {
      key: 'title' as const,
      id: `${baseId}-title`,
      label: t('result.fieldTitle'),
      max: LIMITS.title,
      rows: 2,
    },
    {
      key: 'body' as const,
      id: `${baseId}-body`,
      label: t('result.fieldBody'),
      max: LIMITS.body,
      rows: 10,
    },
    {
      key: 'requestedAction' as const,
      id: `${baseId}-action`,
      label: t('result.fieldAction'),
      max: LIMITS.requestedAction,
      rows: 2,
    },
  ]

  return (
    <div className="space-y-4">
      <p className="text-[13px] leading-relaxed text-ink-700">{t('result.fieldHint')}</p>

      {fields.map((field) => {
        const value = complaint[field.key]
        const length = value.length
        const tooLong = length > field.max
        const error = tooLong
          ? formatMessage(t('result.fieldTooLong'), {
              field: field.label,
              max: formatNumber(field.max, locale),
            })
          : null

        return (
          <Field
            key={field.key}
            id={field.id}
            label={field.label}
            error={error}
            counter={formatMessage(t('form.charCount'), {
              used: formatNumber(length, locale),
              max: formatNumber(field.max, locale),
            })}
          >
            {({ describedBy, invalid }) => (
              <textarea
                id={field.id}
                lang={contentLocale}
                value={value}
                rows={field.rows}
                spellCheck
                aria-invalid={invalid}
                aria-describedby={describedBy}
                onChange={(event) =>
                  onChange({ ...complaint, [field.key]: event.target.value })
                }
                className={[
                  'w-full resize-y rounded-xl border bg-white px-3.5 py-3 text-sm leading-relaxed text-ink-950 focus-visible:border-ink-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-saffron-500',
                  field.key === 'title' ? 'font-semibold' : '',
                  invalid ? 'border-red-500' : 'border-ink-900/20',
                ]
                  .filter(Boolean)
                  .join(' ')}
              />
            )}
          </Field>
        )
      })}

      <p className="text-xs leading-relaxed text-ink-600">{t('result.editPersistHint')}</p>
    </div>
  )
}
