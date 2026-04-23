import { NextRequest, NextResponse } from 'next/server';
import { uploadFile } from '@/lib/upload';

/**
 * POST /api/file-upload
 * Upload file to Firebase Storage and save metadata to Firestore
 */
export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const userId = formData.get('userId') as string;

    if (!file || !userId) {
      return NextResponse.json(
        { error: 'File and userId are required' },
        { status: 400 }
      );
    }

    const response = await uploadFile(file, userId);

    return NextResponse.json(
      {
        success: true,
        message: 'File uploaded successfully',
        data: response,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Upload failed';
    console.error('Upload API Error:', errorMessage);
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
