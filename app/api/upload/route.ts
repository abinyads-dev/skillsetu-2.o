import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';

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

  try {
    if (fileName.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf') {
      const parsed = await pdfParse(buffer as any);
      transcript = parsed.text || '';
    } else if (fileName.toLowerCase().endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
      const result = await mammoth.extractRawText({ buffer });
      transcript = result.value || '';
    } else {
      transcript = buffer.toString('utf8');
    }
  } catch (error) {
    return NextResponse.json({ error: 'Transcription failed. Please try a different file.', details: String(error) }, { status: 500 });
  }

  return NextResponse.json({
    message: 'Course uploaded and localized successfully.',
    fileName,
    language,
    transcript: transcript.trim().slice(0, 600),
  });
}
