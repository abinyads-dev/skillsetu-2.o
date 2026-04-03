import { NextResponse } from 'next/server';

export async function GET() {
  return NextResponse.json({
    documents: [
      { name: 'Hospitality Basics.pdf', language: 'Tamil', date: 'Mar 18', status: 'Ready' },
      { name: 'Welding Safety.docx', language: 'Hindi', date: 'Mar 15', status: 'Processing' },
      { name: 'Agri Skills.txt', language: 'Telugu', date: 'Mar 09', status: 'Ready' },
      { name: 'Bengali Trade Guide.pdf', language: 'Bengali', date: 'Mar 02', status: 'Draft' },
    ],
  });
}
