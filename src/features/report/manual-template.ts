/**
 * Deterministic plain-template fallback.
 *
 * Uses only the citizen's own words, the selected category and the curated
 * routing table. It never calls AI, never invents analysis, and never claims a
 * complaint was submitted.
 */

import { getCategoryLabel, isCategoryKey, resolveRouting } from '../../../shared/departments.ts'
import type { CategoryKey, CityKey, ComplaintDraft, Locale } from '../../../shared/types.ts'
import { MESSAGES } from '../../i18n/messages.ts'
import { formatMessage } from '../../lib/format.ts'
import { isCityKey, isLocale } from '../../lib/guards.ts'
import {
  createId,
  STORAGE_VERSION,
  type StoredManualOutcome,
} from './result-storage.ts'

export interface ManualTemplateInput {
  description: string
  locale: Locale
  cityKey: CityKey
  categoryKey: CategoryKey
}

export interface ManualTemplateOptions {
  id?: string
  now?: string
}

export function buildManualOutcome(
  input: ManualTemplateInput,
  options: ManualTemplateOptions = {},
): StoredManualOutcome {
  const locale: Locale = isLocale(input.locale) ? input.locale : 'en'
  const cityKey: CityKey = isCityKey(input.cityKey) ? input.cityKey : 'other'
  const categoryKey: CategoryKey = isCategoryKey(input.categoryKey) ? input.categoryKey : 'other'
  const messages = MESSAGES[locale]
  const categoryLabel = getCategoryLabel(categoryKey, locale)
  const description = input.description.trim()

  const complaint: ComplaintDraft = {
    title: formatMessage(messages['manual.title'], { category: categoryLabel }),
    body: `${formatMessage(messages['manual.subjectLine'], { category: categoryLabel })}\n\n${description}`,
    requestedAction: messages['manual.requestedAction'],
  }

  return {
    version: STORAGE_VERSION,
    kind: 'manual',
    id: options.id ?? createId(),
    input: { description, locale, cityKey, categoryKey },
    routing: resolveRouting(categoryKey, cityKey, locale),
    complaint,
    editedByUser: false,
    createdAt: options.now ?? new Date().toISOString(),
  }
}
