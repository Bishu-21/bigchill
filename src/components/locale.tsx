"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

const copy = {
  en: {
    familyTitle: "How can this family navigate today’s smog?",
    schoolTitle: "How can this school community navigate today’s smog?",
    subtitle:
      "Low-emission daily routines, indoor air-quality actions, and sustainable alternatives for this city, fitted to commitments, equipment, budget, and transport. Each result states the direct impact. A lower outdoor hour is not a claim that the hour is safe.",
    languageNote: "Action wording stays in English so the numbers and sources stay exact.",
    cityFact:
      "Regional hourly forecast for the city. It is not the air on one street or inside a room.",
    rulesNote:
      "Timings and impact numbers come from the decision engine, so the sample stays the same without a key. On a live plan, Gemini may reorder these same actions and choose which explanation to show. It cannot change a time or an impact number.",
    aiNote:
      "Gemini ordered these eligible actions and chose which explanation to show. The timings and the impact numbers still come from the decision engine.",
    copyGroup: "Copy for the family or school group",
    copied: "Copied",
    nowHour: "Current hour",
    proposedHour: "Lower hour in the plan",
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
      "समय और असर के आँकड़े निर्णय इंजन से आते हैं, इसलिए नमूना बिना कुंजी के वही रहता है। लाइव योजना में Gemini इन्हीं कार्यों का क्रम और स्पष्टीकरण बदल सकता है। समय या असर का आँकड़ा नहीं।",
    aiNote:
      "Gemini ने इन्हीं योग्य कार्यों का क्रम चुना और स्पष्टीकरण चुना। समय और असर के आँकड़े फिर भी निर्णय इंजन के हैं।",
    copyGroup: "परिवार या स्कूल समूह के लिए कॉपी करें",
    copied: "कॉपी हो गया",
    nowHour: "अभी का घंटा",
    proposedHour: "योजना का कम प्रदूषण वाला घंटा",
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
