import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import {
  ACCEPTED_AUDIO_EXTENSIONS,
  MAX_MEDIA_BYTES,
  buildSafeName,
  cleanupOldMedia,
  savePublicFile,
  transcribeAudioBuffer,
  translateMediaText,
} from '../../../../lib/media'; //✅ FIXED PATH

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get('file');
  const languageValue = formData.get('language');
  const domainValue = formData.get('domain');

  if (!file || typeof languageValue !== 'string') {
    return NextResponse.json(
      { error: 'Audio file and target language are required.' },
      { status: 400 }
    );
  }

  const language: string = languageValue;
  const domain: string = typeof domainValue === 'string' ? domainValue : 'General';

  if (!(file instanceof Blob)) {
    return NextResponse.json(
      { error: 'Invalid audio upload.' },
      { status: 400 }
    );
  }

  await cleanupOldMedia();

  const fileName =
    file instanceof File ? file.name : `audio-${Date.now()}.wav`;

  const extension = path.extname(fileName).slice(1).toLowerCase();

  if (!ACCEPTED_AUDIO_EXTENSIONS.includes(extension)) {
    return NextResponse.json(
      { error: 'Unsupported audio format.' },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  if (buffer.length > MAX_MEDIA_BYTES) {
    return NextResponse.json(
      { error: 'Audio exceeds maximum size.' },
      { status: 413 }
    );
  }

  try {
    console.log("📁 File:", fileName);
    console.log("📦 Size:", buffer.length);

    // 🎧 Save original audio (optional, you can remove if not needed)
    const audioFileName = `${buildSafeName('audio', fileName)}.${extension}`;
    const audioUrl = await savePublicFile(audioFileName, buffer);

    // 📝 Step 1: Transcription (Deepgram)
    const result = await transcribeAudioBuffer(buffer, fileName);

    const transcript = result.transcript;
    const detectedLanguage = result.detectedLanguage;

    console.log("📝 Transcript:", transcript);
    console.log("🌐 Detected Language:", detectedLanguage);

    // ✅ Handle empty transcription
    if (!transcript) {
      return NextResponse.json({
        success: false,
        message: "No speech detected (audio may be music-heavy or unclear)",
      });
    }

    // 🌍 Step 2: Translation
    const translation = await translateMediaText(transcript, language as string, domain);

    return NextResponse.json({
      success: true,
      transcript,
      translation,
      detectedLanguage,
      message: 'Audio transcription + translation completed',
    });

  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : String(error);

    console.error('❌ Audio processing failed:', errorMessage);

    return NextResponse.json(
      { error: `Audio localization failed: ${errorMessage}` },
      { status: 500 }
    );
  }
}