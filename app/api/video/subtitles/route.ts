import { NextRequest, NextResponse } from 'next/server';
import path from 'node:path';
import {
  ACCEPTED_VIDEO_EXTENSIONS,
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
  const languageValue = formData.get('language');
  const domainValue = formData.get('domain');

  if (!file || typeof languageValue !== 'string') {
    return NextResponse.json({ error: 'Video file and target language are required.' }, { status: 400 });
  }

  const language: string = languageValue;
  const domain: string = typeof domainValue === 'string' ? domainValue : 'General';

  if (!(file instanceof Blob)) {
    return NextResponse.json({ error: 'Invalid video upload.' }, { status: 400 });
  }

  await cleanupOldMedia();

  const fileName = file instanceof File ? file.name : `video-${Date.now()}.mp4`;
  const extension = path.extname(fileName).slice(1).toLowerCase();

  if (!ACCEPTED_VIDEO_EXTENSIONS.includes(extension)) {
    return NextResponse.json({ error: 'Unsupported video format.' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (buffer.length > MAX_MEDIA_BYTES) {
    return NextResponse.json({ error: 'Video exceeds maximum size of 500MB.' }, { status: 413 });
  }

  try {
    const inputName = `${buildSafeName('video-input', fileName)}.${extension}`;
    const tempInputPath = await saveTempFile(inputName, buffer);

    const { transcript } = await transcribeAudioBuffer(buffer, fileName);
    const translation = await translateMediaText(transcript, language, domain);
    const subtitleText = buildSrt(translation || transcript, 10, 4);

    const subtitleName = `${buildSafeName('subtitle', fileName)}.srt`;
    const subtitleTempPath = await saveTempFile(subtitleName, Buffer.from(subtitleText, 'utf8'));
    const subtitleUrl = await savePublicFile(subtitleName, Buffer.from(subtitleText, 'utf8'));

    const outputVideoName = `${buildSafeName('video', fileName)}.mp4`;
    const outputVideoPath = path.join(process.cwd(), 'public', 'processed', outputVideoName);
    await burnSubtitlesToVideo(tempInputPath, subtitleTempPath, outputVideoPath);
    const videoUrl = `/processed/${outputVideoName}`;

    return NextResponse.json({
      subtitleUrl,
      videoUrl,
      confidence: 0.84,
      detectedLanguage: 'auto',
      inputFileName: fileName,
      targetLanguage: language,
      transcript,
      translation,
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('Video subtitle processing failed:', errorMessage);
    return NextResponse.json({ error: `Video localization failed: ${errorMessage}` }, { status: 500 });
  }
}
