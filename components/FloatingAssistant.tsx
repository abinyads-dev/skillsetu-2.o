'use client';

import { useState } from 'react';
import { MessageCircle, Mic, Sparkles } from 'lucide-react';

export function FloatingAssistant() {
  const [open, setOpen] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('You are SkillSetu Helper, a vocational training assistant focused on localization and learning content.');
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAssistant = async () => {
    if (!query.trim()) return;

    setLoading(true);
    setResponse('');

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ system: systemPrompt, user: query.trim() }),
      });
      const data = await res.json();
      setResponse(data.reply || data.error || 'No response received.');
    } catch (error) {
      setResponse('Failed to reach the assistant. Please try again.');
    }

    setLoading(false);
  };

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {open && (
        <div className="w-[360px] rounded-[2rem] border border-white/10 bg-slate-950/90 p-5 shadow-glow backdrop-blur-xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-sm uppercase tracking-[0.2em] text-cyan-300">AI Assistant</p>
              <h3 className="mt-2 text-lg font-semibold text-white">Ask SkillSetu</h3>
            </div>
            <button
              type="button"
              className="text-slate-400 hover:text-white"
              aria-label="Close assistant"
              onClick={() => setOpen(false)}
            >
              ✕
            </button>
          </div>
          <p className="mt-4 text-sm text-slate-300">Type a question about localization, training content, or next steps.</p>

          <div className="mt-5 space-y-3">
            <textarea
              value={systemPrompt}
              onChange={(event) => setSystemPrompt(event.target.value)}
              rows={2}
              className="w-full rounded-2xl border border-white/10 bg-slate-900/90 px-4 py-3 text-xs text-slate-200 outline-none placeholder:text-slate-500"
              placeholder="System prompt (assistant instructions)"
            />
            <input
              type="text"
              placeholder="e.g. Suggest a Tamil lesson plan"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full rounded-3xl border border-white/10 bg-slate-900/90 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
            />
            <button
              type="button"
              onClick={handleAssistant}
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-violet-500 via-cyan-500 to-orange-400 px-4 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Thinking…' : 'Ask SkillSetu'}
            </button>
          </div>

          {response ? (
            <div className="mt-4 rounded-[1.8rem] border border-white/10 bg-slate-900/90 p-4 text-sm text-slate-200">
              <p className="font-semibold text-white">Assistant reply</p>
              <p className="mt-3 whitespace-pre-wrap">{response}</p>
            </div>
          ) : null}

          <div className="mt-5 rounded-3xl bg-slate-900/90 p-4 text-sm text-slate-200">
            <div className="flex items-center gap-3">
              <Mic className="h-4 w-4 text-cyan-300" />
              <span>Voice command ready</span>
            </div>
            <div className="mt-3 flex items-center gap-3 text-slate-400">
              <Sparkles className="h-4 w-4" />
              Text-based AI support for training localization
            </div>
          </div>
        </div>
      )}
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex items-center gap-3 rounded-full bg-gradient-to-r from-violet-500 via-cyan-500 to-orange-400 px-5 py-3 text-sm font-semibold text-white shadow-glow transition-transform duration-300 hover:-translate-y-1"
        aria-label="Open AI assistant"
      >
        <MessageCircle className="h-5 w-5" />
        SkillSetu Helper
      </button>
    </div>
  );
}
