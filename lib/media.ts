import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { applyDomainVocabulary, postProcessDomainVocabulary } from './vocabularyUtility';

export const MEDIA_OUTPUT_DIR = path.join(process.cwd(), 'public', 'processed');
export const TEMP_MEDIA_DIR = path.join(os.tmpdir(), 'skillsetu-media');

export const MAX_MEDIA_BYTES = 20 * 1024 * 1024;

export const ACCEPTED_AUDIO_EXTENSIONS = ['mp3', 'wav', 'm4a', 'flac', 'aac', 'ogg'];
export const ACCEPTED_VIDEO_EXTENSIONS = ['mp4', 'avi', 'mov', 'webm'];

function getFfmpegPath() {
  return 'ffmpeg';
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
        })
      );
    } catch (error) {
      console.warn('Media cleanup failed:', error);
    }
  }
}

export async function execFfmpeg(args: string[]) {
  return new Promise<void>((resolve, reject) => {
    const process = spawn(ffmpegPath, args);

    let stderr = '';

    process.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    process.on('error', reject);

    process.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with ${code}: ${stderr}`));
    });
  });
}

export function buildSrt(transcript: string, maxWords = 10, intervalSeconds = 4) {
  const normalized = transcript.replace(/\s+/g, ' ').trim();
  if (!normalized) return '';

  const words = normalized.split(' ');
  const segments = [];

  for (let i = 0; i < words.length; i += maxWords) {
    const chunk = words.slice(i, i + maxWords);

    const start = Math.floor((i / maxWords) * intervalSeconds);
    const end = start + intervalSeconds;

    segments.push({
      id: segments.length + 1,
      start: formatSrtTimestamp(start),
      end: formatSrtTimestamp(end),
      text: chunk.join(' '),
    });
  }

  return segments
    .map((s) => `${s.id}\n${s.start} --> ${s.end}\n${s.text}`)
    .join('\n\n');
}

function formatSrtTimestamp(seconds: number) {
  const hh = Math.floor(seconds / 3600);
  const mm = Math.floor((seconds % 3600) / 60);
  const ss = Math.floor(seconds % 60);

  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(
    2,
    '0'
  )}:${String(ss).padStart(2, '0')},000`;
}

//
// 🎧 TRANSCRIPTION (FINAL FIXED - DEEPGRAM)
//
export async function transcribeAudioBuffer(
  buffer: Buffer,
  fileName: string
) {
  const apiKey = process.env.DEEPGRAM_API_KEY;

  if (!apiKey) {
    throw new Error('Missing DEEPGRAM_API_KEY');
  }

  function getMimeType(fileName: string) {
    const ext = fileName.split('.').pop()?.toLowerCase();

    switch (ext) {
      case 'mp3': return 'audio/mpeg';
      case 'wav': return 'audio/wav';
      case 'm4a': return 'audio/mp4';
      case 'aac': return 'audio/aac';
      case 'ogg': return 'audio/ogg';
      case 'flac': return 'audio/flac';
      default: return 'application/octet-stream';
    }
  }

  const mimeType = getMimeType(fileName);

  console.log("🎧 MIME type:", mimeType);
  console.log("📦 Buffer size:", buffer.length);

  const response = await fetch(
    `https://api.deepgram.com/v1/listen?model=nova-2&detect_language=true&punctuate=true&smart_format=true`,
    {
      method: 'POST',
      headers: {
        Authorization: `Token ${apiKey}`,
        'Content-Type': mimeType,
      },
      body: new Uint8Array(buffer),
    }
  );

  const data = await response.json();

  console.log("🧠 Deepgram response:", JSON.stringify(data, null, 2));

  if (!response.ok) {
    throw new Error('Deepgram transcription failed');
  }

  const transcript =
    data?.results?.channels?.[0]?.alternatives?.[0]?.transcript || '';

  const detectedLanguage =
    data?.results?.channels?.[0]?.detected_language || 'unknown';

  return {
    transcript: transcript.trim(),
    detectedLanguage,
  };
}

//
// 🌍 TRANSLATION
//
// Language code mapping for domain vocabulary
import { nameToCode } from './languages';

const languageCodeMap: Record<string, string> = {
  'Tamil': 'ta',
  'Hindi': 'hi',
  'Telugu': 'te',
  'Bengali': 'bn',
  'Kannada': 'kn',
  'Malayalam': 'ml',
  'Marathi': 'mr',
  'Gujarati': 'gu',
  'Punjabi': 'pa',
  'Odia': 'or',
  'Assamese': 'as',
  'Urdu': 'ur',
  'Sanskrit': 'sa',
  'Konkani': 'kok',
  'Manipuri': 'mni',
  'Meitei': 'mni',
  'Bodo': 'brx',
  'Santhali': 'sat',
  'Maithili': 'mai',
  'Dogri': 'doi',
  'Nepali': 'ne',
  'Kashmiri': 'ks',
  'Sindhi': 'sd',
};

export async function translateMediaText(text: string, targetLanguage: string, domain?: string) {
  if (!text.trim()) return '';

  const apiKey = process.env.OPENROUTER_API_KEY;

  if (!apiKey) {
    throw new Error("Missing OPENROUTER_API_KEY");
  }

  // PRE-PROCESSING: Apply domain vocabulary if domain is selected
  let processedText = text;
  let termMap = {};
  
  if (domain && domain !== 'General') {
    const preprocessed = applyDomainVocabulary(text, domain);
    processedText = preprocessed.processedText;
    termMap = preprocessed.termMap;
    
    if (preprocessed.markedTerms.length > 0) {
      console.log(`[Domain Vocabulary] Marked ${preprocessed.markedTerms.length} terms from ${domain} domain:`, preprocessed.markedTerms);
    }
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "openai/gpt-3.5-turbo",
      messages: [
        {
          role: "user",
          content: `Translate the following text into ${targetLanguage}. Only return translated text:\n\n${processedText}`
        }
      ],
    }),
  });

  let translated = (await response.json())?.choices?.[0]?.message?.content || '';

  // POST-PROCESSING: Apply domain-specific vocabulary to final translation
  if (domain && domain !== 'General' && Object.keys(termMap).length > 0) {
    const langCode = languageCodeMap[targetLanguage] || nameToCode(targetLanguage);
    translated = postProcessDomainVocabulary(translated, termMap, langCode);
    console.log(`[Domain Vocabulary] Applied domain-specific translations from ${domain} domain`);
  }

  return translated;
}

