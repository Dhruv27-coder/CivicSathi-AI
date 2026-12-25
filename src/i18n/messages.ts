/**
 * UI copy for English, Hindi and Marathi.
 *
 * `en` is the canonical key set: the other locales are typed as
 * `Record<MessageKey, string>`, so a missing translation is a compile error.
 *
 * Hindi and Marathi were written by the developer and have NOT been reviewed by
 * a native speaker yet (see `TRANSLATIONS_REVIEWED` in shared/data-meta.ts).
 */

import type { Locale } from '../../shared/types.ts'

const en = {
  'app.name': 'CivicSathi AI',
  'app.tagline': 'Describe a civic problem. Get a complaint you can file yourself.',
  'nav.newReport': 'New report',
  'nav.history': 'History',
  'nav.privacy': 'Privacy',
  'nav.primary': 'Primary',
  'nav.skipToContent': 'Skip to main content',

  'route.report': 'New report',
  'route.result': 'Your draft',
  'route.privacy': 'Privacy',
  'route.history': 'History',
  'route.notFound': 'Page not found',

  'home.title': 'What is the problem in your area?',
  'home.subtitle':
    'Write it in your own words. We will analyse it, draft a complaint, and show you the office that handles it — with the steps and evidence you need.',
  'home.intro':
    'No account, no photo, no cost. Nothing is submitted anywhere; you file the complaint yourself.',

  'form.language': 'Language',
  'form.city': 'City',
  'form.cityNashik': 'Nashik',
  'form.cityOther': 'Other city or not sure',
  'form.description': 'Describe the issue',
  'form.descriptionHint':
    'Say what is wrong, where it is, and how long it has been like that. Do not include names or phone numbers.',
  'form.descriptionPlaceholder':
    'Example: The drain outside the school gate on College Road has been overflowing for four days. Sewage is on the footpath and children walk through it.',
  'form.lengthHint': 'Write at least {min} characters and up to {max}.',
  'form.charCount': '{used} / {max} characters',
  'form.minError': 'Please write at least {min} characters.',
  'form.maxError': 'Please shorten the description to {max} characters or fewer.',
  'form.category': 'Category (optional)',
  'form.categoryHint':
    'Used only for a plain template if AI is unavailable. It is not sent to the AI.',
  'form.consent':
    'I agree that my description will be sent to the AI service configured for this app for analysis. The description is not saved on our servers. Your draft is temporarily kept in this browser tab.',
  'form.consentLink': 'Read what is sent',
  'form.submit': 'Analyse and draft complaint',
  'form.submitting': 'Analysing…',
  'form.loading': 'Analysing… this can take up to 20 seconds.',
  'form.errorTitle': 'Could not create the draft',
  'form.tryAgain': 'Try again',
  'form.useTemplate': 'Use a plain template instead',
  'form.fallbackNote':
    'This does not use AI. It builds a plain complaint from your own words and the checked department lookup.',
  'form.waitNotice': 'You can try again in {wait}.',
  'form.draftNotSaved':
    'Could not save this draft in the browser tab. Your text may be lost if you leave or refresh this page.',

  'steps.title': 'How it works',
  'steps.one': 'You describe the problem in English, Hindi or Marathi.',
  'steps.two': 'The AI writes an analysis and a formal complaint draft.',
  'steps.three': 'You copy the draft and file it on the official portal yourself.',

  'privacy.shortTitle': 'What happens to your text',
  'privacy.shortBody':
    'Your description is sent once to the AI provider when you ask for AI analysis. The draft is kept only in this browser tab, and in local history only if you choose to save it. It is not posted anywhere. The department, helpline and portal details come from a checked lookup table, not from the AI.',

  'result.bannerTitle': 'AI-assisted draft — not submitted',
  'result.bannerBody':
    'This is a draft for you to review and file yourself. No complaint has been registered with any office.',
  'result.manualBannerTitle': 'Plain complaint template — not submitted',
  'result.manualBannerBody':
    'This template uses your own words and a checked department lookup. AI did not write it. No complaint has been registered with any office.',
  'result.manualNote':
    'AI analysis was not used, so this plain template was built from your description and the category you chose. It has no AI-written analysis.',
  'result.safetyTitle': 'Safety risk noticed',
  'result.safetyBody':
    'If anyone is in immediate danger, contact emergency services first. Then use the steps below.',
  'result.analysisTitle': 'Analysis',
  'result.aiTag': 'AI-generated',
  'result.aiEditedTag': 'AI-generated · edited by you',
  'result.manualTag': 'Plain template — no AI',
  'result.severity': 'Severity',
  'severity.low': 'Low',
  'severity.medium': 'Medium',
  'severity.high': 'High',
  'result.summary': 'Summary',
  'result.missingTitle': 'Details worth adding before you file',
  'result.complaintTitle': 'Complaint draft',
  'result.requestedAction': 'Requested action',
  'result.copy': 'Copy complaint',
  'result.copied': 'Copied to clipboard',
  'result.copyFailed': 'Could not copy. Select the text and copy it manually.',
  'result.original': 'Your original description',
  'result.nextTitle': 'What to do next',
  'result.routingTitle': 'Where to file it',
  'result.verifiedTag': 'Verified lookup — not AI',
  'result.department': 'Department',
  'result.office': 'What they handle',
  'result.channel': 'Filing channel',
  'result.openPortal': 'Open the official portal',
  'result.escalation': 'If there is no response',
  'result.checklistTitle': 'Evidence to keep ready',
  'result.sources': 'Sources checked',
  'result.lastVerified': 'Last verified',
  'result.genericNote':
    'City-specific routing is only verified for Nashik. For other cities this is general state-level guidance.',
  'result.edit': 'Edit the report',
  'result.startOver': 'Start a new report',
  'result.tryAiAgain': 'Edit and try AI again',
  'result.tryAiAgainHint':
    'Opens the report form with your description filled in. Review it, tick the consent box, and submit again to request a new AI analysis.',
  'result.disclaimer':
    'CivicSathi AI is an assistant, not an official channel. Always check the department and portal before relying on them.',
  'result.languageNote':
    'This draft was written in {language}. Changing the display language does not translate it.',
  'result.fieldTitle': 'Complaint title',
  'result.fieldBody': 'Complaint body',
  'result.fieldAction': 'Requested action',
  'result.fieldHint':
    'You can edit these fields. Copy, print and history use your edited text.',
  'result.fieldTooLong': '{field} must be {max} characters or fewer.',
  'result.editPersistHint':
    'Edits are kept in this browser tab until you start over.',
  'result.print': 'Print / Save as PDF',
  'result.printHint':
    "Opens your browser's print dialog. Choose “Save as PDF” there to keep a copy.",
  'result.saveHistory': 'Save to history',
  'result.savedHistory': 'Saved to history',
  'result.updateHistory': 'Save changes to history',
  'result.savedStatus': 'Saved to history. You can open it from the History page.',
  'result.unsavedChanges':
    'You have changes not saved to history yet. Use “Save changes to history” to keep them.',
  'result.saveFailed':
    'Could not save to the browser. Browser storage may be full or blocked.',
  'result.persistWarning':
    'This draft could not be saved in this browser tab. Recent changes may be lost if you refresh or close the tab.',
  'result.openFormFailed':
    'Could not open the report form with your text because browser storage is unavailable or blocked. Your draft is still shown here.',

  'manual.title': 'Complaint: {category}',
  'manual.subjectLine': 'Subject: Complaint about {category}.',
  'manual.requestedAction':
    'Please inspect the problem described above and take the necessary action at the earliest.',

  'history.title': 'Saved complaints',
  'history.intro':
    'These are stored only in this browser. Nothing here was sent to any office.',
  'history.emptyTitle': 'No saved complaints',
  'history.emptyBody': 'Use “Save to history” on a complaint draft to keep it here.',
  'history.open': 'Open',
  'history.openLabel': 'Open complaint: {title}',
  'history.reexport': 'Open and print',
  'history.reexportLabel': 'Open and print complaint: {title}',
  'history.delete': 'Delete',
  'history.deleteLabel': 'Delete complaint: {title}',
  'history.confirmDelete': 'Delete this saved complaint?',
  'history.cancel': 'Cancel',
  'history.deleted': 'Saved complaint deleted.',
  'history.clearAll': 'Clear all history',
  'history.confirmClear': 'Delete all {count} saved complaints? This cannot be undone.',
  'history.confirmClearYes': 'Delete all',
  'history.cleared': 'All saved history cleared.',
  'history.storageUnavailable':
    'Browser storage is unavailable or blocked, so history cannot be read or saved.',
  'history.storageCorrupt':
    'Some saved history could not be read and was skipped.',
  'history.actionFailed':
    'Could not update saved history. Browser storage may be full or blocked.',
  'history.savedLabel': 'Saved',

  'print.sheetTitle': 'Complaint draft',
  'print.preparedOn': 'Prepared on',
  'print.language': 'Draft language',
  'print.provenance': 'Draft source',
  'print.footer':
    'Draft prepared with CivicSathi AI. Not submitted by CivicSathi AI. Review the facts and file it yourself.',

  'privacy.title': 'Privacy and data handling',
  'privacy.p1':
    'When you submit a report, the text you typed — plus the language and city you selected — is sent to the AI service configured for this deployment to generate the analysis and complaint draft. That is the only outbound transfer.',
  'privacy.p2':
    'This application does not create an account, does not store your report in a database, and does not attach your name, phone number or address. Do not type personal details into the description.',
  'privacy.p3':
    'Requests are rate limited. To do that without keeping your IP address, the server hashes it with a secret salt and keeps only the hash in memory for the life of the server process.',
  'privacy.p4':
    'The department names, helpline numbers, filing portals and evidence checklists are not generated by the AI. They come from a curated table that cites the official page and the date it was checked.',
  'privacy.p5':
    'Nothing is submitted on your behalf. You review the draft, copy it, and file it yourself on the official portal — so the acknowledgement and token number come from the government, not from this app.',
  'privacy.p6':
    'Local storage in this browser: the form draft and the complaint you are working on are kept in this tab’s session storage so a refresh does not lose them. Your language choice and any complaints you explicitly save to history are kept in this browser’s local storage. They stay on your device and are not sent to this app’s server. Use the History page to delete saved complaints or clear all history. Closing the tab clears the working draft. Your consent is never saved.',
  'privacy.h1': 'What leaves this browser',
  'privacy.h2': 'What we do not store',
  'privacy.h3': 'Request limits',
  'privacy.h4': 'Checked sources, not AI guesses',
  'privacy.h5': 'You file it yourself',
  'privacy.h6': 'Storage in this browser',

  'footer.disclaimer': 'Draft only — CivicSathi AI never files a complaint for you.',
  'footer.dataNote': 'Department and portal details last checked',
  'footer.translationNote':
    'Hindi and Marathi text has not yet been reviewed by a native speaker.',

  'common.backHome': 'Back to the report form',
  'common.notFound': 'That page does not exist.',
  'common.opensInNewTab': 'opens in a new tab',

  'time.second': '{n} second',
  'time.seconds': '{n} seconds',
  'time.minute': '{n} minute',
  'time.minutes': '{n} minutes',
  'time.hour': '{n} hour',
  'time.hours': '{n} hours',
  'time.pair': '{a} {b}',

  'errors.INVALID_INPUT': 'Please check the form: the description must be between 10 and 2000 characters.',
  'errors.CONSENT_REQUIRED': 'Please tick the consent box so your text can be sent for analysis.',
  'errors.RATE_LIMITED': 'Too many requests right now. Please try again.',
  'errors.RATE_LIMITED_WAIT': 'Too many requests. Please wait {wait} and try again.',
  'errors.AI_DISABLED': 'AI analysis is switched off on this deployment. Please try again later.',
  'errors.AI_UNAVAILABLE': 'The AI service is unavailable right now. Please try again shortly.',
  'errors.CONTENT_REJECTED':
    'The draft could not be verified as safe and factual. Please add more detail and try again.',
  'errors.INTERNAL_ERROR': 'Something went wrong on the server. Please try again.',
  'errors.IMAGE_TOO_LARGE': 'The image is too large. Photo upload is not supported yet.',
  'errors.UNSUPPORTED_IMAGE': 'That image type is not supported. Photo upload is not supported yet.',
  'errors.METHOD_NOT_ALLOWED': 'This request method is not supported.',
  'errors.NETWORK': 'Could not reach the server. Check your connection and try again.',
  'errors.TIMEOUT': 'The request took too long and was stopped. Check your connection and try again.',
  'errors.UNKNOWN': 'Something unexpected happened. Please try again.',
} as const

