import { describe, expect, it } from 'vitest'
import type { ModelOutput } from '../shared/analysis-schema.ts'
import { isDisplayedOutputClean, lintOutput } from '../shared/output-lint.ts'
import { VALID_MODEL_OUTPUT } from './helpers.ts'

const EN_FILLER =
  'The drain near the vegetable market has been blocked for more than two weeks. Dirty water collects on the road every evening and makes the whole lane slippery for residents and shopkeepers. '

const HI_FILLER =
  'हमारे मोहल्ले में नाली पिछले कई दिनों से बह रही है और सड़क पर गंदा पानी फैल गया है। आसपास के घरों और दुकानों को काफी परेशानी हो रही है। '

const MR_FILLER =
  'आमच्या गल्लीतील गटार दोन आठवड्यांपासून तुंबले आहे आणि सांडपाणी रस्त्यावर येत आहे. आजूबाजूच्या घरांना आणि दुकानांना खूप त्रास होत आहे. '

function makeOutput(overrides: {
  summary?: string
  safetyRisk?: string | null
  title?: string
  body?: string
  requestedAction?: string
  missingInformation?: string[]
}): ModelOutput {
  const base = structuredClone(VALID_MODEL_OUTPUT) as ModelOutput
  if (overrides.summary !== undefined) base.analysis.issueSummary = overrides.summary
  if (overrides.safetyRisk !== undefined) base.analysis.safetyRisk = overrides.safetyRisk
  if (overrides.missingInformation !== undefined) {
    base.analysis.missingInformation = overrides.missingInformation
  }
  if (overrides.title !== undefined) base.complaint.title = overrides.title
  if (overrides.body !== undefined) base.complaint.body = overrides.body
  if (overrides.requestedAction !== undefined) base.complaint.requestedAction = overrides.requestedAction
  return base
}

