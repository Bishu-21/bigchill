"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const copy = {
  en: {
    familyTitle: "How can this family navigate today’s smog?",
    schoolTitle: "How can this school community navigate today’s smog?",
    subtitle:
      "Low-emission daily routines, indoor air-quality actions, and sustainable alternatives for this city, fitted to commitments, equipment, budget, and transport. Each result states the direct impact. A lower outdoor hour is not a claim that the hour is safe.",
    languageNote:
      "Action wording stays in English so the numbers and sources stay exact.",
    cityFact:
      "Regional hourly forecast for the city. It is not the air on one street or inside a room.",
    rulesNote:
      "Timings and impact numbers come from the live forecast and the decision engine. Gemini may reorder these actions and choose which explanation to show. It cannot change a time or an impact number.",
    aiNote:
      "Gemini ordered these eligible actions and chose which explanation to show. The timings and the impact numbers still come from the decision engine.",
    copyGroup: "Copy for the family or school group",
    copied: "Copied",
    nowHour: "Current hour",
    proposedHour: "Lower hour in the plan",
    locationHeading: "Location and lifestyle",
    cityLabel: "City",
    whoLabel: "Who it is for",
    family: "Family",
    school: "School community",
    generate: "Generate plan",
    generating: "Generating plan...",
    regenerate: "Regenerate plan",
    printView: "School advisory print view",
    commitments: "Daily commitments",
    planStarts: "Your plan starts here",
    planStartsBody:
      "Set your city and commitments, then generate a plan for your day.",
    pillarRoutine: "1. Low-emission daily routines",
    pillarIndoor: "2. Indoor air quality",
    pillarSwap: "3. Sustainable alternatives",
    forecastHeading: "Hourly outdoor forecast",
    schoolHeading: "School Air Quality Advisory",
    freshStatus: "Fresh forecast",
    staleStatus: "Stale forecast",
    unavailableStatus: "Forecast unavailable",
    outlookWord: "outlook",
    outdoorPm: "Outdoor PM2.5",
    unavailable: "Unavailable",
    colTime: "Time",
    colPm: "PM2.5 (µg/m³)",
    colAqi: "US AQI",
    colCategory: "US AQI Category",
    forecastIntro:
      "Values are modeled regional outdoor conditions; US AQI is shown explicitly alongside PM2.5 (µg/m³).",
    noHourlyRows: "No hourly forecast rows are currently available.",
    directImpactHeading: "Direct impact of these choices",
    outOfDate: "Out of date:",
    outOfDateBody: "Your inputs changed. Regenerate to update this plan.",
    regenerateNow: "Regenerate now",
    regenerating: "Regenerating...",
    statusAria: "Forecast and generation status",
    forecastPill: "Forecast:",
    planPill: "Plan:",
    retrieved: "Retrieved:",
    source: "Source:",
    staleBanner: "Stale forecast:",
    staleBannerBody:
      "Hour-specific timing guidance may be outdated; check local conditions before acting.",
    unavailableBanner: "Forecast unavailable:",
    unavailableBannerBody:
      "Hourly air quality data could not be loaded. General indoor and transport actions are still shown below.",
    originalAt: "Original:",
    windowAt: "Window:",
    minutes: "min",
    lockedAt: "Locked at",
    lockAt: "Lock",
    fixedTag: "(Fixed)",
    staysAt: "Stays at",
    printAdvisory: "Print advisory",
    backToPlanner: "Back to planner",
    schoolNotice: "Community & school notice (household details excluded).",
    outdoorGuidance: "Outdoor activity & dismissal guidance",
    indoorPrecautions: "Recommended indoor precautions",
    lifestyleSummary:
      "Household lifestyle (budget, equipment, transport, distances, custom windows)",
    budgetLabel: "Budget for changes (INR)",
  },
  hi: {
    familyTitle: "यह परिवार आज के धुएँ में दिन कैसे बदले?",
    schoolTitle: "यह स्कूल समुदाय आज के धुएँ में दिन कैसे बदले?",
    subtitle:
      "इस शहर के लिए कम उत्सर्जन वाली दिनचर्या, घर के अंदर की हवा के उपाय, और टिकाऊ विकल्प। ये आपकी दिनचर्या, उपकरण, बजट और यातायात के अनुसार हैं। हर परिणाम सीधा असर बताता है। कम प्रदूषण वाला घंटा सुरक्षित होने का दावा नहीं है।",
    languageNote: "कार्यों का पाठ अंग्रेज़ी में रहता है ताकि आँकड़े और स्रोत ठीक रहें।",
    cityFact:
      "यह शहर का क्षेत्रीय घंटेवार पूर्वानुमान है। यह किसी एक सड़क या कमरे की हवा नहीं है।",
    rulesNote:
      "समय और असर के आँकड़े लाइव पूर्वानुमान और निर्णय इंजन से आते हैं। Gemini इन्हीं कार्यों का क्रम और स्पष्टीकरण बदल सकता है। समय या असर का आँकड़ा नहीं।",
    aiNote:
      "Gemini ने इन्हीं योग्य कार्यों का क्रम चुना और स्पष्टीकरण चुना। समय और असर के आँकड़े फिर भी निर्णय इंजन के हैं।",
    copyGroup: "परिवार या स्कूल समूह के लिए कॉपी करें",
    copied: "कॉपी हो गया",
    nowHour: "अभी का घंटा",
    proposedHour: "योजना का कम प्रदूषण वाला घंटा",
    locationHeading: "स्थान और जीवनशैली",
    cityLabel: "शहर",
    whoLabel: "यह किसके लिए है",
    family: "परिवार",
    school: "स्कूल समुदाय",
    generate: "योजना बनाएँ",
    generating: "योजना बन रही है...",
    regenerate: "योजना फिर से बनाएँ",
    printView: "स्कूल सलाह प्रिंट दृश्य",
    commitments: "दैनिक प्रतिबद्धताएँ",
    planStarts: "योजना यहाँ से शुरू होती है",
    planStartsBody: "शहर और प्रतिबद्धताएँ चुनें, फिर दिन की योजना बनाएँ।",
    pillarRoutine: "1. कम उत्सर्जन वाली दिनचर्या",
    pillarIndoor: "2. घर के अंदर की हवा",
    pillarSwap: "3. टिकाऊ विकल्प",
    forecastHeading: "घंटेवार बाहरी पूर्वानुमान",
    schoolHeading: "स्कूल वायु गुणवत्ता सलाह",
    freshStatus: "ताज़ा पूर्वानुमान",
    staleStatus: "पुराना पूर्वानुमान",
    unavailableStatus: "पूर्वानुमान उपलब्ध नहीं",
    outlookWord: "दृश्य",
    outdoorPm: "बाहरी PM2.5",
    unavailable: "उपलब्ध नहीं",
    colTime: "समय",
    colPm: "PM2.5 (µg/m³)",
    colAqi: "US AQI",
    colCategory: "US AQI श्रेणी",
    forecastIntro:
      "ये आँकड़े क्षेत्रीय बाहरी मॉडल हैं। US AQI, PM2.5 (µg/m³) के साथ दिखाया गया है।",
    noHourlyRows: "अभी कोई घंटेवार पंक्ति उपलब्ध नहीं है।",
    directImpactHeading: "इन विकल्पों का सीधा असर",
    outOfDate: "पुराना हो गया:",
    outOfDateBody: "आपके इनपुट बदले। योजना अपडेट करने के लिए फिर से बनाएँ।",
    regenerateNow: "अभी फिर से बनाएँ",
    regenerating: "फिर से बन रही है...",
    statusAria: "पूर्वानुमान और योजना की स्थिति",
    forecastPill: "पूर्वानुमान:",
    planPill: "योजना:",
    retrieved: "प्राप्त:",
    source: "स्रोत:",
    staleBanner: "पुराना पूर्वानुमान:",
    staleBannerBody: "घंटे का सुझाव पुराना हो सकता है। करने से पहले स्थानीय स्थिति देखें।",
    unavailableBanner: "पूर्वानुमान उपलब्ध नहीं:",
    unavailableBannerBody:
      "घंटेवार वायु डेटा नहीं मिला। सामान्य इनडोर और यातायात कार्य नीचे हैं।",
    originalAt: "मूल:",
    windowAt: "खिड़की:",
    minutes: "मिनट",
    lockedAt: "लॉक",
    lockAt: "लॉक करें",
    fixedTag: "(नियत)",
    staysAt: "यहीं रहता है",
    printAdvisory: "सलाह प्रिंट करें",
    backToPlanner: "योजना पर वापस",
    schoolNotice: "समुदाय और स्कूल सूचना (घर का विवरण नहीं)।",
    outdoorGuidance: "बाहरी गतिविधि और छुट्टी का मार्गदर्शन",
    indoorPrecautions: "सुझाई गई इनडोर सावधानियाँ",
    lifestyleSummary: "घरेलू जीवनशैली (बजट, उपकरण, यातायात, दूरी, अपनी समय-खिड़की)",
    budgetLabel: "बदलाव का बजट (INR)",
  },
} as const;

type Lang = keyof typeof copy;
type Key = keyof (typeof copy)["en"];

const LocaleContext = createContext<{
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: Key) => string;
} | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>("en");
  const t = (key: Key) => copy[lang][key];
  return (
    <LocaleContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("LocaleProvider is missing");
  return value;
}
