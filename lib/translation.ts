import { v2 } from '@google-cloud/translate';

const { Translate } = v2;

const translate = new Translate({
  projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
  keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
});

// Language code mapping for Indian languages
const languageCodes: { [key: string]: string } = {
  Tamil: 'ta',
  Hindi: 'hi',
  Telugu: 'te',
  Bengali: 'bn',
  English: 'en',
};

export async function translateText(text: string, targetLanguage: string): Promise<string> {
  try {
    // For demo purposes, if no Google Cloud credentials, use a simple placeholder
    if (!process.env.GOOGLE_CLOUD_PROJECT_ID) {
      console.log('No Google Cloud credentials found, using placeholder translation');
      return simulateTranslation(text, targetLanguage);
    }

    const targetCode = languageCodes[targetLanguage] || 'en';

    const [translation] = await translate.translate(text, targetCode);
    return translation;
  } catch (error) {
    console.error('Translation error:', error);
    // Fallback to placeholder translation
    return simulateTranslation(text, targetLanguage);
  }
}

// Simple translation simulator (fallback)
function simulateTranslation(text: string, language: string): string {
  const languageMap: { [key: string]: string } = {
    Tamil: 'தமிழ்',
    Hindi: 'हिन्दी',
    Telugu: 'తెలుగు',
    Bengali: 'বাংলা',
  };

  const langLabel = languageMap[language] || language;
  return `[Translated to ${language} (${langLabel})]\n\n${text}`;
}