export type MessageKey = keyof typeof en

const hi: Record<MessageKey, string> = {
  'app.name': 'CivicSathi AI',
  'app.tagline': 'नागरिक समस्या लिखें। ऐसी शिकायत पाएं जिसे आप खुद दर्ज कर सकें।',
  'nav.newReport': 'नई रिपोर्ट',
  'nav.history': 'इतिहास',
  'nav.privacy': 'गोपनीयता',
  'nav.primary': 'मुख्य',
  'nav.skipToContent': 'मुख्य सामग्री पर जाएं',

  'route.report': 'नई रिपोर्ट',
  'route.result': 'आपका मसौदा',
  'route.privacy': 'गोपनीयता',
  'route.history': 'इतिहास',
  'route.notFound': 'पेज नहीं मिला',

  'home.title': 'आपके इलाके में क्या समस्या है?',
  'home.subtitle':
    'अपने शब्दों में लिखें। हम इसका विश्लेषण करेंगे, शिकायत का मसौदा बनाएंगे, और बताएंगे कि कौन सा कार्यालय इसे देखता है — साथ में ज़रूरी कदम और सबूत।',
  'home.intro':
    'कोई खाता नहीं, कोई फोटो नहीं, कोई शुल्क नहीं। कहीं कोई शिकायत दर्ज नहीं होती; आप खुद दर्ज करते हैं।',

  'form.language': 'भाषा',
  'form.city': 'शहर',
  'form.cityNashik': 'नाशिक',
  'form.cityOther': 'दूसरा शहर या पता नहीं',
  'form.description': 'समस्या लिखें',
  'form.descriptionHint':
    'क्या गड़बड़ है, कहाँ है, और कितने समय से है — यह लिखें। नाम या फोन नंबर न लिखें।',
  'form.descriptionPlaceholder':
    'उदाहरण: कॉलेज रोड पर स्कूल के गेट के बाहर नाला चार दिन से बह रहा है। फुटपाथ पर सीवेज है और बच्चे उसी रास्ते से जाते हैं।',
  'form.lengthHint': 'कम से कम {min} और अधिकतम {max} अक्षर लिखें।',
  'form.charCount': '{used} / {max} अक्षर',
  'form.minError': 'कृपया कम से कम {min} अक्षर लिखें।',
  'form.maxError': 'कृपया विवरण को {max} अक्षरों या उससे कम तक छोटा करें।',
  'form.category': 'श्रेणी (वैकल्पिक)',
  'form.categoryHint':
    'AI उपलब्ध न होने पर सादे टेम्पलेट के लिए ही उपयोग होती है। यह AI को नहीं भेजी जाती।',
  'form.consent':
    'मैं सहमत हूँ कि मेरा विवरण विश्लेषण के लिए इस ऐप की AI सेवा को भेजा जाएगा। विवरण हमारे सर्वर पर सहेजा नहीं जाता। आपका मसौदा इस ब्राउज़र टैब में अस्थायी रूप से रखा जाता है।',
  'form.consentLink': 'देखें क्या भेजा जाता है',
  'form.submit': 'विश्लेषण करें और मसौदा बनाएं',
  'form.submitting': 'विश्लेषण हो रहा है…',
  'form.loading': 'विश्लेषण हो रहा है… इसमें 20 सेकंड तक लग सकते हैं।',
  'form.errorTitle': 'मसौदा नहीं बन सका',
  'form.tryAgain': 'फिर कोशिश करें',
  'form.useTemplate': 'इसके बजाय सादा टेम्पलेट इस्तेमाल करें',
  'form.fallbackNote':
    'इसमें AI का उपयोग नहीं होता। यह आपके शब्दों और जाँची गई विभागीय सूची से एक सादी शिकायत बनाता है।',
  'form.waitNotice': '{wait} बाद फिर कोशिश कर सकते हैं।',
  'form.draftNotSaved':
    'यह मसौदा ब्राउज़र टैब में नहीं सहेजा जा सका। पेज छोड़ने या रीफ्रेश करने पर आपका टेक्स्ट खो सकता है।',

  'steps.title': 'यह कैसे काम करता है',
  'steps.one': 'आप अंग्रेज़ी, हिंदी या मराठी में समस्या लिखते हैं।',
  'steps.two': 'AI विश्लेषण और औपचारिक शिकायत का मसौदा तैयार करता है।',
  'steps.three': 'आप मसौदा कॉपी करके खुद सरकारी पोर्टल पर दर्ज करते हैं।',

  'privacy.shortTitle': 'आपका टेक्स्ट कहाँ जाता है',
  'privacy.shortBody':
    'AI विश्लेषण माँगने पर आपका विवरण एक बार AI सेवा को भेजा जाता है। मसौदा केवल इस ब्राउज़र टैब में रहता है, और इतिहास में तभी जाता है जब आप उसे सहेजना चुनें। यह कहीं पोस्ट नहीं होता। विभाग, हेल्पलाइन और पोर्टल की जानकारी जाँची गई सूची से आती है, AI से नहीं।',

  'result.bannerTitle': 'AI-सहायता वाला मसौदा — दर्ज नहीं हुआ',
  'result.bannerBody':
    'यह समीक्षा के लिए मसौदा है, जिसे आप खुद दर्ज करेंगे। किसी कार्यालय में कोई शिकायत दर्ज नहीं हुई है।',
  'result.manualBannerTitle': 'सादा शिकायत टेम्पलेट — दर्ज नहीं हुआ',
  'result.manualBannerBody':
    'यह टेम्पलेट आपके शब्दों और जाँची गई विभागीय सूची से बना है। इसे AI ने नहीं लिखा। किसी कार्यालय में कोई शिकायत दर्ज नहीं हुई है।',
  'result.manualNote':
    'AI विश्लेषण का उपयोग नहीं हुआ, इसलिए यह सादा टेम्पलेट आपके विवरण और चुनी श्रेणी से बनाया गया है। इसमें AI द्वारा लिखा कोई विश्लेषण नहीं है।',
  'result.safetyTitle': 'सुरक्षा जोखिम दिखा',
  'result.safetyBody':
    'अगर किसी की जान को तुरंत खतरा है, तो पहले आपातकालीन सेवा से संपर्क करें। फिर नीचे दिए कदम उठाएं।',
  'result.analysisTitle': 'विश्लेषण',
  'result.aiTag': 'AI द्वारा तैयार',
  'result.aiEditedTag': 'AI द्वारा तैयार · आपके बदलाव के साथ',
  'result.manualTag': 'सादा टेम्पलेट — कोई AI नहीं',
  'result.severity': 'गंभीरता',
  'severity.low': 'कम',
  'severity.medium': 'मध्यम',
  'severity.high': 'ज़्यादा',
  'result.summary': 'सारांश',
  'result.missingTitle': 'दर्ज करने से पहले जोड़ने योग्य जानकारी',
  'result.complaintTitle': 'शिकायत का मसौदा',
  'result.requestedAction': 'अनुरोध',
  'result.copy': 'शिकायत कॉपी करें',
  'result.copied': 'क्लिपबोर्ड पर कॉपी हो गया',
  'result.copyFailed': 'कॉपी नहीं हो सका। टेक्स्ट चुनकर खुद कॉपी करें।',
  'result.original': 'आपका मूल विवरण',
  'result.nextTitle': 'आगे क्या करें',
  'result.routingTitle': 'शिकायत कहाँ दर्ज करें',
  'result.verifiedTag': 'जाँची गई जानकारी — AI से नहीं',
  'result.department': 'विभाग',
  'result.office': 'यह विभाग क्या देखता है',
  'result.channel': 'शिकायत का माध्यम',
  'result.openPortal': 'सरकारी पोर्टल खोलें',
  'result.escalation': 'जवाब न मिलने पर',
  'result.checklistTitle': 'तैयार रखने योग्य सबूत',
  'result.sources': 'जाँचे गए स्रोत',
  'result.lastVerified': 'अंतिम जाँच',
  'result.genericNote':
    'शहर-विशिष्ट जानकारी केवल नाशिक के लिए जाँची गई है। दूसरे शहरों के लिए यह सामान्य राज्य-स्तरीय मार्गदर्शन है।',
  'result.edit': 'रिपोर्ट बदलें',
  'result.startOver': 'नई रिपोर्ट शुरू करें',
  'result.tryAiAgain': 'बदलें और AI से फिर कोशिश करें',
  'result.tryAiAgainHint':
    'आपका विवरण भरा हुआ रिपोर्ट फ़ॉर्म खुलता है। उसे देखें, सहमति का बॉक्स चुनें और नया AI विश्लेषण पाने के लिए फिर से जमा करें।',
  'result.disclaimer':
    'CivicSathi AI एक सहायक है, सरकारी माध्यम नहीं। विभाग और पोर्टल पर भरोसा करने से पहले उन्हें स्वयं जाँचें।',
  'result.languageNote':
    'यह मसौदा {language} में लिखा गया है। भाषा बदलने से इसका अनुवाद नहीं होता।',
  'result.fieldTitle': 'शिकायत का शीर्षक',
  'result.fieldBody': 'शिकायत का पाठ',
  'result.fieldAction': 'अनुरोध',
  'result.fieldHint':
    'आप इन जानकारियों को बदल सकते हैं। कॉपी, प्रिंट और इतिहास आपके बदले हुए पाठ का उपयोग करते हैं।',
  'result.fieldTooLong': '{field} {max} अक्षरों या उससे कम का होना चाहिए।',
  'result.editPersistHint': 'नई रिपोर्ट शुरू करने तक बदलाव इस ब्राउज़र टैब में रहते हैं।',
  'result.print': 'प्रिंट करें / PDF के रूप में सहेजें',
  'result.printHint':
    'आपके ब्राउज़र का प्रिंट डायलॉग खुलता है। प्रति रखने के लिए वहाँ “Save as PDF” चुनें।',
  'result.saveHistory': 'इतिहास में सहेजें',
  'result.savedHistory': 'इतिहास में सहेजा गया',
  'result.updateHistory': 'इतिहास में बदलाव सहेजें',
  'result.savedStatus': 'इतिहास में सहेजा गया। इसे इतिहास पेज से खोल सकते हैं।',
  'result.unsavedChanges':
    'कुछ बदलाव अभी इतिहास में सहेजे नहीं गए हैं। उन्हें रखने के लिए “इतिहास में बदलाव सहेजें” दबाएं।',
  'result.saveFailed':
    'इस ब्राउज़र में सहेजा नहीं जा सका। ब्राउज़र स्टोरेज भरा या रोका हुआ हो सकता है।',
  'result.persistWarning':
    'यह मसौदा इस ब्राउज़र टैब में सहेजा नहीं जा सका। रीफ्रेश या टैब बंद करने पर हाल के बदलाव खो सकते हैं।',
  'result.openFormFailed':
    'ब्राउज़र स्टोरेज उपलब्ध या ब्लॉक न होने के कारण आपके टेक्स्ट के साथ रिपोर्ट फॉर्म नहीं खुल सका। आपका मसौदा यहाँ अभी भी दिख रहा है।',

  'manual.title': 'शिकायत: {category}',
  'manual.subjectLine': 'विषय: {category} के बारे में शिकायत।',
  'manual.requestedAction':
    'कृपया ऊपर बताई गई समस्या की जाँच करें और जल्द से जल्द ज़रूरी कार्रवाई करें।',

  'history.title': 'सहेजी गई शिकायतें',
  'history.intro':
    'ये केवल इस ब्राउज़र में सहेजी गई हैं। यहाँ से कुछ भी किसी कार्यालय को नहीं भेजा गया है।',
  'history.emptyTitle': 'कोई सहेजी गई शिकायत नहीं',
  'history.emptyBody':
    'शिकायत का मसौदा यहाँ रखने के लिए उस पर “इतिहास में सहेजें” दबाएं।',
  'history.open': 'खोलें',
  'history.openLabel': 'शिकायत खोलें: {title}',
  'history.reexport': 'खोलें और प्रिंट करें',
  'history.reexportLabel': 'शिकायत खोलें और प्रिंट करें: {title}',
  'history.delete': 'हटाएं',
  'history.deleteLabel': 'शिकायत हटाएं: {title}',
  'history.confirmDelete': 'यह सहेजी गई शिकायत हटाएं?',
  'history.cancel': 'रद्द करें',
  'history.deleted': 'सहेजी गई शिकायत हटा दी गई।',
  'history.clearAll': 'सारा इतिहास साफ करें',
  'history.confirmClear': 'सभी {count} सहेजी गई शिकायतें हटाएं? इसे वापस नहीं किया जा सकता।',
  'history.confirmClearYes': 'सभी हटाएं',
  'history.cleared': 'सारा सहेजा इतिहास साफ कर दिया गया।',
  'history.storageUnavailable':
    'ब्राउज़र स्टोरेज उपलब्ध नहीं है या रोका हुआ है, इसलिए इतिहास पढ़ा या सहेजा नहीं जा सकता।',
  'history.storageCorrupt': 'सहेजे गए कुछ इतिहास को पढ़ा नहीं जा सका और छोड़ दिया गया।',
  'history.actionFailed':
    'सहेजा इतिहास बदला नहीं जा सका। ब्राउज़र स्टोरेज भरा या रोका हुआ हो सकता है।',
  'history.savedLabel': 'सहेजा गया',

  'print.sheetTitle': 'शिकायत का मसौदा',
  'print.preparedOn': 'तैयार करने की तारीख',
  'print.language': 'मसौदे की भाषा',
  'print.provenance': 'मसौदे का स्रोत',
  'print.footer':
    'CivicSathi AI से तैयार मसौदा। CivicSathi AI ने इसे जमा नहीं किया। तथ्य जाँचकर स्वयं दर्ज करें।',

  'privacy.title': 'गोपनीयता और डेटा',
  'privacy.p1':
    'जब आप रिपोर्ट भेजते हैं, आपका लिखा टेक्स्ट — साथ में चुनी भाषा और शहर — विश्लेषण और मसौदा बनाने के लिए इस डिप्लॉयमेंट की AI सेवा को भेजा जाता है। बाहर जाने वाला यही एक डेटा है।',
  'privacy.p2':
    'यह ऐप खाता नहीं बनाता, आपकी रिपोर्ट डेटाबेस में नहीं रखता, और आपका नाम, फोन या पता नहीं जोड़ता। विवरण में व्यक्तिगत जानकारी न लिखें।',
  'privacy.p3':
    'अनुरोधों की सीमा तय है। आपका IP पता सहेजे बिना ऐसा करने के लिए सर्वर उसे एक गुप्त सॉल्ट के साथ हैश करता है और केवल हैश सर्वर प्रोसेस की अवधि तक याद रखता है।',
  'privacy.p4':
    'विभागों के नाम, हेल्पलाइन नंबर, पोर्टल और सबूत की सूची AI नहीं बनाता। ये जाँची गई सूची से आते हैं, जिसमें सरकारी पेज और जाँच की तारीख लिखी है।',
  'privacy.p5':
    'आपकी ओर से कुछ भी दर्ज नहीं होता। आप मसौदा देखते हैं, कॉपी करते हैं, और खुद सरकारी पोर्टल पर दर्ज करते हैं — इसलिए पावती और टोकन नंबर सरकार से आते हैं, इस ऐप से नहीं।',
  'privacy.p6':
    'इस ब्राउज़र में स्थानीय भंडारण: फॉर्म का मसौदा और जिस शिकायत पर आप काम कर रहे हैं वह इस टैब के session storage में रहते हैं ताकि रीफ्रेश पर कुछ न खोए। आपकी भाषा का चुनाव और आपके द्वारा इतिहास में सहेजी गई शिकायतें इस ब्राउज़र के local storage में रहती हैं। ये आपके डिवाइस पर ही रहती हैं और इस ऐप के सर्वर को नहीं भेजी जातीं। सहेजी शिकायतें हटाने या सारा इतिहास साफ करने के लिए इतिहास पेज का उपयोग करें। टैब बंद करने पर काम वाला मसौदा मिट जाता है। आपकी सहमति कभी सहेजी नहीं जाती।',

  'privacy.h1': 'ब्राउज़र से क्या बाहर जाता है',
  'privacy.h2': 'हम क्या सहेजते नहीं',
  'privacy.h3': 'अनुरोध की सीमा',
  'privacy.h4': 'जाँचे गए स्रोत, AI अनुमान नहीं',
  'privacy.h5': 'दर्ज आप खुद करते हैं',
  'privacy.h6': 'इस ब्राउज़र में भंडारण',

  'footer.disclaimer': 'केवल मसौदा — CivicSathi AI आपकी ओर से शिकायत दर्ज नहीं करता।',
  'footer.dataNote': 'विभाग और पोर्टल की जानकारी अंतिम बार जाँची गई',
  'footer.translationNote': 'हिंदी और मराठी पाठ की मूल वक्ता से समीक्षा अभी बाकी है।',

  'common.backHome': 'रिपोर्ट फॉर्म पर लौटें',
  'common.notFound': 'यह पेज मौजूद नहीं है।',
  'common.opensInNewTab': 'नए टैब में खुलता है',

  'time.second': '{n} सेकंड',
  'time.seconds': '{n} सेकंड',
  'time.minute': '{n} मिनट',
  'time.minutes': '{n} मिनट',
  'time.hour': '{n} घंटा',
  'time.hours': '{n} घंटे',
  'time.pair': '{a} {b}',

  'errors.INVALID_INPUT': 'फॉर्म जाँचें: विवरण 10 से 2000 अक्षरों के बीच होना चाहिए।',
  'errors.CONSENT_REQUIRED': 'विश्लेषण के लिए टेक्स्ट भेजने हेतु सहमति बॉक्स पर टिक करें।',
  'errors.RATE_LIMITED': 'अभी बहुत अनुरोध हैं। कृपया फिर कोशिश करें।',
  'errors.RATE_LIMITED_WAIT': 'बहुत अनुरोध हो गए। कृपया {wait} रुककर फिर कोशिश करें।',
  'errors.AI_DISABLED': 'इस डिप्लॉयमेंट पर AI विश्लेषण बंद है। बाद में कोशिश करें।',
  'errors.AI_UNAVAILABLE': 'AI सेवा अभी उपलब्ध नहीं है। थोड़ी देर बाद कोशिश करें।',
  'errors.CONTENT_REJECTED':
    'मसौदे को सुरक्षित और तथ्यपूर्ण नहीं माना जा सका। अधिक जानकारी जोड़कर फिर कोशिश करें।',
  'errors.INTERNAL_ERROR': 'सर्वर पर कुछ गड़बड़ हुई। फिर कोशिश करें।',
  'errors.IMAGE_TOO_LARGE': 'फोटो बहुत बड़ी है। फोटो अपलोड अभी उपलब्ध नहीं है।',
  'errors.UNSUPPORTED_IMAGE': 'यह फोटो प्रकार समर्थित नहीं है। फोटो अपलोड अभी उपलब्ध नहीं है।',
  'errors.METHOD_NOT_ALLOWED': 'यह अनुरोध विधि समर्थित नहीं है।',
  'errors.NETWORK': 'सर्वर तक नहीं पहुँच सके। कनेक्शन जाँचकर फिर कोशिश करें।',
  'errors.TIMEOUT': 'अनुरोध में बहुत समय लगा और उसे रोक दिया गया। कनेक्शन जाँचकर फिर कोशिश करें।',
  'errors.UNKNOWN': 'कुछ अनपेक्षित हुआ। फिर कोशिश करें।',
}