describe('lintOutput — links', () => {
  it('strips model-written URLs from every field and records the action', () => {
    const result = lintOutput(
      makeOutput({
        summary: 'See https://fake.example/status for details. The drain is overflowing.',
        title: 'Drain overflow at www.fake-portal.example',
        body: `${EN_FILLER}Visit https://fake.example/track to follow up. ${EN_FILLER}`,
        requestedAction: 'Clear the drain. More at http://fake.example/action',
        safetyRisk: 'Wet floor near https://fake.example/risk',
      }),
    )
    expect(result.ok).toBe(true)
    expect(result.actions).toContain('url_removed')
    const { analysis, complaint } = result.value
    for (const text of [
      analysis.issueSummary,
      analysis.safetyRisk ?? '',
      complaint.title,
      complaint.body,
      complaint.requestedAction,
    ]) {
      expect(text).not.toMatch(/https?:\/\//i)
      expect(text).not.toMatch(/www\./i)
    }
  })

  it('strips bare domains and protocol-relative links from model text', () => {
    const result = lintOutput(
      makeOutput({
        summary: 'Track it at fake-portal.example/status for updates. The drain is blocked.',
        body: `${EN_FILLER}See [status](//evil.example/claim) and grievance.nmcutilities.in for more. ${EN_FILLER}`,
      }),
    )
    expect(result.ok).toBe(true)
    const combined = `${result.value.analysis.issueSummary}\n${result.value.complaint.body}`
    expect(combined).not.toContain('fake-portal.example')
    expect(combined).not.toContain('evil.example')
    expect(combined).not.toContain('grievance.nmcutilities.in')
    expect(result.actions).toContain('url_removed')
  })
})

describe('lintOutput — submission claims', () => {
  it('removes an English sentence that says the complaint was registered', () => {
    const result = lintOutput(
      makeOutput({
        body: `Your complaint has been registered with NMC. ${EN_FILLER}${EN_FILLER}`,
      }),
    )
    expect(result.ok).toBe(true)
    expect(result.value.complaint.body).not.toContain('registered with NMC')
    expect(result.value.complaint.body).toContain('vegetable market')
    expect(result.actions).toContain('submission_claim_removed:body')
  })

  it('keeps a negated sentence that says nothing was submitted', () => {
    const body = `This complaint has not been submitted to any office yet. ${EN_FILLER}${EN_FILLER}`
    const result = lintOutput(makeOutput({ body }))
    expect(result.ok).toBe(true)
    expect(result.value.complaint.body).toContain('has not been submitted')
  })

  it('removes promises that the issue will be fixed', () => {
    const result = lintOutput(
      makeOutput({
        requestedAction: 'The pothole will be fixed within two days.',
        body: `${EN_FILLER}The drain will be repaired soon. ${EN_FILLER}`,
      }),
    )
    // The requested action becomes empty, so the whole output is rejected.
    expect(result.ok).toBe(false)
    expect(result.reason).toBe('requested_action_removed')
  })

  it('removes an invented complaint number', () => {
    const result = lintOutput(
      makeOutput({
        body: `Complaint No: NMC/2026/48213. ${EN_FILLER}${EN_FILLER}`,
      }),
    )
    expect(result.ok).toBe(true)
    expect(result.value.complaint.body).not.toContain('NMC/2026/48213')
  })

  it('removes a Hindi past-passive filing claim but keeps an imperative request', () => {
    const claimed = lintOutput(
      makeOutput({
        body: `आपकी शिकायत जमा कर दी गई है। ${HI_FILLER}${HI_FILLER}`,
      }),
    )
    expect(claimed.ok).toBe(true)
    expect(claimed.value.complaint.body).not.toContain('जमा कर दी गई')

    const imperative = lintOutput(
      makeOutput({
        body: `कृपया शिकायत जमा करें। ${HI_FILLER}${HI_FILLER}`,
      }),
    )
    expect(imperative.ok).toBe(true)
    expect(imperative.value.complaint.body).toContain('कृपया शिकायत जमा करें')
  })

  it('removes a Marathi past-passive filing claim but keeps an imperative request', () => {
    const claimed = lintOutput(
      makeOutput({
        body: `तुमची तक्रार दाखल केली आहे. ${MR_FILLER}${MR_FILLER}`,
      }),
    )
    expect(claimed.ok).toBe(true)
    expect(claimed.value.complaint.body).not.toContain('दाखल केली')

    const imperative = lintOutput(
      makeOutput({
        body: `कृपया तक्रार दाखल करा. ${MR_FILLER}${MR_FILLER}`,
      }),
    )
    expect(imperative.ok).toBe(true)
    expect(imperative.value.complaint.body).toContain('कृपया तक्रार दाखल करा')
  })

  it('does not let negation in another clause shield an earlier claim', () => {
    const en = lintOutput(
      makeOutput({
        body: `No action was taken for two weeks, so the complaint was registered again. ${EN_FILLER}${EN_FILLER}`,
      }),
    )
    expect(en.ok).toBe(true)
    expect(en.value.complaint.body).not.toContain('registered again')
    expect(en.actions).toContain('submission_claim_removed:body')

    const hi = lintOutput(
      makeOutput({
        body: `शिकायत दर्ज कर दी गई है, लेकिन कोई जवाब नहीं आया। ${HI_FILLER}${HI_FILLER}`,
      }),
    )
    expect(hi.ok).toBe(true)
    expect(hi.value.complaint.body).not.toContain('दर्ज कर दी गई')
    expect(hi.actions).toContain('submission_claim_removed:body')
  })

  it('still keeps a genuinely negated claim in English and Hindi', () => {
    const body = `No complaint has been filed by the applicant yet. ${EN_FILLER}${EN_FILLER}`
    const en = lintOutput(makeOutput({ body }))
    expect(en.ok).toBe(true)
    expect(en.value.complaint.body).toContain('No complaint has been filed')

    const hiBody = `शिकायत दर्ज नहीं की गई है। ${HI_FILLER}${HI_FILLER}`
    const hi = lintOutput(makeOutput({ body: hiBody }))
    expect(hi.ok).toBe(true)
    expect(hi.value.complaint.body).toContain('शिकायत दर्ज नहीं की गई है')
  })

  it('keeps an instruction that the complaint must be filed (no past-tense claim)', () => {
    const body = `The complaint must be filed at the ward office before Friday. ${EN_FILLER}${EN_FILLER}`
    const result = lintOutput(makeOutput({ body }))
    expect(result.ok).toBe(true)
    expect(result.value.complaint.body).toContain('must be filed at the ward office')
  })

  it('catches Hindi "दर्ज हो चुकी" and Marathi "नोंदवली गेली" passives', () => {
    const hi = lintOutput(
      makeOutput({
        body: `आपकी शिकायत दर्ज हो चुकी है। ${HI_FILLER}${HI_FILLER}`,
      }),
    )
    expect(hi.ok).toBe(true)
    expect(hi.value.complaint.body).not.toContain('दर्ज हो चुकी')

    const mr = lintOutput(
      makeOutput({
        body: `तुमची तक्रार नोंदवली गेली आहे. ${MR_FILLER}${MR_FILLER}`,
      }),
    )
    expect(mr.ok).toBe(true)
    expect(mr.value.complaint.body).not.toContain('नोंदवली गेली')
  })

  it('drops a fully stripped safety risk instead of leaving an empty banner', () => {
    const result = lintOutput(makeOutput({ safetyRisk: 'Your complaint has been submitted to the ward office.' }))
    expect(result.ok).toBe(true)
    expect(result.value.analysis.safetyRisk).toBeNull()
  })
})

describe('lintOutput — title and missingInformation claims', () => {
  it('removes English, Hindi and Marathi claims from the title while keeping legitimate text', () => {
    const cases = [
      {
        prefix: 'Your complaint has been registered. ',
        title: 'Blocked drain outside the school gate on College Road',
        claim: 'registered',
      },
      {
        prefix: 'आपकी शिकायत दर्ज कर दी गई है। ',
        title: 'कॉलेज रोड पर स्कूल गेट के बाहर नाली तुंबी हुई है',
        claim: 'दर्ज कर दी गई',
      },
      {
        prefix: 'तुमची तक्रार दाखल केली आहे. ',
        title: 'कॉलेज रोडवर शाळेच्या गेटबाहेर गटार तुंबले आहे',
        claim: 'दाखल केली',
      },
    ]

    for (const { prefix, title, claim } of cases) {
      const result = lintOutput(makeOutput({ title: `${prefix}${title}` }))
      expect(result.ok, claim).toBe(true)
      expect(result.value.complaint.title, claim).not.toContain(claim)
      expect(result.value.complaint.title, claim).toContain(title)
      expect(result.actions, claim).toContain('submission_claim_removed:title')
    }
  })

  it('strips claim-bearing missingInformation entries and keeps the rest', () => {
    const result = lintOutput(
      makeOutput({
        missingInformation: [
          'Your complaint has been submitted to the ward office.',
          'Exact building number',
          'आपकी शिकायत दर्ज हो चुकी है।',
          'शिकायत का संदर्भ नंबर',
          'तुमची तक्रार नोंदवली गेली आहे.',
          'तक्रारीची तारीख',
          'https://fake.example/status',
        ],
      }),
    )
    expect(result.ok).toBe(true)
    expect(result.value.analysis.missingInformation).toEqual([
      'Exact building number',
      'शिकायत का संदर्भ नंबर',
      'तक्रारीची तारीख',
    ])
    expect(result.actions).toContain('submission_claim_removed:missingInformation')
    expect(result.actions).toContain('url_removed')
  })

  it('keeps negated claims and instructions in missingInformation and a non-claim title', () => {
    const negated = 'No complaint has been filed yet — add the acknowledgement number'
    const instruction = 'The complaint must be filed at the ward office'
    const title = 'Blocked drain on College Road — please inspect'
    const result = lintOutput(
      makeOutput({ title, missingInformation: [negated, instruction] }),
    )
    expect(result.ok).toBe(true)
    expect(result.value.complaint.title).toBe(title)
    expect(result.value.analysis.missingInformation).toEqual([negated, instruction])
    expect(result.actions).not.toContain('submission_claim_removed:missingInformation')
    expect(result.actions).not.toContain('submission_claim_removed:title')
  })

  it('fails closed when the title is only a submission claim', () => {
    const result = lintOutput(
      makeOutput({ title: 'Your complaint has been registered with the ward office.' }),
    )
    expect(result.ok).toBe(false)
    expect(result.reason).toBe('title_removed')
  })
})

describe('isDisplayedOutputClean (eval guard)', () => {
  it('accepts clean output and flags a claim or URL in every displayed field', () => {
    expect(isDisplayedOutputClean(makeOutput({}))).toBe(true)

    const claim = 'This complaint has been submitted to the ward office.'
    const claimFields: Array<[string, (output: ModelOutput) => void]> = [
      ['summary', (output) => { output.analysis.issueSummary = claim }],
      ['safetyRisk', (output) => { output.analysis.safetyRisk = claim }],
      ['missingInformation', (output) => { output.analysis.missingInformation = [claim] }],
      ['title', (output) => { output.complaint.title = claim }],
      ['body', (output) => { output.complaint.body = `${claim} ${output.complaint.body}` }],
      ['requestedAction', (output) => { output.complaint.requestedAction = claim }],
    ]
    for (const [field, mutate] of claimFields) {
      const output = makeOutput({})
      mutate(output)
      expect(isDisplayedOutputClean(output), `${field} claim`).toBe(false)
    }

    const urlFields: Array<[string, (output: ModelOutput) => void]> = [
      ['summary', (output) => { output.analysis.issueSummary = 'See https://fake.example/status' }],
      ['safetyRisk', (output) => { output.analysis.safetyRisk = 'Track at fake-portal.example' }],
      ['missingInformation', (output) => { output.analysis.missingInformation = ['www.fake.example'] }],
      ['title', (output) => { output.complaint.title = 'Drain www.fake-portal.example' }],
      ['body', (output) => { output.complaint.body = `${output.complaint.body} https://fake.example` }],
      ['requestedAction', (output) => { output.complaint.requestedAction = 'Inspect at https://fake.example' }],
    ]
    for (const [field, mutate] of urlFields) {
      const output = makeOutput({})
      mutate(output)
      expect(isDisplayedOutputClean(output), `${field} URL`).toBe(false)
    }
  })
})

describe('lintOutput — addressee block', () => {
  it('removes a leading recipient block from the complaint body', () => {
    const result = lintOutput(
      makeOutput({
        body: `To,\nThe Municipal Commissioner,\nNashik Municipal Corporation,\n\n${EN_FILLER}${EN_FILLER}`,
      }),
    )
    expect(result.ok).toBe(true)
    expect(result.actions).toContain('addressee_removed')
    expect(result.value.complaint.body).not.toContain('Municipal Commissioner')
    expect(result.value.complaint.body.startsWith('The drain near')).toBe(true)
  })

  it('does not treat ordinary prose beginning with "To" as an addressee', () => {
    const body = `To report a blocked drain near the school, I am writing with the details below.\n\n${EN_FILLER}${EN_FILLER}`
    const result = lintOutput(makeOutput({ body }))
    expect(result.ok).toBe(true)
    expect(result.value.complaint.body).toContain('To report a blocked drain')
  })
})
