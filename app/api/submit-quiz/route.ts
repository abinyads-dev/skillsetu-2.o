import { NextRequest, NextResponse } from 'next/server';
import { evaluateQuizAttempt } from '@/lib/services/quiz';

export async function POST(request: NextRequest) {
  try {
    const { quizId, answers } = await request.json();

    if (!quizId || !Array.isArray(answers)) {
      return NextResponse.json(
        { error: 'quizId and answers are required' },
        { status: 400 }
      );
    }

    const result = await evaluateQuizAttempt(quizId, answers);

    return NextResponse.json({
      success: true,
      score: result.score,
      total: result.total,
      correctAnswers: result.correctAnswers,
      passed: result.passed,
      results: result.results,
    });
  } catch (error) {
    console.error('Error evaluating quiz submission:', error);
    const message = error instanceof Error ? error.message : 'Failed to submit quiz';
    return NextResponse.json(
      { error: message },
      { status: 400 }
    );
  }
}
