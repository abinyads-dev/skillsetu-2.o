import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

interface DocumentMetadata {
  id: string;
  name: string;
  originalName: string;
  language: string;
  date: string;
  status: string;
  transcript: string;
  fileContent: string;
  fileType: string;
}

// File-based persistent storage
const DOCUMENTS_FILE = path.join(process.cwd(), 'data', 'documents.json');

async function ensureDataDir() {
  try {
    await fs.mkdir(path.dirname(DOCUMENTS_FILE), { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
}

async function loadDocuments(): Promise<DocumentMetadata[]> {
  try {
    await ensureDataDir();
    const data = await fs.readFile(DOCUMENTS_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    // File doesn't exist yet or is corrupted, return empty array
    return [];
  }
}

async function saveDocuments(documents: DocumentMetadata[]): Promise<void> {
  try {
    await ensureDataDir();
    await fs.writeFile(DOCUMENTS_FILE, JSON.stringify(documents, null, 2));
  } catch (error) {
    console.error('Failed to save documents:', error);
    throw error;
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, language, transcript, fileContent, fileType } = body;

    if (!id || !name || !language) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const document: DocumentMetadata = {
      id: id || String(Date.now()),
      name,
      originalName: name,
      language,
      date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: '2-digit' }),
      status: 'READY',
      transcript: transcript || '',
      fileContent: fileContent || '',
      fileType: fileType || 'txt',
    };

    // Load existing documents
    const documents = await loadDocuments();
    
    // Check for duplicate documents (same name, language, and content)
    const existingDoc = documents.find(d => 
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
      await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/backup`, {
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
