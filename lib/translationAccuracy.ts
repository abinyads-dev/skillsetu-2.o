import { HfInference } from '@huggingface/inference';

export interface AccuracyResult {
  accuracy: number;
  similarityScore: number;
  message: string;
  level: 'Excellent' | 'Good' | 'Needs improvement';
  details?: string;
}

const MAX_TEXT_CHARS = 16000;
const CHUNK_SIZE = 500;
const MIN_TEXT_LENGTH = 20;

function cleanText(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/[“”«»„”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[^\u0000-\u007F\p{L}\p{N}\s.!?\-]/gu, '')
    .trim()
    .toLowerCase();
}

function splitTextIntoChunks(text: string, chunkSize = CHUNK_SIZE): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const sentences = normalized.split(/(?<=[.!?])\s+|\n+/g).map((part) => part.trim()).filter(Boolean);
  const chunks: string[] = [];
  let buffer = '';

  for (const sentence of sentences) {
    if (!buffer) {
      buffer = sentence;
      continue;
    }

    if (buffer.length + sentence.length + 1 <= chunkSize) {
      buffer += ` ${sentence}`;
    } else {
      chunks.push(buffer.trim());
      buffer = sentence;
    }
  }

  if (buffer) {
    chunks.push(buffer.trim());
  }

  if (chunks.length === 0 && normalized.length > 0) {
    return [normalized];
  }

  return chunks;
}

function cosineSimilarity(a: number[], b: number[]): number {
  const length = Math.min(a.length, b.length);
  let dot = 0;
  let magA = 0;
  let magB = 0;

  for (let i = 0; i < length; i += 1) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }

  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

function averageBestSimilarity(source: number[][], target: number[][]): number {
  if (source.length === 0 || target.length === 0) return 0;
  let total = 0;

  for (const sourceVector of source) {
    let best = 0;
    for (const targetVector of target) {
      const score = cosineSimilarity(sourceVector, targetVector);
      if (score > best) best = score;
    }
    total += best;
  }

  return total / source.length;
}

async function getOpenAIEmbeddings(textChunks: string[]): Promise<number[][]> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error('OpenAI API key is not configured. Set OPENAI_API_KEY to use embeddings.');
  }

  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'text-embedding-3-small',
      input: textChunks,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenAI embeddings request failed ${response.status}: ${body}`);
  }

  const data = await response.json();
  return data.data.map((item: any) => item.embedding as number[]);
}

async function getHuggingFaceEmbeddings(textChunks: string[]): Promise<number[][]> {
  const apiKey = process.env.HUGGINGFACE_API_KEY;
  if (!apiKey) {
    throw new Error('Hugging Face API key is not configured. Set HUGGINGFACE_API_KEY to use embeddings.');
  }

  const hf = new HfInference(apiKey);
  const embeddings: number[][] = [];

  for (const chunk of textChunks) {
    const result = await hf.featureExtraction({
      model: 'sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2',
      inputs: chunk,
    });

    if (!Array.isArray(result) || !Array.isArray(result[0])) {
      throw new Error('Invalid Hugging Face embedding response');
    }

    embeddings.push(result[0] as number[]);
  }

  return embeddings;
}

async function getEmbeddings(textChunks: string[]): Promise<number[][]> {
  if (process.env.OPENAI_API_KEY) {
    return getOpenAIEmbeddings(textChunks);
  }

  if (process.env.HUGGINGFACE_API_KEY) {
    return getHuggingFaceEmbeddings(textChunks);
  }

  throw new Error('No embedding provider configured. Set OPENAI_API_KEY or HUGGINGFACE_API_KEY.');
}

export async function calculateTranslationAccuracy(
  originalText: string,
  translatedText: string,
): Promise<AccuracyResult> {
  if (typeof originalText !== 'string' || typeof translatedText !== 'string') {
    throw new Error('Original text and translated text must be strings.');
  }

  const cleanedOriginal = cleanText(originalText).slice(0, MAX_TEXT_CHARS);
  const cleanedTranslated = cleanText(translatedText).slice(0, MAX_TEXT_CHARS);

  if (cleanedOriginal.length < MIN_TEXT_LENGTH || cleanedTranslated.length < MIN_TEXT_LENGTH) {
    throw new Error('Both original and translated text must contain at least 20 characters for accuracy checking.');
  }

  const originalChunks = splitTextIntoChunks(cleanedOriginal);
  const translatedChunks = splitTextIntoChunks(cleanedTranslated);

  if (originalChunks.length === 0 || translatedChunks.length === 0) {
    throw new Error('Unable to split text into valid chunks for comparison.');
  }

  const allChunks = [...originalChunks, ...translatedChunks];
  const embeddings = await getEmbeddings(allChunks);

  const originalEmbeddings = embeddings.slice(0, originalChunks.length);
  const translatedEmbeddings = embeddings.slice(originalChunks.length);

  const originalToTranslated = averageBestSimilarity(originalEmbeddings, translatedEmbeddings);
  const translatedToOriginal = averageBestSimilarity(translatedEmbeddings, originalEmbeddings);
  const similarityScore = (originalToTranslated + translatedToOriginal) / 2;
  const accuracy = Math.round(similarityScore * 100);

  const level = accuracy > 90 ? 'Excellent' : accuracy >= 75 ? 'Good' : 'Needs improvement';
  const message =
    accuracy > 90
      ? 'High accuracy translation'
      : accuracy >= 75
      ? 'Good translation quality'
      : 'Needs improvement';

  return {
    accuracy,
    similarityScore: Number(similarityScore.toFixed(4)),
    level,
    message,
    details: `Compared ${originalChunks.length} original chunks and ${translatedChunks.length} translated chunks.`,
  };
}
