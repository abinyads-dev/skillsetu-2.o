/**
 * 🇮🇳 Indian Languages - Practical Examples
 * Shows how to use the new 22-language support in your application
 */

// ================================
// Example 1: Using all Languages
// ================================

import { INDIAN_LANGUAGES, getLanguageNames, getGroupedLanguages } from '@/lib/languages';

// Get all 22 language names for a dropdown
function getAllLanguages() {
  const languages = getLanguageNames();
  console.log('Total Languages:', languages.length); // 22
  console.log(languages);
  // Output: ['Tamil', 'Hindi', 'Telugu', 'Bengali', 'Kannada', 'Malayalam', ...]
}

// ================================
// Example 2: Translate to Any Language
// ================================

import { translateText } from '@/lib/translation';

async function translateToAnyLanguage() {
  const englishText = "Learn web development with AI assistance";
  
  // Translate to Kannada
  const kannada = await translateText(englishText, 'Kannada', 'Technology');
  console.log('Kannada:', kannada);
  // Output: ಕೃತ್ರಿಮ ಬುದ್ಧಿಮತ್ತೆಯ ಸಹಾಯದಿಂದ ವೆಬ್ ಅಭಿವೃದ್ಧಿ ಕಲಿಯಿರಿ

  // Translate to Malayalam
  const malayalam = await translateText(englishText, 'Malayalam', 'Technology');
  console.log('Malayalam:', malayalam);
  // Output: AI സഹായത്തോടെ വെബ് ഡെവലപ്മെന്റ് പഠിക്കുക

  // Translate to Marathi
  const marathi = await translateText(englishText, 'Marathi', 'Technology');
  console.log('Marathi:', marathi);
  // Output: कृत्रिम बुद्धिमत्ता सहाय्याने वेब विकास शिका

  // Works for all 22 languages!
  for (const lang of getLanguageNames()) {
    const translated = await translateText(englishText, lang, 'Technology');
    console.log(`${lang}: ${translated}`);
  }
}

// ================================
// Example 3: Process Documents in Regional Languages
// ================================

async function processDocumentInRegionalLanguage(file: File, targetLanguage: string) {
  // Validate language
  const validLanguages = getLanguageNames();
  if (!validLanguages.includes(targetLanguage)) {
    throw new Error(`Unsupported language: ${targetLanguage}`);
  }

  // Upload and translate document
  const formData = new FormData();
  formData.append('file', file);
  formData.append('language', targetLanguage); // e.g., "Odia", "Assamese", "Punjabi"
  formData.append('domain', 'General');

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  return response.json();
}

// Usage:
async function exampleDocumentProcessing() {
  const file = new File(['...'], 'course.pdf');
  
  // Process in different languages
  const odiaResult = await processDocumentInRegionalLanguage(file, 'Odia');
  const assameseResult = await processDocumentInRegionalLanguage(file, 'Assamese');
  const punjabResult = await processDocumentInRegionalLanguage(file, 'Punjabi');
}

// ================================
// Example 4: Audio Transcription & Translation
// ================================

import { transcribeAudioBuffer, translateMediaText } from '@/lib/media';

async function transcribeAndTranslate(audioFile: File, targetLanguage: string) {
  // Step 1: Transcribe audio (detects language automatically)
  const transcript = await transcribeAudioBuffer(
    Buffer.from(await audioFile.arrayBuffer()),
    audioFile.name
  );
  console.log('Detected Language:', transcript.detectedLanguage); // e.g., "ta", "hi"
  console.log('Transcript:', transcript.transcript);

  // Step 2: Translate to target language (any of 22)
  const translation = await translateMediaText(
    transcript.transcript,
    targetLanguage, // e.g., "Kannada", "Gujarati", "Kashmiri"
    'General'
  );

  return {
    originalText: transcript.transcript,
    detectedLanguage: transcript.detectedLanguage,
    translatedText: translation,
    targetLanguage: targetLanguage,
  };
}

// Usage:
async function exampleAudioProcessing() {
  const audioFile = new File(['...'], 'lecture.mp3');

  // Transcribe and translate to South Indian languages
  const kannada = await transcribeAndTranslate(audioFile, 'Kannada');
  const telugu = await transcribeAndTranslate(audioFile, 'Telugu');
  const tamil = await transcribeAndTranslate(audioFile, 'Tamil');
  const malayalam = await transcribeAndTranslate(audioFile, 'Malayalam');

  // Or Northern languages
  const hindi = await transcribeAndTranslate(audioFile, 'Hindi');
  const punjabi = await transcribeAndTranslate(audioFile, 'Punjabi');
  const gujarati = await transcribeAndTranslate(audioFile, 'Gujarati');

  // Or minority languages
  const konkani = await transcribeAndTranslate(audioFile, 'Konkani');
  const manipuri = await transcribeAndTranslate(audioFile, 'Manipuri');
  const santhali = await transcribeAndTranslate(audioFile, 'Santhali');
}

// ================================
// Example 5: Get Language Information
// ================================

import { 
  getLanguageByCode, 
  getLanguageByName,
  isValidLanguageName,
  codeToName,
  nameToCode 
} from '@/lib/languages';

function getLanguageInfo() {
  // Get by code
  const kannada = getLanguageByCode('kn');
  console.log(kannada);
  // {
  //   code: 'kn',
  //   name: 'Kannada',
  //   nativeName: 'ಕನ್ನಡ',
  //   script: 'Kannada',
  //   region: 'Karnataka'
  // }

  // Get by name
  const tamil = getLanguageByName('Tamil');
  if (tamil) {
    console.log(tamil.script); // 'Tamil'
  }

  // Validate language name
  if (isValidLanguageName('Marathi')) {
    console.log('Marathi is supported'); // ✅
  }

  // Convert between name and code
  const code = nameToCode('Gujarati'); // 'gu'
  const name = codeToName('pa'); // 'Punjabi'
}

