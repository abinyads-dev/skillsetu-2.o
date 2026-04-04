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
    // Try Google Cloud first
    if (process.env.GOOGLE_CLOUD_PROJECT_ID) {
      const targetCode = languageCodes[targetLanguage] || 'en';
      const [translation] = await translate.translate(text, targetCode);
      return translation;
    }

    // Fallback to OpenAI
    if (process.env.OPENAI_API_KEY) {
      const apiBase = process.env.OPENAI_API_BASE?.replace(/\/$/, '') || 'https://api.openai.com/v1';
      const model = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
      const response = await fetch(`${apiBase}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        },
        body: JSON.stringify({
          model,
          messages: [
            {
              role: 'system',
              content: 'You are a translation assistant. Translate the provided text accurately to the target language. Return ONLY the translated text, no explanations.',
            },
            {
              role: 'user',
              content: `Translate to ${targetLanguage}:\n\n${text}`,
            },
          ],
          temperature: 0.2,
          max_tokens: 2048,
        }),
      });

      if (!response.ok) {
        const err = await response.text();
        throw new Error(`OpenAI translation failed: ${response.status} ${err}`);
      }

      const data = await response.json();
      const translated = data.choices?.[0]?.message?.content?.trim();
      if (!translated) {
        throw new Error('OpenAI returned empty translation');
      }
      return translated;
    }

    console.log('No translation credentials found, using placeholder translation');
    return simulateTranslation(text, targetLanguage);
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