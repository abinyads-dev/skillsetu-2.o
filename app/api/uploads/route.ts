import { NextRequest, NextResponse } from 'next/server';
import { addDocument, updateDocument } from '../../../lib/firestore';

interface FileUploadData {
  fileName: string;
  fileSize: number;
  fileType: string;
  userId: string;
  uploadPath: string;
  status: 'processing' | 'completed' | 'failed';
  metadata?: Record<string, unknown>;
}

/**
 * POST /api/uploads
 * Save file upload information to Firestore
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      fileName,
      fileSize,
      fileType,
      userId,
      uploadPath,
      metadata,
    }: FileUploadData = body;

    // Validate required fields
    if (!fileName || !fileSize || !fileType || !userId || !uploadPath) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Save to Firestore "uploads" collection
    const docId = await addDocument('uploads', {
      fileName,
      fileSize,
      fileType,
      userId,
      uploadPath,
      status: 'processing',
      metadata,
    });

    return NextResponse.json(
      {
        success: true,
        message: 'File upload recorded',
        docId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error recording upload:', error);
    return NextResponse.json(
      { error: 'Failed to record upload' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/uploads?id=docId
 * Update file upload status
 */
export async function PUT(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const docId = searchParams.get('id');

    if (!docId) {
      return NextResponse.json(
        { error: 'Missing document ID' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { status, metadata } = body;

    await updateDocument('uploads', docId, {
      status,
      ...(metadata && { metadata }),
    });

    return NextResponse.json(
      { success: true, message: 'Upload status updated' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error updating upload:', error);
    return NextResponse.json(
      { error: 'Failed to update upload' },
      { status: 500 }
    );
  }
}
