import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
import { translateText } from '../../../lib/translation';
import { extractTextWithOcrFallback } from '../../../lib/ocr';
import { persistDocument } from '../../../lib/documents';

const LANGUAGE_CODES: Record<string, string> = {
  Tamil: 'Tamil (தமிழ்)',
  Hindi: 'Hindi (हिन्दी)',
  Telugu: 'Telugu (తెలుగు)',
  Bengali: 'Bengali (বাংলা)',
};

async function translateWithOpenRouter(text: string, targetLanguage: string): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) throw new Error('OPENROUTER_API_KEY is not set.');

  const languageLabel = LANGUAGE_CODES[targetLanguage] ?? targetLanguage;

  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'mistralai/mistral-7b-instruct',
      messages: [
        {
          role: 'system',
          content: `You are a professional translator specializing in Indian regional languages for vocational education content.
Translate the provided text accurately to ${languageLabel}.
Preserve formatting, technical terms, and structure.
Return ONLY the translated text, no explanations or preamble.`,
        },
        {
          role: 'user',
          content: `Translate the following text to ${languageLabel}:

${text}`,
        },
      ],
      temperature: 0.2,
      max_tokens: 2048,
    }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenRouter API error ${response.status}: ${err}`);
  }

  const data = await response.json();
  const translated: string = data.choices?.[0]?.message?.content?.trim() ?? '';

  if (!translated) throw new Error('Empty translation response from OpenRouter.');
  return translated;
}

async function translateDocument(text: string, targetLanguage: string, domain?: string): Promise<{ result: string; error?: string }> {
  try {
    if (process.env.OPENROUTER_API_KEY) {
      const translated = await translateWithOpenRouter(text, targetLanguage);
      return { result: translated };
    }

    const translated = await translateText(text, targetLanguage, domain);
    return { result: translated };
  } catch (firstError) {
    try {
      const translated = await translateText(text, targetLanguage, domain);
      return { result: translated, error: `OpenRouter fallback: ${String(firstError)}` };
    } catch (fallbackError) {
      console.error('Translation fallback error:', fallbackError);
      return {
        result: `[Translated to ${targetLanguage}]\n\n${text}`,
        error: `Translation fallback failed: ${String(fallbackError)}`,
      };
    }
  }
}

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get('file');
  const languageValue = formData.get('language');
  const domainValue = formData.get('domain');

  if (!file || typeof languageValue !== 'string') {
    return NextResponse.json({ error: 'File and language are required.' }, { status: 400 });
  }

  const language: string = languageValue;
  const domain: string = typeof domainValue === 'string' ? domainValue : 'General';

  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: 'Invalid file upload.' }, { status: 400 });
  }

  // File type validation
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain'
  ];

  if (!allowedTypes.includes(file.type)) {
    return NextResponse.json({ error: 'Only PDF, DOC, DOCX, and TXT files are allowed.' }, { status: 400 });
  }

  const fileName = file instanceof File ? file.name : 'document';
  const buffer = Buffer.from(await file.arrayBuffer());

  // Validate buffer
  if (!buffer || buffer.length === 0) {
    return NextResponse.json({
      error: 'Empty or invalid file. Please upload a valid file.',
      progress: 0,
      stage: 'File validation failed'
    }, { status: 400 });
  }

  // PART 5: FILE SIZE VALIDATION - Check before processing
  const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB
  if (buffer.length > MAX_FILE_SIZE) {
    return NextResponse.json({
      error: `File too large. Maximum size is ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB. Please upload a smaller file.`,
      progress: 0,
      stage: 'File validation failed'
    }, { status: 400 });
  }

  // Track extraction progress
  let lastProgress = 0;
  let lastStage = 'Starting extraction...';

  let extractedResult;
  try {
    // Add overall timeout for the entire extraction process (4 minutes)
    const extractionTimeout = new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Text extraction timed out after 4 minutes. The file may be too complex or large.')), 240000)
    );

    const extractionPromise = extractTextWithOcrFallback(
      buffer,
      fileName,
      file.type,
      (progress, stage) => {
        lastProgress = progress;
        lastStage = stage;
        console.log(`[Upload Progress] ${progress}% - ${stage}`);
      }
    );

    extractedResult = await Promise.race([extractionPromise, extractionTimeout]);
  } catch (error) {
    console.error('Text extraction error:', error);
    const errorMessage = String(error);
    let statusCode = 500;

    // Handle specific error types with appropriate status codes
    if (errorMessage.includes('too large') || errorMessage.includes('Maximum size')) {
      statusCode = 400; // Bad Request for file size issues
    } else if (errorMessage.includes('Timeout') || errorMessage.includes('timed out')) {
      statusCode = 408; // Request Timeout
    } else if (errorMessage.includes('Invalid image') || errorMessage.includes('corrupted')) {
      statusCode = 422; // Unprocessable Entity for invalid files
    } else if (
      errorMessage.includes('Unable to render PDF page') ||
      errorMessage.includes('Unsupported image format') ||
      errorMessage.includes('Invalid PDF structure')
    ) {
      statusCode = 422;
    }

    const userFacingError = errorMessage.includes('too large')
      ? errorMessage
      : errorMessage.includes('Timeout')
      ? 'Processing timed out. The file may be too complex. Please try a smaller or simpler file.'
      : errorMessage.includes('Invalid image')
      ? 'Invalid or corrupted image file. Please upload a valid image.'
      : errorMessage.includes('Unable to render PDF page') ||
        errorMessage.includes('Unsupported image format') ||
        errorMessage.includes('Invalid PDF structure')
      ? 'Unable to extract text from this PDF. Please upload a searchable PDF or a supported image file.'
      : 'Text extraction failed. Please try a different file or check the file format.';

    return NextResponse.json(
      {
        error: userFacingError,
        details: errorMessage,
        progress: lastProgress,
        stage: lastStage
      },
      { status: statusCode },
    );
  }

  const extractedText = extractedResult.text.trim();
  if (!extractedText) {
    return NextResponse.json(
      {
        error: 'No text could be extracted from the uploaded file.',
        progress: lastProgress,
        stage: lastStage
      },
      { status: 422 },
    );
  }

  const fileExt = fileName.split('.').pop()?.toLowerCase() || 'txt';
  const documentId = String(Date.now());
  const fileUrl = new URL(`/api/documents?id=${documentId}`, request.url).toString();

  // Persist document directly using lib function
  try {
    await persistDocument({
      id: documentId,
      name: `${fileName.split('.')[0]} (${language})`,
      originalName: fileName,
      language,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }),
      status: 'uploaded',
      transcript: extractedText.slice(0, 600),
      extractedText,
      fileContent: extractedText,
      fileType: fileExt,
    });
    console.log('✅ Document ' + documentId + ' persisted to data/documents.json');

    // Log to history as well
    try {
      const historyUrl = new URL('/api/history', request.url).toString();
      await fetch(historyUrl, {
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
      }).catch(err => console.error('History save error:', err));
    } catch (historyError) {
      console.error('History save error:', historyError);
    }
  } catch (docError) {
    console.error('❌ Failed to persist document:', docError);
    throw new Error(`Document persistence failed: ${String(docError)}`);
  }

  return NextResponse.json({
    success: true,
    fileName,
    fileUrl,
    detectedLanguage: language,
    extractedText,
    extractionSource: extractedResult.source,
    extractionType: extractedResult.extractionType ?? (extractedResult.source === 'ocr' ? 'ocr' : 'native'),
    ocrUsed: extractedResult.ocrUsed ?? false,
    qualityScore: extractedResult.qualityScore ?? null,
    ocrTimeMs: extractedResult.ocrTimeMs ?? 0,
    ocrEvaluation: extractedResult.ocrEvaluation ?? null,
    transcript: extractedText.slice(0, 600),
    translatedText: '',
    documentId,
    status: 'uploaded',
    progress: 100,
    stage: 'Uploaded',
    message: extractedResult.message ?? (extractedResult.ocrUsed ? 'OCR applied successfully' : 'Native text extraction (no OCR applied)'),
  });
}

