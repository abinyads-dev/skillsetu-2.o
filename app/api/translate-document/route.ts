import { NextRequest, NextResponse } from 'next/server';
import { translateText } from '../../../lib/translation';
import { calculateTranslationAccuracy } from '../../../lib/translationAccuracy';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { text, language, domain = 'General', documentId, fileName } = body;

    if (!text || typeof text !== 'string' || !text.trim()) {
      return NextResponse.json({ success: false, error: 'Text is required for translation.' }, { status: 400 });
    }

    if (!language || typeof language !== 'string') {
      return NextResponse.json({ success: false, error: 'Target language is required.' }, { status: 400 });
    }

    console.log('TRANSLATE-DOCUMENT REQUEST:', { documentId, language, domain, fileName });

    const translatedText = await translateText(text.slice(0, 3000), language, domain); // Limit input for faster processing

    console.log('TRANSLATION RESPONSE:', { documentId, language, translatedTextLength: translatedText.length });

    let translationEvaluation = null;
    try {
      translationEvaluation = await calculateTranslationAccuracy(text.slice(0, 3000), translatedText);
    } catch (evalError) {
      console.warn('Translation accuracy evaluation skipped:', evalError);
    }

    if (documentId) {
      try {
        const documentsUrl = new URL('/api/documents', request.url).toString();
        const saveResponse = await fetch(documentsUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: documentId,
            name: fileName ? `${fileName.split('.')[0]} (${language})` : `Uploaded document (${language})`,
            originalName: fileName || `uploaded-document.${documentId}`,
            language,
            transcript: text.slice(0, 600),
            extractedText: text,
            fileContent: translatedText,
            fileType: fileName?.split('.').pop() || 'txt',
            status: 'processed',
          }),
        });

        if (!saveResponse.ok) {
          console.error('Failed to update document after translation:', await saveResponse.text());
        }
      } catch (saveError) {
        console.error('Failed to save translated document:', saveError);
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Translation completed successfully.',
      translatedText,
      language,
      documentId,
      translationEvaluation,
      progress: 100,
      stage: 'Translation completed',
    });
  } catch (error) {
    console.error('Translate-document route failed:', error);
    return NextResponse.json(
      { success: false, error: String(error) || 'Translation server error.' },
      { status: 500 }
    );
  }
}