//
// 🔊 TEXT TO SPEECH (OPTIONAL - can ignore)
//
export async function textToSpeech(text: string) {
  const apiKey = process.env.DEEPGRAM_API_KEY;

  const response = await fetch("https://api.deepgram.com/v1/speak?model=aura-asteria-en", {
    method: "POST",
    headers: {
      "Authorization": `Token ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ text }),
  });

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

export function buildSafeName(prefix: string, originalName: string) {
  const safe = originalName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 32);
  return `${prefix}-${Date.now()}-${randomSuffix()}-${safe}`;
}

//
// 🎬 BURN SUBTITLES TO VIDEO
//
export async function burnSubtitlesToVideo(
  inputVideoPath: string,
  subtitlePath: string,
  outputVideoPath: string
) {
  await ensureDirectory(path.dirname(outputVideoPath));

  const normalizedInputPath = normalizeVideoPath(inputVideoPath);
  const normalizedSubtitlePath = normalizeVideoPath(subtitlePath);
  const normalizedOutputPath = normalizeVideoPath(outputVideoPath);

  const subtitleFilter = `subtitles='${normalizedSubtitlePath.replace(/'/g, "'\\''")}'`;

  const args = [
    '-i', normalizedInputPath,
    '-vf', subtitleFilter,
    '-c:a', 'aac',
    '-y',
    normalizedOutputPath,
  ];

  await execFfmpeg(args);
}