'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, Play } from 'lucide-react';
import Link from 'next/link';

interface QuizSummary {
  id: string;
  title: string;
  documentId: string;
  language: string;
  questionsCount: number;
  difficulty: string;
}

export default function QuizzesPage() {
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchQuizzes = async () => {
      try {
        const response = await fetch('/api/quizzes');
        if (!response.ok) {
          const payload = await response.json();
          throw new Error(payload.error || 'Unable to load quizzes');
        }
        const data = await response.json();
        if (isMounted) {
          setQuizzes(data.quizzes || []);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : 'Failed to load quizzes');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };
    fetchQuizzes();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-6 shadow-soft">
          <h1 className="text-3xl font-semibold text-white">Saved Quizzes</h1>
          <p className="mt-2 text-slate-400">Select a quiz to play without exposing answers before submission.</p>
        </div>

        {loading ? (
          <div className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-8 text-slate-300 shadow-soft">
            Loading quizzes...
          </div>
        ) : error ? (
          <div className="rounded-[2rem] border border-rose-500/20 bg-slate-950/80 p-8 text-rose-200 shadow-soft">
            <p>{error}</p>
          </div>
        ) : quizzes.length === 0 ? (
          <div className="rounded-[2rem] border border-white/10 bg-slate-950/80 p-8 text-slate-300 shadow-soft">
            No quizzes found. Generate and save a quiz from the library first.
          </div>
        ) : (
          <div className="grid gap-4">
            {quizzes.map((quiz) => (
              <div key={quiz.id} className="rounded-[2rem] border border-white/10 bg-slate-900/80 p-6 shadow-soft transition hover:-translate-y-1 hover:border-cyan-300/30">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-white">{quiz.title}</h2>
                    <p className="mt-1 text-slate-400">{quiz.language} · {quiz.questionsCount} questions · {quiz.difficulty}</p>
                  </div>
                  <Link href={`/quiz/${quiz.id}`} className="inline-flex items-center gap-2 rounded-2xl bg-cyan-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-cyan-600">
                    <Play className="h-4 w-4" />
                    Play Quiz
                  </Link>
                </div>
                <div className="mt-4 flex flex-wrap gap-3 text-sm text-slate-300">
                  <span className="rounded-2xl bg-slate-900/70 px-3 py-2">Doc ID: {quiz.documentId}</span>
                  <span className="rounded-2xl bg-slate-900/70 px-3 py-2">Quiz ID: {quiz.id}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
