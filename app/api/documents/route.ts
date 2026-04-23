import { NextRequest, NextResponse } from 'next/server';
import { DocumentMetadata, loadDocuments, saveDocuments } from '../../../lib/documents';

// File-based persistent storage is handled in lib/documents.ts

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, originalName, language, transcript, extractedText, fileContent, fileType, status } = body;

    if (!id || !name || !language) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const document: DocumentMetadata = {
      id: id || String(Date.now()),
      name,
      originalName: originalName || name,
      language,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }),
      status: status || 'READY',
      transcript: transcript || '',
      extractedText: extractedText || transcript || '',
      fileContent: fileContent || '',
      fileType: fileType || 'txt',
    };

    // Load existing documents
    const documents = await loadDocuments();
    
    // Check for duplicate documents (same name, language, and content)
    const existingDoc = documents.find((d) => 
      d.name === document.name && 
      d.language === document.language && 
      d.fileContent === document.fileContent
    );
    
    if (existingDoc) {
      return NextResponse.json({
        success: false,
        message: 'Document already exists with the same content',
        existingDocument: existingDoc,
      }, { status: 409 }); // 409 Conflict
    }
    
    // Remove if exists (update)
    const filtered = documents.filter(d => d.id !== document.id);
    
    // Add new document at the beginning
    filtered.unshift(document);
    
    // Save to file
    await saveDocuments(filtered);

    // Create automatic backup
    try {
      await fetch(new URL('/api/backup', request.url).toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create' }),
      });
    } catch (backupError) {
      console.error('Auto-backup failed:', backupError);
      // Don't fail the main operation if backup fails
    }

    return NextResponse.json({
      success: true,
      document,
      message: 'Document saved to library',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to save document', details: String(error) },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    const documents = await loadDocuments();
    return NextResponse.json({
      documents,
      total: documents.length,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch documents' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { error: 'Document ID is required' },
        { status: 400 }
      );
    }

    // Load documents and filter
    const documents = await loadDocuments();
    const filtered = documents.filter(d => d.id !== id);
    
    // Save updated list
    await saveDocuments(filtered);

    return NextResponse.json({
      success: true,
      message: 'Document deleted',
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to delete document' },
      { status: 500 }
    );
  }
}
