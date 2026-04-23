import { NextRequest, NextResponse } from 'next/server';
import {
  getAllFiles,
  getFilesByUserId,
  searchFilesByName,
  deleteFile,
  updateFile,
} from '@/lib/files';

/**
 * GET /api/files/list?userId=...
 * Get all files or filter by userId
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const search = searchParams.get('search');

    let files;

    if (search) {
      files = await searchFilesByName(search);
    } else if (userId) {
      files = await getFilesByUserId(userId);
    } else {
      files = await getAllFiles();
    }

    return NextResponse.json({
      success: true,
      count: files.length,
      files,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to fetch files';
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}
