import { NextRequest, NextResponse } from 'next/server';
import { generateQuizWithClaude } from '@/lib/services/claude';
import fs from 'fs';
import path from 'path';
import pdfParse from 'pdf-parse';
import { findDocumentById, loadDocuments } from '@/lib/documents';

export async function POST(request: NextRequest) {
  console.log('Starting generate more questions request');
  try {
    const { documentId, existingQuestions, numQuestions = 3 } = await request.json();
    console.log('Request body:', { documentId, existingQuestions: existingQuestions?.length, numQuestions });

    if (!documentId) {
      return NextResponse.json(
        { error: 'Document ID is required' },
        { status: 400 }
      );
    }

    if (!existingQuestions || !Array.isArray(existingQuestions)) {
      return NextResponse.json(
        { error: 'existingQuestions must be an array of question strings' },
        { status: 400 }
      );
    }

    if (numQuestions < 1 || numQuestions > 5) {
      return NextResponse.json(
        { error: 'Number of questions must be between 1 and 5' },
        { status: 400 }
      );
    }

    // Load document metadata directly from the local storage
    console.log('Loading documents from local storage...');
    let documents = await loadDocuments();
    console.log('Local documents loaded, total documents:', documents.length);
    let document = findDocumentById(documents, documentId) || null;

    if (!document) {
      console.warn(`Document ${documentId} not found in local storage, trying API fallback...`);
      try {
        const response = await fetch(new URL('/api/documents', request.url).toString());
        if (response.ok) {
          const apiData = await response.json();
          documents = Array.isArray(apiData.documents) ? apiData.documents : [];
          document = findDocumentById(documents, documentId) || null;
          console.log('Fallback document lookup returned', documents.length, 'documents');
        }
      } catch (fallbackError) {
        console.error('Fallback document API fetch failed:', fallbackError);
      }
    }

    if (!document) {
      const availableIds = documents.slice(0, 10).map((doc) => doc.id);
      console.error(`Document ${documentId} not found. Available document IDs:`, availableIds);
      return NextResponse.json(
        { error: 'Document not found' },
        { status: 404 }
      );
    }
    console.log('Found document:', { id: document.id, name: document.name, language: document.language });

    let extractedText = '';

    // Extract text based on file type
    if (document.fileType === 'pdf') {
      // For PDF files, we need to read from the stored file
      const pdfPath = path.join(process.cwd(), 'data', 'documents', `${documentId}.pdf`);

      if (!fs.existsSync(pdfPath)) {
        // Fallback to using fileContent if PDF file doesn't exist
        extractedText = document.fileContent || document.transcript || '';
      } else {
        const pdfBuffer = fs.readFileSync(pdfPath);
        const pdfData = await pdfParse(pdfBuffer);
        extractedText = pdfData.text;
      }
    } else {
      // For other file types, use the stored content
      extractedText = document.fileContent || document.transcript || '';
    }

    console.log('📄 Extracted text length:', extractedText.length);
    
    if (!extractedText || extractedText.trim().length < 100) {
      console.warn('❌ Text too short for quiz generation');
      return NextResponse.json(
        { error: 'No content available for quiz generation. Please ensure the document has sufficient text.' },
        { status: 400 }
      );
    }

    // Generate additional questions using Claude, avoiding duplicates
    console.log('🚀 Starting additional quiz generation with Claude...');
    console.log('Avoiding questions:', existingQuestions.length);
    let questions;
    try {
      questions = await generateQuizWithClaude({
        content: extractedText,
        language: document.language,
        numQuestions,
        existingQuestions,
      });
    } catch (quizError) {
      const quizErrorMessage = quizError instanceof Error ? quizError.message : 'Unknown error';
      console.error('❌ Quiz generation failed:', quizErrorMessage);
      return NextResponse.json(
        { error: quizErrorMessage || 'Failed to generate more questions. Please try again.' },
        { status: 500 }
      );
    }
    
    if (!questions || questions.length === 0) {
      console.error('❌ No additional questions generated');
      return NextResponse.json(
        { error: 'Failed to generate more questions. Please try again.' },
        { status: 500 }
      );
    }
    
    console.log('✅ Additional quiz generation completed, questions count:', questions.length);

    return NextResponse.json({
      success: true,
      questions,
      documentTitle: document.name,
      language: document.language,
    });

  } catch (error) {
    console.error('Error generating more questions:', error);
    const message = error instanceof Error ? error.message : String(error);
    const payload: any = { error: 'Failed to generate more questions. Please try again.' };
    if (process.env.NODE_ENV !== 'production') {
      payload.details = message;
    }
    return NextResponse.json(payload, { status: 500 });
  }
}