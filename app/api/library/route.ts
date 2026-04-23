import { NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';

export async function GET() {
  try {
    // Read documents from the JSON file
    const documentsPath = path.join(process.cwd(), 'data', 'documents.json');
    const documentsData = fs.readFileSync(documentsPath, 'utf8');
    const documents = JSON.parse(documentsData);

    // Transform the data to match the expected format
    const formattedDocuments = documents.map((doc: any) => ({
      name: doc.name,
      language: doc.language,
      date: doc.date,
      status: doc.status === 'processed' ? 'Ready' : doc.status === 'processing' ? 'Processing' : 'Draft',
      id: doc.id,
      fileType: doc.fileType
    }));

    return NextResponse.json({
      documents: formattedDocuments,
    });
  } catch (error) {
    console.error('❌ Library API error:', error);
    // Fallback to mock data if file reading fails
    return NextResponse.json({
      documents: [
        { name: 'Hospitality Basics.pdf', language: 'Tamil', date: 'Mar 18', status: 'Ready' },
        { name: 'Welding Safety.docx', language: 'Hindi', date: 'Mar 15', status: 'Processing' },
        { name: 'Agri Skills.txt', language: 'Telugu', date: 'Mar 09', status: 'Ready' },
        { name: 'Bengali Trade Guide.pdf', language: 'Bengali', date: 'Mar 02', status: 'Draft' },
      ],
    });
  }
}
