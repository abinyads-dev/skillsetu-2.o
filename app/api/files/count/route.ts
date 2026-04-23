import { NextRequest, NextResponse } from 'next/server';
import { getTotalFilesCount } from '@/lib/files';

/**
 * GET /api/files/count
 * Returns total number of uploaded files
 */
export async function GET(request: NextRequest) {
  try {
    const count = await getTotalFilesCount();

    return NextResponse.json(
      {
        success: true,
        count,
        message: `Total uploads: ${count}`,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch count' },
      { status: 500 }
    );
  }
}
