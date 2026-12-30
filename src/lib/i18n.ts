export type Lang = "en" | "hi";

export interface Dictionary {
  nav: {
    explore: string;
    compare: string;
    roles: string;
    rights: string;
    guides: string;
    structure: string;
    elections: string;
    addChair: string;
  };
  hero: {
    badge: string;
    headlinePrefix: string;
    headlineAccent: string;
    searchPlaceholder: string;
    findButton: string;
    jumpTo: string;
    notSure: string;
  };
  filters: {
    heading: string;
    subtitle: string;
    all: string;
    elected: string;
    offices: string;
    label: string;
    state: string;
    district: string;
    role: string;
    clearAll: string;
    sortTrending: string;
    sortTop: string;
    sortLow: string;
    sortVotes: string;
    sortRecord: string;
  };
  quickRate: {
    title: string;
    subtitle: string;
    submit: string;
    update: string;
    fullScorecard: string;
  };
  states: {
    title: string;
    subtitle: string;
  };
}

export const DICT: Record<Lang, Dictionary> = {
  en: {
    nav: {
      explore: "Explore",
      compare: "Compare",
      roles: "Roles",
      rights: "Rights",
      guides: "Guides",
      structure: "Structure",
      elections: "Elections",
      addChair: "Add Chair / Transfer",
    },
    hero: {
      badge: "Citizen Scorecard · 0.0 to 5.0 Meter",
      headlinePrefix: "Every chair has a",
      headlineAccent: "report card.",
      searchPlaceholder: "Enter 6-digit PIN, city, office, or name...",
      findButton: "Find Chair",
      jumpTo: "Jump to:",
      notSure: "Not sure who to rate?",
    },
    filters: {
      heading: "Browse Chairs",
      subtitle: "Filter by location, type, or role",
      all: "All",
      elected: "Elected (MP / MLA)",
      offices: "Public Offices",
      label: "Filters",
      state: "State / UT",
      district: "District / Constituency",
      role: "Role Category",
      clearAll: "Clear All",
      sortTrending: "Trending",
      sortTop: "Top Rated",
      sortLow: "Lowest Rated",
      sortVotes: "Most Votes",
      sortRecord: "Official Record",
    },
    quickRate: {
      title: "Quick-Rate Trending Chairs",
      subtitle: "Takes 10 seconds · 100% genuine citizen votes (1 active rating per chair per device)",
      submit: "Submit Rating",
      update: "Update Score",
      fullScorecard: "Full Scorecard",
    },
    states: {
      title: "Explore India by State & UT",
      subtitle: "Tap any state or UT to view all MPs, MLAs & district offices.",
    },
  },
  hi: {
    nav: {
      explore: "खोजें",
      compare: "तुलना",
      roles: "भूमिकाएँ",
      rights: "अधिकार",
      guides: "गाइड",
      structure: "ढाँचा",
      elections: "चुनाव",
      addChair: "कुर्सी / तबादला जोड़ें",
    },
    hero: {
      badge: "नागरिक रिपोर्ट कार्ड · 0.0 से 5.0 मीटर",
      headlinePrefix: "हर कुर्सी का एक",
      headlineAccent: "रिपोर्ट कार्ड।",
      searchPlaceholder: "6-अंकीय PIN, शहर, दफ्तर या नाम लिखें...",
      findButton: "कुर्सी खोजें",
      jumpTo: "सीधे देखें:",
      notSure: "पता नहीं किसे रेट करें?",
    },
    filters: {
      heading: "कुर्सियाँ देखें",
      subtitle: "जगह, प्रकार या पद के अनुसार छानें",
      all: "सभी",
      elected: "निर्वाचित (MP / MLA)",
      offices: "सरकारी दफ्तर",
      label: "फ़िल्टर",
      state: "राज्य / UT",
      district: "ज़िला / निर्वाचन क्षेत्र",
      role: "पद श्रेणी",
      clearAll: "सभी हटाएँ",
      sortTrending: "ट्रेंडिंग",
      sortTop: "शीर्ष रेटिंग",
      sortLow: "सबसे कम",
      sortVotes: "ज़्यादा वोट",
      sortRecord: "सरकारी रिकॉर्ड",
    },
    quickRate: {
      title: "चर्चित कुर्सियों को तुरंत रेट करें",
      subtitle: "सिर्फ 10 सेकंड · 100% असली नागरिक वोट (हर डिवाइस से 1 सक्रिय रेटिंग)",
      submit: "रेटिंग सबमिट करें",
      update: "स्कोर अपडेट करें",
      fullScorecard: "पूरा रिपोर्ट कार्ड",
    },
    states: {
      title: "राज्य व केंद्र शासित प्रदेश के अनुसार देखें",
      subtitle: "MP, MLA और ज़िला दफ्तर देखने के लिए किसी भी राज्य पर क्लिक करें।",
    },
  },
};
