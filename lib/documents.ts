import { promises as fs } from 'fs';
import path from 'path';

export interface DocumentMetadata {
  id: string;
  name: string;
  originalName: string;
  language: string;
  date: string;
  status: string;
  transcript: string;
  extractedText: string;
  fileContent: string;
  fileType: string;
}

const DOCUMENTS_FILE = path.join(process.cwd(), 'data', 'documents.json');

async function ensureDataDir() {
  try {
    await fs.mkdir(path.dirname(DOCUMENTS_FILE), { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
}

export function normalizeDocumentId(id: unknown): string {
  return String(id ?? '').trim();
}

export function findDocumentById(
  documents: DocumentMetadata[],
  documentId: unknown
): DocumentMetadata | undefined {
  const normalizedId = normalizeDocumentId(documentId);
  return documents.find(
    (doc) => normalizeDocumentId(doc.id) === normalizedId
  );
}

export async function loadDocuments(): Promise<DocumentMetadata[]> {
  try {
    await ensureDataDir();
    const data = await fs.readFile(DOCUMENTS_FILE, 'utf-8');
    const parsed = JSON.parse(data);
    if (!Array.isArray(parsed)) {
      console.error('documents.json is not an array. Resetting to an empty list.');
      await fs.writeFile(DOCUMENTS_FILE, '[]', 'utf-8');
      return [];
    }
    return parsed as DocumentMetadata[];
  } catch (error: any) {
    if (error?.code === 'ENOENT') {
      await fs.writeFile(DOCUMENTS_FILE, '[]', 'utf-8');
      return [];
    }
    console.error('Failed to load documents from', DOCUMENTS_FILE, error);
    return [];
  }
}

export async function saveDocuments(documents: DocumentMetadata[]): Promise<void> {
  try {
    await ensureDataDir();
    await fs.writeFile(DOCUMENTS_FILE, JSON.stringify(documents, null, 2));
  } catch (error) {
    console.error('Failed to save documents:', error);
    throw error;
  }
}

export async function persistDocument(document: DocumentMetadata): Promise<DocumentMetadata> {
  const documents = await loadDocuments();
  const filtered = documents.filter((doc) => doc.id !== document.id);
  filtered.unshift(document);
  await saveDocuments(filtered);
  return document;
}
