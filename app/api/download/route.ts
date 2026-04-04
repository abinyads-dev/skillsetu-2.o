import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const format = (searchParams.get('format') || 'txt').toLowerCase();

    if (!id) {
      return NextResponse.json({ error: 'Document ID is required' }, { status: 400 });
    }

    // Fetch document from documents storage
    const docResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/documents`);
    const { documents } = await docResponse.json();
    const document = documents.find((d: any) => d.id === id);

    if (!document) {
      return NextResponse.json({ error: 'Document not found' }, { status: 404 });
    }

    const filename = `${document.name.replace(/\s+/g, '_')}.${format}`;
    const content = document.fileContent || document.transcript;

    // Generate file based on format
    if (format === 'pdf') {
      return await generatePDF(content, filename, document);
    } else if (format === 'docx') {
      return await generateDOCX(content, filename, document);
    } else {
      // Default to TXT
      const blob = new Blob([content], { type: getContentType(format) });
      return new NextResponse(blob, {
        headers: {
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Content-Type': getContentType(format),
        },
      });
    }
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to download document', details: String(error) },
      { status: 500 }
    );
  }
}

async function generatePDF(content: string, filename: string, document: any) {
  // Create a simple HTML template for PDF generation
  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>${document.name}</title>
        <style>
            body { font-family: Arial, sans-serif; margin: 40px; line-height: 1.6; }
            h1 { color: #2563eb; border-bottom: 2px solid #e5e7eb; padding-bottom: 10px; }
            .metadata { background: #f8fafc; padding: 15px; border-radius: 8px; margin: 20px 0; }
            .metadata p { margin: 5px 0; }
            .content { white-space: pre-wrap; margin-top: 20px; }
        </style>
    </head>
    <body>
        <h1>${document.name}</h1>
        <div class="metadata">
            <p><strong>Language:</strong> ${document.language}</p>
            <p><strong>Created:</strong> ${document.date}</p>
            <p><strong>Status:</strong> ${document.status}</p>
        </div>
        <div class="content">${content}</div>
    </body>
    </html>
  `;

  // For now, return HTML as PDF (in production, use proper PDF library)
  // This is a placeholder - in production you'd use puppeteer or similar
  const blob = new Blob([htmlContent], { type: 'text/html' });
  return new NextResponse(blob, {
    headers: {
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Type': 'text/html',
    },
  });
}

async function generateDOCX(content: string, filename: string, document: any) {
  // Create a simple DOCX-compatible HTML
  const docxContent = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office"
          xmlns:w="urn:schemas-microsoft-com:office:word"
          xmlns="http://www.w3.org/TR/REC-html40">
    <head>
        <meta charset="utf-8">
        <title>${document.name}</title>
        <style>
            body { font-family: 'Times New Roman', serif; margin: 1in; }
            h1 { font-size: 24pt; color: #2563eb; }
            .metadata { background: #f0f0f0; padding: 10pt; margin: 20pt 0; }
            .content { font-size: 12pt; line-height: 1.5; }
        </style>
    </head>
    <body>
        <h1>${document.name}</h1>
        <div class="metadata">
            <p>Language: ${document.language}</p>
            <p>Created: ${document.date}</p>
            <p>Status: ${document.status}</p>
        </div>
        <div class="content">${content.replace(/\n/g, '<br>')}</div>
    </body>
    </html>
  `;

  const blob = new Blob([docxContent], { type: 'application/msword' });
  return new NextResponse(blob, {
    headers: {
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Content-Type': 'application/msword',
    },
  });
}

function getContentType(format: string): string {
  const types: { [key: string]: string } = {
    txt: 'text/plain',
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  };
  return types[format] || 'text/plain';
}
