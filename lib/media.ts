import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { GoogleAIFileManager } from '@google/generative-ai/server';
import { translateText } from './translation';

export const MEDIA_OUTPUT_DIR = path.join(process.cwd(), 'public', 'processed');
export const TEMP_MEDIA_DIR = path.join(os.tmpdir(), 'skillsetu-media');
export const MAX_MEDIA_BYTES = 500 * 1024 * 1024;
export const ACCEPTED_AUDIO_EXTENSIONS = ['mp3', 'wav', 'm4a', 'flac', 'aac', 'ogg'];
export const ACCEPTED_VIDEO_EXTENSIONS = ['mp4', 'avi', 'mov', 'webm'];

function getFfmpegPath() {
  const platform = os.platform();
  const arch = os.arch();
  const binary = platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg';
  const installerPath = path.join(process.cwd(), 'node_modules', '@ffmpeg-installer', `${platform}-${arch}`, binary);

  try {
    // Check if the ffmpeg installer binary exists
    fs.access(installerPath);
    return installerPath;
  } catch {
    console.warn('Unable to find @ffmpeg-installer ffmpeg binary, falling back to system ffmpeg');
    return 'ffmpeg';
  }
}

const ffmpegPath = getFfmpegPath();

function randomSuffix() {
  return Math.random().toString(36).slice(2, 8);
}

export async function ensureDirectory(directory: string) {
  await fs.mkdir(directory, { recursive: true });
}

export function normalizeVideoPath(filePath: string) {
  return filePath.split(path.win32.sep).join('/');
}

export async function savePublicFile(fileName: string, buffer: Buffer) {
  await ensureDirectory(MEDIA_OUTPUT_DIR);
  const safePath = path.join(MEDIA_OUTPUT_DIR, fileName);
  await fs.writeFile(safePath, buffer);
  return `/processed/${fileName}`;
}

export async function saveTempFile(fileName: string, buffer: Buffer) {
  await ensureDirectory(TEMP_MEDIA_DIR);
  const tempPath = path.join(TEMP_MEDIA_DIR, fileName);
  await fs.writeFile(tempPath, buffer);
  return tempPath;
}

export async function cleanupOldMedia(hours = 6) {
  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  for (const directory of [MEDIA_OUTPUT_DIR, TEMP_MEDIA_DIR]) {
    try {
      await ensureDirectory(directory);
      const entries = await fs.readdir(directory, { withFileTypes: true });
      await Promise.all(
        entries.map(async (entry) => {
          if (!entry.isFile()) return;
          const filePath = path.join(directory, entry.name);
          const stat = await fs.stat(filePath);
          if (stat.mtimeMs < cutoff) {
            await fs.unlink(filePath);
          }
        }),
      );
    } catch (error) {
      console.warn('Media cleanup failed:', error);
    }
  }
}

export async function execFfmpeg(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const process = spawn(ffmpegPath, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';

    process.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    process.on('error', (error) => reject(error));
    process.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`ffmpeg exited with ${code}: ${stderr}`));
      }
    });
  });
}

export function buildSrt(transcript: string, maxWords = 10, intervalSeconds = 4) {
  const normalized = transcript.replace(/\s+/g, ' ').trim();
  if (!normalized) return '';

  const words = normalized.split(' ');
  const segments = [];

  for (let index = 0; index < words.length; index += maxWords) {
    const segmentWords = words.slice(index, index + maxWords);
    const startSeconds = Math.floor((index / maxWords) * intervalSeconds);
    const endSeconds = startSeconds + intervalSeconds;
    segments.push({
      id: segments.length + 1,
      start: formatSrtTimestamp(startSeconds),
      end: formatSrtTimestamp(endSeconds),
      text: segmentWords.join(' '),
    });
  }

  return segments
    .map((segment) => `${segment.id}\n${segment.start} --> ${segment.end}\n${segment.text}`)
    .join('\n\n');
}

