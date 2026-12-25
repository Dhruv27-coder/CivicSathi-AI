/**
 * Curated civic routing table — the single source of truth for departments,
 * reporting steps, filing channels and evidence checklists.
 *
 * HARD RULE: the AI never supplies any of this. The model may only return a
 * `categoryKey`; the server resolves everything else from this file. Nothing
 * here may be invented — every entry cites the official page it came from and
 * the date it was checked.
 *
 * Sources verified on 2026-12-22 from:
 * - Nashik Municipal Corporation departments page: https://nmc.gov.in/home/getfrontpage/8/11/M
 * - NMC complaint registration link (shown on nmc.gov.in): http://grievance.nmcutilities.in
 * - NMC grievance helpline 7030300300 and smart street light line 1800 2677 953 (nmc.gov.in footer)
 * - Aaple Sarkar Grievance Redressal Portal, Government of Maharashtra: https://grievances.maharashtra.gov.in/en
 *
 * Translations into Hindi and Marathi are written by the developer and have NOT
 * been reviewed by a native speaker yet. See `TRANSLATIONS_REVIEWED`.
 */

import type {
  CategoryKey,
  CityKey,
  FilingChannel,
  Locale,
  LocalizedList,
  LocalizedText,
  Routing,
  SourceRef,
} from './types.ts'
import { DATA_LAST_VERIFIED, TRANSLATIONS_REVIEWED } from './data-meta.ts'

export { DATA_LAST_VERIFIED, TRANSLATIONS_REVIEWED }

const t = (en: string, hi: string, mr: string): LocalizedText => ({ en, hi, mr })
const l = (en: string[], hi: string[], mr: string[]): LocalizedList => ({ en, hi, mr })

const NMC_SOURCES: SourceRef[] = [
  {
    label: 'Nashik Municipal Corporation — Departments',
    url: 'https://nmc.gov.in/home/getfrontpage/8/11/M',
  },
  {
    label: 'Nashik Municipal Corporation — complaint registration',
    url: 'http://grievance.nmcutilities.in',
  },
]

const STATE_SOURCES: SourceRef[] = [
  {
    label: 'Aaple Sarkar Grievance Redressal Portal, Government of Maharashtra',
    url: 'https://grievances.maharashtra.gov.in/en',
  },
]

const NMC_FILING: LocalizedFilingChannel = {
  name: t('NMC grievance portal', 'NMC शिकायत पोर्टल', 'NMC तक्रार पोर्टल'),
  url: 'http://grievance.nmcutilities.in',
  note: t(
    'Register the complaint online and keep the token number the portal gives you.',
    'ऑनलाइन शिकायत दर्ज करें और पोर्टल जो टोकन नंबर दे, उसे संभालकर रखें।',
    'ऑनलाइन तक्रार नोंदवा आणि पोर्टल देत असलेला टोकन क्रमांक जपून ठेवा.',
  ),
}

const STATE_FILING: LocalizedFilingChannel = {
  name: t(
    'Aaple Sarkar Grievance Redressal Portal (Government of Maharashtra)',
    'आपले सरकार शिकायत निवारण पोर्टल (महाराष्ट्र शासन)',
    'आपले सरकार तक्रार निवारण पोर्टल (महाराष्ट्र शासन)',
  ),
  url: 'https://grievances.maharashtra.gov.in/en',
  note: t(
    'A state portal for grievances against government offices. It issues a token number and aims to respond within 21 working days.',
    'सरकारी कार्यालयों के खिलाफ शिकायत के लिए राज्य का पोर्टल। यह टोकन नंबर देता है और 21 कार्यदिवसों में जवाब देने का लक्ष्य रखता है।',
    'सरकारी कार्यालयांविरुद्ध तक्रारीसाठी राज्याचे पोर्टल. ते टोकन क्रमांक देते आणि 21 कामकाजाच्या दिवसांत प्रतिसाद देण्याचे लक्ष्य ठेवते.',
  ),
}

