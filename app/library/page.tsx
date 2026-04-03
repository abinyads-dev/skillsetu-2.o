'use client';

import { useEffect, useState } from 'react';
import { Download, FileText, RefreshCcw, Trash2 } from 'lucide-react';
import { PageShell } from '../../components/PageShell';

interface DocumentItem {
  name: string;
  language: string;
  date: string;
  status: string;
}

const initialDocuments: DocumentItem[] = [];

export default function LibraryPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>(initialDocuments);

  useEffect(() => {
    async function loadDocuments() {
      const response = await fetch('/api/library');
      if (!response.ok) return;
      const data = await response.json();
      setDocuments(data.documents);
    }

    loadDocuments();
  }, []);

  return (
    <PageShell title="My Library" subtitle="Saved translations for reuse">
      <div className="glass-panel rounded-[2rem] border border-white/10 p-6 shadow-soft">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-sm uppercase tracking-[0.28em] text-cyan-300">Library</p>
            <h2 className="mt-2 text-3xl font-semibold text-white">Documents ready for review</h2>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              type="search"
              placeholder="Search documents"
              className="rounded-full border border-white/10 bg-slate-950/80 px-5 py-3 text-slate-100 outline-none placeholder:text-slate-500"
            />
            <button className="rounded-full border border-white/10 bg-white/5 px-5 py-3 text-sm text-white transition hover:border-cyan-300">
              Filter
            </button>
          </div>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {documents.map((doc) => (
            <div key={doc.name} className="group rounded-[2rem] border border-white/10 bg-slate-950/80 p-5 shadow-soft transition hover:-translate-y-1 hover:border-cyan-300">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-lg font-semibold text-white">{doc.name}</p>
                  <p className="mt-2 text-sm text-slate-400">{doc.language} · {doc.date}</p>
                </div>
                <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-cyan-200">
                  {doc.status}
                </span>
              </div>
              <div className="mt-5 flex items-center justify-between gap-3 text-slate-300">
                <button className="inline-flex items-center gap-2 text-sm transition hover:text-white">
                  <FileText className="h-4 w-4" />
                  Open
                </button>
                <div className="flex items-center gap-2">
                  <button className="rounded-full bg-white/5 p-2 text-slate-300 transition hover:bg-cyan-500/10 hover:text-white">
                    <Download className="h-4 w-4" />
                  </button>
                  <button className="rounded-full bg-white/5 p-2 text-slate-300 transition hover:bg-orange-500/10 hover:text-white">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
              <button className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-3 text-sm text-white transition hover:border-cyan-300 hover:bg-white/10">
                <RefreshCcw className="h-4 w-4" />
                Reuse translation
              </button>
            </div>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
