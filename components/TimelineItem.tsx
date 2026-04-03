'use client';

import { ArrowRight } from 'lucide-react';

interface TimelineItemProps {
  file: string;
  language: string;
  timestamp: string;
}

export function TimelineItem({ file, language, timestamp }: TimelineItemProps) {
  return (
    <div className="glass-panel rounded-[2rem] border border-white/10 p-5 shadow-soft transition hover:-translate-y-1">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-white">{file}</p>
          <p className="mt-2 text-sm text-slate-400">Localized to {language}</p>
        </div>
        <span className="rounded-full bg-cyan-500/10 px-3 py-1 text-xs uppercase tracking-[0.2em] text-cyan-200">{timestamp}</span>
      </div>
      <div className="mt-4 flex items-center justify-between text-slate-300">
        <p>Open translation</p>
        <ArrowRight className="h-4 w-4" />
      </div>
    </div>
  );
}