const NMC_ESCALATION = t(
  'If there is no response within 21 working days, escalate the same details on the Aaple Sarkar portal and quote the token number you were given.',
  'यदि 21 कार्यदिवसों में कोई जवाब न मिले, तो वही जानकारी आपले सरकार पोर्टल पर दोबारा दर्ज करें और मिला हुआ टोकन नंबर लिखें।',
  '21 कामकाजाच्या दिवसांत प्रतिसाद न मिळाल्यास तीच माहिती आपले सरकार पोर्टलवर पुन्हा नोंदवा आणि मिळालेला टोकन क्रमांक नमूद करा.',
)

const GENERIC_ESCALATION = t(
  'If there is no response, escalate through the same Aaple Sarkar token and contact your elected ward representative.',
  'यदि कोई जवाब न मिले, तो उसी आपले सरकार टोकन से शिकायत आगे बढ़ाएं और अपने वार्ड के निर्वाचित प्रतिनिधि से संपर्क करें।',
  'प्रतिसाद न मिळाल्यास त्याच आपले सरकार टोकनवरून तक्रार पुढे न्या आणि तुमच्या प्रभागाच्या निवडून आलेल्या प्रतिनिधीशी संपर्क करा.',
)

interface LocalizedFilingChannel {
  name: LocalizedText
  url: string | null
  note: LocalizedText
}

interface CityEntry {
  departmentName: LocalizedText
  officeHint: LocalizedText
  steps: LocalizedList
  filing: LocalizedFilingChannel
  escalation: LocalizedText
  sources: SourceRef[]
}

export interface CategoryDefinition {
  key: CategoryKey
  label: LocalizedText
  /** English one-liner shown to the model so it can pick the right key. */
  modelHint: string
  checklist: LocalizedList
  nashik: CityEntry
}

