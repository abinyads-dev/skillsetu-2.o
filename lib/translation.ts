import { applyDomainVocabulary, postProcessDomainVocabulary } from './vocabularyUtility';
import { nameToCode } from './languages';
import fs from 'fs';
import path from 'path';

// In-memory cache for faster repeated translations
const memoryCache = new Map<string, { translatedText: string; timestamp: number }>();
const CACHE_TTL = 30 * 60 * 1000; // 30 minutes

// Language code mapping for domain vocabulary
// Automatically generated from language configuration
const languageCodeMap: Record<string, string> = {
  'Tamil': 'ta',
  'Hindi': 'hi',
  'Telugu': 'te',
  'Bengali': 'bn',
  'Kannada': 'kn',
  'Malayalam': 'ml',
  'Marathi': 'mr',
  'Gujarati': 'gu',
  'Punjabi': 'pa',
  'Odia': 'or',
  'Assamese': 'as',
  'Urdu': 'ur',
  'Sanskrit': 'sa',
  'Konkani': 'kok',
  'Manipuri': 'mni',
  'Meitei': 'mni',
  'Bodo': 'brx',
  'Santhali': 'sat',
  'Maithili': 'mai',
  'Dogri': 'doi',
  'Nepali': 'ne',
  'Kashmiri': 'ks',
  'Sindhi': 'sd',
};

export async function translateText(
  text: string, 
  targetLanguage: string,
  selectedDomain?: string
): Promise<string> {
  if (!text.trim()) return '';

  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    const errorMsg = "Missing OPENROUTER_API_KEY environment variable. Please set it to enable translations.";
    console.error(errorMsg);
    throw new Error(errorMsg);
  }

  // Create cache key for translation
  const cacheKey = `${text.slice(0, 200)}-${targetLanguage}-${selectedDomain || 'General'}`;

  // Check in-memory cache first (fastest)
  const memoryCached = memoryCache.get(cacheKey);
  if (memoryCached && (Date.now() - memoryCached.timestamp) < CACHE_TTL) {
    console.log('Using in-memory cached translation');
    return memoryCached.translatedText;
  }

  const cacheFile = path.join(process.cwd(), 'cache', 'translations', `${cacheKey.replace(/[^a-zA-Z0-9]/g, '_')}.json`);

  // Check file cache
  try {
    if (fs.existsSync(cacheFile)) {
      const cached = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      if (cached.text === text && cached.language === targetLanguage) {
        console.log('Using file cached translation');
        // Also store in memory for faster future access
        memoryCache.set(cacheKey, { translatedText: cached.translatedText, timestamp: Date.now() });
        return cached.translatedText;
      }
    }
  } catch (cacheError) {
    // Ignore cache errors
  }

  // Handle long texts by chunking
  if (text.length > 1500) {
    const result = await translateLongText(text, targetLanguage, selectedDomain);
    // Cache the result
    memoryCache.set(cacheKey, { translatedText: result, timestamp: Date.now() });
    return result;
  }

  const result = await translateSingleChunk(text, targetLanguage, selectedDomain, cacheFile);
  // Cache the result
  memoryCache.set(cacheKey, { translatedText: result, timestamp: Date.now() });
  return result;
}

async function translateSingleChunk(
  text: string,
  targetLanguage: string,
  selectedDomain?: string,
  cacheFile?: string
): Promise<string> {
  try {
    // PRE-PROCESSING: Apply domain vocabulary if domain is selected
    let processedText = text;
    let termMap = {};
    
    if (selectedDomain && selectedDomain !== 'General') {
      const preprocessed = applyDomainVocabulary(text, selectedDomain);
      processedText = preprocessed.processedText;
      termMap = preprocessed.termMap;
      
      if (preprocessed.markedTerms.length > 0) {
        console.log(`[Domain Vocabulary] Marked ${preprocessed.markedTerms.length} terms from ${selectedDomain} domain:`, preprocessed.markedTerms);
      }
    }

    // Use fastest available model
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENROUTER_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-3.5-turbo", // Reliable and available model
        messages: [
          {
            role: "system",
            content: "You are a professional translator. Translate accurately and return ONLY translated text. Keep translations concise and natural."
          },
          {
            role: "user",
            content: `Translate the following text into ${targetLanguage}:\n\n${processedText.slice(0, 1500)}` // Limit input
          }
        ],
        temperature: 0.1, // Lower for speed
        max_tokens: 800, // Limit output
      }),
    });

    const data = await response.json();

    console.log("TRANSLATION RESPONSE:", data);

    // Check for API errors
    if (!response.ok) {
      const errorMsg = data?.error?.message || data?.error || 'Unknown API error';
      throw new Error(`API Error (${response.status}): ${errorMsg}`);
    }

    let translated = data?.choices?.[0]?.message?.content?.trim();

    if (!translated) {
      throw new Error("Empty translation response - API did not return translated text");
    }

    // POST-PROCESSING: Apply domain-specific vocabulary to final translation
    if (selectedDomain && selectedDomain !== 'General' && Object.keys(termMap).length > 0) {
      const langCode = languageCodeMap[targetLanguage] || nameToCode(targetLanguage);
      translated = postProcessDomainVocabulary(translated, termMap, langCode);
      console.log(`[Domain Vocabulary] Applied domain-specific translations from ${selectedDomain} domain`);
    }

    // Cache the result
    if (cacheFile) {
      try {
        const cacheDir = path.dirname(cacheFile);
        if (!fs.existsSync(cacheDir)) {
          fs.mkdirSync(cacheDir, { recursive: true });
        }
        fs.writeFileSync(cacheFile, JSON.stringify({
          text,
          language: targetLanguage,
          translatedText: translated,
          timestamp: Date.now()
        }));
      } catch (cacheError) {
        // Ignore cache write errors
      }
    }

    // Also cache in memory
    const memoryKey = `${text.slice(0, 200)}-${targetLanguage}-${selectedDomain || 'General'}`;
    memoryCache.set(memoryKey, { translatedText: translated, timestamp: Date.now() });

    return translated;

  } catch (error) {
    const errorMsg = error instanceof Error ? error.message : String(error);
    console.error("Translation failed:", errorMsg);
    console.error("Full error:", error);

    // Return error details for debugging
    return `[Translation failed: ${errorMsg}]\n\n${text}`;
  }
}

async function translateLongText(
  text: string,
  targetLanguage: string,
  selectedDomain?: string
): Promise<string> {
  // Split text into chunks of ~1000 characters
  const chunks = [];
  const chunkSize = 1000;
  for (let i = 0; i < text.length; i += chunkSize) {
    chunks.push(text.slice(i, i + chunkSize));
  }

  console.log(`Translating ${chunks.length} chunks in parallel for ${targetLanguage}`);

  // Translate chunks in parallel (max 3 at a time)
  const batchSize = 3;
  const results = [];

  for (let i = 0; i < chunks.length; i += batchSize) {
    const batch = chunks.slice(i, i + batchSize);
    console.log(`Processing batch ${Math.floor(i/batchSize) + 1}/${Math.ceil(chunks.length/batchSize)}`);
    
    const batchPromises = batch.map(chunk => translateSingleChunk(chunk, targetLanguage, selectedDomain));
    const batchResults = await Promise.all(batchPromises);
    results.push(...batchResults);
  }

  return results.join(' ');
}