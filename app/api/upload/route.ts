import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';
import { translateText } from '../../../lib/translation';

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

  // Translate the content using Google Translate API
  const translatedContent = await translateText(transcript, language);
  
  // Get file extension
  const fileExt = fileName.split('.').pop()?.toLowerCase() || 'txt';
  const documentId = String(Date.now());

  // Save to library
  try {
    const docResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/documents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: documentId,
        name: `${fileName.split('.')[0]} (${language})`,
        originalName: fileName,
        language,
        transcript: translatedContent.slice(0, 600),
        fileContent: translatedContent,
        fileType: fileExt,
      }),
    });

    if (!docResponse.ok) {
      console.error('Failed to save document to library');
    } else {
      // Log history entry for document creation
      await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/history`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId,
          action: 'created',
          details: {
            language,
            originalName: fileName,
            fileType: fileExt,
          },
        }),
      });
    }
  } catch (error) {
    console.error('Error saving to library:', error);
  }

  return NextResponse.json({
    message: 'Course uploaded and localized successfully.',
    fileName,
    language,
    transcript: translatedContent.trim().slice(0, 600),
    translatedText,
    translationError: translationError || undefined,
    documentId,
  });
}