export const CATEGORIES: readonly CategoryDefinition[] = [
  {
    key: 'drainage',
    label: t('Drainage and sewage', 'नाली और सीवेज', 'गटार आणि सांडपाणी'),
    modelHint: 'Blocked, overflowing or broken drains, open sewage, waterlogging caused by drains.',
    checklist: l(
      [
        'A photo of the overflowing drain or sewage',
        'The date you first noticed it',
        'The exact address with a landmark',
        'Any earlier complaint number or date',
        'Who is affected — homes, shops or a school',
      ],
      [
        'बहते नाले या सीवेज की फोटो',
        'पहली बार कब दिखा — तारीख',
        'पहचानी जगह के साथ पूरा पता',
        'पहले की कोई शिकायत संख्या या तारीख',
        'कौन प्रभावित है — घर, दुकानें या स्कूल',
      ],
      [
        'ओव्हरफ्लो होणाऱ्या गटाराची किंवा सांडपाण्याची छायाचित्र',
        'पहिल्यांदा कधी दिसले — तारीख',
        'ओळखीच्या जागेसह पूर्ण पत्ता',
        'आधीच्या तक्रारीचा क्रमांक किंवा तारीख',
        'कोण प्रभावित आहे — घरे, दुकाने किंवा शाळा',
      ],
    ),
    nashik: {
      departmentName: t(
        'Drainage Department, Nashik Municipal Corporation',
        'नाशिक नगर निगम — जल निकासी विभाग',
        'नाशिक महानगरपालिका — पाणी निचरा विभाग',
      ),
      officeHint: t(
        'Handles blocked and overflowing drains, drainage connections and sewage overflow inside NMC limits.',
        'NMC क्षेत्र में बंद और बहते नाले, ड्रेनेज कनेक्शन और सीवेज ओवरफ्लो देखता है।',
        'NMC हद्दीतील तुंबलेले व ओव्हरफ्लो होणारे गटार, ड्रेनेज कनेक्शन आणि सांडपाणी ओव्हरफ्लो पाहते.',
      ),
      steps: l(
        [
          'Call the NMC grievance helpline on 7030300300 or register the complaint at grievance.nmcutilities.in.',
          'Give the exact location — street, ward or a landmark — and say how long the drain has been overflowing.',
          'Ask for a complaint or token number, keep it, and follow up with the ward office if nothing changes.',
        ],
        [
          'NMC शिकायत हेल्पलाइन 7030300300 पर कॉल करें या grievance.nmcutilities.in पर शिकायत दर्ज करें।',
          'सटीक जगह — गली, वार्ड या कोई पहचानी जगह — बताएं और नाला कितने समय से बह रहा है यह लिखें।',
          'शिकायत या टोकन नंबर मांगें, संभालकर रखें, और कुछ न बदले तो वार्ड कार्यालय में फिर से संपर्क करें।',
        ],
        [
          'NMC तक्रार हेल्पलाइन 7030300300 वर कॉल करा किंवा grievance.nmcutilities.in वर तक्रार नोंदवा.',
          'नेमकी जागा — गल्ली, प्रभाग किंवा ओळखीची जागा — सांगा आणि गटार किती दिवसांपासून ओव्हरफ्लो होत आहे ते लिहा.',
          'तक्रार किंवा टोकन क्रमांक मागा, जपून ठेवा आणि काहीच बदल न झाल्यास प्रभाग कार्यालयात पुन्हा संपर्क करा.',
        ],
      ),
      filing: NMC_FILING,
      escalation: NMC_ESCALATION,
      sources: [...NMC_SOURCES, ...STATE_SOURCES],
    },
  },
  {
    key: 'solid_waste',
    label: t('Garbage and solid waste', 'कचरा और ठोस अपशिष्ट', 'कचरा आणि घनकचरा'),
    modelHint: 'Uncollected garbage, overflowing bins, dumping on roads or open plots, dead animals.',
    checklist: l(
      [
        'A photo of the garbage pile',
        'How long it has been there',
        'The exact spot or collection point',
        'Whether it is near a school, hospital or market',
        'Any health problems nearby',
      ],
      [
        'कचरे के ढेर की फोटो',
        'कितने समय से वहाँ है',
        'सटीक जगह या कचरा पॉइंट',
        'क्या यह स्कूल, अस्पताल या बाज़ार के पास है',
        'आसपास कोई स्वास्थ्य समस्या',
      ],
      [
        'कचऱ्याच्या ढिगाचे छायाचित्र',
        'किती दिवसांपासून तिथे आहे',
        'नेमकी जागा किंवा कचरा पॉइंट',
        'ते शाळा, रुग्णालय किंवा बाजाराजवळ आहे का',
        'आजूबाजूला कोणतीही आरोग्य समस्या',
      ],
    ),
    nashik: {
      departmentName: t(
        'Solid Waste Management Department, Nashik Municipal Corporation',
        'नाशिक नगर निगम — ठोस अपशिष्ट प्रबंधन विभाग',
        'नाशिक महानगरपालिका — घनकचरा व्यवस्थापन विभाग',
      ),
      officeHint: t(
        'Handles garbage collection, dumping grounds and solid waste complaints inside NMC limits.',
        'NMC क्षेत्र में कचरा संग्रहण, डंपिंग ग्राउंड और ठोस अपशिष्ट शिकायतें देखता है।',
        'NMC हद्दीतील कचरा संकलन, डंपिंग ग्राउंड आणि घनकचरा तक्रारी पाहते.',
      ),
      steps: l(
        [
          'Call 7030300300 or register the complaint at grievance.nmcutilities.in.',
          'Name the ward, the collection point or the exact spot, and how long the garbage has been lying there.',
          'Ask for a token number and follow up if the waste is not cleared.',
        ],
        [
          '7030300300 पर कॉल करें या grievance.nmcutilities.in पर शिकायत दर्ज करें।',
          'वार्ड, कचरा पॉइंट या सटीक जगह बताएं और कचरा कितने समय से पड़ा है यह लिखें।',
          'टोकन नंबर मांगें और कचरा न उठने पर फिर से संपर्क करें।',
        ],
        [
          '7030300300 वर कॉल करा किंवा grievance.nmcutilities.in वर तक्रार नोंदवा.',
          'प्रभाग, कचरा पॉइंट किंवा नेमकी जागा सांगा आणि कचरा किती दिवसांपासून पडला आहे ते लिहा.',
          'टोकन क्रमांक मागा आणि कचरा उचलला न गेल्यास पुन्हा संपर्क करा.',
        ],
      ),
      filing: NMC_FILING,
      escalation: NMC_ESCALATION,
      sources: [...NMC_SOURCES, ...STATE_SOURCES],
    },
  },
  {
    key: 'water_supply',
    label: t('Water supply', 'पानी की आपूर्ति', 'पाणीपुरवठा'),
    modelHint: 'No water, low pressure, leaking pipes, contaminated water, water connection problems.',
    checklist: l(
      [
        'A photo of the leak or dry tap',
        'Your water connection or meter number, if known',
        'The usual supply timings',
        'How many households are affected',
        'Whether the water looks or smells contaminated',
      ],
      [
        'रिसाव या सूखे नल की फोटो',
        'पानी कनेक्शन या मीटर नंबर, अगर पता हो',
        'पानी आने का सामान्य समय',
        'कितने घर प्रभावित हैं',
        'पानी गंदा दिखता या बदबू करता है या नहीं',
      ],
      [
        'गळती किंवा कोरड्या नळाचे छायाचित्र',
        'पाणी कनेक्शन किंवा मीटर क्रमांक, माहीत असल्यास',
        'पाणी येण्याची नेहमीची वेळ',
        'किती घरे प्रभावित आहेत',
        'पाणी घाणेरडे दिसते किंवा दुर्गंधी येते का',
      ],
    ),
    nashik: {
      departmentName: t(
        'Water Supply Distribution Department, Nashik Municipal Corporation',
        'नाशिक नगर निगम — जल आपूर्ति वितरण विभाग',
        'नाशिक महानगरपालिका — पाणीपुरवठा वितरण विभाग',
      ),
      officeHint: t(
        'Handles water connections, supply timings, leaks and water quality inside NMC limits.',
        'NMC क्षेत्र में पानी कनेक्शन, आपूर्ति समय, रिसाव और पानी की गुणवत्ता देखता है।',
        'NMC हद्दीतील पाणी कनेक्शन, पुरवठा वेळ, गळती आणि पाण्याची गुणवत्ता पाहते.',
      ),
      steps: l(
        [
          'Call 7030300300 or register the complaint at grievance.nmcutilities.in.',
          'Give your water connection or meter number if you have it, and the usual supply timings.',
          'Say whether the problem is no supply, low pressure, a leak or dirty water, and ask for a token number.',
        ],
        [
          '7030300300 पर कॉल करें या grievance.nmcutilities.in पर शिकायत दर्ज करें।',
          'अगर आपके पास पानी कनेक्शन या मीटर नंबर है तो बताएं, और पानी आने का सामान्य समय लिखें।',
          'बताएं कि समस्या क्या है — पानी नहीं आना, कम दबाव, रिसाव या गंदा पानी — और टोकन नंबर मांगें।',
        ],
        [
          '7030300300 वर कॉल करा किंवा grievance.nmcutilities.in वर तक्रार नोंदवा.',
          'तुमच्याकडे पाणी कनेक्शन किंवा मीटर क्रमांक असल्यास सांगा आणि पाणी येण्याची नेहमीची वेळ लिहा.',
          'समस्या काय आहे — पाणी न येणे, कमी दाब, गळती की घाणेरडे पाणी — ते सांगा आणि टोकन क्रमांक मागा.',
        ],
      ),
      filing: NMC_FILING,
      escalation: NMC_ESCALATION,
      sources: [...NMC_SOURCES, ...STATE_SOURCES],
    },
  },
  {
    key: 'roads',
    label: t('Roads and footpaths', 'सड़क और फुटपाथ', 'रस्ते आणि पदपथ'),
    modelHint: 'Potholes, broken roads, damaged footpaths, road debris, unsafe road surfaces.',
    checklist: l(
      [
        'A photo showing the whole pothole or damage, with something for scale',
        'The road name and nearest landmark',
        'How long the damage has existed',
        'Any accident or vehicle damage it has caused',
        'Whether it blocks a footpath, drain or school route',
      ],
      [
        'पूरा गड्ढा या नुकसान दिखाने वाली फोटो, साथ में कोई मापने वाली चीज़',
        'सड़क का नाम और नज़दीकी पहचानी जगह',
        'नुकसान कितने समय से है',
        'इससे हुई कोई दुर्घटना या वाहन का नुकसान',
        'क्या यह फुटपाथ, नाली या स्कूल के रास्ते को रोकता है',
      ],
      [
        'संपूर्ण खड्डा किंवा नुकसान दिसेल असे छायाचित्र, सोबत मापण्यासाठी काही वस्तू',
        'रस्त्याचे नाव आणि जवळची ओळखीची जागा',
        'नुकसान किती दिवसांपासून आहे',
        'त्यामुळे झालेला अपघात किंवा वाहनाचे नुकसान',
        'ते पदपथ, गटार किंवा शाळेचा रस्ता अडवते का',
      ],
    ),
    nashik: {
      departmentName: t(
        'Public Works Department, Nashik Municipal Corporation',
        'नाशिक नगर निगम — लोक निर्माण विभाग',
        'नाशिक महानगरपालिका — सार्वजनिक बांधकाम विभाग',
      ),
      officeHint: t(
        'Handles road repairs, potholes and footpaths inside NMC limits.',
        'NMC क्षेत्र में सड़क मरम्मत, गड्ढे और फुटपाथ देखता है।',
        'NMC हद्दीतील रस्ते दुरुस्ती, खड्डे आणि पदपथ पाहते.',
      ),
      steps: l(
        [
          'Call 7030300300 or register the complaint at grievance.nmcutilities.in.',
          'Describe the road stretch, the nearest landmark and the size of the pothole or damage.',
          'Mention any accident or vehicle damage, and ask for a token number.',
        ],
        [
          '7030300300 पर कॉल करें या grievance.nmcutilities.in पर शिकायत दर्ज करें।',
          'सड़क का हिस्सा, नज़दीकी पहचानी जगह और गड्ढे या नुकसान का आकार बताएं।',
          'किसी दुर्घटना या वाहन के नुकसान का ज़िक्र करें, और टोकन नंबर मांगें।',
        ],
        [
          '7030300300 वर कॉल करा किंवा grievance.nmcutilities.in वर तक्रार नोंदवा.',
          'रस्त्याचा भाग, जवळची ओळखीची जागा आणि खड्डा किंवा नुकसानीचा आकार सांगा.',
          'अपघात किंवा वाहनाच्या नुकसानीचा उल्लेख करा आणि टोकन क्रमांक मागा.',
        ],
      ),
      filing: NMC_FILING,
      escalation: NMC_ESCALATION,
      sources: [...NMC_SOURCES, ...STATE_SOURCES],
    },
  },
  {
    key: 'street_lighting',
    label: t('Street lights', 'स्ट्रीट लाइट', 'पथदीप'),
    modelHint: 'Street lights not working, flickering or broken poles, dark stretches at night.',
    checklist: l(
      [
        'The pole number, if it is printed on the pole',
        'A photo taken at night',
        'The exact location',
        'How many lights are dark',
        'Whether the area feels unsafe to walk at night',
      ],
      [
        'पोल नंबर, अगर खंभे पर लिखा हो',
        'रात में ली गई फोटो',
        'सटीक जगह',
        'कितने दिवे बंद हैं',
        'रात में वहाँ चलना असुरक्षित लगता है या नहीं',
      ],
      [
        'पोल क्रमांक, खांबावर लिहिलेला असल्यास',
        'रात्री काढलेले छायाचित्र',
        'नेमकी जागा',
        'किती दिवे बंद आहेत',
        'रात्री तिथे चालणे असुरक्षित वाटते का',
      ],
    ),
    nashik: {
      departmentName: t(
        'Electrical Department (street lighting), Nashik Municipal Corporation',
        'नाशिक नगर निगम — विद्युत विभाग (स्ट्रीट लाइट)',
        'नाशिक महानगरपालिका — विद्युत विभाग (पथदीप)',
      ),
      officeHint: t(
        'Handles street light faults and repairs inside NMC limits.',
        'NMC क्षेत्र में स्ट्रीट लाइट की खराबी और मरम्मत देखता है।',
        'NMC हद्दीतील पथदीप बिघाड आणि दुरुस्ती पाहते.',
      ),
      steps: l(
        [
          'Call the smart street light complaint line on 1800 2677 953 (the number listed on nmc.gov.in), or call 7030300300.',
          'Give the pole number if it is printed on the pole, and the exact location.',
          'Say how many lights are dark and whether the area is unsafe at night, then ask for a token number.',
        ],
        [
          'स्मार्ट स्ट्रीट लाइट शिकायत लाइन 1800 2677 953 (nmc.gov.in पर दिया नंबर) पर कॉल करें, या 7030300300 पर कॉल करें।',
          'अगर खंभे पर पोल नंबर लिखा है तो बताएं, और सटीक जगह लिखें।',
          'कितने दिवे बंद हैं और रात में इलाका असुरक्षित है या नहीं, यह बताएं, फिर टोकन नंबर मांगें।',
        ],
        [
          'स्मार्ट स्ट्रीट लाइट तक्रार लाइन 1800 2677 953 (nmc.gov.in वर दिलेला क्रमांक) वर कॉल करा, किंवा 7030300300 वर कॉल करा.',
          'खांबावर पोल क्रमांक लिहिलेला असल्यास सांगा आणि नेमकी जागा लिहा.',
          'किती दिवे बंद आहेत आणि रात्री परिसर असुरक्षित आहे का, ते सांगा, नंतर टोकन क्रमांक मागा.',
        ],
      ),
      filing: NMC_FILING,
      escalation: NMC_ESCALATION,
      sources: [...NMC_SOURCES, ...STATE_SOURCES],
    },
  },
  {
    key: 'public_health',
    label: t('Public health and sanitation', 'जन स्वास्थ्य और स्वच्छता', 'सार्वजनिक आरोग्य आणि स्वच्छता'),
    modelHint:
      'Stagnant water, mosquito breeding, open defecation, unhygienic food handling, sanitation-related health risks.',
    checklist: l(
      [
        'A photo of the problem',
        'The exact location',
        'What the risk is — stagnant water, mosquitoes, open defecation or a dead animal',
        'How long it has existed',
        'Who is most affected — children, elderly people or patients',
      ],
      [
        'समस्या की फोटो',
        'सटीक जगह',
        'जोखिम क्या है — रुका पानी, मच्छर, खुले में शौच या मरा हुआ जानवर',
        'कितने समय से है',
        'सबसे ज़्यादा कौन प्रभावित है — बच्चे, बुज़ुर्ग या मरीज़',
      ],
      [
        'समस्येचे छायाचित्र',
        'नेमकी जागा',
        'धोका काय आहे — साचलेले पाणी, डास, उघड्यावर शौच किंवा मृत प्राणी',
        'किती दिवसांपासून आहे',
        'सर्वाधिक कोण प्रभावित आहे — मुले, ज्येष्ठ नागरिक किंवा रुग्ण',
      ],
    ),
    nashik: {
      departmentName: t(
        'Public Health Department, Nashik Municipal Corporation',
        'नाशिक नगर निगम — जन स्वास्थ्य विभाग',
        'नाशिक महानगरपालिका — सार्वजनिक आरोग्य विभाग',
      ),
      officeHint: t(
        'Handles sanitation, mosquito control and public health inspections inside NMC limits.',
        'NMC क्षेत्र में स्वच्छता, मच्छर नियंत्रण और जन स्वास्थ्य निरीक्षण देखता है।',
        'NMC हद्दीतील स्वच्छता, डास नियंत्रण आणि सार्वजनिक आरोग्य तपासणी पाहते.',
      ),
      steps: l(
        [
          'Call 7030300300 or register the complaint at grievance.nmcutilities.in.',
          'Describe the health risk — stagnant water, mosquito breeding, open defecation or a dead animal — and the exact location.',
          'Ask for a health inspection and a token number.',
        ],
        [
          '7030300300 पर कॉल करें या grievance.nmcutilities.in पर शिकायत दर्ज करें।',
          'स्वास्थ्य जोखिम — रुका पानी, मच्छर पैदा होना, खुले में शौच या मरा हुआ जानवर — और सटीक जगह बताएं।',
          'स्वास्थ्य निरीक्षण और टोकन नंबर मांगें।',
        ],
        [
          '7030300300 वर कॉल करा किंवा grievance.nmcutilities.in वर तक्रार नोंदवा.',
          'आरोग्य धोका — साचलेले पाणी, डासांची पैदास, उघड्यावर शौच किंवा मृत प्राणी — आणि नेमकी जागा सांगा.',
          'आरोग्य तपासणी आणि टोकन क्रमांक मागा.',
        ],
      ),
      filing: NMC_FILING,
      escalation: NMC_ESCALATION,
      sources: [...NMC_SOURCES, ...STATE_SOURCES],
    },
  },
  {
    key: 'other',
    label: t('Other civic issue', 'अन्य नागरिक समस्या', 'इतर नागरी समस्या'),
    modelHint: 'Anything that does not clearly fit the categories above.',
    checklist: l(
      [
        'A photo of the problem',
        'The exact location with a landmark',
        'A short description of what is wrong',
        'How long it has existed',
        'Who is affected',
      ],
      [
        'समस्या की फोटो',
        'पहचानी जगह के साथ सटीक पता',
        'क्या गड़बड़ है — छोटा विवरण',
        'कितने समय से है',
        'कौन प्रभावित है',
      ],
      [
        'समस्येचे छायाचित्र',
        'ओळखीच्या जागेसह नेमका पत्ता',
        'काय चूक आहे — थोडक्यात वर्णन',
        'किती दिवसांपासून आहे',
        'कोण प्रभावित आहे',
      ],
    ),
    nashik: {
      departmentName: t(
        'Nashik Municipal Corporation (ward office)',
        'नाशिक नगर निगम (वार्ड कार्यालय)',
        'नाशिक महानगरपालिका (प्रभाग कार्यालय)',
      ),
      officeHint: t(
        'The ward office can route a complaint to the right department when the category is unclear.',
        'जब श्रेणी स्पष्ट न हो, वार्ड कार्यालय शिकायत सही विभाग तक पहुँचा सकता है।',
        'श्रेणी स्पष्ट नसल्यास प्रभाग कार्यालय तक्रार योग्य विभागाकडे पाठवू शकते.',
      ),
      steps: l(
        [
          'Call the NMC grievance helpline on 7030300300 and describe the problem.',
          'Ask which department handles it, then register the complaint at grievance.nmcutilities.in.',
          'Keep the token number and follow up with the ward office.',
        ],
        [
          'NMC शिकायत हेल्पलाइन 7030300300 पर कॉल करें और समस्या बताएं।',
          'पूछें कि कौन सा विभाग इसे देखता है, फिर grievance.nmcutilities.in पर शिकायत दर्ज करें।',
          'टोकन नंबर संभालकर रखें और वार्ड कार्यालय में फिर से संपर्क करें।',
        ],
        [
          'NMC तक्रार हेल्पलाइन 7030300300 वर कॉल करा आणि समस्या सांगा.',
          'कोणता विभाग हे पाहतो ते विचारा, नंतर grievance.nmcutilities.in वर तक्रार नोंदवा.',
          'टोकन क्रमांक जपून ठेवा आणि प्रभाग कार्यालयात पुन्हा संपर्क करा.',
        ],
      ),
      filing: NMC_FILING,
      escalation: NMC_ESCALATION,
      sources: [...NMC_SOURCES, ...STATE_SOURCES],
    },
  },
]

