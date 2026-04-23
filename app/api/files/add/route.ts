import { NextRequest, NextResponse } from 'next/server';
import { addFileToFirestore } from '@/lib/files';

/**
 * POST /api/files/add
 * Example: Save file upload information to Firestore
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { filename, fileSize, fileType, userId } = body;

    // Validate input
    if (!filename || !fileSize || !fileType || !userId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Add file to Firestore
    const fileId = await addFileToFirestore(
      filename,
      fileSize,
      fileType,
      userId
    );

    return NextResponse.json(
      {
        success: true,
        message: 'File recorded in Firestore',
        fileId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Failed to save file' },
      { status: 500 }
    );
  }
}
