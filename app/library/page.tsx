'use client';

import { useEffect, useState } from 'react';
import { Download, FileText, RefreshCcw, Trash2, Plus, Cloud, ChevronDown, Brain } from 'lucide-react';
import { PageShell } from '../../components/PageShell';
import QuizPreview from '../../components/QuizPreview';

interface DocumentFile {
  id: string;
  name: string;
  originalName: string;
  language: string;
  date: string;
  status: string;
  transcript: string;
  fileContent: string;
  fileType: string;
}

export default function LibraryPage() {
  const [documents, setDocuments] = useState<DocumentFile[]>([]);
  const [translating, setTranslating] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [generatingQuiz, setGeneratingQuiz] = useState<string | null>(null);
  const [quizPreview, setQuizPreview] = useState<{
    questions: any[];
    documentTitle: string;
    language: string;
    documentId: string;
  } | null>(null);

  useEffect(() => {
    let isMounted = true;
    const controller = new AbortController();

    const fetchDocs = async () => {
      try {
        const res = await fetch('/api/documents', { signal: controller.signal });
        const data = await res.json();
        if (isMounted) {
          setDocuments(data.documents || []);
        }
      } catch (err) {
        // Don't log AbortError as it's expected when component unmounts
        if (err instanceof Error && err.name !== 'AbortError') {
          console.error('Failed to load documents:', err);
        }
        if (isMounted) {
          // Try localStorage fallback
          const backup = localStorage.getItem('skillsetu_documents_backup');
          if (backup) {
            try {
              setDocuments(JSON.parse(backup));
            } catch (e) {
              // ignore
            }
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDocs();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, []);

  const handleDelete = async (id: string) => {
    if (confirm('Are you sure you want to delete this document? This action cannot be undone.')) {
      try {
        const response = await fetch(`/api/documents?id=${id}`, { method: 'DELETE' });
        if (response.ok) {
          setDocuments((prev) => prev.filter((doc) => doc.id !== id));
          alert('Document deleted successfully!');

          // Log delete history
          await fetch('/api/history', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              documentId: id,
              action: 'deleted',
            }),
          });
        }
      } catch (error) {
        console.error('Delete failed:', error);
        alert('Failed to delete document');
      }
    }
  };

  const handleDownload = (doc: DocumentFile, format: string = 'txt') => {
    const link = document.createElement('a');
    link.href = `/api/download?id=${doc.id}&format=${format}`;
    link.download = `${doc.name.replace(/\s+/g, '_')}.${format}`;
    link.click();

    // Log download history
    fetch('/api/history', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        documentId: doc.id,
        action: 'downloaded',
        details: { format },
      }),
    }).catch(err => console.error('Failed to log download:', err));
  };

  const handleOpen = (doc: DocumentFile) => {
    const blob = new Blob([doc.fileContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const newWindow = window.open(url, '_blank');
    if (!newWindow || newWindow.closed) {
      alert('Popup blocked! Please allow popups for this site to view the file.');
    }
  };

  const handleTranslate = async (doc: DocumentFile) => {
    setTranslating(doc.id);
    try {
      // Show alert that translation feature is being processed
      alert(`Translating "${doc.name}" to additional language. This document is now ready in ${doc.language}.`);
      setTranslating(null);
    } catch (error) {
      console.error('Translation error:', error);
      alert('Translation processing started.');
      setTranslating(null);
    }
  };

  const handleGenerateQuiz = async (doc: DocumentFile) => {
    setGeneratingQuiz(doc.id);
    try {
      const documentIdToSend = String(doc.id ?? '').trim();
      if (!documentIdToSend) {
        throw new Error('Invalid document ID. Please refresh and try again.');
      }
      const response = await fetch('/api/generate-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          documentId: documentIdToSend,
          numQuestions: 3,
          difficulty: 'medium',
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to generate quiz');
      }

      const data = await response.json();

      setQuizPreview({
        questions: data.questions,
        documentTitle: data.documentTitle,
        language: data.language,
        documentId: doc.id,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to generate quiz';
      console.error('Quiz generation error:', error);
      alert(`Failed to generate quiz: ${message}`);
    } finally {
      setGeneratingQuiz(null);
    }
  };

  const handleSaveQuiz = async (quizData: { title: string; questions: any[]; difficulty: string }) => {
    if (!quizPreview) return;

    const response = await fetch('/api/save-quiz', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        documentId: quizPreview.documentId,
        quizData,
      }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to save quiz');
    }
  };

  const handleCloseQuizPreview = () => {
    setQuizPreview(null);
  };

  const filteredDocs = documents.filter((doc) =>
    doc.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <PageShell title="My Library" subtitle="View, manage, and download your translated documents">
      <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Library</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">
              Documents ready for review
              <span className="ml-3 inline-block bg-cyan-500/20 text-cyan-300 rounded-full px-3 py-1 text-sm">
                {filteredDocs.length}
              </span>
            </h2>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="search"
              placeholder="Search documents..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="rounded-full border border-white/10 bg-slate-950/80 px-5 py-3 text-slate-100 outline-none placeholder:text-slate-500 transition hover:border-cyan-300/50"
            />
          </div>
        </div>

        {loading ? (
          <div className="mt-8 flex items-center justify-center py-12">
            <div className="text-center">
              <Cloud className="mx-auto h-12 w-12 text-slate-400 animate-pulse mb-3" />
              <p className="text-slate-400">Loading your documents...</p>
            </div>
          </div>
        ) : filteredDocs.length === 0 ? (
          <div className="mt-8 flex flex-col items-center justify-center rounded-[2rem] border-2 border-dashed border-white/10 py-16">
            <Cloud className="h-12 w-12 text-slate-400 mb-3" />
            <p className="text-slate-400 text-lg font-medium">
              {searchTerm ? 'No documents match your search.' : 'No documents yet.'}
            </p>
            <p className="text-slate-500 text-sm mt-2">
              Upload your first file to the{' '}
              <a href="/upload" className="text-cyan-300 hover:underline">
                Upload page
              </a>
              {' '}to get started.
            </p>
          </div>
        ) : (
          <div className="mt-8 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredDocs.map((doc) => (
              <div
                key={doc.id}
                className="group rounded-[2rem] border border-white/10 bg-gradient-to-br from-slate-950/80 to-slate-900/60 p-5 shadow-soft transition hover:-translate-y-1 hover:border-cyan-300/50 hover:shadow-lg"
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2">
                      <FileText className="h-5 w-5 text-cyan-300 flex-shrink-0 mt-1" />
                      <div className="flex-1 min-w-0">
                        <p className="text-lg font-semibold text-white truncate" title={doc.name}>
                          {doc.name}
                        </p>
                        <p className="mt-1 text-sm text-slate-400">
                          {doc.language} • {doc.date}
                        </p>
                      </div>
                    </div>
                  </div>
                  <span className="whitespace-nowrap rounded-full bg-cyan-500/20 px-3 py-1 text-xs uppercase tracking-[0.2em] text-cyan-300 font-semibold">
                    {doc.status}
                  </span>
                </div>

                {doc.transcript && (
                  <div className="mt-3 rounded-lg bg-slate-900/50 p-3 max-h-24 overflow-hidden">
                    <p className="text-xs text-slate-400 line-clamp-4">{doc.transcript}</p>
                  </div>
                )}

                <div className="mt-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleOpen(doc)}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:bg-cyan-500/10 hover:text-cyan-300"
                      title="View document content"
                    >
                      <FileText className="h-4 w-4" />
                      View
                    </button>

                    <div className="relative group/dropdown">
                      <button
                        className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:bg-blue-500/10 hover:text-blue-300"
                        title="Download in different formats"
                      >
                        <Download className="h-4 w-4" />
                        <ChevronDown className="h-3 w-3" />
                      </button>
                      <div className="absolute right-0 top-10 hidden rounded-lg bg-slate-900 border border-white/10 py-2 shadow-lg group-hover/dropdown:block z-10">
                        {['txt', 'pdf', 'docx'].map((fmt) => (
                          <button
                            key={fmt}
                            onClick={() => handleDownload(doc, fmt)}
                            className="block w-full px-4 py-2 text-left text-sm text-slate-300 hover:bg-white/5 hover:text-white"
                          >
                            {fmt.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="inline-flex items-center gap-2 rounded-lg bg-white/5 px-3 py-2 text-sm text-slate-300 transition hover:bg-red-500/10 hover:text-red-400"
                      title="Delete document permanently"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleGenerateQuiz(doc)}
                      disabled={generatingQuiz === doc.id}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-gradient-to-r from-purple-500/10 to-cyan-500/10 px-4 py-2.5 text-sm font-medium text-white transition hover:border-purple-300/50 hover:from-purple-500/20 hover:to-cyan-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Brain className={`h-4 w-4 ${generatingQuiz === doc.id ? 'animate-pulse' : ''}`} />
                      {generatingQuiz === doc.id ? 'Generating...' : 'Generate Quiz'}
                    </button>

                    <button
                      onClick={() => handleTranslate(doc)}
                      disabled={translating === doc.id}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:border-cyan-300/50 hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <RefreshCcw className={`h-4 w-4 ${translating === doc.id ? 'animate-spin' : ''}`} />
                      {translating === doc.id ? 'Processing...' : 'Translate & Re-use'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {quizPreview && (
        <QuizPreview
          questions={quizPreview.questions}
          documentTitle={quizPreview.documentTitle}
          language={quizPreview.language}
          onSave={handleSaveQuiz}
          onClose={handleCloseQuizPreview}
          isLoading={generatingQuiz === quizPreview.documentId}
        />
      )}
    </PageShell>
  );
}
