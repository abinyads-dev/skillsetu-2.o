import { NextResponse } from 'next/server';
import { getQuizForAttempt } from '@/lib/services/quiz';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const includeAnswers = new URL(request.url).searchParams.get('includeAnswers') === 'true';
    const quiz = await getQuizForAttempt(id, includeAnswers);

    if (!quiz) {
      return NextResponse.json(
        { error: 'Quiz not found' },
        { status: 404 }
      );
    }

    const responsePayload = {
      id: quiz.id,
      title: quiz.title,
      language: quiz.language,
      difficulty: quiz.difficulty,
      questions: quiz.questions.map((question) => ({
        question: question.question,
        options: question.options,
        ...(includeAnswers ? { correctAnswer: (question as any).correctAnswer } : {}),
      })),
    };

    return NextResponse.json(responsePayload);
  } catch (error) {
    console.error('Error fetching quiz:', error);
    return NextResponse.json(
      { error: 'Failed to fetch quiz' },
      { status: 500 }
    );
  }
}
