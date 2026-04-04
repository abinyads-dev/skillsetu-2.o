'use client';

import { useEffect, useState } from 'react';
import { PageShell } from '../../components/PageShell';
import { Clock, FileText, Download, Trash2, Plus } from 'lucide-react';

interface HistoryEntry {
  id: string;
  documentId: string;
  action: 'created' | 'translated' | 'downloaded' | 'deleted';
  timestamp: string;
  details: {
    language?: string;
    format?: string;
    previousVersion?: string;
    originalName?: string;
    fileType?: string;
  };
}

export default function HistoryPage() {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadHistory() {
      try {
        const response = await fetch('/api/history');
        if (response.ok) {
          const data = await response.json();
          setHistory(data.history || []);
        }
      } catch (error) {
        console.error('Failed to load history:', error);
      } finally {
        setLoading(false);
      }
    }

    loadHistory();
  }, []);

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'created': return <Plus className="h-4 w-4 text-green-500" />;
      case 'downloaded': return <Download className="h-4 w-4 text-blue-500" />;
      case 'deleted': return <Trash2 className="h-4 w-4 text-red-500" />;
      case 'translated': return <FileText className="h-4 w-4 text-purple-500" />;
      default: return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'created': return 'border-green-200 bg-green-50';
      case 'downloaded': return 'border-blue-200 bg-blue-50';
      case 'deleted': return 'border-red-200 bg-red-50';
      case 'translated': return 'border-purple-200 bg-purple-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffHours / 24);

    if (diffHours < 1) return 'Just now';
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <PageShell title="Translation History" subtitle="Review your latest localizations and document activities">
      <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
        <div className="flex items-center justify-between gap-4 mb-6">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Activity Log</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">
              Document History
              <span className="ml-3 inline-block bg-cyan-500/20 text-cyan-300 rounded-full px-3 py-1 text-sm">
                {history.length}
              </span>
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="text-center">
              <Clock className="mx-auto h-12 w-12 text-slate-400 animate-spin mb-3" />
              <p className="text-slate-400">Loading history...</p>
            </div>
          </div>
        ) : history.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-[2rem] border-2 border-dashed border-white/10 py-16">
            <Clock className="h-12 w-12 text-slate-400 mb-3" />
            <p className="text-slate-400 text-lg font-medium">No history yet</p>
            <p className="text-slate-500 text-sm mt-2">
              Upload your first document to start tracking activities.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {history.map((entry) => (
              <div
                key={entry.id}
                className={`rounded-[1.5rem] border p-4 transition hover:shadow-md ${getActionColor(entry.action)}`}
              >
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0 mt-1">
                    {getActionIcon(entry.action)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900 capitalize">
                          Document {entry.action}
                        </p>
                        <p className="text-xs text-gray-600 mt-1">
                          {entry.details.originalName || `Document ${entry.documentId}`}
                          {entry.details.language && ` → ${entry.details.language}`}
                          {entry.details.format && ` (${entry.details.format.toUpperCase()})`}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">
                          {formatTimestamp(entry.timestamp)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PageShell>
  );
}
