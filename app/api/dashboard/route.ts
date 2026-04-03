import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    documentsUploaded: 82,
    languagesTranslated: 14,
    audioGenerated: 26,
    recentActivity: [
      'Uploaded Tamil hospitality course syllabus',
      'Generated audio for welding safety module',
      'Saved Hindi agriculture lesson',
      'Reviewed Bengali trade glossary',
    ],
  });
}
