/**
 * 🇮🇳 Indian Languages Configuration
 * Supports all 22 official Indian languages
 * ISO 639-1 codes: https://en.wikipedia.org/wiki/List_of_ISO_639-1_codes
 */

export interface Language {
  code: string;      // ISO 639-1 code (e.g., 'ta', 'hi', 'te')
  name: string;      // English name (e.g., 'Tamil', 'Hindi')
  nativeName: string; // Native script name
  script: string;    // Writing system (e.g., 'Tamil', 'Devanagari')
  region?: string;   // Primary region
}

export const INDIAN_LANGUAGES: Language[] = [
  // Tier 1: Widely spoken (original 4)
  {
    code: 'ta',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    script: 'Tamil',
    region: 'Tamil Nadu, Puducherry',
  },
  {
    code: 'hi',
    name: 'Hindi',
    nativeName: 'हिन्दी',
    script: 'Devanagari',
    region: 'Central & Northern India',
  },
  {
    code: 'te',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    script: 'Telugu',
    region: 'Andhra Pradesh, Telangana',
  },
  {
    code: 'bn',
    name: 'Bengali',
    nativeName: 'বাংলা',
    script: 'Bengali',
    region: 'West Bengal, Bangladesh',
  },

  // Tier 2: Major regional languages (8)
  {
    code: 'kn',
    name: 'Kannada',
    nativeName: 'ಕನ್ನಡ',
    script: 'Kannada',
    region: 'Karnataka',
  },
  {
    code: 'ml',
    name: 'Malayalam',
    nativeName: 'മലയാളം',
    script: 'Malayalam',
    region: 'Kerala',
  },
  {
    code: 'mr',
    name: 'Marathi',
    nativeName: 'मराठी',
    script: 'Devanagari',
    region: 'Maharashtra',
  },
  {
    code: 'gu',
    name: 'Gujarati',
    nativeName: 'ગુજરાતી',
    script: 'Gujarati',
    region: 'Gujarat',
  },
  {
    code: 'pa',
    name: 'Punjabi',
    nativeName: 'ਪੰਜਾਬੀ',
    script: 'Gurmukhi',
    region: 'Punjab',
  },
  {
    code: 'or',
    name: 'Odia',
    nativeName: 'ଓଡ଼ିଆ',
    script: 'Odia',
    region: 'Odisha',
  },
  {
    code: 'as',
    name: 'Assamese',
    nativeName: 'অসমীয়া',
    script: 'Bengali-Assamese',
    region: 'Assam',
  },
  {
    code: 'ur',
    name: 'Urdu',
    nativeName: 'اردو',
    script: 'Nastaliq',
    region: 'Northern India, Pakistan',
  },

  // Tier 3: Classical & other official languages (10)
  {
    code: 'sa',
    name: 'Sanskrit',
    nativeName: 'संस्कृतम्',
    script: 'Devanagari',
    region: 'Classical language',
  },
  {
    code: 'kok',
    name: 'Konkani',
    nativeName: 'कोंकणी',
    script: 'Devanagari/Latin',
    region: 'Goa, Karnataka',
  },
  {
    code: 'mni',
    name: 'Manipuri / Meitei',
    nativeName: 'ꯃꯥꯏꯇꯩ',
    script: 'Meitei Mayek',
    region: 'Manipur',
  },
  {
    code: 'brx',
    name: 'Bodo',
    nativeName: 'बोडो',
    script: 'Devanagari',
    region: 'Assam',
  },
  {
    code: 'sat',
    name: 'Santhali',
    nativeName: 'ᱥᱟᱱᱛᱟᱲᱤ',
    script: 'Ol Chiki',
    region: 'Eastern India',
  },
  {
    code: 'mai',
    name: 'Maithili',
    nativeName: 'मैथिली',
    script: 'Devanagari',
    region: 'Bihar',
  },
  {
    code: 'doi',
    name: 'Dogri',
    nativeName: 'डोगरी',
    script: 'Devanagari',
    region: 'Jammu & Kashmir',
  },
  {
    code: 'ne',
    name: 'Nepali',
    nativeName: 'नेपाली',
    script: 'Devanagari',
    region: 'Sikkim, Darjeeling',
  },
  {
    code: 'ks',
    name: 'Kashmiri',
    nativeName: 'کٲشُر',
    script: 'Perso-Arabic',
    region: 'Jammu & Kashmir',
  },
  {
    code: 'sd',
    name: 'Sindhi',
    nativeName: 'سنڌي',
    script: 'Perso-Arabic',
    region: 'Rajasthan',
  },
];

/**
 * Get language by code
 */
export function getLanguageByCode(code: string): Language | undefined {
  return INDIAN_LANGUAGES.find((lang) => lang.code === code);
}

/**
 * Get language by name
 */
export function getLanguageByName(name: string): Language | undefined {
  return INDIAN_LANGUAGES.find((lang) => lang.name === name);
}

/**
 * Get all language codes
 */
export function getLanguageCodes(): string[] {
  return INDIAN_LANGUAGES.map((lang) => lang.code);
}

/**
 * Get all language names (for backward compatibility)
 */
export function getLanguageNames(): string[] {
  return INDIAN_LANGUAGES.map((lang) => lang.name);
}

/**
 * Get languages grouped by tier (for UI organization)
 */
export interface LanguageGroup {
  group: string;
  emoji: string;
  description: string;
  languages: Language[];
}

export function getGroupedLanguages(): LanguageGroup[] {
  return [
    {
      group: 'Major Languages',
      emoji: '⭐',
      description: '4 most widely spoken Indian languages',
      languages: INDIAN_LANGUAGES.slice(0, 4),
    },
    {
      group: 'South Indian Languages',
      emoji: '🌴',
      description: 'Primary languages of southern India',
      languages: INDIAN_LANGUAGES.slice(4, 12),
    },
    {
      group: 'Regional & Classical Languages',
      emoji: '🕉️',
      description: 'Classical, regional, and minority languages',
      languages: INDIAN_LANGUAGES.slice(12),
    },
  ];
}

/**
 * Validate language code
 */
export function isValidLanguageCode(code: string): boolean {
  return getLanguageCodes().includes(code);
}

/**
 * Validate language name
 */
export function isValidLanguageName(name: string): boolean {
  return getLanguageNames().includes(name);
}

/**
 * Convert language name to code (for API calls)
 */
export function nameToCode(name: string): string {
  const lang = getLanguageByName(name);
  return lang?.code || 'ta'; // Fallback to Tamil
}

/**
 * Convert language code to name (for UI display)
 */
export function codeToName(code: string): string {
  const lang = getLanguageByCode(code);
  return lang?.name || 'Tamil'; // Fallback to Tamil
}
