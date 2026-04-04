import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

const BACKUP_DIR = path.join(process.cwd(), 'data', 'backups');

async function ensureBackupDir() {
  try {
    await fs.mkdir(BACKUP_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create backup directory:', error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { action } = await request.json();

    if (action === 'create') {
      // Create a backup of current documents
      const docsResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/documents`);
      const { documents } = await docsResponse.json();

      const historyResponse = await fetch(`${process.env.NEXTAUTH_URL || 'http://localhost:3000'}/api/history`);
      const { history } = await historyResponse.json();

      const backupData = {
        timestamp: new Date().toISOString(),
        documents,
        history,
      };

      await ensureBackupDir();
      const backupFile = path.join(BACKUP_DIR, `backup_${Date.now()}.json`);
      await fs.writeFile(backupFile, JSON.stringify(backupData, null, 2));

      return NextResponse.json({
        success: true,
        message: 'Backup created successfully',
        backupFile,
      });
    }

    if (action === 'restore') {
      // Get latest backup
      const files = await fs.readdir(BACKUP_DIR);
      const backupFiles = files.filter(f => f.startsWith('backup_')).sort().reverse();

      if (backupFiles.length === 0) {
        return NextResponse.json({ error: 'No backups found' }, { status: 404 });
      }

      const latestBackup = path.join(BACKUP_DIR, backupFiles[0]);
      const backupData = JSON.parse(await fs.readFile(latestBackup, 'utf-8'));

      // Restore documents
      const DOCUMENTS_FILE = path.join(process.cwd(), 'data', 'documents.json');
      await fs.writeFile(DOCUMENTS_FILE, JSON.stringify(backupData.documents, null, 2));

      // Restore history
      const HISTORY_FILE = path.join(process.cwd(), 'data', 'history.json');
      await fs.writeFile(HISTORY_FILE, JSON.stringify(backupData.history, null, 2));

      return NextResponse.json({
        success: true,
        message: 'Backup restored successfully',
        restoredFrom: backupData.timestamp,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: 'Backup operation failed', details: String(error) },
      { status: 500 }
    );
  }
}

export async function GET() {
  try {
    await ensureBackupDir();
    const files = await fs.readdir(BACKUP_DIR);
    const backupFiles = files.filter(f => f.startsWith('backup_'));

    const backups = await Promise.all(
      backupFiles.map(async (file) => {
        const filePath = path.join(BACKUP_DIR, file);
        const stats = await fs.stat(filePath);
        const data = JSON.parse(await fs.readFile(filePath, 'utf-8'));

        return {
          filename: file,
          timestamp: data.timestamp,
          documentCount: data.documents?.length || 0,
          historyCount: data.history?.length || 0,
          size: stats.size,
        };
      })
    );

    backups.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return NextResponse.json({
      backups,
      total: backups.length,
    });
  } catch (error) {
    return NextResponse.json(
      { error: 'Failed to list backups' },
      { status: 500 }
    );
  }
}