const mr: Record<MessageKey, string> = {
  'app.name': 'CivicSathi AI',
  'app.tagline': 'नागरी समस्या लिहा. स्वतः दाखल करता येईल अशी तक्रार मिळवा.',
  'nav.newReport': 'नवीन तक्रार',
  'nav.history': 'इतिहास',
  'nav.privacy': 'गोपनीयता',
  'nav.primary': 'मुख्य',
  'nav.skipToContent': 'मुख्य मजकुरावर जा',

  'route.report': 'नवीन तक्रार',
  'route.result': 'तुमचा मसुदा',
  'route.privacy': 'गोपनीयता',
  'route.history': 'इतिहास',
  'route.notFound': 'पान सापडले नाही',

  'home.title': 'तुमच्या परिसरात काय समस्या आहे?',
  'home.subtitle':
    'तुमच्या शब्दांत लिहा. आम्ही त्याचे विश्लेषण करू, तक्रारीचा मसुदा तयार करू आणि ती कोणते कार्यालय पाहते ते सांगू — आवश्यक पावले आणि पुराव्यांसह.',
  'home.intro':
    'खाते नाही, फोटो नाही, शुल्क नाही. कुठेही तक्रार दाखल होत नाही; तुम्ही स्वतः दाखल करता.',

  'form.language': 'भाषा',
  'form.city': 'शहर',
  'form.cityNashik': 'नाशिक',
  'form.cityOther': 'इतर शहर किंवा माहीत नाही',
  'form.description': 'समस्या लिहा',
  'form.descriptionHint':
    'काय चूक आहे, कुठे आहे आणि किती दिवसांपासून आहे ते लिहा. नावे किंवा फोन क्रमांक लिहू नका.',
  'form.descriptionPlaceholder':
    'उदाहरण: कॉलेज रोडवर शाळेच्या गेटबाहेर गटार चार दिवसांपासून ओव्हरफ्लो होत आहे. पदपथावर सांडपाणी आहे आणि मुले त्याच रस्त्याने जातात.',
  'form.lengthHint': 'किमान {min} आणि कमाल {max} अक्षरे लिहा.',
  'form.charCount': '{used} / {max} अक्षरे',
  'form.minError': 'कृपया किमान {min} अक्षरे लिहा.',
  'form.maxError': 'कृपया वर्णन {max} अक्षरे किंवा त्यापेक्षा कमी करा.',
  'form.category': 'श्रेणी (ऐच्छिक)',
  'form.categoryHint':
    'AI उपलब्ध नसल्यास साध्या नमुन्यासाठीच वापरली जाते. ती AI ला पाठवली जात नाही.',
  'form.consent':
    'माझे वर्णन विश्लेषणासाठी या अ‍ॅपच्या AI सेवेला पाठवले जाईल यास मी संमती देतो/देते. वर्णन आमच्या सर्व्हरवर साठवले जात नाही. तुमचा मसुदा या ब्राउझर टॅबमध्ये तात्पुरता ठेवला जातो.',
  'form.consentLink': 'काय पाठवले जाते ते पहा',
  'form.submit': 'विश्लेषण करा आणि मसुदा तयार करा',
  'form.submitting': 'विश्लेषण सुरू आहे…',
  'form.loading': 'विश्लेषण सुरू आहे… याला 20 सेकंदांपर्यंत वेळ लागू शकतो.',
  'form.errorTitle': 'मसुदा तयार होऊ शकला नाही',
  'form.tryAgain': 'पुन्हा प्रयत्न करा',
  'form.useTemplate': 'त्याऐवजी साधा नमुना वापरा',
  'form.fallbackNote':
    'यात AI वापरले जात नाही. तुमचे शब्द आणि तपासलेल्या विभागीय सूचीवरून तो साधी तक्रार तयार करतो.',
  'form.waitNotice': '{wait} नंतर पुन्हा प्रयत्न करू शकता.',
  'form.draftNotSaved':
    'हा मसुदा ब्राउझर टॅबमध्ये सेव्ह करता आला नाही. पान सोडल्यास किंवा रिफ्रेश केल्यास तुमचा मजकूर हरवू शकतो.',

  'steps.title': 'हे कसे चालते',
  'steps.one': 'तुम्ही इंग्रजी, हिंदी किंवा मराठीत समस्या लिहिता.',
  'steps.two': 'AI विश्लेषण आणि औपचारिक तक्रारीचा मसुदा तयार करते.',
  'steps.three': 'तुम्ही मसुदा कॉपी करून स्वतः सरकारी पोर्टलवर दाखल करता.',

  'privacy.shortTitle': 'तुमचा मजकूर कुठे जातो',
  'privacy.shortBody':
    'AI विश्लेषणासाठी विचारल्यावर तुमचे वर्णन एकदा AI सेवेला पाठवले जाते. मसुदा फक्त या ब्राउझर टॅबमध्ये राहतो, आणि तुम्ही सेव्ह करणे निवडल्यासच इतिहासात जातो. तो कुठेही प्रकाशित होत नाही. विभाग, हेल्पलाइन आणि पोर्टलची माहिती तपासलेल्या सूचीतून येते, AI कडून नाही.',

  'result.bannerTitle': 'AI-सहाय्यित मसुदा — दाखल झालेला नाही',
  'result.bannerBody':
    'हा तुम्ही तपासून स्वतः दाखल करण्यासाठीचा मसुदा आहे. कोणत्याही कार्यालयात तक्रार नोंदवलेली नाही.',
  'result.manualBannerTitle': 'साधा तक्रार नमुना — दाखल झालेला नाही',
  'result.manualBannerBody':
    'हा नमुना तुमचे शब्द आणि तपासलेल्या विभागीय सूचीवरून तयार झाला आहे. तो AI ने लिहिलेला नाही. कोणत्याही कार्यालयात तक्रार नोंदवलेली नाही.',
  'result.manualNote':
    'AI विश्लेषण वापरले नाही, म्हणून हा साधा नमुना तुमच्या वर्णनातून आणि निवडलेल्या श्रेणीतून तयार केला आहे. त्यात AI ने लिहिलेले विश्लेषण नाही.',
  'result.safetyTitle': 'सुरक्षेचा धोका दिसला',
  'result.safetyBody':
    'कोणाच्या जिवाला तातडीचा धोका असल्यास आधी आपत्कालीन सेवेशी संपर्क करा. नंतर खालील पावले उचला.',
  'result.analysisTitle': 'विश्लेषण',
  'result.aiTag': 'AI ने तयार केलेले',
  'result.aiEditedTag': 'AI ने तयार केलेले · तुमच्या बदलांसह',
  'result.manualTag': 'साधा नमुना — AI नाही',
  'result.severity': 'तीव्रता',
  'severity.low': 'कमी',
  'severity.medium': 'मध्यम',
  'severity.high': 'जास्त',
  'result.summary': 'सारांश',
  'result.missingTitle': 'दाखल करण्यापूर्वी जोडण्यासारखी माहिती',
  'result.complaintTitle': 'तक्रारीचा मसुदा',
  'result.requestedAction': 'विनंती',
  'result.copy': 'तक्रार कॉपी करा',
  'result.copied': 'क्लिपबोर्डवर कॉपी झाले',
  'result.copyFailed': 'कॉपी होऊ शकले नाही. मजकूर निवडून स्वतः कॉपी करा.',
  'result.original': 'तुमचे मूळ वर्णन',
  'result.nextTitle': 'पुढे काय करावे',
  'result.routingTitle': 'तक्रार कुठे दाखल करावी',
  'result.verifiedTag': 'तपासलेली माहिती — AI कडून नाही',
  'result.department': 'विभाग',
  'result.office': 'हा विभाग काय पाहतो',
  'result.channel': 'तक्रारीचे माध्यम',
  'result.openPortal': 'सरकारी पोर्टल उघडा',
  'result.escalation': 'प्रतिसाद न मिळाल्यास',
  'result.checklistTitle': 'तयार ठेवावयाचे पुरावे',
  'result.sources': 'तपासलेली स्रोत',
  'result.lastVerified': 'शेवटची तपासणी',
  'result.genericNote':
    'शहर-विशिष्ट माहिती फक्त नाशिकसाठी तपासली आहे. इतर शहरांसाठी हे सामान्य राज्यस्तरीय मार्गदर्शन आहे.',
  'result.edit': 'तक्रार बदला',
  'result.startOver': 'नवीन तक्रार सुरू करा',
  'result.tryAiAgain': 'बदला आणि AI ने पुन्हा प्रयत्न करा',
  'result.tryAiAgainHint':
    'तुमच्या वर्णनासह रिपोर्ट फॉर्म उघडतो. तो तपासा, संमतीचा बॉक्स निवडा आणि नवीन AI विश्लेषणासाठी पुन्हा सादर करा.',
  'result.disclaimer':
    'CivicSathi AI हा सहाय्यक आहे, सरकारी माध्यम नाही. विभाग आणि पोर्टलवर अवलंबून राहण्यापूर्वी ते स्वतः तपासा.',
  'result.languageNote':
    'हा मसुदा {language} मध्ये लिहिला आहे. भाषा बदलल्याने त्याचे भाषांतर होत नाही.',
  'result.fieldTitle': 'तक्रारीचे शीर्षक',
  'result.fieldBody': 'तक्रारीचा मजकूर',
  'result.fieldAction': 'विनंती',
  'result.fieldHint':
    'तुम्ही ही माहिती बदलू शकता. कॉपी, प्रिंट आणि इतिहास तुमच्या बदललेल्या मजकुराचा वापर करतात.',
  'result.fieldTooLong': '{field} {max} अक्षरे किंवा त्यापेक्षा कमी असावे.',
  'result.editPersistHint': 'नवीन तक्रार सुरू करेपर्यंत बदल या ब्राउझर टॅबमध्ये राहतात.',
  'result.print': 'प्रिंट करा / PDF म्हणून सेव्ह करा',
  'result.printHint':
    'तुमच्या ब्राउझरचा प्रिंट डायलॉग उघडतो. प्रत ठेवण्यासाठी तिथे “Save as PDF” निवडा.',
  'result.saveHistory': 'इतिहासात सेव्ह करा',
  'result.savedHistory': 'इतिहासात सेव्ह झाले',
  'result.updateHistory': 'इतिहासात बदल सेव्ह करा',
  'result.savedStatus': 'इतिहासात सेव्ह झाले. तुम्ही ते इतिहास पानावरून उघडू शकता.',
  'result.unsavedChanges':
    'काही बदल अजून इतिहासात सेव्ह केलेले नाहीत. ते ठेवण्यासाठी “इतिहासात बदल सेव्ह करा” दाबा.',
  'result.saveFailed':
    'या ब्राउझरमध्ये सेव्ह होऊ शकले नाही. ब्राउझर स्टोरेज भरलेले किंवा अवरोधित असू शकते.',
  'result.persistWarning':
    'हा मसुदा या ब्राउझर टॅबमध्ये सेव्ह करता आला नाही. रिफ्रेश किंवा टॅब बंद केल्यास अलीकडील बदल हरवू शकतात.',
  'result.openFormFailed':
    'ब्राउझर स्टोरेज उपलब्ध नसल्यामुळे किंवा ब्लॉक असल्यामुळे तुमच्या मजकुरासह तक्रार फॉर्म उघडता आला नाही. तुमचा मसुदा येथे अजूनही दिसत आहे.',

  'manual.title': 'तक्रार: {category}',
  'manual.subjectLine': 'विषय: {category} बद्दल तक्रार.',
  'manual.requestedAction':
    'कृपया वर वर्णन केलेल्या समस्येची तपासणी करा आणि लवकरात लवकर आवश्यक कारवाई करा.',

  'history.title': 'सेव्ह केलेल्या तक्रारी',
  'history.intro':
    'या फक्त या ब्राउझरमध्ये सेव्ह केलेल्या आहेत. इथून काहीही कोणत्याही कार्यालयाला पाठवलेले नाही.',
  'history.emptyTitle': 'सेव्ह केलेल्या तक्रारी नाहीत',
  'history.emptyBody':
    'तक्रारीचा मसुदा येथे ठेवण्यासाठी त्यावर “इतिहासात सेव्ह करा” दाबा.',
  'history.open': 'उघडा',
  'history.openLabel': 'तक्रार उघडा: {title}',
  'history.reexport': 'उघडा आणि प्रिंट करा',
  'history.reexportLabel': 'तक्रार उघडा आणि प्रिंट करा: {title}',
  'history.delete': 'हटवा',
  'history.deleteLabel': 'तक्रार हटवा: {title}',
  'history.confirmDelete': 'ही सेव्ह केलेली तक्रार हटवायची?',
  'history.cancel': 'रद्द करा',
  'history.deleted': 'सेव्ह केलेली तक्रार हटवली.',
  'history.clearAll': 'सर्व इतिहास साफ करा',
  'history.confirmClear': 'सर्व {count} सेव्ह केलेल्या तक्रारी हटवायच्या? हे पूर्ववत करता येणार नाही.',
  'history.confirmClearYes': 'सर्व हटवा',
  'history.cleared': 'सर्व सेव्ह केलेला इतिहास साफ केला.',
  'history.storageUnavailable':
    'ब्राउझर स्टोरेज उपलब्ध नाही किंवा अवरोधित आहे, म्हणून इतिहास वाचता किंवा सेव्ह करता येत नाही.',
  'history.storageCorrupt': 'सेव्ह केलेल्या काही इतिहासाचा मजकूर वाचता आला नाही आणि तो वगळला.',
  'history.actionFailed':
    'सेव्ह केलेला इतिहास बदलता आला नाही. ब्राउझर स्टोरेज भरलेले किंवा अवरोधित असू शकते.',
  'history.savedLabel': 'सेव्ह केले',

  'print.sheetTitle': 'तक्रारीचा मसुदा',
  'print.preparedOn': 'तयार केल्याची तारीख',
  'print.language': 'मसुद्याची भाषा',
  'print.provenance': 'मसुद्याचा स्रोत',
  'print.footer':
    'CivicSathi AI ने तयार केलेला मसुदा. CivicSathi AI ने तो सादर केलेला नाही. तथ्य तपासून स्वतः दाखल करा.',

  'privacy.title': 'गोपनीयता आणि माहिती हाताळणी',
  'privacy.p1':
    'तुम्ही तक्रार पाठवता तेव्हा तुम्ही लिहिलेला मजकूर — सोबत निवडलेली भाषा आणि शहर — विश्लेषण व मसुदा तयार करण्यासाठी या डिप्लॉयमेंटच्या AI सेवेला पाठवला जातो. बाहेर जाणारी हीच एकमेव माहिती आहे.',
  'privacy.p2':
    'हे अ‍ॅप खाते तयार करत नाही, तुमची तक्रार डेटाबेसमध्ये ठेवत नाही आणि तुमचे नाव, फोन किंवा पत्ता जोडत नाही. वर्णनात वैयक्तिक माहिती लिहू नका.',
  'privacy.p3':
    'विनंत्यांना मर्यादा आहे. तुमचा IP पत्ता न ठेवता हे करण्यासाठी सर्व्हर तो गुप्त सॉल्टसह हॅश करतो आणि फक्त हॅश सर्व्हर प्रक्रियेच्या काळात ठेवतो.',
  'privacy.p4':
    'विभागांची नावे, हेल्पलाइन क्रमांक, पोर्टल आणि पुराव्यांची यादी AI तयार करत नाही. ती तपासलेल्या सूचीतून येतात, ज्यात सरकारी पान आणि तपासणीची तारीख दिली आहे.',
  'privacy.p5':
    'तुमच्या वतीने काहीही दाखल होत नाही. तुम्ही मसुदा पाहता, कॉपी करता आणि स्वतः सरकारी पोर्टलवर दाखल करता — म्हणून पोच आणि टोकन क्रमांक सरकारकडून येतो, या अ‍ॅपकडून नाही.',
  'privacy.p6':
    'या ब्राउझरमधील स्थानिक स्टोरेज: फॉर्मचा मसुदा आणि तुम्ही ज्यावर काम करत आहात ती तक्रार या टॅबच्या session storage मध्ये ठेवली जाते जेणेकरून रिफ्रेश केल्यावर काहीही हरवणार नाही. तुमची भाषा निवड आणि तुम्ही इतिहासात सेव्ह केलेल्या तक्रारी या ब्राउझरच्या local storage मध्ये ठेवल्या जातात. त्या तुमच्या डिव्हाइसवरच राहतात आणि या अ‍ॅपच्या सर्व्हरला पाठवल्या जात नाहीत. सेव्ह केलेल्या तक्रारी हटवण्यासाठी किंवा सर्व इतिहास साफ करण्यासाठी इतिहास पान वापरा. टॅब बंद केल्यावर कामाचा मसुदा मिटतो. तुमची संमती कधीही सेव्ह केली जात नाही.',

  'privacy.h1': 'ब्राउझरबाहेर काय जाते',
  'privacy.h2': 'आम्ही काय साठवत नाही',
  'privacy.h3': 'विनंत्यांची मर्यादा',
  'privacy.h4': 'तपासलेले स्रोत, AI अंदाज नाही',
  'privacy.h5': 'दाखल तुम्ही स्वतः करता',
  'privacy.h6': 'या ब्राउझरमधील साठवण',

  'footer.disclaimer': 'फक्त मसुदा — CivicSathi AI तुमच्या वतीने तक्रार दाखल करत नाही.',
  'footer.dataNote': 'विभाग आणि पोर्टलची माहिती शेवटची तपासली',
  'footer.translationNote': 'हिंदी आणि मराठी मजकुराची मातृभाषिकांकडून तपासणी बाकी आहे.',

  'common.backHome': 'तक्रार फॉर्मवर परत जा',
  'common.notFound': 'हे पान अस्तित्वात नाही.',
  'common.opensInNewTab': 'नवीन टॅबमध्ये उघडते',

  'time.second': '{n} सेकंद',
  'time.seconds': '{n} सेकंद',
  'time.minute': '{n} मिनिट',
  'time.minutes': '{n} मिनिटे',
  'time.hour': '{n} तास',
  'time.hours': '{n} तास',
  'time.pair': '{a} {b}',

  'errors.INVALID_INPUT': 'फॉर्म तपासा: वर्णन 10 ते 2000 अक्षरांदरम्यान असावे.',
  'errors.CONSENT_REQUIRED': 'विश्लेषणासाठी मजकूर पाठवण्यासाठी संमती बॉक्सवर टिक करा.',
  'errors.RATE_LIMITED': 'आत्ता खूप विनंत्या आहेत. कृपया पुन्हा प्रयत्न करा.',
  'errors.RATE_LIMITED_WAIT': 'खूप विनंत्या झाल्या. कृपया {wait} थांबून पुन्हा प्रयत्न करा.',
  'errors.AI_DISABLED': 'या डिप्लॉयमेंटवर AI विश्लेषण बंद आहे. नंतर प्रयत्न करा.',
  'errors.AI_UNAVAILABLE': 'AI सेवा आत्ता उपलब्ध नाही. थोड्या वेळाने प्रयत्न करा.',
  'errors.CONTENT_REJECTED':
    'मसुदा सुरक्षित आणि तथ्यपूर्ण असल्याची खात्री होऊ शकली नाही. अधिक माहिती जोडून पुन्हा प्रयत्न करा.',
  'errors.INTERNAL_ERROR': 'सर्व्हरवर काहीतरी चूक झाली. पुन्हा प्रयत्न करा.',
  'errors.IMAGE_TOO_LARGE': 'फोटो खूप मोठा आहे. फोटो अपलोड अद्याप उपलब्ध नाही.',
  'errors.UNSUPPORTED_IMAGE': 'हा फोटो प्रकार समर्थित नाही. फोटो अपलोड अद्याप उपलब्ध नाही.',
  'errors.METHOD_NOT_ALLOWED': 'ही विनंती पद्धत समर्थित नाही.',
  'errors.NETWORK': 'सर्व्हरपर्यंत पोहोचता आले नाही. कनेक्शन तपासून पुन्हा प्रयत्न करा.',
  'errors.TIMEOUT': 'विनंतीला खूप वेळ लागला आणि ती थांबवली. कनेक्शन तपासून पुन्हा प्रयत्न करा.',
  'errors.UNKNOWN': 'काहीतरी अनपेक्षित घडले. पुन्हा प्रयत्न करा.',
}

export const MESSAGES: Record<Locale, Record<MessageKey, string>> = { en, hi, mr }

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  hi: 'हिंदी',
  mr: 'मराठी',
}
