/**
 * Output lint — the last line of defence before model text reaches a citizen.
 *
 * Two classes of problem are repaired deterministically (never by another AI call):
 *  1. URLs invented by the model — always stripped. Links come only from the
 *     curated routing table.
 *  2. Claims that a complaint has been submitted, filed, registered, escalated
 *     or promised to be resolved — the offending sentence is removed. If a
 *     required field is left unusable, the caller falls back to the manual
 *     template instead of showing untrustworthy text.
 *
 * Negated sentences ("this complaint has not been submitted") are kept.
 */

import type { ModelOutput } from './analysis-schema.ts'
import { LIMITS, cleanText } from './analysis-schema.ts'
import { allDepartmentNames } from './departments.ts'

export interface LintOutcome {
  ok: boolean
  value: ModelOutput
  actions: string[]
  reason?: string
}

// Full URLs, `www.` hosts, and bare domains such as `grievance.nmcutilities.in`
// or `fake-portal.example/status` (the prompt itself models bare domains, so
// the model does produce them). Applied only to model text — curated links
// come from `shared/departments.ts` and are never linted.
const URL_PATTERN =
  /\b(?:https?:\/\/|www\.)[^\s<>"')\]]+|\/\/[^\s<>"')\]]+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:in|com|org|net|gov|example)\b(?:\/[^\s<>"')\]]*)?/gi

