import dbConnect from '@/lib/mongodb';
import Quiz from '@/lib/models/Quiz';
import {
  loadStoredQuizzes,
  persistStoredQuiz,
  StoredQuiz,
} from '@/lib/quizStore';

export interface QuizAttemptQuestion {
  question: string;
  options: string[];
}

export interface QuizAttempt {
  id: string;
  title: string;
  language: string;
  difficulty: 'easy' | 'medium' | 'hard';
  questions: QuizAttemptQuestion[];
}

export interface SubmittedAnswer {
  questionIndex: number;
  selectedAnswer: string;
}

export interface QuizResultItem {
  question: string;
  selectedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  options: string[];
}

export interface QuizSummary {
  id: string;
  documentId: string;
  title: string;
  language: string;
  questionsCount: number;
  difficulty: string;
  createdAt: string;
  updatedAt: string;
  source: 'mongodb' | 'fallback';
}

export async function getAllQuizzes(documentId?: string): Promise<QuizSummary[]> {
  try {
    await dbConnect();
    const query = documentId ? { documentId } : {};
    const quizzes = await Quiz.find(query).sort({ createdAt: -1 }).lean();

    return quizzes.map((quiz: any) => ({
      id: quiz._id.toString(),
      documentId: quiz.documentId,
      title: quiz.title,
      language: quiz.language,
      questionsCount: quiz.questions.length,
      difficulty: quiz.difficulty,
      createdAt: quiz.createdAt?.toISOString?.() || new Date().toISOString(),
      updatedAt: quiz.updatedAt?.toISOString?.() || new Date().toISOString(),
      source: 'mongodb',
    }));
  } catch (error) {
    console.error('MongoDB unavailable; falling back to local quiz store:', error);
    const storedQuizzes = await loadStoredQuizzes();
    const filtered = documentId
      ? storedQuizzes.filter((quiz) => quiz.documentId === documentId)
      : storedQuizzes;

    return filtered
      .sort((a, b) => new Date(b.updatedAt).valueOf() - new Date(a.updatedAt).valueOf())
      .map((quiz) => ({
        id: quiz.id,
        documentId: quiz.documentId,
        title: quiz.title,
        language: quiz.language,
        questionsCount: quiz.questions.length,
        difficulty: quiz.difficulty,
        createdAt: quiz.createdAt,
        updatedAt: quiz.updatedAt,
        source: 'fallback',
      }));
  }
}

export async function getQuizForAttempt(
  quizId: string,
  includeAnswers = false
): Promise<QuizAttempt | null> {
  try {
    await dbConnect();
    const quiz = await Quiz.findById(quizId).lean();
    if (!quiz) {
      return null;
    }

    return {
      id: quiz._id.toString(),
      title: quiz.title,
      language: quiz.language,
      difficulty: quiz.difficulty,
      questions: quiz.questions.map((question: any) => ({
        question: question.question,
        options: question.options,
        ...(includeAnswers ? { correctAnswer: question.correctAnswer } : {}),
      })),
    };
  } catch (error) {
    console.error('MongoDB unavailable; falling back to local quiz store:', error);
    const storedQuizzes = await loadStoredQuizzes();
    const quiz = storedQuizzes.find((item) => item.id === quizId);
    if (!quiz) {
      return null;
    }
    return {
      id: quiz.id,
      title: quiz.title,
      language: quiz.language,
      difficulty: quiz.difficulty,
      questions: quiz.questions.map((question) => ({
        question: question.question,
        options: question.options,
        ...(includeAnswers ? { correctAnswer: question.correctAnswer } : {}),
      })),
    };
  }
}

export async function saveQuiz(
  documentId: string,
  quizData: {
    title: string;
    questions: Array<{ question: string; options: string[]; correctAnswer: string }>;
    difficulty?: string;
  },
  language: string
): Promise<QuizSummary> {
  try {
    await dbConnect();

    const quiz = await Quiz.findOneAndUpdate(
      { documentId },
      {
        documentId,
        title: quizData.title,
        language,
        questions: quizData.questions,
        difficulty: quizData.difficulty || 'medium',
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
      }
    ).lean();

    return {
      id: quiz._id.toString(),
      documentId: quiz.documentId,
      title: quiz.title,
      language: quiz.language,
      questionsCount: quiz.questions.length,
      difficulty: quiz.difficulty,
      createdAt: quiz.createdAt?.toISOString?.() || new Date().toISOString(),
      updatedAt: quiz.updatedAt?.toISOString?.() || new Date().toISOString(),
      source: 'mongodb',
    };
  } catch (error) {
    console.error('MongoDB unavailable; saving quiz to fallback store:', error);
    const persisted = await persistStoredQuiz({
      documentId,
      title: quizData.title,
      language,
      questions: quizData.questions,
      difficulty: (quizData.difficulty as 'easy' | 'medium' | 'hard') || 'medium',
    });

    return {
      id: persisted.id,
      documentId: persisted.documentId,
      title: persisted.title,
      language: persisted.language,
      questionsCount: persisted.questions.length,
      difficulty: persisted.difficulty,
      createdAt: persisted.createdAt,
      updatedAt: persisted.updatedAt,
      source: 'fallback',
    };
  }
}

export async function evaluateQuizAttempt(
  quizId: string,
  answers: SubmittedAnswer[]
): Promise<{
  score: number;
  total: number;
  correctAnswers: number;
  passed: boolean;
  results: QuizResultItem[];
}> {
  try {
    await dbConnect();
    const quiz: any = await Quiz.findById(quizId).lean();
    if (!quiz) {
      throw new Error('Quiz not found');
    }
    return evaluateQuizFromData(quiz, answers);
  } catch (error) {
    console.error('MongoDB unavailable; evaluating from local quiz store:', error);
    const storedQuizzes = await loadStoredQuizzes();
    const quiz = storedQuizzes.find((item) => item.id === quizId);
    if (!quiz) {
      throw new Error('Quiz not found');
    }
    return evaluateQuizFromData(quiz as any, answers);
  }
}

function evaluateQuizFromData(
  quiz: any,
  answers: SubmittedAnswer[]
): {
  score: number;
  total: number;
  correctAnswers: number;
  passed: boolean;
  results: QuizResultItem[];
} {
  if (!Array.isArray(answers)) {
    throw new Error('Answers must be sent as an array');
  }

  if (answers.length !== quiz.questions.length) {
    throw new Error('All questions must be answered before submission');
  }

  const answerMap = new Map<number, string>();
  for (const answer of answers) {
    if (
      typeof answer.questionIndex !== 'number' ||
      typeof answer.selectedAnswer !== 'string'
    ) {
      throw new Error('Invalid answer format');
    }
    answerMap.set(answer.questionIndex, answer.selectedAnswer);
  }

  if (answerMap.size !== quiz.questions.length) {
    throw new Error('Duplicate or missing answers detected');
  }

  const results: QuizResultItem[] = quiz.questions.map((question: any, index: number) => {
    const selectedAnswer = answerMap.get(index) ?? '';
    const isCorrect = selectedAnswer === question.correctAnswer;
    return {
      question: question.question,
      options: question.options,
      selectedAnswer,
      correctAnswer: question.correctAnswer,
      isCorrect,
    };
  });

  const correctAnswers = results.filter((item) => item.isCorrect).length;
  const total = results.length;
  const score = Math.round((correctAnswers / total) * 100);

  return {
    score,
    total,
    correctAnswers,
    passed: score >= 70,
    results,
  };
}