// ================================
// Example 6: UI - Language Grouped Display
// ================================

function displayGroupedLanguages() {
  const groups = getGroupedLanguages();

  groups.forEach((group) => {
    console.log(`\n${group.emoji} ${group.group}`);
    console.log(`${group.description}\n`);

    group.languages.forEach((lang) => {
      console.log(`  ${lang.name} (${lang.nativeName}) - ${lang.script}`);
    });
  });

  // Output:
  // ⭐ Major Languages
  // 4 most widely spoken Indian languages
  //   Tamil (தமிழ்) - Tamil
  //   Hindi (हिन्दी) - Devanagari
  //   Telugu (తెలుగు) - Telugu
  //   Bengali (বাংলা) - Bengali
  // 
  // 🌴 South Indian Languages
  // Primary languages of southern India
  //   Kannada (ಕನ್ನಡ) - Kannada
  //   Malayalam (മലയാളം) - Malayalam
  //   ...
  // 
  // 🕉️ Regional & Classical Languages
  // Classical, regional, and minority languages
  //   Sanskrit (संस्कृतम्) - Devanagari
  //   ...
}

// ================================
// Example 7: Quiz Generation in Any Language
// ================================

async function generateQuizInLanguage(documentId: string, targetLanguage: string) {
  const response = await fetch('/api/generate-quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      documentId,
      language: targetLanguage, // Any of 22 languages: 'Odia', 'Urdu', 'Sanskrit', etc.
    }),
  });

  return response.json();
}

// Usage:
async function exampleQuizGeneration() {
  // Generate quiz in Tamil
  const tamilQuiz = await generateQuizInLanguage('doc123', 'Tamil');

  // Generate in Marathi
  const marathiQuiz = await generateQuizInLanguage('doc123', 'Marathi');

  // Generate in Kashmiri
  const kashmiirQuiz = await generateQuizInLanguage('doc123', 'Kashmiri');

  // All work seamlessly!
}

// ================================
// Example 8: React Component - Language Selector
// ================================

import { useState } from 'react';
import { LanguageSelector } from '@/components/LanguageSelector';

export function LanguageSelectorExample() {
  const [selectedLanguage, setSelectedLanguage] = useState('Tamil');

  return (
    <div className="p-4 max-w-md">
      {/* Simple organized dropdown with all 22 languages */}
      <LanguageSelector
        value={selectedLanguage}
        onChange={setSelectedLanguage}
        label="Select an Indian Language"
      />

      <div className="mt-4 p-3 bg-slate-100 rounded">
        <p>You selected: <strong>{selectedLanguage}</strong></p>
      </div>

      {/* Usage in form - placeholder for actual processing */}
      <button
        onClick={() => alert(`Processing in ${selectedLanguage}...`)}
        className="mt-4 px-4 py-2 bg-blue-500 text-white rounded"
      >
        Process in {selectedLanguage}
      </button>
    </div>
  );
}

// ================================
// Example 9: Batch Processing Multiple Languages
// ================================

async function batchTranslate(text: string) {
  const languages = getLanguageNames();
  const translations: Record<string, string> = {};

  for (const language of languages) {
    try {
      translations[language] = await translateText(text, language, 'General');
    } catch (error) {
      console.error(`Failed to translate to ${language}:`, error);
      translations[language] = '[Translation failed]';
    }
  }

  return translations;
}

// Usage:
async function exampleBatchTranslation() {
  const englishText = "Welcome to SkillSetu - Learning Platform";

  const allTranslations = await batchTranslate(englishText);

  // Result: English text translated to all 22 Indian languages!
  console.log('Tamil:', allTranslations.Tamil); // தமிழ்
  console.log('Hindi:', allTranslations.Hindi); // हिंदी
  console.log('Kannada:', allTranslations.Kannada); // ಕನ್ನಡ
  console.log('Malayalam:', allTranslations.Malayalam); // മലയാളം
  // ... all 22 languages
}

// ================================
// Example 10: Form with Language Selection
// ================================

import { FormEvent } from 'react';

interface UploadFormData {
  title: string;
  content: string;
  language: string;
  domain: string;
}

async function handleUploadSubmit(e: FormEvent<HTMLFormElement>, language: string) {
  e.preventDefault();

  const formData = new FormData(e.currentTarget);
  formData.append('language', language); // Any of 22 languages

  const response = await fetch('/api/upload', {
    method: 'POST',
    body: formData,
  });

  return response.json();
}

export function UploadFormWithLanguages() {
  const [selectedLanguage, setSelectedLanguage] = useState('Tamil');

  return (
    <form onSubmit={(e) => handleUploadSubmit(e, selectedLanguage)}>
      <input name="title" placeholder="Title" required />
      <textarea name="content" placeholder="Content" required />

      {/* Language selector with all 22 languages */}
      <LanguageSelector
        value={selectedLanguage}
        onChange={setSelectedLanguage}
        label="Translate to"
      />

      <button type="submit">Upload & Translate</button>
    </form>
  );
}

// ================================
// Export all examples
// ================================

export {
  getAllLanguages,
  translateToAnyLanguage,
  processDocumentInRegionalLanguage,
  transcribeAndTranslate,
  getLanguageInfo,
  displayGroupedLanguages,
  generateQuizInLanguage,
  batchTranslate,
};