const CATEGORY_BY_KEY = new Map<CategoryKey, CategoryDefinition>(
  CATEGORIES.map((category) => [category.key, category]),
)

const GENERIC_DEPARTMENT_NAME = t(
  'Local municipal corporation or ward office',
  'स्थानीय नगर निगम या वार्ड कार्यालय',
  'स्थानिक महानगरपालिका किंवा प्रभाग कार्यालय',
)

const GENERIC_STEPS = l(
  [
    'Register the complaint on the Aaple Sarkar portal, or visit your ward office and ask for the department that handles this issue.',
    'Give the exact location, how long the problem has existed, and what you want done.',
    'Keep the token number the portal gives you and follow up after 21 working days.',
  ],
  [
    'आपले सरकार पोर्टल पर शिकायत दर्ज करें, या अपने वार्ड कार्यालय जाकर इस समस्या को देखने वाला विभाग पूछें।',
    'सटीक जगह, समस्या कितने समय से है और आप क्या करवाना चाहते हैं, यह बताएं।',
    'पोर्टल जो टोकन नंबर दे उसे संभालकर रखें और 21 कार्यदिवसों बाद फिर संपर्क करें।',
  ],
  [
    'आपले सरकार पोर्टलवर तक्रार नोंदवा, किंवा तुमच्या प्रभाग कार्यालयात जाऊन ही समस्या पाहणारा विभाग विचारा.',
    'नेमकी जागा, समस्या किती दिवसांपासून आहे आणि तुम्हाला काय करून घ्यायचे आहे ते सांगा.',
    'पोर्टल देत असलेला टोकन क्रमांक जपून ठेवा आणि 21 कामकाजाच्या दिवसांनंतर पुन्हा संपर्क करा.',
  ],
)