/** Constructions that assert something already happened, or promise an outcome. */
const CLAIM_PATTERNS: RegExp[] = [
  // "has been submitted", "was registered", "is forwarded"
  /\b(?:has|have|had|was|were|is|are|been|got)\b[^.!?,;]{0,40}\b(?:submitted|filed|registered|escalated|forwarded|acknowledged)\b/i,
  // "I have submitted", "we registered"
  /\b(?:i|we)\s+(?:have\s+|had\s+)?(?:submitted|filed|registered|escalated)\b/i,
  // "your complaint has been registered with NMC", "complaint was received".
  // An auxiliary is required so ordinary instructions such as "the complaint
  // must be filed at the ward office" are not treated as a claim.
  /\b(?:your|the)\s+(?:complaint|grievance|application)\b[^.!?,;]{0,40}\b(?:has|have|had|was|were|is|are|been|got)\s+(?:been\s+|already\s+)?(?:submitted|filed|registered|escalated|forwarded|acknowledged|received)\b/i,
  // invented identifiers: "Complaint No: NMC/2026/1234"
  /\b(?:complaint|ticket|reference|grievance)\s*(?:id|no\.?|number|#)\s*[:#-]?\s*[a-z0-9][a-z0-9/-]{2,}\b/i,
  // promises the assistant cannot make
  /\bwill be (?:fixed|resolved|repaired|cleared|addressed)\b/i,
  // Hindi/Marathi: "शिकायत जमा कर दी गई", "तक्रार दाखल केली",
  // "शिकायत दर्ज हो चुकी", "तक्रार नोंदवली गेली"
  /(?:शिकायत|तक्रार|आवेदन|अर्ज)[^।]{0,40}(?:जमा|दाखल|दर्ज|नोंदणी|नोंदव)[^।]{0,20}(?:कर\s*दिया|कर\s*दी|किया\s*गया|की\s*गई|की\s*गयी|हो\s*गया|हो\s*गई|हो\s*गयी|हो\s*चुक|केल[ाी]|गेल[ाी]|झाल[ाी]|झाले|नोंदवल[ाी])/,
  // Hindi/Marathi invented reference numbers
  /(?:तक्रार|शिकायत)\s*(?:क्रमांक|नंबर)\s*[:#-]?\s*[A-Za-z0-9][A-Za-z0-9/-]{2,}/i,
]

// "no" negates ("no complaint has been filed"), but not the abbreviation in
// "Complaint No: NMC/2026/48213" — that is exactly the invented ID we must catch.
const NEGATION =
  /\b(?:not|never|none|n't|cannot|can't|without|yet to|awaiting|pending)\b|\bno\b(?!\s*[:.#\d])|(?:नहीं|नही|नाही|नको|छैन|बाकी)/i

// Negation only shields a claim inside the same clause: "No action was taken
// for two weeks, so the complaint was registered again" must still be caught.
const CLAUSE_BREAK = /[,;:—–]|\b(?:but|so|however|therefore|then)\b/gi

// "To," / "To the Commissioner" / "Dear Sir" — but not prose such as "To report a drain…".
const STARTS_LIKE_ADDRESS =
  /^(?:(?:to\s*(?:,|:|the\b)|dear\b|respected\b|subject\s*:|the (?:municipal )?commissioner\b|the ward officer\b)|(?:सेवा में|प्रति|माननीय|आदरणीय|विषय\s*:|महोदय|प्रति\s*,))/i

function splitSentences(paragraph: string): string[] {
  return paragraph.split(/(?<=[.!?।])\s+/).filter((sentence) => sentence.length > 0)
}

/**
 * True when a sentence contains a non-negated submission claim. Negation is
 * checked per match, in the clause leading up to and including the match — not
 * against the whole sentence, so a trailing "नहीं" in a later clause cannot
 * shield an earlier "दर्ज कर दी गई".
 */
function isClaim(sentence: string): boolean {
  for (const pattern of CLAIM_PATTERNS) {
    const flags = pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`
    const scanner = new RegExp(pattern.source, flags)
    let match: RegExpExecArray | null
    while ((match = scanner.exec(sentence)) !== null) {
      const start = match.index
      if (match[0].length === 0) scanner.lastIndex += 1

      const before = sentence.slice(0, start)
      CLAUSE_BREAK.lastIndex = 0
      let clauseStart = 0
      let boundary: RegExpExecArray | null
      while ((boundary = CLAUSE_BREAK.exec(before)) !== null) {
        clauseStart = boundary.index + boundary[0].length
      }
      const windowStart = Math.max(clauseStart, start - 48)
      const context = sentence.slice(windowStart, start + match[0].length)
      if (!NEGATION.test(context)) return true
    }
  }
  return false
}

/** Exposed for the live eval: true if linted text still carries a claim. */
export function containsSubmissionClaim(text: string): boolean {
  return text
    .split(/\n+/)
    .some((paragraph) => splitSentences(paragraph).some((sentence) => isClaim(sentence)))
}

/** Remove claim-bearing sentences while keeping paragraph structure. */
function stripClaims(text: string, actions: Set<string>, field: string): string {
  const paragraphs = text.split(/\n{2,}/)
  const cleaned = paragraphs.map((paragraph) =>
    splitSentences(paragraph)
      .filter((sentence) => {
        if (!isClaim(sentence)) return true
        actions.add(`submission_claim_removed:${field}`)
        return false
      })
      .join(' '),
  )
  return cleaned.join('\n\n')
}

function stripUrls(text: string, actions: Set<string>, field: string): string {
  const result = text.replace(URL_PATTERN, ' ')
  if (result !== text) {
    actions.add('url_removed')
    actions.add(`url_removed:${field}`)
  }
  return result
}

/**
 * Remove a leading recipient/subject block. The app renders the verified
 * department itself, so a model-written addressee is either redundant or an
 * invented department name. Prose that merely mentions a department is kept.
 */
function stripAddressee(body: string, actions: Set<string>): string {
  const knownNames = allDepartmentNames().map((name) => name.toLowerCase())
  const lines = body.split('\n')
  let index = 0
  let removed = 0

  while (index < lines.length && removed < 6) {
    const line = lines[index].trim()
    if (line === '') {
      if (removed === 0) {
        index += 1
        continue
      }
      break
    }
    if (line.length > 160) break

    const lower = line.toLowerCase()
    const startsWithKnownName = knownNames.some((name) => lower.startsWith(name))
    const isAddresseeStart = STARTS_LIKE_ADDRESS.test(line) || startsWithKnownName
    // A continuation line of an addressee block ends with a comma or colon.
    const isAddresseeContinuation = removed > 0 && /[,:]$/.test(line)

    if (!isAddresseeStart && !isAddresseeContinuation) break
    index += 1
    removed += 1
  }

  if (removed === 0) return body
  actions.add('addressee_removed')
  return lines.slice(index).join('\n').trim()
}

export function lintOutput(input: ModelOutput): LintOutcome {
  const actions = new Set<string>()

  const summary = cleanText(
    stripClaims(stripUrls(input.analysis.issueSummary, actions, 'summary'), actions, 'summary'),
    LIMITS.summary,
  )

  const safetyRiskRaw = input.analysis.safetyRisk
  const safetyRisk = safetyRiskRaw
    ? cleanText(
        stripClaims(stripUrls(safetyRiskRaw, actions, 'safetyRisk'), actions, 'safetyRisk'),
        LIMITS.safetyRisk,
      )
    : ''

  const title = cleanText(
    stripClaims(stripUrls(input.complaint.title, actions, 'title'), actions, 'title'),
    LIMITS.title,
  )

  const body = cleanText(
    stripClaims(
      stripAddressee(stripUrls(input.complaint.body, actions, 'body'), actions),
      actions,
      'body',
    ),
    LIMITS.body,
  )

  const requestedAction = cleanText(
    stripClaims(
      stripUrls(input.complaint.requestedAction, actions, 'requestedAction'),
      actions,
      'requestedAction',
    ),
    LIMITS.requestedAction,
  )

  const missingInformation = input.analysis.missingInformation
    .map((item) =>
      cleanText(
        stripClaims(
          stripUrls(item, actions, 'missingInformation'),
          actions,
          'missingInformation',
        ),
        LIMITS.missingItem,
      ),
    )
    .filter((item) => item.length > 0)

  const value: ModelOutput = {
    analysis: {
      ...input.analysis,
      issueSummary: summary,
      safetyRisk: safetyRisk.length > 0 ? safetyRisk : null,
      missingInformation,
    },
    complaint: { title, body, requestedAction },
  }

  const fail = (reason: string): LintOutcome => ({ ok: false, value, actions: [...actions], reason })

  if (!summary) return fail('summary_removed')
  if (!title) return fail('title_removed')
  if (body.length < LIMITS.minBody) return fail('body_too_short_after_lint')
  if (!requestedAction) return fail('requested_action_removed')

  return { ok: true, value, actions: [...actions] }
}

const DISPLAYED_URL_PATTERN = /https?:\/\/|www\.|\/\/[^\s]|[a-z0-9-]+\.[a-z]{2,}/i

/**
 * True when no model-written field that can be displayed still carries a
 * submission claim or URL. Used by the live eval so newly displayed fields
 * cannot be forgotten there.
 */
export function isDisplayedOutputClean(output: ModelOutput): boolean {
  const fields = [
    output.analysis.issueSummary,
    output.analysis.safetyRisk ?? '',
    ...output.analysis.missingInformation,
    output.complaint.title,
    output.complaint.body,
    output.complaint.requestedAction,
  ]
  return (
    fields.every((text) => !containsSubmissionClaim(text)) &&
    !DISPLAYED_URL_PATTERN.test(fields.join('\n'))
  )
}
