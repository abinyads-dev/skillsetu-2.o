import { NextRequest, NextResponse } from 'next/server';
import { saveQuiz } from '@/lib/services/quiz';

export async function POST(request: NextRequest) {
  try {
    const { documentId, quizData } = await request.json();

    if (!documentId || !quizData) {
      return NextResponse.json(
        { error: 'Document ID and quiz data are required' },
        { status: 400 }
      );
    }

    // Validate quiz data structure
    if (!quizData.title || !quizData.questions || !Array.isArray(quizData.questions)) {
      return NextResponse.json(
        { error: 'Invalid quiz data format' },
        { status: 400 }
      );
    }

    // Validate each question
    for (const question of quizData.questions) {
      if (!question.question || !question.options || !question.correctAnswer) {
        return NextResponse.json(
          { error: 'Invalid question format: missing required fields' },
          { status: 400 }
        );
      }
      if (!Array.isArray(question.options) || (question.options.length !== 4 && question.options.length !== 2)) {
        return NextResponse.json(
          { error: 'Each question must have either 2 or 4 answer options' },
          { status: 400 }
        );
      }
      if (!question.options.includes(question.correctAnswer)) {
        return NextResponse.json(
          { error: 'Correct answer must be one of the options' },
          { status: 400 }
        );
      }
    }

    // Fetch document list from API and find matching document by ID
    // Use the current request origin so this works in development and deployed environments.
    const documentResponse = await fetch(new URL('/api/documents', request.url).toString());
    if (!documentResponse.ok) {
      return NextResponse.json(
        { error: 'Failed to load documents' },
        { status: 500 }
      );
    }

    const documentData = await documentResponse.json();
    const document = Array.isArray(documentData.documents)
      ? documentData.documents.find((doc: any) => doc.id === documentId)
      : null;

    if (!document) {
      console.error(`Document ${documentId} not found in /api/documents response`, documentData);
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      );
    }

    const savedQuiz = await saveQuiz(documentId, quizData, document.language);

    return NextResponse.json({
      success: true,
      quiz: {
        id: savedQuiz.id,
        documentId: savedQuiz.documentId,
        title: savedQuiz.title,
        language: savedQuiz.language,
        questionsCount: savedQuiz.questionsCount,
        difficulty: savedQuiz.difficulty,
        createdAt: savedQuiz.createdAt,
        updatedAt: savedQuiz.updatedAt,
      },
    });

  } catch (error) {
    console.error('Error saving quiz:', error);
    return NextResponse.json(
      { error: 'Failed to save quiz. Please try again.' },
      { status: 500 }
    );
  }
}