/** True when the key is one of the closed category keys. */
export function isCategoryKey(value: unknown): value is CategoryKey {
  return typeof value === 'string' && CATEGORY_BY_KEY.has(value as CategoryKey)
}

export function getCategoryLabel(key: CategoryKey, locale: Locale): string {
  return CATEGORY_BY_KEY.get(key)?.label[locale] ?? CATEGORY_BY_KEY.get('other')!.label[locale]
}

/** Bullet list of the closed category set, injected into the system prompt. */
export function categoryPromptList(): string {
  return CATEGORIES.map((category) => `- ${category.key}: ${category.modelHint}`).join('\n')
}

function localizedFiling(channel: LocalizedFilingChannel, locale: Locale): FilingChannel {
  return { name: channel.name[locale], url: channel.url, note: channel.note[locale] }
}

/**
 * Resolve everything the citizen is shown about *where* to complain.
 *
 * `nashik` returns the city-specific entry. Any other city (or an unknown key)
 * returns generic guidance built from the same category data, flagged with
 * `isGenericFallback: true` so the UI can say so instead of pretending.
 */
export function resolveRouting(categoryKey: CategoryKey, cityKey: CityKey, locale: Locale): Routing {
  const category = CATEGORY_BY_KEY.get(categoryKey) ?? CATEGORY_BY_KEY.get('other')!
  const categoryLabel = category.label[locale]

  if (cityKey === 'nashik') {
    const entry = category.nashik
    return {
      cityKey,
      categoryKey: category.key,
      categoryLabel,
      departmentName: entry.departmentName[locale],
      officeHint: entry.officeHint[locale],
      reportingSteps: entry.steps[locale],
      checklist: category.checklist[locale],
      filingChannel: localizedFiling(entry.filing, locale),
      escalation: entry.escalation[locale],
      sourceRefs: entry.sources,
      lastVerified: DATA_LAST_VERIFIED,
      isGenericFallback: false,
    }
  }

  const genericOfficeHint: LocalizedText = {
    en: `Ask for the office that handles ${category.label.en.toLowerCase()}.`,
    hi: `${category.label.hi} देखने वाला कार्यालय पूछें।`,
    mr: `${category.label.mr} पाहणारे कार्यालय विचारा.`,
  }

  return {
    cityKey,
    categoryKey: category.key,
    categoryLabel,
    departmentName: GENERIC_DEPARTMENT_NAME[locale],
    officeHint: genericOfficeHint[locale],
    reportingSteps: GENERIC_STEPS[locale],
    checklist: category.checklist[locale],
    filingChannel: localizedFiling(STATE_FILING, locale),
    escalation: GENERIC_ESCALATION[locale],
    sourceRefs: STATE_SOURCES,
    lastVerified: DATA_LAST_VERIFIED,
    isGenericFallback: true,
  }
}

/** Every department name in every locale — used by the output lint to spot
 * model-written addressees or invented department claims. */
export function allDepartmentNames(): string[] {
  const names = new Set<string>()
  for (const category of CATEGORIES) {
    for (const locale of ['en', 'hi', 'mr'] as const) {
      names.add(category.nashik.departmentName[locale])
    }
  }
  return [...names]
}
