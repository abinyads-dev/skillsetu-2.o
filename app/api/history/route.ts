import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    timeline: [
      { file: 'Welding Safety.docx', language: 'Hindi', timestamp: '2h ago' },
      { file: 'Hospitality Basics.pdf', language: 'Tamil', timestamp: '1d ago' },
      { file: 'Agri Skills.txt', language: 'Telugu', timestamp: '3d ago' },
      { file: 'Bengali Trade Guide.pdf', language: 'Bengali', timestamp: '5d ago' },
    ],
  });
}
