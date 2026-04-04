import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

interface HistoryEntry {
  id: string;
  documentId: string;
  action: 'created' | 'translated' | 'downloaded' | 'deleted';
  timestamp: string;
  details: {
    language?: string;
    format?: string;
    previousVersion?: string;
  };
}

const HISTORY_FILE = path.join(process.cwd(), 'data', 'history.json');

async function ensureDataDir() {
  try {
    await fs.mkdir(path.dirname(HISTORY_FILE), { recursive: true });
  } catch (error) {
    console.error('Failed to create data directory:', error);
  }
}

async function loadHistory(): Promise<HistoryEntry[]> {
  try {
    await ensureDataDir();
    const data = await fs.readFile(HISTORY_FILE, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return [];
  }
}

async function saveHistory(history: HistoryEntry[]): Promise<void> {
  try {
    await ensureDataDir();
    await fs.writeFile(HISTORY_FILE, JSON.stringify(history, null, 2));
  } catch (error) {
    console.error('Failed to save history:', error);
    throw error;
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const documentId = searchParams.get('documentId');
    const limit = parseInt(searchParams.get('limit') || '50');

    const history = await loadHistory();

    let filteredHistory = history;
    if (documentId) {
      filteredHistory = history.filter(entry => entry.documentId === documentId);
    }

    // Sort by timestamp (newest first) and limit
    filteredHistory.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    filteredHistory = filteredHistory.slice(0, limit);

    return NextResponse.json({
      history: filteredHistory,
      total: filteredHistory.length,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to fetch history' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { documentId, action, details } = body;

    if (!documentId || !action) {
      return NextResponse.json(
        { error: 'Missing required fields: documentId and action' },
        { status: 400 }
      );
    }

    const history = await loadHistory();

    const historyEntry: HistoryEntry = {
      id: String(Date.now()),
      documentId,
      action,
      timestamp: new Date().toISOString(),
      details: details || {},
    };

    history.push(historyEntry);
    await saveHistory(history);

    return NextResponse.json({
      success: true,
      entry: historyEntry,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to save history entry' },
      { status: 500 }
    );
  }
}
