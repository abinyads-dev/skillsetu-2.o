import { NextRequest, NextResponse } from 'next/server';
import { getAllQuizzes } from '@/lib/services/quiz';

export async function GET(request: NextRequest) {
  try {
    const documentId = new URL(request.url).searchParams.get('documentId') || undefined;
    const quizzes = await getAllQuizzes(documentId);

    return NextResponse.json({
      success: true,
      quizzes,
    });
  } catch (error) {
    console.error('Error fetching quizzes:', error);
    return NextResponse.json(
      { error: 'Failed to fetch quizzes' },
      { status: 500 }
    );
  }
}