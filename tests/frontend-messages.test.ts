import { describe, expect, it } from 'vitest'
import { MESSAGES } from '../src/i18n/messages.ts'

describe('consent and rate-limit copy', () => {
  it('states that descriptions are not saved on servers and drafts stay in the browser tab', () => {
    expect(MESSAGES.en['form.consent']).toContain('not saved on our servers')
    expect(MESSAGES.en['form.consent']).toContain('temporarily kept in this browser tab')

    expect(MESSAGES.hi['form.consent']).toContain('सर्वर पर सहेजा नहीं जाता')
    expect(MESSAGES.hi['form.consent']).toContain('ब्राउज़र टैब में अस्थायी रूप से रखा जाता है')

    expect(MESSAGES.mr['form.consent']).toContain('सर्व्हरवर साठवले जात नाही')
    expect(MESSAGES.mr['form.consent']).toContain('ब्राउझर टॅबमध्ये तात्पुरता ठेवला जातो')
  })

  it('does not name a hardcoded provider in consent or privacy copy', () => {
    for (const locale of ['en', 'hi', 'mr'] as const) {
      for (const key of ['form.consent', 'privacy.p1'] as const) {
        const copy = MESSAGES[locale][key]
        expect(copy, `${locale} ${key}`).not.toMatch(/Google|Gemini/i)
        expect(copy, `${locale} ${key}`).toContain('AI')
      }
    }
  })

  it('truthfully discloses that issue text is sent to the configured AI service', () => {
    expect(MESSAGES.en['form.consent']).toContain(
      'my description will be sent to the AI service configured for this app',
    )
    expect(MESSAGES.en['privacy.p1']).toContain(
      'the text you typed',
    )
    expect(MESSAGES.en['privacy.p1']).toContain(
      'is sent to the AI service configured for this deployment',
    )

    expect(MESSAGES.hi['form.consent']).toContain('मेरा विवरण')
    expect(MESSAGES.hi['form.consent']).toContain('AI सेवा को भेजा जाएगा')
    expect(MESSAGES.hi['privacy.p1']).toContain('AI सेवा को भेजा जाता है')

    expect(MESSAGES.mr['form.consent']).toContain('माझे वर्णन')
    expect(MESSAGES.mr['form.consent']).toContain('AI सेवेला पाठवले जाईल')
    expect(MESSAGES.mr['privacy.p1']).toContain('AI सेवेला पाठवला जातो')
  })

  it('does not hardcode a fixed wait into rate-limit errors', () => {
    expect(MESSAGES.en['errors.RATE_LIMITED'].toLowerCase()).not.toContain('minute')
    expect(MESSAGES.hi['errors.RATE_LIMITED']).not.toContain('मिनट')
    expect(MESSAGES.mr['errors.RATE_LIMITED']).not.toContain('मिनिट')
  })
})

describe('result retry and saved-state copy', () => {
  it('says editing and trying AI again happens through a fresh form submission', () => {
    expect(MESSAGES.en['result.tryAiAgain']).toBe('Edit and try AI again')
    expect(MESSAGES.en['result.tryAiAgainHint']).toContain('tick the consent box')
    expect(MESSAGES.en['result.tryAiAgainHint']).toContain('submit again')
    expect(MESSAGES.en['result.tryAiAgainHint']).toContain('new AI analysis')

    expect(MESSAGES.hi['result.tryAiAgain']).toContain('बदलें')
    expect(MESSAGES.hi['result.tryAiAgain']).toContain('AI')
    expect(MESSAGES.hi['result.tryAiAgainHint']).toContain('सहमति का बॉक्स')
    expect(MESSAGES.hi['result.tryAiAgainHint']).toContain('फिर से जमा करें')

    expect(MESSAGES.mr['result.tryAiAgain']).toContain('बदला')
    expect(MESSAGES.mr['result.tryAiAgain']).toContain('AI')
    expect(MESSAGES.mr['result.tryAiAgainHint']).toContain('संमतीचा बॉक्स')
    expect(MESSAGES.mr['result.tryAiAgainHint']).toContain('पुन्हा सादर करा')

    for (const locale of ['en', 'hi', 'mr'] as const) {
      expect(MESSAGES[locale]['result.tryAiAgain']).not.toMatch(/^Try AI again$/)
      expect(MESSAGES[locale]['result.tryAiAgain']).not.toBe('')
    }
  })

  it('distinguishes unsaved changed drafts from history-saved drafts', () => {
    expect(MESSAGES.en['result.unsavedChanges']).toContain('not saved to history')
    expect(MESSAGES.en['result.unsavedChanges']).toContain('Save changes to history')

    expect(MESSAGES.hi['result.unsavedChanges']).toContain('सहेजे नहीं गए')
    expect(MESSAGES.hi['result.unsavedChanges']).toContain('सहेजें')

    expect(MESSAGES.mr['result.unsavedChanges']).toContain('सेव्ह केलेले नाहीत')
    expect(MESSAGES.mr['result.unsavedChanges']).toContain('सेव्ह करा')

    for (const locale of ['en', 'hi', 'mr'] as const) {
      expect(MESSAGES[locale]['result.unsavedChanges']).not.toBe(
        MESSAGES[locale]['result.savedStatus'],
      )
    }
  })
})
