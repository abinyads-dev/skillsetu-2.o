import { NextRequest, NextResponse } from 'next/server';
import mammoth from 'mammoth';
import pdfParse from 'pdf-parse';

async function extractTextFromFile(file: Blob): Promise<string> {
  const buffer = Buffer.from(await file.arrayBuffer());

  if (file instanceof File && file.name.toLowerCase().endsWith('.docx')) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value || '';
  }

  if (file instanceof File && file.name.toLowerCase().endsWith('.pdf')) {
    const data = await pdfParse(buffer as any);
    return data.text || '';
  }

  // fallback to plaintext
  return buffer.toString('utf8');
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: 'No file provided or invalid file.' }, { status: 400 });
    }

    const text = (await extractTextFromFile(file)).trim();
    return NextResponse.json({ text });
  } catch (error) {
    return NextResponse.json({ error: 'File conversion failed.', details: String(error) }, { status: 500 });
  }
}
