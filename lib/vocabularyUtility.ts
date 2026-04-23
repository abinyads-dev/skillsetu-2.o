import { vocabulary, createVocabularyIndex } from './vocabulary.js';

// Create vocabulary index for fast lookup
const vocabularyIndex = createVocabularyIndex();

// Unique marker for domain-specific terms
const DOMAIN_MARKER = '___DOMAIN_TERM_';

/**
 * Pre-process text: Replace domain-specific terms with marked tokens
 * This preserves the original terms so translator knows they need special handling
 * 
 * @param {string} inputText - Original text
 * @param {string} selectedDomain - Domain category (Healthcare, IT, Construction, General)
 * @returns {object} { processedText, termMap } - Processed text and mapping of tokens to original terms
 */
export function applyDomainVocabulary(inputText: string, selectedDomain: string) {
  if (!inputText || !selectedDomain) {
    return { processedText: inputText, termMap: {}, markedTerms: [] };
  }

  let processedText = inputText;
  const termMap: any = {}; // Maps marked tokens to domain terms
  const markedTerms: string[] = []; // Track which terms were marked

  // Sort vocabulary by term length (longest first) to handle multi-word terms
  const domainVocabList = vocabulary
    .filter((entry) => entry.domain === selectedDomain)
    .sort((a, b) => b.term.length - a.term.length);

  // Replace each term with marked token
  domainVocabList.forEach((entry, index) => {
    const termRegex = new RegExp(`\\b${entry.term}\\b`, 'gi'); // Case-insensitive word boundary
    
    if (termRegex.test(processedText)) {
      const token = `${DOMAIN_MARKER}${index}__`;
      processedText = processedText.replace(termRegex, token);
      termMap[token] = entry;
      markedTerms.push(entry.term);
    }
  });

  return {
    processedText,
    termMap,
    markedTerms
  };
}

/**
 * Post-process translation: Replace domain-specific terms with correct translations
 * This applies domain vocabulary AFTER generic translation to ensure accuracy
 * 
 * @param {string} translatedText - Translated text from API
 * @param {object} termMap - Mapping from pre-processing step
 * @param {string} targetLanguage - Target language code (ta, hi, te, bn)
 * @returns {string} - Final translated text with domain terms applied
 */
export function postProcessDomainVocabulary(translatedText: string, termMap: Record<string, any>, targetLanguage: string): string {
  if (!translatedText || !termMap || Object.keys(termMap).length === 0) {
    return translatedText;
  }

  let finalText = translatedText;

  // Replace each marked token with the domain-specific translation
  Object.entries(termMap).forEach(([token, entry]) => {
    if (entry.translations && entry.translations[targetLanguage]) {
      const domainTranslation = entry.translations[targetLanguage];
      // Replace the token with domain-specific translation
      finalText = finalText.split(token).join(domainTranslation);
    }
  });

  // Clean up any remaining markers (in case translator didn't preserve them)
  finalText = finalText.replace(new RegExp(DOMAIN_MARKER + '\\d+__', 'g'), '');

  return finalText;
}

/**
 * Check if a term exists in vocabulary
 * @param {string} term - Term to check
 * @returns {boolean}
 */
export function termExists(term: string): boolean {
  const normalizedTerm = term.toLowerCase();
  return !!vocabularyIndex[normalizedTerm];
}

/**
 * Get vocabulary entries for a specific domain
 * @param {string} domain - Domain name
 * @returns {array} - All vocabulary for that domain
 */
export function getVocabularyByDomain(domain: string) {
  return vocabulary.filter((entry) => entry.domain === domain);
}

/**
 * Search vocabulary by term
 * @param {string} term - Term to search
 * @returns {array} - Matching entries
 */
export function searchVocabulary(term: string) {
  const normalizedTerm = term.toLowerCase();
  return vocabularyIndex[normalizedTerm] || [];
}
