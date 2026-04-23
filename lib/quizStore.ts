import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';
import { QuizQuestion } from '@/lib/models/Quiz';

const QUIZZES_FILE = path.join(process.cwd(), 'data', 'quizzes.json');

export interface StoredQuiz {
  id: string;
  documentId: string;
  title: string;
  language: string;
  questions: QuizQuestion[];
  difficulty: 'easy' | 'medium' | 'hard';
  createdAt: string;
  updatedAt: string;
}

async function ensureDataDir() {
  await fs.mkdir(path.dirname(QUIZZES_FILE), { recursive: true });
}

export function normalizeQuizId(id: unknown): string {
  return String(id ?? '').trim();
}

export async function loadStoredQuizzes(): Promise<StoredQuiz[]> {
  try {
    await ensureDataDir();
    const data = await fs.readFile(QUIZZES_FILE, 'utf8');
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) {
      await saveStoredQuizzes([]);
      return [];
    }
    return parsed as StoredQuiz[];
  } catch (error: any) {
    if (error?.code === 'ENOENT') {
      await saveStoredQuizzes([]);
      return [];
    }
    console.error('Failed to load quizzes from', QUIZZES_FILE, error);
    return [];
  }
}

export async function saveStoredQuizzes(quizzes: StoredQuiz[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(QUIZZES_FILE, JSON.stringify(quizzes, null, 2), 'utf8');
}

export async function persistStoredQuiz(
  quiz: Omit<StoredQuiz, 'createdAt' | 'updatedAt'> & { id?: string }
): Promise<StoredQuiz> {
  const quizzes = await loadStoredQuizzes();
  const now = new Date().toISOString();
  const id = normalizeQuizId(quiz.id) || crypto.randomUUID();
  const existingIndex = quizzes.findIndex((item) => normalizeQuizId(item.id) === id);
  const record: StoredQuiz = {
    id,
    documentId: quiz.documentId,
    title: quiz.title,
    language: quiz.language,
    questions: quiz.questions,
    difficulty: quiz.difficulty || 'medium',
    createdAt: existingIndex >= 0 ? quizzes[existingIndex].createdAt : now,
    updatedAt: now,
  };

  if (existingIndex >= 0) {
    quizzes[existingIndex] = record;
  } else {
    quizzes.unshift(record);
  }

  await saveStoredQuizzes(quizzes);
  return record;
}
