import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import {
  ACCEPTED_AUDIO_EXTENSIONS,
  MAX_MEDIA_BYTES,
  buildSafeName,
  buildSrt,
  burnSubtitlesToVideo,
  cleanupOldMedia,
  savePublicFile,
  saveTempFile,
  transcribeAudioBuffer,
  translateMediaText,
} from '../../../../lib/media';

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get('file');
  const language = formData.get('language');

  if (!file || typeof language !== 'string') {
    return NextResponse.json({ error: 'Audio file and target language are required.' }, { status: 400 });
  }

  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: 'Invalid audio upload.' }, { status: 400 });
  }

  await cleanupOldMedia();

  const fileName = file instanceof File ? file.name : `audio-${Date.now()}.wav`;
  const extension = path.extname(fileName).slice(1).toLowerCase();

  if (!ACCEPTED_AUDIO_EXTENSIONS.includes(extension)) {
    return NextResponse.json({ error: 'Unsupported audio format.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > MAX_MEDIA_BYTES) {
    return NextResponse.json({ error: 'Audio exceeds maximum size of 500MB.' }, { status: 413 });
  }

  try {
    const audioFileName = `${buildSafeName('audio', fileName)}.${extension}`;
    const audioUrl = await savePublicFile(audioFileName, buffer);

    const transcript = await transcribeAudioBuffer(buffer, fileName, language);
    const translation = transcript; // Gemini already transcribes in target language

    return NextResponse.json({
      transcript,
      translation,
      audioUrl,
      fileName,
      message: 'Audio localized successfully.',
      targetLanguage: language,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Audio processing failed:', errorMessage);
    return NextResponse.json({ error: `Audio localization failed: ${errorMessage}` }, { status: 500 });
  }
}