function formatSrtTimestamp(seconds: number) {
  const hh = Math.floor(seconds / 3600);
  const mm = Math.floor((seconds % 3600) / 60);
  const ss = Math.floor(seconds % 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')},000`;
}

function languageDisplayName(language: string) {
  const normalized = language.trim().toLowerCase();
  const mapping: Record<string, string> = {
    en: 'English',
    english: 'English',
    hi: 'Hindi',
    hindi: 'Hindi',
    es: 'Spanish',
    spanish: 'Spanish',
    fr: 'French',
    french: 'French',
    de: 'German',
    german: 'German',
    it: 'Italian',
    italian: 'Italian',
    pt: 'Portuguese',
    portuguese: 'Portuguese',
    ja: 'Japanese',
    japanese: 'Japanese',
    ko: 'Korean',
    korean: 'Korean',
    zh: 'Chinese',
    chinese: 'Chinese',
  };
  return mapping[normalized] || language;
}

function getAudioMimeType(fileName: string) {
  const extension = path.extname(fileName).toLowerCase();
  switch (extension) {
    case '.wav':
      return 'audio/wav';
    case '.mp3':
      return 'audio/mpeg';
    case '.flac':
      return 'audio/flac';
    case '.aac':
      return 'audio/aac';
    case '.m4a':
      return 'audio/mp4';
    case '.ogg':
      return 'audio/ogg';
    default:
      return 'application/octet-stream';
  }
}

function getTextFromCandidate(candidate: any) {
  if (!candidate?.content?.parts) return '';
  return candidate.content.parts
    .filter((part: any) => typeof part.text === 'string')
    .map((part: any) => part.text)
    .join('')
    .trim();
}

export async function transcribeAudioBuffer(buffer: Buffer, fileName: string, language: string = 'en') {
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!geminiKey) {
    return `[Simulated transcription for ${fileName}. Set GEMINI_API_KEY to enable Gemini transcription.]`;
  }

  const mimeType = getAudioMimeType(fileName);
  const ai = new GoogleGenerativeAI(geminiKey);
  const fileManager = new GoogleAIFileManager(geminiKey);
  const uploadResponse = await fileManager.uploadFile(buffer, {
    mimeType,
    displayName: fileName,
  });

  const uploadedFile = uploadResponse.file;
  if (!uploadedFile?.uri) {
    throw new Error('Gemini file upload failed: missing file URI');
  }

  const maxPoll = 10;
  let fileState = uploadedFile.state;
  let fileMetadata = uploadedFile;

  for (let i = 0; i < maxPoll && fileState !== 'ACTIVE'; i += 1) {
    if (fileState === 'FAILED') {
      throw new Error('Gemini file upload processing failed.');
    }
    await new Promise((resolve) => setTimeout(resolve, 1000));
    fileMetadata = await fileManager.getFile(uploadedFile.name);
    fileState = fileMetadata.state;
  }

  if (fileState !== 'ACTIVE') {
    throw new Error('Gemini file upload did not become active in time.');
  }

  const model = ai.getGenerativeModel({ model: 'gemini-1.5-flash' });
  const targetLanguageName = languageDisplayName(language);
  const prompt = `Transcribe the attached audio file into ${targetLanguageName}. Return only the transcription text and do not add any commentary.`;

  try {
    const result = await model.generateContent([
      { text: prompt },
      { fileData: { fileUri: fileMetadata.uri, mimeType } },
    ]);

    const transcript = getTextFromCandidate(result.response.candidates?.[0]) || '';
    return transcript;
  } catch (error) {
    console.error('Gemini transcription failed:', error);
    throw new Error(`Gemini transcription failed: ${error instanceof Error ? error.message : String(error)}`);
  }
}

export async function translateMediaText(text: string, targetLanguage: string) {
  if (!text.trim()) return '';
  return translateText(text, targetLanguage);
}

export async function burnSubtitlesToVideo(inputPath: string, subtitlePath: string, outputPath: string) {
  const subtitleFilter = `subtitles=${normalizeVideoPath(subtitlePath)}:force_style='FontName=Arial,FontSize=24,PrimaryColour=&HFFFFFF&,OutlineColour=&H000000&,BorderStyle=1,Shadow=2'`;
  await execFfmpeg([
    '-y',
    '-i',
    inputPath,
    '-vf',
    subtitleFilter,
    '-c:v',
    'libx264',
    '-preset',
    'fast',
    '-crf',
    '23',
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    outputPath,
  ]);
}

export function buildSafeName(prefix: string, originalName: string) {
  const safeOriginal = originalName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  return `${prefix}-${Date.now()}-${randomSuffix()}-${safeOriginal}`;
}
