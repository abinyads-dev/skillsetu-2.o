import { NextRequest, NextResponse } from 'next/server';
import { extractTextWithOcrFallback } from '../../../lib/ocr';
import { persistDocument } from '../../../lib/documents';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const languageValue = formData.get('language');

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
    }

    if (typeof languageValue !== 'string') {
      return NextResponse.json({ error: 'Language is required.' }, { status: 400 });
    }

    const fileName = file instanceof File ? file.name : 'document';
    const buffer = Buffer.from(await file.arrayBuffer());

    // Track OCR progress
    let lastProgress = 0;
    let lastStage = 'Starting extraction...';

    const { text: extractedText, source: extractionSource } = await extractTextWithOcrFallback(
      buffer,
      fileName,
      file.type,
      (progress, stage) => {
        lastProgress = progress;
        lastStage = stage;
        console.log(`[Upload Progress] ${progress}% - ${stage}`);
      }
    );

    if (!extractedText || !extractedText.trim()) {
      return NextResponse.json({
        error: 'Unable to extract text from the uploaded file.',
        progress: lastProgress,
        stage: lastStage
      }, { status: 422 });
    }

    const fileType = fileName.split('.').pop()?.toLowerCase() || 'txt';
    const documentId = String(Date.now());

    const savedDocument = await persistDocument({
      id: documentId,
      name: `${fileName.split('.')[0]} (${languageValue})`,
      originalName: fileName,
      language: languageValue,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }),
      status: 'processed',
      transcript: extractedText.trim().slice(0, 600),
      extractedText: extractedText.trim(),
      fileContent: '',
      fileType,
    });

    return NextResponse.json({
      documentId: savedDocument.id,
      fileName,
      fileType,
      extractedText: savedDocument.extractedText,
      status: savedDocument.status,
      extractionSource,
      progress: 100,
      stage: 'Completed',
    });
  } catch (error) {
    console.error('Upload document failed:', error);
    return NextResponse.json(
      {
        error: 'Document upload failed.',
        details: String(error),
        progress: 0,
        stage: 'Failed'
      },
      { status: 500 },
    );
  }
}
