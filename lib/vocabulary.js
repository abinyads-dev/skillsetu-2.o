// Domain-specific vocabulary bank for accurate translations
// Structure: { term, domain, translations, description }

export const vocabulary = [
  // Healthcare domain
  {
    term: "Injection",
    domain: "Healthcare",
    translations: {
      ta: "மருந்து ஊசி",
      hi: "इंजेक्शन",
      te: "ఇంజెక్షన్",
      bn: "ইনজেকশন"
    },
    description: "Medical procedure of administering substance via needle"
  },
  {
    term: "Diagnosis",
    domain: "Healthcare",
    translations: {
      ta: "நோய் கண்டறிதல்",
      hi: "निदान",
      te: "రోగ నిర్ధారణ",
      bn: "রোগ নির্ণয়"
    },
    description: "Identification of disease or condition"
  },
  {
    term: "Prescription",
    domain: "Healthcare",
    translations: {
      ta: "மருந்து பரிந்துரை",
      hi: "पर्चा",
      te: "ప్రిస్క్రిప్షన్",
      bn: "প্রেসক্রিপশন"
    },
    description: "Instructions for medicine from doctor"
  },
  {
    term: "Patient",
    domain: "Healthcare",
    translations: {
      ta: "நோயாளி",
      hi: "रोगी",
      te: "రోగి",
      bn: "রোগী"
    },
    description: "Person receiving medical treatment"
  },
  {
    term: "Surgeon",
    domain: "Healthcare",
    translations: {
      ta: "அறுவை சிகிత்சை நிபுணர்",
      hi: "सर्जन",
      te: "శస్త్రచికిత్సক",
      bn: "অস্ত্রোপচার চিকিৎসক"
    },
    description: "Doctor who performs surgical operations"
  },

  // IT domain
  {
    term: "Database",
    domain: "IT",
    translations: {
      ta: "தரவு சேமிப்பு",
      hi: "डेटाबेस",
      te: "డేటాబేస్",
      bn: "ডাটাবেস"
    },
    description: "Organized collection of electronic data"
  },
  {
    term: "Algorithm",
    domain: "IT",
    translations: {
      ta: "கணக்கீட்டு முறை",
      hi: "एल्गोरिदम",
      te: "అల్గోరిథం",
      bn: "অ্যালগরিদম"
    },
    description: "Step-by-step procedure for solving problem"
  },
  {
    term: "Server",
    domain: "IT",
    translations: {
      ta: "சேவை கணினி",
      hi: "सर्वर",
      te: "సర్వర్",
      bn: "সার্ভার"
    },
    description: "Computer providing services to other computers"
  },
  {
    term: "API",
    domain: "IT",
    translations: {
      ta: "பயன்பாட்டு இடைமுகம்",
      hi: "एपीआई",
      te: "API",
      bn: "API"
    },
    description: "Application Programming Interface"
  },
  {
    term: "Encryption",
    domain: "IT",
    translations: {
      ta: "குறியாக்கம்",
      hi: "एन्क्रिप्शन",
      te: "గూఢీకరణ",
      bn: "এনক্রিপশন"
    },
    description: "Converting data into code for security"
  },

  // Construction domain
  {
    term: "Foundation",
    domain: "Construction",
    translations: {
      ta: "அடிப்படை கட்டமைப்பு",
      hi: "नींव",
      te: "సంచయం",
      bn: "ভিত্তি"
    },
    description: "Base structure of a building"
  },
  {
    term: "Concrete",
    domain: "Construction",
    translations: {
      ta: "கான்கிரீட்",
      hi: "कंक्रीट",
      te: "కాంక్రీట్",
      bn: "কংক্রিট"
    },
    description: "Building material made of cement and aggregates"
  },
  {
    term: "Scaffolding",
    domain: "Construction",
    translations: {
      ta: "தற்காலிக கட்டமைப்பு",
      hi: "मचान",
      te: "చెక్క కట్టడం",
      bn: "স্থায়ী কাঠামো"
    },
    description: "Temporary structure supporting workers"
  },
  {
    term: "Blueprint",
    domain: "Construction",
    translations: {
      ta: "கட்டடத் திட்டம்",
      hi: "नक्शा",
      te: "నీలాకృతి",
      bn: "নীল নকশা"
    },
    description: "Detailed architectural plan of building"
  },
  {
    term: "Masonry",
    domain: "Construction",
    translations: {
      ta: "கல் வேலை",
      hi: "राजमिस्त्री",
      te: "రాతి నిర్మాణం",
      bn: "পাথর কাজ"
    },
    description: "Construction work with bricks, stones"
  },

  // General domain
  {
    term: "Education",
    domain: "General",
    translations: {
      ta: "கல்வி",
      hi: "शिक्षा",
      te: "విద్య",
      bn: "শিক্ষা"
    },
    description: "Process of learning and acquiring knowledge"
  },
  {
    term: "Community",
    domain: "General",
    translations: {
      ta: "சமூகம்",
      hi: "समुदाय",
      te: "సమాజం",
      bn: "সম্প্রদায়"
    },
    description: "Group of people living in same area"
  },
  {
    term: "Development",
    domain: "General",
    translations: {
      ta: "வளர்ச்சி",
      hi: "विकास",
      te: "అభివృద్ధి",
      bn: "উন্নয়ন"
    },
    description: "Process of growth and improvement"
  },
  {
    term: "Sustainability",
    domain: "General",
    translations: {
      ta: "நிலைத்தன்மை",
      hi: "स्थिरता",
      te: "స్థితిస్థాపకత",
      bn: "স্থায়িত্ব"
    },
    description: "Ability to be maintained long-term"
  },
  {
    term: "Innovation",
    domain: "General",
    translations: {
      ta: "புதுமை",
      hi: "नवाचार",
      te: "ఆవిష్కరణ",
      bn: "উদ্ভাবন"
    },
    description: "Introduction of new ideas or methods"
  }
];

// Convert to hashmap for O(1) lookup
export function createVocabularyIndex() {
  const index = {};
  vocabulary.forEach((entry) => {
    const key = entry.term.toLowerCase();
    if (!index[key]) {
      index[key] = [];
    }
    index[key].push(entry);
  });
  return index;
}

// Get available domains
export function getAvailableDomains() {
  const domains = new Set(vocabulary.map((entry) => entry.domain));
  return Array.from(domains).sort();
}
