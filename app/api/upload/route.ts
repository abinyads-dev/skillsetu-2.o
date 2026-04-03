import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';

<<<<<<< HEAD
async function translateText(originalText: string, language: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-1.5-flash';

  if (!originalText.trim()) {
    return '';
  }

  // Fallback simulation when key is not configured
  if (!apiKey) {
    return `${originalText.trim()}\n\n[Simulated ${language} translation applied: set GEMINI_API_KEY to enable real translation.]`;
  }

  try {
    const systemPrompt = `You are a vocational training assistant. Translate the following text into ${language} for learners while preserving meaning and context.`;
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: `${systemPrompt}\n\n${originalText}` }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 1200 },
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.error('Gemini translation error', err);
      return `${originalText.trim()}\n\n[Translation service unavailable.]`;
    }

    const json = await response.json();
    const translated = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    return translated ? translated.trim() : `${originalText.trim()}\n\n[Translation unavailable]`;
  } catch (error) {
    console.error('Translation request failed', error);
    return `${originalText.trim()}\n\n[Translation failed due an internal error]`;
  }
=======
const LANGUAGE_CODES: Record<string, string> = {
  Tamil: 'Tamil (தமிழ்)',
  Hindi: 'Hindi (हिन्दी)',
  Telugu: 'Telugu (తెలుగు)',
  Bengali: 'Bengali (বাংলা)',
};

async function translateWithGemini(text: string, targetLanguage: string): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL ?? 'gemini-2.5-flash-lite';

  if (!apiKey) throw new Error('GEMINI_API_KEY is not set.');

  const languageLabel = LANGUAGE_CODES[targetLanguage] ?? targetLanguage;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [
            {
              text: `You are a professional translator specializing in Indian regional languages for vocational education content.
Translate the provided text accurately to ${languageLabel}.
Preserve formatting, technical terms, and structure.
Return ONLY the translated text, no explanations or preamble.`,
            },
          ],
        },
        contents: [
          {
            role: 'user',
            parts: [{ text: `Translate the following text to ${languageLabel}:\n\n${text}` }],
          },
        ],
        generationConfig: {
          maxOutputTokens: 2048,
          temperature: 0.2,
        },
      }),
    },
  );

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Gemini API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const translated: string =
    data.candidates?.[0]?.content?.parts?.map((p: { text: string }) => p.text).join('') ?? '';

  if (!translated) throw new Error('Empty translation response from Gemini.');
  return translated;
>>>>>>> e4d7706bcfe41d2c5a6bf9f75ee4139f02b4842d
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get('file');
  const language = formData.get('language');

  if (!file || typeof language !== 'string') {
    return NextResponse.json({ error: 'File and language are required.' }, { status: 400 });
  }

  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: 'Invalid file upload.' }, { status: 400 });
  }

  const fileName = file instanceof File ? file.name : 'document';
  const buffer = Buffer.from(await file.arrayBuffer());
  let transcript = '';

  // ── 1. Extract text ────────────────────────────────────────────────────────
  try {
    if (fileName.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf') {
      const parsed = await pdfParse(buffer as any);
      transcript = parsed.text ?? '';
    } else if (
      fileName.toLowerCase().endsWith('.docx') ||
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ) {
      const result = await mammoth.extractRawText({ buffer });
      transcript = result.value ?? '';
    } else {
      transcript = buffer.toString('utf8');
    }
  } catch (error) {
    return NextResponse.json(
      { error: 'Text extraction failed. Please try a different file.', details: String(error) },
      { status: 500 },
    );
  }

  const originalText = transcript.trim();
  const previewText = originalText.slice(0, 600);

  // ── 2. Translate ───────────────────────────────────────────────────────────
  const textToTranslate = originalText.slice(0, 1500);
  let translatedText = '';
  let translationError = '';

  try {
    translatedText = await translateWithGemini(textToTranslate, language);
  } catch (error) {
    translationError = `Translation failed: ${String(error)}`;
  }

  const localized = await translateText(transcript.trim().slice(0, 5000), language);

  return NextResponse.json({
    message: 'Course uploaded and localized successfully.',
    fileName,
    language,
<<<<<<< HEAD
    transcript: localized.slice(0, 2400),
  });
}

=======
    transcript: previewText,
    translatedText,
    translationError: translationError || undefined,
  });
}
>>>>>>> e4d7706bcfe41d2c5a6bf9f75ee4139f02b4842d
